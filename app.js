/* Pháo Nổ — networking (room server on Cloudflare) + TV observer UI + phone player UI. */
(function () {
  'use strict';
  const E = window.Engine, C = window.Cards, L = E.LABEL;
  const COLORS = { Huy: '#ef476f', Nam: '#118ab2', 'Mít': '#06d6a0', Emma: '#ffd166', 'Út': '#9b5de5', Thu: '#f77f00', Tony: '#8e6c3a', Dauto: '#7a5af0', Joakim: '#c0392b', 'Toàn': '#5d6d7e', 'Sơn': '#2e8b57', 'Xuân': '#e0457b' };
  const PALETTE = ['#ef476f', '#118ab2', '#06d6a0', '#ffd166', '#9b5de5', '#f77f00', '#2a9d8f', '#f15bb5', '#00bbf9', '#e76f51'];
  const colorOf = n => COLORS[n] || COLORS[RENAMED[String(n || '').toLowerCase()]] || (n ? PALETTE[Array.from(String(n)).reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % PALETTE.length] : '#888');
  const $app = document.getElementById('app'), $modal = document.getElementById('modal'),
    $toasts = document.getElementById('toasts'), $fx = document.getElementById('fx');
  const params = new URLSearchParams(location.search);
  const looksLikePhone = /iPhone|iPod|Android.*Mobile/i.test(navigator.userAgent); // device type only — never block a laptop
  const isPhone = looksLikePhone || (window.matchMedia && matchMedia('(pointer: coarse) and (max-width: 820px)').matches);
  // Painted UI icons (art/icons, cut from one ChatGPT sheet by art/cut_icons.py) — one style for every control.
  const ICON_V = '?v=3';
  const icon = n => '<img class="ico" src="art/icons/' + n + '.webp' + ICON_V + '" alt="" draggable="false">';

  // a drawn ✕ (the text glyph sits off-centre in Baloo 2)
  const XSVG = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.5 2.5l5 5M7.5 2.5l-5 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } };
  // People who were renamed in the club (old name → new): Dau is Emma now; Mít and Út got their accents.
  const RENAMED = { dau: 'Emma', mit: 'Mít', ut: 'Út', toan: 'Toàn', son: 'Sơn', xuan: 'Xuân', spring: 'Xuân', mi: 'Suân' };
  const baseUrl = () => location.origin + location.pathname;
  const nhapWord = () => (I18.en ? 'Practice round' : 'Chơi ván nháp');
  // Room server. ?server=ws://localhost:8787 points at a local `wrangler dev` for testing.
  const SERVER = (params.get('server') || window.PHAO_SERVER || 'wss://phao-party.hainam2511.workers.dev').replace(/\/$/, '');
  const API = SERVER.replace(/^ws/, 'http');
  // Your profile lives on this device: a secret key (your history on the server is filed under it) + your name.
  function profile() {
    let p = load('phao-me');
    if (!p || typeof p !== 'object') p = {};
    if (p.name && RENAMED[String(p.name).toLowerCase()]) { p.name = RENAMED[String(p.name).toLowerCase()]; store('phao-me', p); } // the club renamed you
    if (!/^[a-z0-9]{12,40}$/.test(p.key || '')) { p.key = Array.from({ length: 20 }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 32)]).join(''); store('phao-me', p); }
    return p;
  }
  const saveProfile = p => store('phao-me', p);
  // Plain-text POST bodies keep these "simple" requests (no CORS preflight).
  // A test browser never calls the live club: on 22 Dec 2026 test runs used up the whole day's quota and every room went down.
  const api = (path, body) => navigator.webdriver && /phao-party\./.test(API) ? Promise.reject(new Error('tests stay off the live club')) : fetch(API + path, body ? { method: 'POST', body: JSON.stringify(body) } : {}).then(r => r.json());

  // One WebSocket to the room, reconnecting by itself. onMsg gets parsed messages, onStatus 'online' or a message.
  function roomLink(code, role, cid, onMsg, onStatus) {
    if (code === 'NHAP' && window.Trial && Trial.game) return Trial.link(role, profile().name, onMsg, onStatus); // a practice round (trial/trial.js)
    if (code === 'DEMO' && window.PhaoDemo) return window.PhaoDemo.link(role, cid, onMsg, onStatus); // the cheat room runs in this browser (demo.js)
    let ws = null, tries = 0, lastMsg = 0, closed = false;
    function open() {
      if (closed) return;
      try { ws && ws.close(); } catch (e) { /* ignore */ }
      onStatus(tries ? 'Reconnecting…' : 'Connecting…');
      const w = new WebSocket(SERVER + '/room/' + code + '?role=' + role + '&cid=' + encodeURIComponent(cid || ''));
      ws = w;
      w.onopen = () => { if (w !== ws) return; tries = 0; lastMsg = Date.now(); onStatus('online'); };
      w.onmessage = e => { if (w !== ws) return; lastMsg = Date.now(); let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m.type !== 'pong') onMsg(m); };
      w.onclose = () => { if (w !== ws || closed) return; tries++; onStatus('Lost connection — reconnecting…'); setTimeout(open, Math.min(8000, 600 * tries)); };
      w.onerror = () => { /* onclose follows */ };
    }
    setInterval(() => {
      if (ws && ws.readyState === 1) { try { ws.send('{"type":"ping"}'); } catch (e) { /* ignore */ } }
      if (ws && ws.readyState === 1 && Date.now() - lastMsg > 12000) open(); // silent connection: start over
    }, 4000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && (!ws || ws.readyState > 1 || Date.now() - lastMsg > 8000)) open(); });
    open();
    return {
      send(m) { if (ws && ws.readyState === 1) { ws.send(JSON.stringify(m)); return true; } return false; },
      close() { closed = true; try { ws && ws.close(); } catch (e) { /* ignore */ } }
    };
  }
  const fold = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
  // Known people of the club: their photo stands in for the letter avatar (art/people, from the KambuChia site).
  const PEOPLE = ['Huy', 'Nam', 'Mít', 'Emma', 'Út', 'Thu', 'Tony', 'Dauto', 'Joakim', 'Toàn', 'Sơn', 'Xuân', 'Suân', 'Zayn', 'Hưng'];
  const photoOf = n => { const k = fold(RENAMED[fold(n)] || n); return PEOPLE.some(x => fold(x) === k) ? 'art/people/' + k + '.webp?v=2' : null; };
  const av = (n, cls) => { const ph = photoOf(n); return ph ? '<span class="av photo ' + (cls || '') + '" style="background:' + colorOf(n) + ' url(' + ph + ') center/cover"></span>'
    : '<span class="av ' + (cls || '') + '" style="background:' + colorOf(n) + '">' + esc(Array.from(String(n || '?'))[0].toUpperCase()) + '</span>'; };

  /* Painted emoji (art/emoji, cut from the sticker sheets by art/cut_stickers.py) replace system emoji in everything we show. */
  const EMO = { '🧨': 'firecracker', '💥': 'boom', '🎆': 'fireworks', '💦': 'bucket', '🧧': 'lixi', '✋': 'stop', '🔀': 'shuffle', '🔮': 'crystal',
    '🙈': 'blind', '👁️': 'eye', '👁': 'eye', '🔄': 'uturn', '🎲': 'dice', '🫳': 'snatch', '🤫': 'shh', '🏠': 'roof', '♻️': 'recycle', '🗑️': 'trash',
    '🧿': 'charm', '⏳': 'hourglass', '🪑': 'icons/sit', '👀': 'icons/watch', '👥': 'icons/seats', '📚': 'books', '✅': 'check', '📵': 'offline', '👻': 'ghost', '🔥': 'fire', '💀': 'skull', '😂': 'laugh' };
  const EMO_RE = new RegExp(Object.keys(EMO).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
  const sym = n => '<img class="sym" src="art/' + (n.indexOf('/') < 0 ? 'emoji/' + n : n) + '.webp?v=5" alt="" draggable="false">';
  // Only text between tags is touched, never attributes.
  /* morph(el, html): put new HTML on screen by changing only what changed. Every state update re-renders the whole
     screen; with innerHTML every element was rebuilt and every running CSS animation restarted (Unô's arrow on any
     discard, Tranh Kể's fish on a new round, the vote lock when someone else voted). Here an element that is the same
     tag at the same place keeps living: its animation runs on, and only differing attributes and text are written.
     An animation therefore replays only on its own trigger: a class or attribute it depends on changes, or the element
     is new. To force a fresh element, give it a different data-key (or id). data-keep="x": left untouched entirely.
     data-own: its children are drawn by script (a QR code), so they are not cleared when the HTML leaves it empty. */
  const I18 = window.I18N || { en: false, dom: x => x, t: x => x, ctx() {}, set() {} };
  const confirm = s => window.confirm(I18.t(s));
  const langBtn = cls => '<button class="' + cls + '" data-lang="' + (I18.en ? 'vi' : 'en') + '" data-raw><span class="lang-ico" aria-hidden="true">🌐</span> ' + (I18.en ? 'Tiếng Việt' : 'English') + '</button>';
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-lang]'); if (b) { e.preventDefault(); I18.set(b.dataset.lang); } }, true);
  // the front page's menu (My stats, language): any tap outside it, or Escape, closes it
  const arMenu = on => { const b = document.querySelector('[data-armenu]'); if (!b) return; b.setAttribute('aria-expanded', on); b.nextElementSibling.hidden = !on; };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-armenu]'); if (b) arMenu(b.nextElementSibling.hidden); else if (!(e.target.closest && e.target.closest('.ar-drop'))) arMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') arMenu(false); });
  function morph(el, html) {
    const t = document.createElement('div'); t.innerHTML = html; I18.dom(t); morphKids(el, t); // the other language is put in before comparing, so nothing is written twice
  }
  const mKey = n => n.nodeType === 1 ? (n.id || n.getAttribute('data-key') || '') : '';
  function morphKids(o, n) {
    const nk = Array.from(n.childNodes);
    for (let i = 0; i < nk.length; i++) {
      const a = o.childNodes[i], b = nk[i];
      if (!a) o.appendChild(b);
      else if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName || mKey(a) !== mKey(b)) o.replaceChild(b, a);
      else morphNode(a, b);
    }
    while (o.childNodes.length > nk.length) o.removeChild(o.lastChild);
  }
  function morphNode(a, b) {
    if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    if (a.hasAttribute('data-keep') && a.getAttribute('data-keep') === b.getAttribute('data-keep')) return;
    for (const at of Array.from(a.attributes)) if (!b.hasAttribute(at.name)) a.removeAttribute(at.name);
    for (const at of Array.from(b.attributes)) if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
    if (!(b.hasAttribute('data-own') && !b.childNodes.length)) morphKids(a, b);
    if (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT') {
      if (document.activeElement !== a && a.value !== b.value) a.value = b.value;
      if (a.checked !== b.checked) a.checked = b.checked;
    }
  }
  const paint = html => html.split(/(<[^>]*>)/).map(part => part.charAt(0) === '<' ? part : part.replace(EMO_RE, m => sym(EMO[m]))).join('');

  /* Emoji reactions: tap the button (bottom right) and the face floats up on every screen. Sent as keys, drawn from art/emoji. */
  const REACT = { laugh: 1, shock: 1, sweat: 1, rage: 1, pray: 1, clap: 1, fire: 1, skull: 1, cry: 1, love: 1, cool: 1, ghost: 1 };
  function flyReact(m, big) {
    if (!REACT[m.e]) return;
    // Smooth, organic path: the rise eases out, a slow sine sway (its own layer) rocks it side to side, and the whole
    // thing drifts a little one way. Each one gets its own sway size, speed, phase and drift.
    const el = document.createElement('div'), r = (a, b) => a + Math.random() * (b - a), sign = Math.random() < 0.5 ? -1 : 1, amp = sign * r(8, 16);
    el.className = 'react-fly' + (big ? ' big' : '');
    el.style.setProperty('--amp', amp.toFixed(1) + 'px');
    el.style.setProperty('--rot', (amp * 0.5).toFixed(1) + 'deg');
    el.style.setProperty('--drift', (-sign * r(4, 22)).toFixed(1) + 'px');
    el.style.setProperty('--sway', r(0.9, 1.3).toFixed(2) + 's');
    el.style.setProperty('--ph', (-r(0, 0.3)).toFixed(2) + 's');
    if (big) el.style.setProperty('--x', (1.5 + Math.random() * 9).toFixed(1) + '%');
    else { // the emoji tray is open: start above it, so the faces are not hidden behind it
      const docked = document.querySelector('.react-fab.docked');
      if (docked) { const dr = docked.getBoundingClientRect(); el.style.left = Math.round(dr.left + dr.width / 2 - 19) + 'px'; el.style.right = 'auto'; el.style.bottom = Math.round(innerHeight - dr.top + 8) + 'px'; }
      const tray = document.querySelector('.react-tray');
      const tt = tray && tray.getBoundingClientRect().top;
      if (tray && tt > innerHeight * 0.35) el.style.bottom = Math.round(innerHeight - tt + 4) + 'px';
    }
    el.innerHTML = '<span class="rf-sway"><img src="art/emoji/' + m.e + '.webp?v=5" alt="">' + (big ? '<span class="rf-n">' + esc(m.name) + '</span>' : '') + '</span>';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), big ? 3000 : 2200);
  }

  /* Explosion: a burst hits the player's avatar and it turns into a ghost. Big (full screen) on the TV and on the phone of
     whoever blew up; small (a card under the header) on everyone else's phone — enough to see who is out. */
  function boomStage(name, mega) {
    return '<div class="bf-stage"><span class="bf-av">' + av(name, 'xl') + '</span><img class="bf-ghost" src="art/emoji/ghost.webp?v=5" alt="">' +
      '<img class="bf-burst" src="art/emoji/' + (mega ? 'fireworks' : 'boom') + '.webp?v=5" alt=""></div>';
  }
  function boomFX(name, opts) {
    opts = opts || {};
    const el = document.createElement('div');
    el.className = 'boomfx ' + (opts.big ? 'big' : 'small');
    el.innerHTML = boomStage(name, opts.mega) + '<div class="bf-cap">' + (opts.big
      ? '<b>' + (opts.mega ? 'MEGA BOOM!' : 'BOOM!') + '</b><span>' + (opts.me ? 'You’re out, now you haunt the table' : esc(name) + ' is out!') + '</span>'
      : '<b>' + esc(name) + '</b> exploded 👻') + '</div>';
    document.body.appendChild(el);
    if (opts.big) { document.body.classList.add('quake'); setTimeout(() => document.body.classList.remove('quake'), 900); }
    setTimeout(() => el.remove(), opts.big ? 3200 : 2600);
  }

  /* End of game: everyone's place with the cards they still held, then the highlight of the game. */
  const miniFace = t => C.DEFS[t] ? '<span class="mf" style="--c:' + C.DEFS[t].color + '" title="' + esc(C.DEFS[t].name) + '">' + C.art(t) + '</span>' : '';
  function rankingHTML(v, me) {
    const placed = v.players.map(p => ({ name: p.name, place: p.alive ? 1 : (p.place || v.players.length), hand: p.lastHand || [] })).sort((a, b) => a.place - b.place);
    const medal = ['🥇', '🥈', '🥉'];
    return '<ol class="rank">' + placed.map(r => '<li class="' + (r.place === 1 ? 'first ' : '') + (r.name === me ? 'me' : '') + '"><span class="rk">' + (medal[r.place - 1] || r.place) + '</span>' +
      av(r.name, 'sm') + '<b>' + esc(r.name) + '</b><span class="mf-row">' + r.hand.filter(t => t !== 'bomb' && t !== 'mega').map(miniFace).join('') + '</span></li>').join('') + '</ol>';
  }
  /* The highlight is a screenshot of the phone that tells the moment best: small, tap to see it big.
     It is drawn as that player's actual screen (their seat strip, the deck, their hand with the card that matters lifted). */
  function hlPhoneHTML(h) {
    const sh = h.shot, W = 92, inner = 292;
    const order = t => { const i = C.ORDER.indexOf(t); return i < 0 ? 99 : i; };
    const hand = sh.hand.filter(t => C.DEFS[t]).slice().sort((a, b) => order(a) - order(b));
    const want = sh.lift.slice(), up = hand.map(t => { const k = want.indexOf(t); if (k < 0) return false; want.splice(k, 1); return true; });
    const n = hand.length, mid = (n - 1) / 2, step = n > 1 ? Math.min(W * 0.62, (inner - W - 64) / (n - 1)) : 0, x0 = (inner - (W + step * (n - 1))) / 2, ang = Math.min(4, 22 / Math.max(n, 1));
    const fan = hand.map((t, i) => { const d = i - mid; return C.card(t, { cls: 'hp-card' + (up[i] ? ' up' : ''), noDesc: true, style: '--w:' + W + 'px;--x:' + (x0 + i * step).toFixed(1) + 'px;--r:' + (d * ang).toFixed(1) + 'deg;--y:' + (d * d * 1.6).toFixed(1) + 'px;z-index:' + (i + 1) }); }).join('');
    const chips = (h.table || []).map(p => '<span class="hp-chip' + (p.name === sh.pov ? ' me' : '') + (p.alive ? '' : ' out') + '">' + av(p.name, 'sm') + esc(p.name) + ' <b>' + (p.alive ? (p.name === sh.pov ? n : p.count) : '👻') + '</b></span>').join('');
    return '<div class="hp"><div class="hp-head"><span class="brand">🧨 Pháo Nổ</span><span class="hp-me">' + av(sh.pov, 'sm') + esc(sh.pov) + '</span></div>' +
      '<div class="hp-chips">' + chips + '</div>' +
      (sh.banner ? '<div class="hp-banner">👉 ' + esc(sh.banner) + '</div>' : '') +
      '<div class="hp-deck">' + C.back('hp-back') + '<b>' + h.deck + '</b> in deck</div>' +
      '<div class="hp-fan">' + (n ? fan : '<p class="hint center">No cards</p>') + '</div></div>';
  }
  // The highlight slaps down once: later re-renders pick the animation up where it is, and leave it still once it has landed.
  const hlShown = {};
  function hlStyle(h) {
    const k = (h.turnNo || 0) + ':' + (h.text || ''), t = hlShown[k] || (hlShown[k] = Date.now()), el = Date.now() - t;
    return ' style="' + (el > 1100 ? 'animation:none' : 'animation-delay:' + (300 - el) + 'ms') + '"';
  }
  function highlightHTML(h) {
    if (!h) return '';
    const st = hlStyle(h);
    if (!h.shot) return '<figure class="hl2"' + st + '><div class="hl-tape">Highlight of the game</div><figcaption>' + esc(h.text || '') + '</figcaption></figure>';
    return '<figure class="hl2"' + st + '><div class="hl-tape">Highlight of the game</div><div class="hl2-row">' +
      '<button class="hl-thumb" data-hl-zoom title="See it big" aria-label="See the highlight big">' + hlPhoneHTML(h) + '<i class="hl-zoom-ico" aria-hidden="true">⤢</i></button>' +
      '<figcaption><b>' + esc(h.text || '') + '</b><small>' + esc(h.shot.pov) + '’s phone · ' + h.deck + ' card' + (h.deck === 1 ? '' : 's') + ' left</small></figcaption></div></figure>';
  }
  // Tap the highlight screenshot (phone or TV) to see it full size; tap again to close.
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-hl-zoom]'), lb = document.getElementById('hl-lb');
    if (lb && (e.target === lb || e.target.closest('#hl-lb'))) { lb.remove(); return; }
    if (!t) return;
    const box = document.createElement('div');
    box.id = 'hl-lb'; box.className = 'hl-lb';
    box.innerHTML = '<div class="hl-lb-in">' + t.querySelector('.hp').outerHTML + '<p>' + (t.closest('.hl2').querySelector('figcaption b') || {}).innerHTML + '</p></div>';
    document.body.appendChild(box);
  });
  // A small pile of card backs: how many cards someone holds, at a glance.
  const miniStack = n => '<i class="mini-stack" style="--n:' + Math.min(n, 12) + '" title="' + n + ' cards">' + Array.from({ length: Math.min(n, 12) }, () => '<i></i>').join('') + '</i>';

  function toast(html, ms) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = paint(html);
    $toasts.appendChild(el);
    setTimeout(() => el.classList.add('out'), ms || 2600);
    setTimeout(() => el.remove(), (ms || 2600) + 400);
    while ($toasts.children.length > 4) $toasts.firstChild.remove();
  }

  /* ---------------- sound kit: everything synthesized with WebAudio (no files) ---------------- */
  const Sound = (function () {
    let ctx = null, master = null, on = load('phao-sound') !== false, vol = 1, held = false;
    function ac() {
      if (!ctx) {
        const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
        ctx = new A(); master = ctx.createGain(); master.gain.value = 0.9 * vol; master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended' && !held) ctx.resume();
      return ctx;
    }
    const unlocked = () => !!ctx && ctx.state === 'running';
    // primitives -------------------------------------------------------------
    function tone(f, t0, dur, o) {
      o = o || {}; const c = ctx, t = c.currentTime + t0;
      const osc = c.createOscillator(), g = c.createGain();
      osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t);
      if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + (o.slide || dur));
      if (o.detune) osc.detune.value = o.detune;
      const v = (o.vol == null ? 0.2 : o.vol), a = o.attack || 0.005;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g); g.connect(o.dest || master); osc.start(t); osc.stop(t + dur + 0.05);
    }
    function noise(t0, dur, o) {
      o = o || {}; const c = ctx, t = c.currentTime + t0;
      const len = Math.max(1, Math.floor(c.sampleRate * dur)), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      src.buffer = buf; f.type = o.filter || 'bandpass'; f.Q.value = o.q || 1;
      f.frequency.setValueAtTime(o.f || 2000, t); if (o.fTo) f.frequency.exponentialRampToValueAtTime(o.fTo, t + dur);
      const v = o.vol == null ? 0.3 : o.vol;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (o.attack || 0.004));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(o.dest || master); src.start(t); src.stop(t + dur + 0.05);
    }
    const bell = (f, t0, v) => { tone(f, t0, 1.2, { vol: v || 0.15 }); tone(f * 2.76, t0, 0.5, { vol: (v || 0.15) * 0.35 }); tone(f * 5.4, t0, 0.25, { vol: (v || 0.15) * 0.15 }); };
    const crackle = (t0, n, spread) => { for (let i = 0; i < n; i++) noise(t0 + Math.random() * spread, 0.03 + Math.random() * 0.04, { f: 2500 + Math.random() * 5000, q: 3, vol: 0.12 + Math.random() * 0.15 }); };
    const whoosh = (t0, up) => noise(t0, 0.35, { f: up ? 400 : 3000, fTo: up ? 3000 : 400, q: 2, vol: 0.35, attack: 0.08 });
    const boom = (t0, big) => {
      tone(big ? 70 : 90, t0, big ? 2.2 : 1.4, { to: 28, vol: 0.9, slide: big ? 1.6 : 1.0 });
      noise(t0, big ? 2.4 : 1.5, { filter: 'lowpass', f: big ? 1400 : 1000, fTo: 60, q: 0.5, vol: 1.0 });
      crackle(t0 + 0.15, big ? 40 : 18, big ? 2 : 1.2);
    };
    // the library ----------------------------------------------------------
    const LIB = {
      ding: () => { bell(1568, 0, 0.18); tone(2093, 0.04, 0.35, { type: 'triangle', vol: 0.1 }); }, // a short bright match ding (Nhanh Mắt)
      neigh: () => { tone(620, 0, 0.5, { type: 'sawtooth', to: 900, vol: 0.06 }); for (let i = 0; i < 6; i++) tone(900 - i * 60, 0.12 + i * 0.06, 0.08, { type: 'sawtooth', vol: 0.07 }); tone(500, 0.5, 0.3, { type: 'sawtooth', to: 300, vol: 0.05 }); }, // a cartoon whinny (Cờ Cá Ngựa)
      splat: () => { noise(0, 0.18, { filter: 'lowpass', f: 900, fTo: 120, q: 0.7, vol: 0.8 }); tone(160, 0, 0.12, { type: 'sine', to: 60, vol: 0.18 }); for (let i = 0; i < 4; i++) noise(0.05 + i * 0.03, 0.04, { f: 1800 + i * 500, q: 2, vol: 0.12 }); }, // a wet tomato (Chém Gió)
      laugh: () => { for (let k = 0; k < 3; k++) for (let i = 0; i < 5; i++) { const f = 300 + k * 90 + Math.random() * 40; tone(f, k * 0.04 + i * 0.13, 0.08, { type: 'sawtooth', to: f * 0.8, vol: 0.035 }); } noise(0, 0.8, { f: 1200, q: 0.6, vol: 0.12, attack: 0.1 }); }, // a small crowd laugh (Chém Gió)
      plop: () => { tone(900, 0, 0.09, { type: 'sine', to: 300, vol: 0.16 }); noise(0, 0.05, { f: 1400, q: 4, vol: 0.12 }); }, // a water drop (Đồng Tâm card laid)
      templeBell: () => { bell(523, 0, 0.12); tone(1046, 0.01, 1.4, { type: 'sine', vol: 0.05 }); tone(784, 0.02, 1.8, { type: 'sine', vol: 0.04 }); }, // a soft temple bell (Đồng Tâm chuông)
      gavel: () => { for (let i = 0; i < 2; i++) { tone(210, i * 0.16, 0.09, { type: 'square', to: 120, vol: 0.12 }); noise(i * 0.16, 0.05, { filter: 'lowpass', f: 1600, q: 1, vol: 0.5 }); } }, // cộc cộc: an auction gavel (Chợ Ngọc)
      moo: () => { tone(150, 0, 0.9, { type: 'sawtooth', to: 110, vol: 0.09, attack: 0.08 }); tone(300, 0.05, 0.8, { type: 'triangle', to: 220, vol: 0.05 }); noise(0, 0.6, { filter: 'lowpass', f: 500, q: 0.7, vol: 0.15, attack: 0.1 }); }, // a buffalo bellow (Đua Trâu)
      flick: () => { noise(0, 0.07, { f: 3500, q: 1.5, vol: 0.35 }); tone(880, 0, 0.12, { type: 'triangle', vol: 0.08 }); },
      draw: () => noise(0, 0.22, { f: 1200, fTo: 3500, q: 1.2, vol: 0.25, attack: 0.05 }),
      turn: () => { tone(784, 0, 0.35, { type: 'triangle', vol: 0.12 }); tone(1047, 0.12, 0.5, { type: 'triangle', vol: 0.12 }); },
      yourturn: () => { [659, 880, 1175].forEach((f, i) => tone(f, i * 0.1, 0.45, { type: 'triangle', vol: 0.18 })); },
      start: () => { tone(110, 0, 3, { vol: 0.5 }); tone(220.5, 0, 2.2, { vol: 0.2 }); tone(331, 0, 1.4, { vol: 0.1 }); noise(0, 0.15, { filter: 'lowpass', f: 600, vol: 0.4 }); },
      nope: () => { tone(155, 0, 0.45, { type: 'square', vol: 0.16 }); tone(160, 0, 0.45, { type: 'sawtooth', vol: 0.1 }); noise(0, 0.08, { filter: 'lowpass', f: 300, vol: 0.7 }); },
      blocked: () => { [392, 370, 349].forEach((f, i) => tone(f, i * 0.28, 0.3, { type: 'sawtooth', vol: 0.09 })); tone(330, 0.84, 0.9, { type: 'sawtooth', to: 300, vol: 0.09 }); },
      attack: () => { whoosh(0, true); tone(98, 0.25, 0.3, { vol: 0.5 }); tone(98, 0.5, 0.45, { vol: 0.5 }); },
      targeted: () => { bell(1319, 0, 0.12); whoosh(0.12, true); tone(98, 0.4, 0.5, { vol: 0.5 }); },
      skip: () => { tone(330, 0, 0.9, { to: 196, vol: 0.12, attack: 0.15 }); tone(392, 0.9, 0.8, { to: 262, vol: 0.08, attack: 0.2 }); },
      reverse: () => { tone(1200, 0, 0.35, { type: 'sawtooth', to: 200, vol: 0.07 }); tone(200, 0.35, 0.35, { type: 'sawtooth', to: 1200, vol: 0.07 }); noise(0, 0.7, { f: 1500, q: 4, vol: 0.08 }); },
      bottom: () => { tone(1400, 0, 0.6, { to: 300, vol: 0.12 }); noise(0.5, 0.15, { f: 800, vol: 0.2 }); },
      shuffle: () => { for (let i = 0; i < 22; i++) noise(i * 0.028, 0.025, { f: 3000 + Math.random() * 2000, q: 2, vol: 0.18 }); },
      peek: () => { [1047, 1319, 1568, 2093, 2637].forEach((f, i) => tone(f, i * 0.08, 0.8, { vol: 0.06 })); },
      alter: () => { [2637, 2093, 1568, 2093, 2637].forEach((f, i) => tone(f, i * 0.08, 0.7, { vol: 0.06 })); whoosh(0.2, false); },
      favor: () => { bell(1568, 0, 0.12); bell(2093, 0.1, 0.1); },
      give: () => { bell(2093, 0, 0.1); bell(2637, 0.08, 0.1); noise(0, 0.15, { f: 6000, vol: 0.06 }); },
      steal: () => { whoosh(0, true); tone(660, 0.25, 0.2, { type: 'triangle', vol: 0.1 }); },
      miss: () => { tone(220, 0, 0.5, { to: 110, type: 'triangle', vol: 0.18 }); },
      fuse: () => { noise(0, 1.3, { filter: 'highpass', f: 4000, vol: 0.12, attack: 0.1 }); crackle(0.05, 14, 1.2); [880, 660, 880, 660].forEach((f, i) => tone(f, i * 0.25, 0.22, { type: 'square', vol: 0.06 })); },
      saved: () => { noise(0, 0.6, { f: 2500, fTo: 300, q: 0.8, vol: 0.35 }); [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35 + i * 0.08, 0.4, { type: 'triangle', vol: 0.13 })); },
      explode: () => boom(0, false),
      rocket: () => { tone(500, 0, 0.9, { to: 2200, vol: 0.12, slide: 0.9 }); noise(0, 0.9, { f: 1500, fTo: 5000, q: 6, vol: 0.06 }); crackle(0.95, 30, 1.0); bell(1760, 0.95, 0.1); },
      megaPlaced: () => { tone(73, 0, 1.6, { type: 'sawtooth', vol: 0.12, attack: 0.3 }); tone(110, 0, 1.6, { vol: 0.15, attack: 0.3 }); bell(880, 0.2, 0.12); },
      megaBoom: () => { tone(500, 0, 0.6, { to: 2400, vol: 0.12 }); boom(0.6, true); },
      hide: () => { [784, 659, 523, 392].forEach((f, i) => tone(f, i * 0.14, 0.12, { type: 'triangle', vol: 0.1 })); },
      kick: () => { noise(0, 0.25, { filter: 'lowpass', f: 400, vol: 0.6 }); tone(80, 0, 0.3, { vol: 0.4 }); },
      win: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.5, { type: 'triangle', vol: 0.16 })); [523, 659, 784, 1047].forEach(f => tone(f, 0.6, 1.8, { type: 'triangle', vol: 0.1 })); crackle(0.7, 50, 2.5); },
      // table sounds for the card games (Poker, Unô, Tiến Lên…): cards on felt, clay chips, knocks
      snap: () => { noise(0, 0.06, { f: 1800, q: 0.7, vol: 0.75 }); tone(170, 0, 0.09, { to: 80, vol: 0.35 }); },
      deal: () => { for (let i = 0; i < 4; i++) { noise(i * 0.1, 0.05, { f: 1600 + i * 120, q: 0.8, vol: 0.55 }); tone(150, i * 0.1, 0.07, { to: 80, vol: 0.2 }); } },
      flip: () => { noise(0, 0.08, { f: 2600, fTo: 1200, q: 1.2, vol: 0.5 }); tone(700, 0.02, 0.06, { type: 'triangle', vol: 0.08 }); },
      chip: () => { [0, 0.06].forEach((t, i) => { noise(t, 0.035, { f: 4200 - i * 500, q: 5, vol: 0.6 }); tone(2400 - i * 300, t, 0.07, { type: 'triangle', vol: 0.12 }); }); },
      chips: () => { for (let i = 0; i < 5; i++) { const t = i * 0.045 + Math.random() * 0.02; noise(t, 0.03, { f: 3600 + Math.random() * 1400, q: 5, vol: 0.5 }); tone(2000 + Math.random() * 900, t, 0.06, { type: 'triangle', vol: 0.09 }); } },
      chipsWin: () => { for (let i = 0; i < 16; i++) { const t = i * 0.05 + Math.random() * 0.03; noise(t, 0.03, { f: 3400 + Math.random() * 1800, q: 5, vol: 0.45 }); tone(1900 + Math.random() * 1100, t, 0.06, { type: 'triangle', vol: 0.08 }); } [784, 988, 1175].forEach((f, i) => tone(f, 0.55 + i * 0.09, 0.5, { type: 'triangle', vol: 0.12 })); },
      knock: () => { [0, 0.14].forEach(t => { tone(130, t, 0.1, { to: 70, vol: 0.55 }); noise(t, 0.05, { filter: 'lowpass', f: 600, vol: 0.6 }); }); },
      fold: () => noise(0, 0.28, { f: 1100, fTo: 300, q: 0.9, vol: 0.45, attack: 0.03 }),
      thump: () => { tone(110, 0, 0.25, { to: 55, vol: 0.7 }); noise(0, 0.12, { filter: 'lowpass', f: 500, vol: 0.7 }); },
      wild: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.06, 0.35, { type: 'triangle', vol: 0.13 })); noise(0, 0.25, { f: 5000, q: 2, vol: 0.08 }); },
      shout: () => { [392, 494, 587].forEach(f => tone(f, 0, 0.45, { type: 'sawtooth', to: f * 1.12, slide: 0.2, vol: 0.09 })); tone(784, 0.05, 0.4, { type: 'square', vol: 0.05 }); },
      // Ma Sói: a wolf's howl at nightfall, a rooster at dawn, a gong when the vote opens
      howl: () => { tone(330, 0, 1.6, { to: 520, slide: 0.5, type: 'sawtooth', vol: 0.06, attack: 0.25, detune: 8 }); tone(520, 1.2, 1.2, { to: 300, slide: 1.1, type: 'sawtooth', vol: 0.05, attack: 0.05 }); tone(660, 0.1, 1.5, { to: 1040, slide: 0.5, vol: 0.04, attack: 0.3 }); noise(0, 1.8, { f: 900, q: 6, vol: 0.04, attack: 0.4 }); },
      rooster: () => { [[700, 0, 0.12], [900, 0.14, 0.12], [1100, 0.3, 0.5], [800, 0.82, 0.3]].forEach(x => tone(x[0], x[1], x[2], { to: x[0] * 1.25, slide: x[2] * 0.6, type: 'sawtooth', vol: 0.07 })); },
      gong: () => { tone(110, 0, 2.4, { vol: 0.4 }); tone(220.5, 0, 1.8, { vol: 0.18 }); tone(331, 0, 1.2, { vol: 0.1 }); tone(497, 0, 0.8, { vol: 0.06 }); noise(0, 0.08, { filter: 'lowpass', f: 400, vol: 0.5 }); },
      tick: () => tone(1800, 0, 0.04, { type: 'square', vol: 0.03 }),
      blip: () => tone(1200, 0, 0.08, { type: 'triangle', vol: 0.08 }),
      chat: () => { tone(740, 0, 0.09, { type: 'sine', vol: 0.09 }); tone(1110, 0.075, 0.14, { type: 'sine', vol: 0.08 }); }, // a soft two-note pop: a chat message while the chat is closed
      ghost: () => { tone(440, 0, 1.6, { to: 330, vol: 0.08, attack: 0.4, detune: 12 }); tone(660, 0.2, 1.4, { to: 495, vol: 0.05, attack: 0.4 }); noise(0, 1.4, { f: 900, fTo: 300, q: 6, vol: 0.05, attack: 0.5 }); },
      // the brawl panel (Ma Sói): cartoon fight sounds, one per action bubble
      pow: () => { noise(0, 0.09, { f: 1800, q: 0.6, vol: 0.9 }); tone(160, 0, 0.18, { to: 60, vol: 0.8 }); noise(0.02, 0.2, { filter: 'lowpass', f: 700, fTo: 120, vol: 0.6 }); },
      crash: () => { noise(0, 0.5, { filter: 'highpass', f: 2500, vol: 0.35 }); crackle(0.02, 10, 0.35); tone(90, 0, 0.3, { to: 45, vol: 0.6 }); },
      growl: () => { tone(85, 0, 0.55, { to: 70, type: 'sawtooth', vol: 0.22, attack: 0.03, detune: 20 }); tone(88, 0, 0.55, { to: 66, type: 'square', vol: 0.08 }); noise(0, 0.55, { f: 400, q: 3, vol: 0.25, attack: 0.04 }); },
      yelp: () => { tone(700, 0, 0.22, { to: 1500, slide: 0.12, type: 'triangle', vol: 0.18 }); tone(1400, 0.12, 0.2, { to: 900, type: 'triangle', vol: 0.1 }); },
      honk: () => { [0, 0.2].forEach(t => { tone(420, t, 0.16, { to: 360, type: 'sawtooth', vol: 0.14 }); tone(840, t, 0.16, { to: 720, type: 'square', vol: 0.05 }); noise(t, 0.12, { f: 1100, q: 4, vol: 0.12 }); }); },
      // Ma Sói votes: a villager scratches a name out (two strokes); a wolf claws it (three fast slashes)
      scratch: () => { [0, 0.17].forEach((t, i) => noise(t, 0.13, { f: 2700 + i * 300, fTo: 900, q: 0.9, vol: 0.55, attack: 0.01 })); },
      claw: () => { [0, 0.055, 0.11].forEach((t, i) => { noise(t, 0.12, { f: 3900 - i * 400, fTo: 650, q: 1.2, vol: 0.7, attack: 0.004 }); tone(250 - i * 30, t, 0.1, { to: 85, type: 'sawtooth', vol: 0.12 }); }); },
      boing: () => { tone(180, 0, 0.5, { to: 520, slide: 0.08, type: 'triangle', vol: 0.18 }); tone(520, 0.08, 0.4, { to: 260, type: 'triangle', vol: 0.1 }); },
      // Tranh Kể: the carps jump in the river, the winner's dragon roars
      splash: () => { noise(0, 0.35, { f: 1400, fTo: 500, q: 0.8, vol: 0.45, attack: 0.01 }); for (let i = 0; i < 6; i++) tone(900 + Math.random() * 900, 0.08 + i * 0.04, 0.05, { to: 400, type: 'sine', vol: 0.06 }); },
      roar: () => { tone(70, 0, 1.4, { to: 50, type: 'sawtooth', vol: 0.25, attack: 0.08, detune: 25 }); tone(140, 0.05, 1.2, { to: 95, type: 'square', vol: 0.07 }); noise(0, 1.4, { f: 500, fTo: 220, q: 2, vol: 0.4, attack: 0.1 }); [523, 659, 784].forEach((f, i) => tone(f, 1.1 + i * 0.1, 0.6, { type: 'triangle', vol: 0.1 })); },
      // Bầu Cua: three dice rattling under the porcelain bowl, the bowl lifting, coins, a string of firecrackers
      rattle: () => { for (let i = 0; i < 14; i++) { const t = i * 0.075 + Math.random() * 0.03; noise(t, 0.035, { f: 2200 + Math.random() * 1600, q: 4, vol: 0.4 }); tone(1300 + Math.random() * 900, t, 0.05, { type: 'triangle', vol: 0.07 }); if (i % 3 === 0) tone(180, t, 0.08, { to: 90, vol: 0.25 }); } },
      lift: () => { bell(1568, 0, 0.12); bell(2349, 0.04, 0.06); noise(0, 0.3, { f: 600, fTo: 2600, q: 1.4, vol: 0.25, attack: 0.05 }); },
      coin: () => { tone(2637, 0, 0.25, { type: 'triangle', vol: 0.1 }); tone(3951, 0.01, 0.18, { vol: 0.05 }); noise(0, 0.03, { f: 5000, q: 4, vol: 0.3 }); },
      crackers: () => { for (let i = 0; i < 26; i++) { const t = i * 0.06 + Math.random() * 0.05; noise(t, 0.05, { f: 900 + Math.random() * 2500, q: 0.8, vol: 0.55 + Math.random() * 0.3 }); tone(120 + Math.random() * 60, t, 0.06, { to: 50, vol: 0.3 }); } crackle(0.1, 20, 1.6); },
    };
    // a tense underscore for a cutscene: drone + heartbeat + a creeping minor ostinato, swelling, then fading out.
    // Goes straight to the speakers (not the shared sfx master, whose level each sfx call resets). Returns stop().
    function score(sec, v) {
      if (!on) return () => {};
      try {
        const c = ac(); if (!c) return () => {};
        const out = c.createGain(), lp = c.createBiquadFilter(), t0 = c.currentTime, end = Math.max(3, sec || 16), V = v == null ? 1 : v;
        lp.type = 'lowpass'; lp.frequency.setValueAtTime(500, t0); lp.frequency.exponentialRampToValueAtTime(3500, t0 + end * 0.8);
        out.gain.setValueAtTime(0.0001, t0); out.gain.exponentialRampToValueAtTime(0.55 * V, t0 + 1.2);
        out.gain.setValueAtTime(0.55 * V, t0 + end - 1.2); out.gain.exponentialRampToValueAtTime(0.0001, t0 + end);
        lp.connect(out); out.connect(c.destination);
        const o = x => Object.assign({ dest: lp }, x), beat = 60 / 128, q = beat / 2;
        tone(55, 0, end, o({ type: 'sawtooth', vol: 0.1, attack: 1.5 })); tone(55.4, 0, end, o({ type: 'sawtooth', vol: 0.08, attack: 1.5 })); tone(82.4, end * 0.5, end * 0.5, o({ type: 'sawtooth', vol: 0.05, attack: 2 }));
        const riff = [110, 110, 131, 110, 156, 110, 165, 131], lift = [1, 1, 1.0595, 1.0595, 1.1225, 1.1892];
        for (let i = 0, t = 0; t < end - 0.4; i++, t = i * q) {
          const bar = Math.floor(i / 16), f = riff[i % 8] * lift[Math.min(bar, lift.length - 1)];
          tone(f, t, 0.16, o({ type: 'triangle', vol: 0.12 })); tone(f * 2, t, 0.08, o({ type: 'square', vol: 0.02 }));
          if (i % 2 === 0) { tone(62, t, 0.16, o({ to: 38, vol: 0.5 })); if (i % 4 === 0) tone(58, t + 0.16, 0.14, o({ to: 36, vol: 0.32 })); }
          if (i % 16 === 8 && t > 2) noise(t, 0.4, o({ f: 6000, fTo: 1500, q: 1, vol: 0.06, attack: 0.3 }));
        }
        let stopped = false;
        return () => { if (stopped) return; stopped = true; const n = c.currentTime; out.gain.cancelScheduledValues(n); out.gain.setValueAtTime(Math.max(0.0001, out.gain.value), n); out.gain.exponentialRampToValueAtTime(0.0001, n + 0.6); setTimeout(() => out.disconnect(), 800); };
      } catch (e) { return () => {}; }
    }
    function play(name, v) {
      if (!on || held || !LIB[name]) return;
      try { if (!ac()) return; const old = vol; vol = v || 1; master.gain.value = 0.9 * vol; LIB[name](); vol = old; } catch (e) { /* no audio */ }
    }
    function toggle() { on = !on; store('phao-sound', on); if (on) { ac(); LIB.blip(); } return on; }
    // any tap unlocks audio (browsers require a gesture)
    ['pointerdown', 'keydown'].forEach(evn => document.addEventListener(evn, () => { if (on) ac(); }, { passive: true }));
    function unlock() { if (ac()) setTimeout(() => LIB.yourturn(), 150); }
    // recorded clips (voice lines): fetched once, decoded, played through the same unlocked context as the synth sounds
    const clips = {};
    function clip(url, v) {
      if (!on || held) return;
      try {
        const c = ac(); if (!c) return;
        const go = buf => { const src = c.createBufferSource(), g = c.createGain(); src.buffer = buf; g.gain.value = v == null ? 1 : v; src.connect(g); g.connect(c.destination); src.start(); };
        if (clips[url] instanceof AudioBuffer) return go(clips[url]);
        if (!clips[url]) clips[url] = fetch(url).then(r => r.arrayBuffer()).then(b => new Promise((res, rej) => c.decodeAudioData(b, res, rej))).then(buf => (clips[url] = buf)).catch(() => { delete clips[url]; });
        clips[url].then && clips[url].then(buf => buf && go(buf));
      } catch (e) { /* no audio */ }
    }
    const preload = url => { try { const c = ac(); if (!c || clips[url]) return; clips[url] = fetch(url).then(r => r.arrayBuffer()).then(b => new Promise((res, rej) => c.decodeAudioData(b, res, rej))).then(buf => (clips[url] = buf)).catch(() => { delete clips[url]; }); } catch (e) { /* none */ } };
    // dictation: iOS shares one audio session between the speaker and the mic, and speech recognition stops working
    // after the first time if the page plays sound around it. hush(true) silences and suspends the context until hush(false).
    function hush(h) { held = !!h; try { if (ctx) { if (held) ctx.suspend(); else if (on) ctx.resume(); } } catch (e) { /* */ } }
    return { play, score, toggle, unlock, clip, preload, hush, isOn: () => on, unlocked };
  })();
  const sfx = Sound.play;
  const clip = Sound.clip, preloadClip = Sound.preload, score = Sound.score;

  /* ---------------- shared bits ---------------- */
  function rulesHTML() {
    return '<ol class="rules">' +
      '<li>On your turn, play as many cards as you like, or none.</li>' +
      '<li>End your turn by <b>drawing</b> a card from the deck.</li>' +
      '<li>Draw a <b>Pháo</b> 🧨 without a <b>Xô Nước</b> → you explode and you’re out.</li>' +
      '<li>Anyone can shout <b>Đéo!</b> to block an action within a few seconds.</li>' +
      '<li>Combos: a <b>pair</b> steals a card, <b>three</b> names one, <b>5 different</b> take one from the discard pile.</li>' +
      '<li>Last player standing wins! ' + icon('trophy') + '</li></ol>';
  }
  // The rules in six tiles: a picture and a few words each (landing page and phone lobby).
  function rulesTilesHTML() {
    const t = (img, txt) => '<li>' + img + '<span>' + txt + '</span></li>';
    return '<ol class="rule-tiles">' +
      t(sym('snatch'), 'Play cards, then <b>draw</b> to end your turn') +
      t(sym('firecracker'), 'Draw a <b>Pháo</b> and you’re out') +
      t(sym('bucket'), '<b>Xô Nước</b> saves you') +
      t(sym('stop'), '<b>Đéo!</b> blocks anything') +
      t(sym('handshake'), '<b>Pairs</b> steal a card') +
      t(icon('trophy'), 'Last one standing <b>wins</b>') + '</ol>';
  }
  function guideHTML(list) {
    return '<div class="guide">' + (list || C.ORDER).map(t => C.card(t)).join('') + '</div>';
  }
  // Seating order: turns go round the table in this order (top → bottom → back to top).
  function seatsHTML(v, act, bare) { // bare: inside the phone's Đổi chỗ ngồi popup, which has its own title
    const seats = v.seats || [];
    // no turns round the table: Mật Mã plays in teams, Bầu Cua bets all at once, so where you sit does not matter
    if (seats.length < 2 || v.gameId === 'matma' || v.gameId === 'baucua') return '';
    // bare (the phone popup, opened from "Đổi chỗ ngồi"): a round table; drag a face to another chair and the others move round
    if (bare) {
      const key = ringKey(v), loc = ringLocal && ringLocal.key === key ? ringLocal : null;
      return '<div class="seats-box bare">' + ringHTML(loc ? loc.order : ringFront(seats, v.me), loc ? loc.ccw : ringCcw(v), v.me, act) + '</div>';
    }
    return '<div class="seats-box' + (bare ? ' bare' : '') + '">' + (bare ? '' : '<h3>🪑 Seating order</h3>') +
      '<p class="hint">' + (bare ? 'Xếp theo chỗ ngồi thật. ' + (v.gameId === 'giangho' ? 'Minh Chủ đi trước.' : 'Ai đi trước: ngẫu nhiên.') : 'Match how you sit. ' + (v.gameId === 'giangho' ? 'The Minh Chủ starts.' : 'Who starts is random.')) + '</p>' +
      '<ol class="seat-list">' + seats.map((n, i) =>
        '<li>' + av(n, 'sm') + '<b>' + esc(n) + '</b>' +
        '<button class="mini-btn" ' + act + '="seat" data-arg="' + n + '|-1"' + (i ? '' : ' disabled') + ' title="Move up">▲</button>' +
        '<button class="mini-btn" ' + act + '="seat" data-arg="' + n + '|1"' + (i < seats.length - 1 ? '' : ' disabled') + ' title="Move down">▼</button></li>').join('') +
      '</ol><button class="btn ghost sm" ' + act + '="seats-shuffle">🔀 ' + (bare ? 'Xếp ngẫu nhiên' : 'Random seats') + '</button></div>';
  }
  /* The round table. You sit at the bottom and the others go round in turn order, the way each game draws its own table:
     counter-clockwise (the next player on your right, Vietnamese tables and every card game here), Ma Sói clockwise.
     A tap on the felt flips the way turns go (seatRev); everyone keeps their chair, the arrows turn. The order is worked
     on with you in front (turns are a circle, so a rotation is the same table) and goes to the server whole.
     The faces are in a fixed DOM order (by name): a new order only changes each chair's angle, so everyone glides round. */
  let ringLocal = null; // what this phone just did, shown until the server answers (keyed by the view it was done on)
  let ringFrame = null; // the table as drawn: { order (you first), ccw, n }
  const ringCcw = v => (v.gameId !== 'masoi') !== !!v.seatRev;
  const ringKey = v => (v.game || 0) + '|' + (v.seats || []).join() + '|' + !!v.seatRev;
  const ringFront = (seats, me) => { const m = seats.indexOf(me); return m > 0 ? seats.slice(m).concat(seats.slice(0, m)) : seats.slice(); };
  // degrees clockwise from the top, chair 0 (you) at the bottom; kept in (-180, 180] so a face never spins round the table
  // when its angle wraps (the wrap is at your own chair, which faces rarely cross)
  const ringAngle = (i, f) => { const a = ((180 + (f.ccw ? -1 : 1) * 360 * i / f.n) % 360 + 540) % 360 - 180; return a === -180 ? 180 : a; };
  const RING_ARROWS = '<svg viewBox="0 0 100 100" class="ring-arrow" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round">' +
    '<path d="M19.4 24.3 A40 40 0 0 1 75.7 19.4"/><path d="M80.6 75.7 A40 40 0 0 1 24.3 80.6"/></g>' +
    '<path d="M82.6 25.2 L78.7 12.7 L69.7 23.5 Z M17.4 74.8 L21.3 87.3 L30.3 76.5 Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
  function ringHTML(order, ccw, me, act) {
    const n = order.length, f = ringFrame = { order, ccw: !!ccw, n };
    const byName = order.slice().sort((a, b) => a.localeCompare(b));
    return '<div class="seat-ring' + (ccw ? ' ccw' : '') + '" style="--n:' + n + ';--k:' + Math.min(1, 9 / Math.max(n, 1)).toFixed(3) + '">' +
      '<button type="button" class="ring-table" data-ringflip aria-label="Đổi chiều">' + RING_ARROWS + '<span class="ring-dir">Đổi chiều</span></button>' +
      '<i class="ring-ghost" hidden></i>' +
      byName.map(nm => '<div class="ring-seat' + (nm === me ? ' me' : '') + '" data-ring="' + esc(nm) + '" style="--a:' + ringAngle(order.indexOf(nm), f) + 'deg">' + av(nm, 'lg') + '<b>' + esc(nm) + '</b></div>').join('') +
      '<button type="button" class="ring-shuf" ' + (act || 'data-act') + '="seats-shuffle" aria-label="Xếp ngẫu nhiên" title="Xếp ngẫu nhiên">🔀</button></div>';
  }
  // Classic is always in; each pack is an opt-in extra.
  function packsHTML(v, act) {
    const p = v.packs || { mega: v.expansion };
    const b = (k, label) => '<button class="seg' + (p[k] ? ' on' : '') + '" ' + act + '="pack" data-arg="' + k + '|' + (p[k] ? 0 : 1) + '">' + (p[k] ? '✓ ' : '+ ') + label + '</button>';
    return '<div class="exp-pick"><span>Cards: <b>Classic</b></span>' + b('mega', 'Gói Pháo Cụ 🎆') + b('bua', 'Gói Bùa Chú 🧿') + '</div>';
  }
  function ghostRulesHTML() {
    return '<div class="ghost-rules"><h4>👻 Out? You become a ghost</h4><p>Powers, <b>once each</b>. Use them wisely:</p><ul>' +
      '<li>🔮 <b>Mở Quẻ</b>: peek at the top card (only you see it)</li>' +
      '<li>🧨 <b>Gài Pháo</b>: move a Pháo to the top of the deck (first ghost only)</li>' +
      '<li>🔀 <b>Xào Bài</b>: shuffle the deck</li>' +
      '<li>🧧 <b>Lì Xì từ cõi âm</b>: give a living player a food card from the discard pile</li></ul>' +
      '<p class="hint">The first three are secret. The Lì Xì is public.</p></div>';
  }
  // Every card, grouped by pack, so newcomers can learn while they wait.
  function libraryHTML(packs, open) {
    packs = packs || {};
    const sec = (title, sub, list, on) => '<details class="lib-sec' + (on ? ' on' : '') + '"' + (open && on ? ' open' : '') + '><summary><b>' + title + '</b>' +
      '<span class="lib-tag">' + (on ? '✅ in this game' : 'not in this game') + '</span><small>' + sub + '</small></summary>' + guideHTML(list) + '</details>';
    return '<div class="library"><h3>📚 Learn the cards</h3>' +
      sec('Classic', 'The base game, always in', C.BASE_ORDER, true) +
      sec('Gói Pháo Cụ 🎆', 'The great-grandpa firecracker, U-turns and wild fish sauce', C.EXP_ORDER, !!packs.mega) +
      sec('Gói Bùa Chú 🧿', 'Charms, blindfolds, snitches, and an extra Pháo', C.BUA_ORDER, !!packs.bua) +
      '<details class="lib-sec on"><summary><b>👻 Ghost powers</b><span class="lib-tag">✅ always</span><small>What you can do once you’re out</small></summary>' + ghostRulesHTML() + '</details></div>';
  }
  const packList = p => (p && p.mega ? C.EXP_ORDER : []).concat(p && p.bua ? C.BUA_ORDER : []);

  function danger(v) {
    if (!v.deckCount) return 0;
    if (v.megaPos === 0) return 100;
    return Math.round(100 * (v.lethal != null ? v.lethal : v.bombs) / v.deckCount);
  }
  const ordinal = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
  // The deck as a stack (top card last). A face-up Pháo Cụ shows at its real place, sticking out so everyone sees it;
  // one deeper than the drawn cards sits at the bottom of the stack.
  function deckCards(v) {
    const n = Math.min(v.deckCount, 10), at = v.megaPos >= 0 ? Math.max(0, n - 1 - v.megaPos) : -1;
    return Array.from({ length: n }, (_, i) => i === at ? C.card('mega', { cls: 'deck few-card mega-up' + (v.megaPos === 0 ? ' on-top' : ''), style: '--i:' + i, noDesc: true }) : C.back('deck few-card" style="--i:' + i)).join('');
  }
  function megaWhere(v) {
    if (v.megaPos == null || v.megaPos < 0) return '';
    if (v.megaPos === 0) return 'ON TOP: the next draw!';
    if (v.megaPos === v.deckCount - 1) return 'at the bottom';
    return ordinal(v.megaPos + 1) + ' from the top';
  }
  function deckLine(v) {
    return '🂠 <b>' + v.deckCount + '</b> in deck · 🧨 <b>' + v.bombs + '</b> Pháo' + (v.megaIn ? ' + 🎆 Mega' : '') + ' · <b>' + danger(v) + '%</b> boom risk';
  }
  function describePending(pd, me) {
    // on a phone that is the target, the banner leads with "Mít → BẠN" so nobody has to read the sentence to know
    if (me && (pd.target || pd.hits) === me) {
      const what = pd.kind === 'attack' ? 'Tấn Công → bạn đi 2 lượt'
        : pd.kind === 'pair' ? 'A pair of ' + L[pd.card] + ' → picks a card <b>face-down</b> from you'
        : pd.kind === 'triple' ? '3× ' + L[pd.card] + ' → asks you for ' + (pd.named ? L[pd.named] : 'a secret card 🤐')
        : pd.kind === 'favor' ? 'Lì Xì → you <b>choose</b> a card to give'
        : pd.kind === 'targeted' ? 'Úp Sọt → you take 2 turns'
        : pd.kind === 'mark' ? 'Chỉ Điểm → one of your cards gets shown to everyone'
        : pd.kind === 'blind' ? 'Bịt Mắt → you play blindfolded next turn 🙈' : L[pd.card];
      return '<div class="pd-aim">' + av(pd.by, 'sm') + '<b>' + esc(pd.by) + '</b><i class="pd-ar">→</i><b class="pd-you">BẠN</b></div><div class="pd-what">' + what + '</div>';
    }
    if (pd.kind === 'five') return '<b>' + esc(pd.by) + '</b> plays 5 different cards → takes one from the discard pile';
    if (pd.kind === 'pair') return '<b>' + esc(pd.by) + '</b> plays a pair of ' + L[pd.card] + ' → picks a card <b>face-down</b> from <b>' + esc(pd.target) + '</b>';
    if (pd.kind === 'triple') return '<b>' + esc(pd.by) + '</b> plays 3× ' + L[pd.card] + ' → asks <b>' + esc(pd.target) + '</b> for ' + (pd.named ? L[pd.named] : 'a secret card 🤐');
    if (pd.kind === 'favor') return '<b>' + esc(pd.by) + '</b> plays Lì Xì → <b>' + esc(pd.target) + '</b> <b>chooses</b> a card to give';
    if (pd.kind === 'targeted') return '<b>' + esc(pd.by) + '</b> plays Úp Sọt → <b>' + esc(pd.target) + '</b> takes 2 turns';
    if (pd.kind === 'mark') return '<b>' + esc(pd.by) + '</b> plays Chỉ Điểm → one of <b>' + esc(pd.target) + '</b>’s cards gets shown to everyone';
    if (pd.kind === 'blind') return '<b>' + esc(pd.by) + '</b> plays Bịt Mắt → <b>' + esc(pd.target) + '</b> plays blindfolded next turn 🙈';
    if (pd.kind === 'attack' && pd.hits) return '<b>' + esc(pd.by) + '</b> plays Tấn Công → <b>' + esc(pd.hits) + '</b> takes 2 turns';
    return '<b>' + esc(pd.by) + '</b> plays ' + L[pd.card];
  }
  // Instant cards are already working; Đéo! undoes them.
  function instantLine(pd) {
    if (!pd.instant) return '';
    return pd.nopes % 2 ? '<div class="instant undone">Đéo! to bring it back</div>' : '<div class="instant">Đéo! to undo</div>';
  }
  // A row of face-down cards (or the owner's own faces), with the one being reached for pulled up.
  function pickFan(n, lifted, opts) {
    opts = opts || {};
    let h = '<div class="pick-fan' + (opts.big ? ' big' : '') + '">';
    for (let i = 0; i < n; i++) {
      const face = opts.cards ? C.card(opts.cards[i].t, { noDesc: true, cls: 'pf-face' }) : C.back();
      h += '<div class="pf' + (lifted === i ? ' up' : '') + '" style="--i:' + i + ';--n:' + n + '"' + (opts.click ? ' data-act="pk" data-i="' + i + '"' : '') + '>' + face + '</div>';
    }
    return h + '</div>';
  }
  function describePrompt(pr) {
    if (pr.kind === 'favor') return '🧧 <b>' + esc(pr.from) + '</b> is <b>choosing</b> a card to give <b>' + esc(pr.to) + '</b>…';
    if (pr.kind === 'arrange') return '🫳 <b>' + esc(pr.from) + '</b> is arranging their hand face-down… then <b>' + esc(pr.to) + '</b> picks one';
    if (pr.kind === 'pick') return '🫳 <b>' + esc(pr.to) + '</b> is picking a card from <b>' + esc(pr.from) + '</b>’s hand';
    if (pr.kind === 'mega') return '🎆 <b>' + esc(pr.player) + '</b> is putting the Pháo Cụ back FACE-UP…';
    if (pr.kind === 'alter') return '🔮 <b>' + esc(pr.player) + '</b> is changing the future' + (pr.n > 3 ? ' (top ' + pr.n + ')' : '') + '…';
    if (pr.kind === 'dig') return '♻️ <b>' + esc(pr.player) + '</b> is taking a card from the discard pile…';
    if (pr.kind === 'garbage') return '🗑️ Gom Rác! Everyone throws a card into the deck… waiting for <b>' + (pr.waiting || []).map(esc).join(', ') + '</b>';
    return '🤫 <b>' + esc(pr.player) + '</b> is hiding the Pháo back in the deck…';
  }
  // New trophies from this game (worked out by the club server after the last explosion).
  function awardsHTML(v, only) {
    const a = v.awards || {};
    const names = Object.keys(a).filter(n => !only || n === only);
    if (!names.length) return '';
    return '<div class="awards">' + names.map(n => '<div class="aw">' + icon('medal') + ' <b>' + esc(n) + '</b> unlocked ' + a[n].map(esc).join(' · ') + '</div>').join('') + '</div>';
  }
  /* Timers: a draining bar with a seconds count, or a draining outline around a button. One ticker keeps the numbers fresh. */
  const secs = end => '<b class="secs" data-end="' + end + '">' + Math.max(0, Math.ceil((end - Date.now()) / 1000)) + 's</b>';
  /* The draining bar / ring is one CSS animation started "elapsed ago" (a negative delay). morph() keeps elements between
     renders, and re-setting the delay on a running animation counts the elapsed time twice (the bar emptied at half
     time). So the element is keyed by its clock (data-key: a new clock is a new element, started right) and kept as it
     is while the clock is the same (data-keep: later renders don't touch it). */
  const clockKey = (end, total) => Math.round(end / 1000) + ':' + total;
  function tbar(end, total, label) {
    const left = Math.max(0, Math.min(total, end - Date.now())), k = clockKey(end, total);
    return '<div class="tbar">' + (label ? '<span>' + label + '</span>' : '') + '<div class="bar"><i data-key="' + k + '" data-keep="' + k + '" style="animation-duration:' + total + 'ms;animation-delay:-' + (total - left) + 'ms"></i></div>' + secs(end) + '</div>';
  }
  function ring(end, total) {
    const left = Math.max(0, Math.min(total, end - Date.now())), k = clockKey(end, total);
    return '<i class="tring" aria-hidden="true" data-key="' + k + '" data-keep="' + k + '" style="animation-duration:' + total + 'ms;animation-delay:-' + (total - left) + 'ms"></i><b class="secs ring-secs" data-end="' + end + '">' + Math.max(0, Math.ceil((end - Date.now()) / 1000)) + 's</b>';
  }
  setInterval(() => document.querySelectorAll('[data-end]').forEach(el => {
    const n = Math.max(0, Math.ceil((+el.dataset.end - Date.now()) / 1000));
    el.textContent = n + 's'; el.classList.toggle('urgent', n <= 5);
    const t = el.closest('.timed'); if (t) t.classList.toggle('urgent', n <= 5);
  }), 250);

  /* The games of Bubble Arena (Đấu Trường Bọt Game). Each room runs one; the lobby can switch. */
  const GAMES = {
    phao: { name: 'Pháo Nổ', icon: '🧨', players: '2–8', desc: 'Don’t draw the firecracker. Vietnamese Exploding-style party cards: Đéo! anything, steal, dodge, haunt as a ghost.', modes: 'phones · or big screen + phones' },
    poker: { name: 'Poker', icon: '<img class="gico" src="art/poker/ace-s.webp?v=1" alt="">', players: '2–8', desc: 'No-limit Texas Hold’em with Vietnamese table talk — Theo, Tố, Tất tay. Last one with chips wins.', modes: 'phones · or big screen + phones' },
    tala: { name: 'Tá Lả · Phỏm', icon: '<img class="gico" src="art/poker/ace-h.webp?v=1" alt="">', players: '2–4', desc: 'Ăn, bốc, đánh, hạ phỏm, gửi bài. Ít điểm nhất về nhất, ù là thắng ngay.', modes: 'điện thoại · hoặc màn hình lớn + điện thoại' },
    sam: { name: 'Sâm Lốc', icon: '<img class="gico" src="art/poker/ace-c.webp?v=1" alt="">', players: '2–5', desc: 'Đánh hết 10 lá trước: rác, đôi, sám, sảnh; tứ quý chặt heo. Dám thì báo Sâm.', modes: 'điện thoại · hoặc màn hình lớn + điện thoại' },
    tienlen: { name: 'Tiến Lên', icon: '<img class="gico" src="art/poker/ace-d.webp?v=1" alt="">', players: '2–4', desc: '13 lá, đánh hết trước là thắng: đôi, sám, sảnh, đôi thông; tứ quý chặt heo. Đừng để cóng.', modes: 'điện thoại · hoặc màn hình lớn + điện thoại' },
    uno: { name: 'Unô', icon: '<span class="gico un-gico" aria-hidden="true"><i></i><i></i><i></i></span>', players: '2–5', desc: 'Match the colour or the number, hit them with +2 and +4, and shout Unô! on your last card before someone catches you.', modes: 'phones · or big screen + phones' },
    tranhke: { name: 'Tranh Kể', icon: '<span class="gico" aria-hidden="true">🎨</span>', players: '3–8', desc: 'Bà kể chọn một bức tranh và nói một câu gợi ý. Mọi người góp tranh hợp câu đó, rồi đoán tranh nào của Bà kể. Rõ quá hay khó quá đều mất điểm.', modes: 'điện thoại · hoặc màn hình lớn + điện thoại' },
    masoi: { name: 'Ma Sói', icon: '<span class="gico" aria-hidden="true">🐺</span>', players: '5–19', desc: 'One narrator, a village of secret roles. The phones deal the roles, read the narrator the script and keep the books; the big screen shows the village and a comic strip every morning.', modes: 'big screen + phones · one narrator' },
    baucua: { name: 'Bầu Cua Tôm Cá', short: 'Bầu Cua', icon: '<img class="gico" src="art/baucua/cua.webp?v=1" alt="">', players: '2–12', desc: 'Trò lắc bát ngày Tết: đặt xu vào Nai, Bầu, Gà, Cá, Cua, Tôm, lắc bát, mở ra ba con xúc xắc. Trúng con nào ăn con đó.', modes: 'điện thoại · hoặc màn hình lớn + điện thoại' },
    spy: { name: 'Ai Là Gián Điệp', short: 'Gián Điệp', icon: '<span class="gico" aria-hidden="true">🕵️</span>', players: '4–12', desc: 'Ai cũng nhận một từ, riêng gián điệp nhận từ hơi khác. Lần lượt tả từ của mình, rồi bỏ phiếu tìm ra gián điệp trước khi nó trà trộn được.', modes: 'điện thoại · hoặc màn hình lớn + điện thoại' },
    matma: { name: 'Mật Mã', icon: '<span class="gico" aria-hidden="true">🗝️</span>', players: '4–12', desc: 'Hai đội Đỏ và Xanh, mỗi đội một Trùm. Trùm nói một từ gợi ý và một con số; đồng đội đoán từ trên bàn 5×5, tránh gặp sát thủ.', modes: 'màn hình lớn + điện thoại' },
    giangho: { name: 'Giang Hồ', icon: '<span class="gico" aria-hidden="true">⚔️</span>', players: '4–7', desc: 'Võ lâm loạn chiến, vai bí mật: Minh Chủ và Hộ Pháp giữ đại hội, Phản Đồ muốn hạ Minh Chủ, Ma Đầu muốn đứng cuối cùng. Chém, đỡ, ám khí; tầm đánh tính theo chỗ ngồi.', modes: 'điện thoại · hoặc màn hình lớn + điện thoại' },
    noigian: { name: 'Nội Gián', icon: '<span class="gico" aria-hidden="true">🏮</span>', players: '5–10', desc: 'Nghĩa quân chọn người đi phi vụ, nhưng trong hàng ngũ có nội gián của quan phủ. Cả bàn duyệt đội, người đi bí mật bỏ Thành hay Phá. Ba phi vụ định thắng thua.', modes: 'điện thoại · hoặc màn hình lớn + điện thoại' },
    khanhoang: { name: 'Khẩn Hoang', icon: '<span class="gico" aria-hidden="true">🌾</span>', players: '3–4', desc: 'Mở đất miền Tây: tung xúc xắc thu Lúa, Gỗ, Đất, Trâu, Đá; đào kênh, lập làng, lên thị trấn, đổi chác với nhau. Ai đủ 10 điểm trước thắng.', modes: 'điện thoại · hoặc màn hình lớn + điện thoại' },
    xuyenviet: { name: 'Xuyên Việt', icon: '<span class="gico" aria-hidden="true">🚂</span>', players: '2–5', desc: 'Nối đường sắt khắp Việt Nam: gom toa cùng màu, chiếm chặng giữa các thành phố, hoàn thành vé Hà Nội – Sài Gòn, Đà Lạt – Huế… trước khi hết toa.', modes: 'điện thoại · hoặc màn hình lớn + điện thoại' },
    lathinh: { name: 'Lật Hình', short: 'Lật Hình', icon: '<span class="gico" aria-hidden="true">🎴</span>', players: '1–10', desc: 'Lật hai lá, trùng hình thì giữ. Bàn lớn trên màn hình, nhớ chỗ từng lá; ai giữ nhiều cặp nhất thắng.', modes: 'điện thoại · hoặc màn hình lớn + điện thoại' },
    bayla: { name: 'Bảy Lá', short: 'Bảy Lá', icon: '<span class="gico" aria-hidden="true">🃏</span>', players: '2–12', desc: 'Lật thêm hay dừng? Trùng số là cháy cả lượt; đủ bảy số khác nhau là thưởng lớn. Ai tới 200 điểm trước thắng.', modes: 'điện thoại · hoặc màn hình lớn + điện thoại' },
    thoikhoi: { name: 'Thôi Khỏi', short: 'Thôi Khỏi', icon: '<span class="gico" aria-hidden="true">🪙</span>', players: '3–7', desc: 'Một lá số lật lên: Lấy cả đống xu trên đó, hay trả một xu để Thôi khỏi? Dây số liền nhau chỉ tính lá nhỏ nhất. Ít điểm nhất thắng.', modes: 'điện thoại · hoặc màn hình lớn + điện thoại' },
    daovang: { name: 'Đào Vàng', short: 'Đào Vàng', icon: '<span class="gico" aria-hidden="true">💎</span>', players: '3–8', desc: 'Cả nhóm vào hang chia ngọc. Mỗi lượt, ai cũng chọn cùng lúc: ở lại đào tiếp hay ôm ngọc về? Gặp hiểm họa thứ hai là mất hết.', modes: 'điện thoại · hoặc màn hình lớn + điện thoại' },
    chemgio: { name: 'Chém Gió', short: 'Chém Gió', icon: '<span class="gico" aria-hidden="true">🎤</span>', players: '3–10', desc: 'Mỗi người nhận hai câu hỏi, gõ câu trả lời bá đạo nhất. Hai câu đối đầu, cả nhóm bỏ phiếu. Ai làm cả phòng cười nhiều nhất thắng.', modes: 'điện thoại · hoặc màn hình lớn + điện thoại' },
    bangmau: { name: 'Bảng Màu', short: 'Bảng Màu', icon: '<span class="gico" aria-hidden="true">🎨</span>', players: '3–10', desc: 'Một người thấy một ô màu bí mật và gợi ý bằng một chữ. Cả nhóm đặt quân lên bảng màu; ai đoán gần nhất thì được điểm.', modes: 'điện thoại · hoặc màn hình lớn + điện thoại' },
    nhanhmat: { name: 'Nhanh Mắt', short: 'Nhanh Mắt', icon: '<span class="gico" aria-hidden="true">👁️</span>', players: '2–8', desc: 'Hai lá bài luôn có đúng một hình giống nhau. Ai thấy trước, chạm trước, thắng lá đó. Nhanh mắt nhanh tay!', modes: 'điện thoại · hoặc màn hình lớn + điện thoại' },
    cangua: { name: 'Cờ Cá Ngựa', short: 'Cờ Cá Ngựa', icon: '<span class="gico" aria-hidden="true">🐴</span>', players: '2–4', desc: 'Gieo hai xúc xắc, ra quân bằng 1 hoặc 6, chạy hết vòng rồi leo chuồng 1–6. Đá ngựa đối thủ về chuồng! Ai đưa đủ ngựa lên chuồng trước thắng.', modes: 'điện thoại · hoặc màn hình lớn + điện thoại' },
    dongtam: { name: 'Đồng Tâm', short: 'Đồng Tâm', icon: '<span class="gico" aria-hidden="true">🤫</span>', players: '2–4', desc: 'Không ai được nói. Cả nhóm cùng đặt bài theo thứ tự từ nhỏ đến lớn, chỉ bằng cảm giác. Đồng lòng vượt hết các màn!', modes: 'điện thoại · hoặc màn hình lớn + điện thoại' },
    oanquan: { name: 'Ô Ăn Quan', short: 'Ô Ăn Quan', icon: '<span class="gico" aria-hidden="true">🪨</span>', players: '2', desc: 'Trò chơi dân gian: rải sỏi quanh bàn, ăn sỏi và ăn quan của đối thủ. Ai ăn được nhiều nhất thắng.', modes: 'điện thoại · hoặc màn hình lớn + điện thoại' },
    duatrau: { name: 'Đua Trâu', short: 'Đua Trâu', icon: '<span class="gico" aria-hidden="true">🐃</span>', players: '2–8', desc: 'Năm chú trâu đua nhau, cõng nhau chạy. Đặt cược con nào về nhất, con nào bét. Đoán đúng thì giàu!', modes: 'điện thoại · hoặc màn hình lớn + điện thoại' },
    chongoc: { name: 'Chợ Ngọc', short: 'Chợ Ngọc', icon: '<span class="gico" aria-hidden="true">💍</span>', players: '3–5', desc: 'Đấu giá ngọc quý, giấu kín ngọc và xu của mình. Mỗi viên bày lên chợ đẩy giá màu đó lên. Ai giàu nhất khi chợ tan thắng.', modes: 'điện thoại · hoặc màn hình lớn + điện thoại' },
    typhu: { name: 'Tỷ Phú', short: 'Tỷ Phú', icon: '<span class="gico" aria-hidden="true">🎩</span>', players: '2–6', desc: 'Gieo xúc xắc, đi vòng quanh Việt Nam, mua đất xây nhà, thu tiền thuê. Hết số vòng, ai giàu nhất là Tỷ Phú!', modes: 'điện thoại · hoặc màn hình lớn + điện thoại' },
    nhama: { name: 'Nhà Ma', short: 'Nhà Ma', icon: '<span class="gico" aria-hidden="true">🏚️</span>', players: '3–6', desc: 'Cả nhóm cùng mở từng phòng căn biệt thự hoang. Rồi ma ám: thường có một người phản bội, mỗi phe một nhiệm vụ. 50 truyện khác nhau.', modes: 'điện thoại · hoặc màn hình lớn + điện thoại' },
    tamquoc: { name: 'Tam Quốc', short: 'Tam Quốc', icon: '<span class="gico" aria-hidden="true">⚔️</span>', players: '4–8', desc: 'Chúa công, trung thần, phản tặc và nội gián. Mỗi người một tướng, một vai bí mật. Đánh, né, cứu: ai còn đứng cuối cùng?', modes: 'điện thoại · hoặc màn hình lớn + điện thoại' },
    cauchot: { name: 'Câu Chốt', short: 'Câu Chốt', icon: '<span class="gico" aria-hidden="true">🃏</span>', players: '3–10', desc: 'The judge flips a prompt with a blank; everyone plays their funniest answer card. The judge crowns the best, first to the target wins. Two decks: Family and After Midnight 🔞', modes: 'phones · or big screen + phones' },
    cuopqua: { name: 'Cướp Quà', short: 'Cướp Quà', icon: '<span class="gico" aria-hidden="true">🎁</span>', players: '3–16', desc: 'Mỗi người mang một món quà thật. Mở hộp bí ẩn hoặc cướp món của người khác. Không ai nhận lại quà của mình.', modes: 'phones · or big screen + phones' },
    nothan: { name: 'Nỏ Thần', short: 'Nỏ Thần', icon: '<span class="gico" aria-hidden="true">🐢</span>', players: '5–10', desc: 'Âu Lạc dựng thành Cổ Loa, nhưng gián điệp nhà Triệu đã trà trộn vào. Rùa Vàng biết hết mà phải giấu mình: Âu Lạc thắng rồi, Trọng Thủy vẫn còn một lần chỉ mặt Rùa Vàng để cướp nỏ thần!', modes: 'điện thoại · hoặc màn hình lớn + điện thoại' }
  };
  const SOON = [];
  /* English: the name people know each game by, then other names the search understands. */
  const GAMES_EN = {
    phao: ['Exploding Kittens', 'firecracker'],
    poker: ['Poker', 'texas holdem'],
    tala: ['Phom (Rummy)', 'gin rummy ta la'],
    sam: ['Sam Loc', 'big two'],
    tienlen: ['Thirteen', 'big two tien len'],
    uno: ['UNO', 'crazy eights'],
    tranhke: ['Dixit', ''],
    masoi: ['Werewolf', 'mafia'],
    baucua: ['Bau Cua', 'gourd crab fish crown and anchor hoo hey how'],
    spy: ['Undercover', 'who is the spy'],
    matma: ['Codenames', ''],
    giangho: ['BANG!', 'bang'],
    noigian: ['The Resistance', ''],
    khanhoang: ['Catan', 'settlers of catan'],
    xuyenviet: ['Ticket to Ride', ''],
    lathinh: ['Memory', 'concentration pairs'],
    bayla: ['Flip 7', ''],
    thoikhoi: ['No Thanks!', ''],
    daovang: ['Incan Gold', 'diamant'],
    chemgio: ['Quiplash', ''],
    bangmau: ['Hues and Cues', ''],
    nhanhmat: ['Dobble', 'spot it'],
    cangua: ['Ludo', ''],
    dongtam: ['The Mind', ''],
    oanquan: ['Mancala', 'o an quan'],
    duatrau: ['Camel Up', ''],
    chongoc: ['MegaGem', ''],
    typhu: ['Monopoly', ''],
    nhama: ['Betrayal at House on the Hill', ''],
    tamquoc: ['Sanguosha', 'legends of the three kingdoms'],
    cauchot: ['Cards Against Humanity', 'cah'],
    cuopqua: ['White Elephant', 'secret santa', 'yankee swap', 'doi qua', 'cuop qua', 'giang sinh', 'noel'],
    nothan: ['Avalon', 'the resistance avalon'],
  };
  if (I18.en) Object.keys(GAMES).forEach(k => { const e = GAMES_EN[k], g = GAMES[k]; if (!e) return; g.vi = g.name; g.name = e[0]; delete g.short; g.alias = e[1]; });
  const gameOf = v => (v && GAMES[v.gameId] ? v.gameId : 'phao');
  // the game modules with their own UI (Pháo's lives in this file); data-act prefixes route clicks to them
  const MODS = () => ({ poker: window.PokerUI, tala: window.TalaUI, sam: window.SamUI, tienlen: window.TienLenUI, uno: window.UnoUI, masoi: window.MaSoiUI, tranhke: window.TranhKeUI, baucua: window.BauCuaUI, spy: window.SpyUI, matma: window.MatMaUI, giangho: window.GiangHoUI, noigian: window.NoiGianUI, khanhoang: window.KhanHoangUI, xuyenviet: window.XuyenVietUI , lathinh: window.LatHinhUI , bayla: window.BayLaUI , thoikhoi: window.ThoiKhoiUI , daovang: window.DaoVangUI , chemgio: window.ChemGioUI , bangmau: window.BangMauUI , nhanhmat: window.NhanhMatUI , cangua: window.CaNguaUI , dongtam: window.DongTamUI , oanquan: window.OAnQuanUI , duatrau: window.DuaTrauUI , chongoc: window.ChoNgocUI , typhu: window.TyPhuUI , nhama: window.NhaMaUI , tamquoc: window.TamQuocUI , nothan: window.NoThanUI , cauchot: window.CauChotUI , cuopqua: window.CuopQuaUI });
  const modOf = v => MODS()[gameOf(v)] || null;
  const PREFIX = { pk: 'poker', tl: 'tala', sm: 'sam', tn: 'tienlen', un: 'uno', ms: 'masoi', tk: 'tranhke', bc: 'baucua', sp: 'spy', mm: 'matma', gh: 'giangho', ng: 'noigian', kh: 'khanhoang', xv: 'xuyenviet' , lh: 'lathinh' , bl: 'bayla' , tx: 'thoikhoi' , dv: 'daovang' , cg: 'chemgio' , bm: 'bangmau' , nm: 'nhanhmat' , cn: 'cangua' , dt: 'dongtam' , oq: 'oanquan' , dl: 'duatrau' , cq: 'chongoc' , tp: 'typhu' , nh: 'nhama' , tq: 'tamquoc' , nt: 'nothan' , cc: 'cauchot' , gq: 'cuopqua' };
  /* Top left of every room screen: the Bubble Arena mark, a link back to the landing. In the waiting room it says
     Bubble Arena; during a game, the game (phones: its short name, so the header stays one line). Mid-game the first tap
     only warns, the second leaves (a stray tap never drops you out of a hand). */
  const BUBS = '<span class="ar-bubs mini" aria-hidden="true"><i></i><i></i><i></i></span>';
  const brandHTML = (v, tv) => {
    const inGame = v && v.phase !== 'lobby' && v.gameId && GAMES[v.gameId], g = inGame ? GAMES[v.gameId] : null;
    return '<a class="brand-link" href="' + baseUrl() + '" data-home' + (v && v.phase === 'play' ? ' data-guard="1"' : '') + ' title="Bubble Arena: all games">' + BUBS +
      '<span class="brand-txt">' + (g ? (!tv && g.short || g.name) : 'Bubble Arena') + '</span></a>'; // one logo (the bubbles), never the game's icon too
  };
  let homeArmed = 0;
  document.addEventListener('click', e => {
    const h = e.target.closest && e.target.closest('[data-home]'); if (!h) return;
    if (h.dataset.guard && Date.now() - homeArmed > 3000) { e.preventDefault(); homeArmed = Date.now(); toast('Tap the logo again to leave the game'); }
  }, true);
  /* Picking a game (landing, the create dialog, the lobby): a short shelf (this device's recently played games, then the
     popular ones) plus "More games", which opens a search over the whole library. The shelf order only changes when a game
     is actually played, never while you tap around the lobby (nothing jumps); a game picked from More takes the last slot.
     In a room every game says whether it fits the people seated ("needs 4+", "max 8"). */
  const POPULAR = ['cuopqua', 'cauchot', 'phao', 'tienlen', 'masoi', 'baucua', 'spy', 'uno', 'tala', 'poker', 'matma', 'tranhke', 'sam', 'noigian', 'giangho', 'xuyenviet', 'khanhoang', 'lathinh', 'bayla', 'thoikhoi', 'daovang', 'chemgio', 'bangmau', 'nhanhmat', 'cangua', 'dongtam', 'oanquan', 'duatrau', 'chongoc', 'typhu', 'nhama', 'tamquoc', 'nothan'];
  const recentGames = () => (Array.isArray(load('ba-recent')) ? load('ba-recent') : []).filter(k => GAMES[k]);
  function markPlayed(k) { if (!GAMES[k]) return; store('ba-recent', [k].concat(recentGames().filter(x => x !== k)).slice(0, 6)); }
  // the room this device was last in, with its game: the landing offers it back ("Continue") for a few hours
  let lastNote = 0;
  function noteRoom(code, game, tv) { const o = load('ba-last') || {}; if (o.code === code && o.game === game && Date.now() - lastNote < 60000) return; lastNote = Date.now(); store('ba-last', { code, game: GAMES[game] ? game : (o.code === code ? o.game : null), tv: !!tv, t: Date.now() }); }
  const favGames = () => (Array.isArray(load('ba-fav')) ? load('ba-fav') : []).filter(k => GAMES[k]);
  const gRange = k => { const m = String(GAMES[k].players).match(/(\d+)\D+(\d+)/); return m ? [+m[1], +m[2]] : [1, 99]; };
  const foldTxt = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
  const gSearch = k => foldTxt(GAMES[k].name + ' ' + (GAMES[k].short || '') + ' ' + (GAMES[k].vi || '') + ' ' + (GAMES[k].alias || '') + ' ' + k);
  function shelfOf(n, cur) {
    const out = []; const add = k => { if (GAMES[k] && out.indexOf(k) < 0) out.push(k); };
    recentGames().forEach(add); POPULAR.forEach(add); Object.keys(GAMES).forEach(add);
    const top = out.slice(0, n);
    if (cur && top.indexOf(cur) < 0) top[n - 1] = cur;
    return top;
  }
  const byName = () => Object.keys(GAMES).sort((a, b) => foldTxt(GAMES[a].name).localeCompare(foldTxt(GAMES[b].name)));
  const fitOf = (k, n) => { if (!n) return ''; const r = gRange(k); return n < r[0] ? 'needs ' + r[0] + '+' : n > r[1] ? 'max ' + r[1] : ''; };
  const gp = { open: false, q: '', n: 0 };
  const N_CHIPS = [[0, 'Any'], [2, '2'], [4, '3–4'], [6, '5–8'], [9, '9+']];
  const nOk = (k, c) => { if (!c) return true; const r = gRange(k), lo = { 2: 2, 4: 3, 6: 5, 9: 9 }[c], hi = { 2: 2, 4: 4, 6: 8, 9: 99 }[c]; return r[0] <= hi && r[1] >= lo; };
  // the search box + count chips over a list of items; filtering happens in place (no re-render, the keyboard stays up)
  function searchBar(total) {
    return '<div class="gp-search"><input class="gp-q" data-gp-q type="search" autocomplete="off" placeholder="Search ' + total + ' games…" value="' + esc(gp.q) + '" aria-label="Search games">' +
      '<div class="gp-chips" role="group" aria-label="Players">' + N_CHIPS.map(c => '<button class="gp-chip' + (gp.n === c[0] ? ' on' : '') + '" data-gp-n="' + c[0] + '">' + (c[0] ? '👥 ' + c[1] : c[1]) + '</button>').join('') + '</div></div>';
  }
  const gpMatch = k => { const q = foldTxt(gp.q.trim()); return (!q || gSearch(k).indexOf(q) >= 0) && nOk(k, gp.n); };
  // a re-render (someone joins) must not drop the keyboard while you type a search
  function keepGpFocus() { const ae = document.activeElement; if (!ae || !ae.matches || !ae.matches('[data-gp-q]')) return; const sel = [ae.selectionStart, ae.selectionEnd]; setTimeout(() => { const el = document.querySelector('[data-gp-q]'); if (el && el !== document.activeElement) { el.focus(); try { el.setSelectionRange(sel[0], sel[1]); } catch (e) { /* */ } } }, 0); }
  function gpFilter(root) {
    (root || document).querySelectorAll('[data-gp-list]').forEach(list => {
      const q = foldTxt(gp.q.trim()); let shown = 0;
      list.querySelectorAll('[data-gk]').forEach(el => { const k = el.dataset.gk, ok = (!q || gSearch(k).indexOf(q) >= 0) && nOk(k, gp.n); el.hidden = !ok; if (ok) shown++; });
      const none = list.parentNode.querySelector('.gp-none'); if (none) none.hidden = shown > 0;
    });
  }
  document.addEventListener('input', e => { if (e.target && e.target.matches && e.target.matches('[data-gp-q]')) { gp.q = e.target.value; gpFilter(); } });
  document.addEventListener('click', e => {
    const c = e.target.closest && e.target.closest('[data-gp-n]');
    if (c) { gp.n = +c.dataset.gpN; document.querySelectorAll('[data-gp-n]').forEach(b => b.classList.toggle('on', +b.dataset.gpN === gp.n)); gpFilter(); return; }
    const m = e.target.closest && e.target.closest('[data-gp-more]');
    if (m) { gp.open = !gp.open; const box = m.closest('.gp-wrap'); if (box) box.classList.toggle('open', gp.open); m.textContent = gp.open ? '▴ Fewer games' : m.dataset.gpMore; if (gp.open) { gpFilter(); const q = box && box.querySelector('[data-gp-q]'); if (q && !isPhone) q.focus(); } }
  });
  // the game switcher in the lobby (any phone in the room, or the TV)
  function gamePickHTML(v, attr) {
    keepGpFocus();
    const cur = gameOf(v), n = (v.claims || []).length, tv = attr === 'data-admin', rec = recentGames();
    const tile = (k, inList) => { const fit = fitOf(k, n); return '<button class="gp-tile' + (k === cur ? ' on' : '') + (fit ? ' unfit' : '') + '" ' + attr + '="game" data-arg="' + k + '" data-gk="' + k + '"' + (k === cur ? ' aria-pressed="true"' : '') + (inList && !gpMatch(k) ? ' hidden' : '') + '>' +
      '<span class="gp-ico">' + GAMES[k].icon + '</span><b>' + GAMES[k].name + '</b>' + '<small>' + (fit ? '<em>' + fit + '</em>' : GAMES[k].players + ' players') + '</small>' + (rec.indexOf(k) >= 0 ? '<i class="gp-rec" title="Recently played">↺</i>' : '') + '</button>'; };
    const all = Object.keys(GAMES).length, label = '＋ More games · ' + all;
    return '<div class="gp-wrap' + (gp.open ? ' open' : '') + '"><div class="game-pick">' + shelfOf(tv ? 8 : 6, cur).map(k => tile(k, false)).join('') + '</div>' +
      '<button class="gp-more-btn" data-gp-more="' + label + '">' + (gp.open ? '▴ Fewer games' : label) + '</button>' +
      '<div class="gp-more">' + searchBar(all) + '<div class="game-pick all" data-gp-list>' + byName().map(k => tile(k, true)).join('') + '</div><p class="gp-none"' + (byName().some(gpMatch) ? ' hidden' : '') + '>No game matches. Try another word.</p></div></div>';
  }
  /* Copy a room's link or code. A Share popup tile says "✓ Đã copy" itself; anything else (the header code chip) gets a toast. */
  function copyText(text, what, el) {
    const done = () => { if (!el || !el.classList.contains('sh-copy')) toast('✓ Đã copy ' + what); if (el) { el.classList.add('copied'); clearTimeout(el._cp); el._cp = setTimeout(() => el.classList.remove('copied'), 1600); } };
    const old = () => { const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) { /* */ } ta.remove(); if (ok) done(); else toast(esc(text)); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, old); else old();
  }
  // Làm chủ phòng: when someone takes the host role, every screen says who runs the room now
  function hostToast(prev, v) {
    const a = prev && prev.hostTook, b = v && v.hostTook;
    if (prev && b && (!a || a.n !== b.n)) toast(icon('crown') + ' <b>' + esc(b.name) + '</b> làm chủ phòng', 3200);
  }
  // After a game: tapping takes this phone back to the waiting room; everyone else follows when the clock runs out.
  // The react button floats in a corner; on a result screen it must never sit on Về phòng / Ván nữa: if it would, it rises above them.
  function placeFab() {
    const f = document.querySelector('.react-fab'), tray = document.querySelector('.react-tray'); if (!f) return;
    const clearDock = () => {
      if (f.classList.contains('docked')) { f.classList.remove('docked'); f.style.left = f.style.top = f.style.right = f.style.bottom = f.style.width = f.style.height = ''; }
      if (tray && tray.classList.contains('docked')) { tray.classList.remove('docked'); tray.style.left = tray.style.top = tray.style.right = tray.style.bottom = ''; }
    };
    const dock = document.querySelector('.sp-bar .sp-fab, .sp-over-col .sp-fab'), db = dock && dock.getBoundingClientRect();
    if (db && db.width > 4 && db.height > 4) {
      f.classList.remove('spotted'); f.classList.add('docked');
      f.style.left = Math.round(db.left) + 'px'; f.style.top = Math.round(db.top) + 'px';
      f.style.width = Math.round(db.width) + 'px'; f.style.height = Math.round(db.height) + 'px';
      f.style.right = 'auto'; f.style.bottom = 'auto';
      if (tray) {
        tray.classList.add('docked');
        tray.style.left = Math.round(db.left) + 'px'; tray.style.right = 'auto';
        tray.style.top = 'auto'; tray.style.bottom = Math.round(innerHeight - db.top + 8) + 'px';
      }
      return;
    }
    clearDock();
    const r = document.querySelector('.sp-over-col, .again-row');
    // a game can offer an empty spot for the button (Nội Gián: the corner beside the round table), out of the button row
    const spot = (!r && document.querySelector('.pk-on .fab-spot, .ph-lobby .fab-spot')) || document.querySelector('.pk-on .fab-spot.end-ok'), sb = spot && spot.getBoundingClientRect(); // .end-ok: an end screen's free corner, used even beside Về phòng / Ván nữa
    if (sb && sb.width) {
      const fw = f.offsetWidth || 56, fh = f.offsetHeight || 56;
      f.style.left = Math.round(sb.left + sb.width / 2 - fw / 2) + 'px'; f.style.top = Math.round(sb.top + sb.height / 2 - fh / 2) + 'px';
      f.style.right = 'auto'; f.style.bottom = 'auto'; f.classList.add('spotted'); return;
    }
    if (f.classList.contains('spotted')) { f.classList.remove('spotted'); f.style.left = f.style.top = f.style.right = ''; }
    // measure the default spot with any bottom transition off (poker.css slides it), then write only a changed value: no mid-slide jitter
    const was = f.style.bottom; f.style.transition = 'none'; f.style.bottom = '';
    let want = '';
    if (r) { const a = f.getBoundingClientRect(), b = r.getBoundingClientRect();
      if (a.right > b.left && a.left < b.right && a.bottom > b.top - 10 && a.top < b.bottom + 10) want = Math.round(innerHeight - b.top + 12) + 'px'; }
    f.style.bottom = was; void f.offsetWidth; f.style.transition = '';
    if (want !== was) f.style.bottom = want;
  }
  let fabRaf = 0; addEventListener('scroll', () => { if (!fabRaf) fabRaf = requestAnimationFrame(() => { fabRaf = 0; placeFab(); }); }, true);
  addEventListener('resize', () => placeFab());
  new MutationObserver(() => { if (!fabRaf) fabRaf = requestAnimationFrame(() => { fabRaf = 0; placeFab(); }); }).observe(document.documentElement, { childList: true, subtree: true }); // games that redraw themselves (Ma Sói)
  // …or taps Một ván nữa: the avatars of everyone who wants one more pile up on it; when all do, the next game starts by itself.
  // Spectators see Lobby + Sit next game / Stay watching instead of One more; over-cap offers Watch so nobody is trapped.
  function backBtn(v, rcv, big, label) {
    const vi = !!label && /Về|phòng/.test(label); // the Vietnamese games pass their own label
    // status, not a control: the wait slot with its seconds badge (never a button frame)
    if (v.startIn != null) return '<div class="pk-wait-row starting"><span>' + icon('play') + ' ' + (vi ? 'Ván mới bắt đầu' : 'New game starting') + '</span><span class="aw-clock">' + icon('timer') + ' ' + secs(rcv + v.startIn) + '</span></div>';
    const self = v.me || v.watchMe || null;
    const cap = v.seatCap || 8, over = (v.claims || []).length - cap;
    const lobbyB = '<button class="btn ' + (big ? 'big ' : '') + 'ghost' + (v.lobbyIn != null ? ' timed' : '') + '" data-act="again"><span class="more-l">' + icon('again') + ' ' + (vi ? 'Về phòng' : 'Lobby') + '</span>' + (v.lobbyIn != null ? ring(rcv + v.lobbyIn, 30000) : '') + '</button>';
    if (v.watching) {
      const queued = !!self && (v.sitNext || []).indexOf(self) >= 0;
      const hintCls = over > 0 && !queued ? 'sp-hint sp-hint-slot warn on' : 'sp-hint sp-hint-slot' + (queued ? ' on' : '');
      const hintTxt = queued ? sym('icons/tick') + ' You sit at the next game' : over > 0 ? 'Max ' + cap + ' at this table · ' + over + ' must watch' : '&nbsp;';
      return '<div class="sp-over-col">' +
        '<p class="' + hintCls + '" data-key="sp-hint" aria-live="polite">' + hintTxt + '</p>' +
        '<div class="again-row' + (self ? ' sp-dock' : '') + '" data-key="sp-row">' + (self ? '<span class="fab-spot sp-fab" aria-hidden="true"></span>' : '') + lobbyB +
        '<button class="btn ' + (big ? 'big ' : '') + (queued ? 'ghost sp-sit on' : 'sp-sit') + '" data-act="sit"><span class="more-l">' + (queued ? 'Stay watching' : '🪑 Sit next game') + '</span></button></div></div>';
    }
    if (over > 0) {
      return '<div class="sp-over-col">' +
        '<p class="sp-hint sp-hint-slot warn on" data-key="sp-hint" aria-live="polite">Max ' + cap + ' at this table · ' + over + ' must watch</p>' +
        '<div class="again-row" data-key="sp-row">' + lobbyB +
        '<button class="btn ' + (big ? 'big ' : '') + 'sp-sit" data-act="watch"><span class="more-l">👀 Watch</span></button></div></div>';
    }
    const more = v.more || [], mine = more.indexOf(self) >= 0;
    const pile = more.length ? '<span class="more-pile">' + more.slice(0, 6).map(p => av(p, 'sm')).join('') + (more.length > 6 ? '<em>+' + (more.length - 6) + '</em>' : '') + '</span>' : '';
    return '<div class="again-row">' + lobbyB +
      '<button class="btn ' + (big ? 'big ' : '') + 'more-btn' + (mine ? ' on' : '') + '" data-act="more">' + pile + '<span class="more-l">' + (mine ? '✓ ' : icon('play') + ' ') + (vi ? 'Ván nữa' : 'One more') + '</span></button></div>';
  }
  // the 3 s countdown to a new game, over whatever screen this device shows
  const startCountdown = (v, rcv) => v && v.startIn != null ? '<div class="start-cd"><span>' + (v.gameId === 'tala' || v.gameId === 'sam' || v.gameId === 'tienlen' || v.gameId === 'tranhke' || v.gameId === 'baucua' || v.gameId === 'spy' || v.gameId === 'matma' || ['giangho', 'noigian', 'khanhoang', 'xuyenviet', 'lathinh', 'bayla', 'thoikhoi', 'daovang', 'chemgio', 'bangmau', 'nhanhmat', 'cangua', 'dongtam', 'oanquan', 'duatrau', 'chongoc', 'typhu', 'nhama', 'tamquoc', 'nothan', 'cauchot', 'cuopqua'].indexOf(v.gameId) >= 0 ? 'Ván mới' : 'New game') + '</span><b class="secs" data-end="' + (rcv + v.startIn) + '">' + Math.max(1, Math.ceil(v.startIn / 1000)) + 's</b></div>' : '';
  window.Arena = { api, API, profile, backBtn, icon, av, esc, sfx, score, clip, preloadClip, toast, tbar, ring, paint, colorOf, XSVG, soundOn: () => Sound.isOn(), hush: h => Sound.hush(h) };

  /* =====================================================================
     LANDING
     ===================================================================== */
  // Landing: Bubble Arena — a game library (like Board Game Arena / aike games), join with a code, or create a room
  // and say which game and whether this device is a player's phone or the big screen.
  function landing() {
    document.body.className = 'landing arena-body';
    const lastRoom = load('phao-room');
    const last = lastRoom && typeof lastRoom === 'object' && Date.now() - lastRoom.t < 3 * 3600 * 1000 ? lastRoom.code : '';
    // the covers: one idea per game, each in its own style (docs/COVERS.md). The big paintings (art/<id>/cover.webp) live in the rules pages
    const art = {};
    Object.keys(GAMES).forEach(k => { art[k] = '<div class="gc-art cover"><img src="art/covers/' + k + '.webp?v=2" alt=""></div>'; });
    const gameCard = k => { const g = GAMES[k]; return '<article class="gcard">' + art[k] + '<div class="gc-body"><h3>' + g.icon + ' ' + g.name + '</h3>' +
      '<p class="gc-meta">' + g.players + ' players · ' + g.modes + '</p><p>' + g.desc + '</p>' +
      '<div class="gc-btns"><button class="btn" data-land="create" data-game="' + k + '">' + icon('play') + (I18.en ? ' Play' : ' Chơi') + '</button>' +
      '<button class="btn ghost" data-land="rules" data-game="' + k + '">How to play</button></div></div></article>'; };
    /* The library (2026-12-04): every game, ranked by popularity, in the layout you like (big cards, small tiles, a list);
       filter by player count or your favourites (♥, kept on this device). The search in the header drops down the matches
       as you type. Above it, Continue: the room you were just in, and the games you played last. */
    const rankOf = () => { const out = []; POPULAR.concat(Object.keys(GAMES)).forEach(k => { if (GAMES[k] && out.indexOf(k) < 0) out.push(k); }); return out; };
    // the order the games came to Bubble Arena (git history), oldest first: Newest reads it backwards
    const ADDED = ['phao', 'poker', 'tala', 'sam', 'tienlen', 'uno', 'tranhke', 'masoi', 'baucua', 'spy', 'matma', 'giangho', 'noigian', 'khanhoang', 'xuyenviet', 'lathinh', 'bayla', 'thoikhoi', 'daovang', 'chemgio', 'bangmau', 'nhanhmat', 'cangua', 'dongtam', 'oanquan', 'duatrau', 'chongoc', 'typhu', 'nhama', 'tamquoc', 'nothan', 'cauchot', 'cuopqua'];
    const SORTS = [['pop', 'Popular'], ['new', 'Newest'], ['last', 'Last played']]; // plain words: an <option> can't hold the painted emoji
    const lib = { lay: ['big', 'grid', 'list'].indexOf(load('ba-lay')) >= 0 ? load('ba-lay') : 'grid', sort: 'pop', n: 0, fav: false }; // every visit starts on Popular
    const newestOf = () => { const out = ADDED.slice().reverse().filter(k => GAMES[k]); Object.keys(GAMES).forEach(k => { if (out.indexOf(k) < 0) out.unshift(k); }); return out; };
    // the library's order: popular (most played first), newest, or the games you played last (then the rest, most popular first)
    const orderOf = () => lib.sort === 'new' ? newestOf() : lib.sort === 'last' ? recentGames().concat(rankOf().filter(k => recentGames().indexOf(k) < 0)) : rankOf();
    const isFav = k => favGames().indexOf(k) >= 0;
    const heart = k => '<button class="lib-fav' + (isFav(k) ? ' on' : '') + '" data-fav="' + k + '" aria-pressed="' + isFav(k) + '" aria-label="Favourite ' + esc(GAMES[k].short || GAMES[k].name) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.6 4.5 7.1 4.5c2 0 3.6 1.1 4.9 2.9 1.3-1.8 2.9-2.9 4.9-2.9 3.5 0 5.7 3.5 4.4 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg></button>';
    // the corner badge says why a game sits where it does: its rank, that it is new, or when you played it
    const rankTag = (k, i) => {
      if (lib.sort === 'new') return i < 3 ? '<span class="lib-rank new">✨ New</span>' : '';
      if (lib.sort === 'last') { const r = recentGames().indexOf(k); return r < 0 ? '' : '<span class="lib-rank last">↺ ' + (r === 0 ? 'Last played' : '#' + (r + 1)) + '</span>'; }
      return '<span class="lib-rank' + (i < 3 ? ' top' : '') + '">' + (i < 3 ? '🔥 ' : '') + '#' + (i + 1) + '</span>';
    };
    const libOk = k => nOk(k, lib.n) && (!lib.fav || isFav(k));
    const libCard = (k, i) => {
      const g = GAMES[k], hide = libOk(k) ? '' : ' hidden';
      if (lib.lay === 'big') return '<article class="gcard lib-item" data-gk="' + k + '"' + hide + '>' + art[k] + rankTag(k, i) + heart(k) + '<div class="gc-body"><h3>' + g.icon + ' ' + g.name + '</h3>' +
        '<p class="gc-meta">' + g.players + ' players · ' + g.modes + '</p><p>' + g.desc + '</p>' +
        '<div class="gc-btns"><button class="btn" data-land="create" data-game="' + k + '">' + icon('play') + (I18.en ? ' Play' : ' Chơi') + '</button>' +
        '<button class="btn ghost" data-land="rules" data-game="' + k + '">How to play</button></div></div></article>';
      if (lib.lay === 'list') return '<article class="grow lib-item" data-gk="' + k + '"' + hide + '><div class="gr-art">' + art[k] + rankTag(k, i) + '</div><div class="gr-body"><h3>' + g.icon + ' ' + g.name + '</h3>' +
        '<p class="gc-meta">' + g.players + ' players · ' + g.modes + '</p><p class="gr-desc">' + g.desc + '</p></div>' +
        '<div class="gr-btns">' + heart(k) + '<button class="btn sm" data-land="create" data-game="' + k + '">' + icon('play') + (I18.en ? ' Play' : ' Chơi') + '</button><button class="btn ghost sm" data-land="rules" data-game="' + k + '">Rules</button></div></article>';
      return '<article class="ltile lib-item" data-gk="' + k + '"' + hide + '><button class="lt-hit" data-land="create" data-game="' + k + '" aria-label="Play ' + esc(g.name) + '">' + art[k] +
        '<span class="lt-name"><b>' + g.icon + ' ' + (g.short || g.name) + '</b>' + '<small>👥 ' + g.players + '</small></span></button>' + rankTag(k, i) + heart(k) +
        '<button class="lt-rules" data-land="rules" data-game="' + k + '" aria-label="How to play ' + esc(g.name) + '">?</button></article>';
    };
    const LAYS = [['big', 'Big cards', '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="8" rx="2"/><rect x="3" y="13" width="18" height="8" rx="2"/></svg>'],
      ['grid', 'Small tiles', '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.6"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.6"/></svg>'],
      ['list', 'List', '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="4" height="4" rx="1"/><rect x="9" y="4.8" width="12" height="2.4" rx="1.2"/><rect x="3" y="10" width="4" height="4" rx="1"/><rect x="9" y="10.8" width="12" height="2.4" rx="1.2"/><rect x="3" y="16" width="4" height="4" rx="1"/><rect x="9" y="16.8" width="12" height="2.4" rx="1.2"/></svg>']];
    const layHTML = () => '<div class="lib-lay" role="group" aria-label="Layout">' + LAYS.map(l => '<button class="' + (lib.lay === l[0] ? 'on' : '') + '" data-lib-lay="' + l[0] + '" aria-label="' + l[1] + '" title="' + l[1] + '" aria-pressed="' + (lib.lay === l[0]) + '">' + l[2] + '</button>').join('') + '</div>';
    const libList = () => orderOf().map(libCard).join('');
    const libCount = () => { const all = rankOf(), shown = all.filter(libOk).length; return shown === all.length ? 'All games · ' + all.length : shown + ' of ' + all.length + ' games'; };
    const libNone = () => lib.fav && !favGames().length ? 'No favourites yet. Tap ♥ on a game to keep it here.' : 'No game fits. Try another player count.';
    const libHTML = () => '<section class="lib" id="ar-lib"><div class="lib-head"><div class="lib-ttl"><h2 class="sec ar-sec" id="lib-count">' + libCount() + '</h2></div>' + layHTML() + '</div>' +
      '<div class="lib-bar"><div class="gp-chips" role="group" aria-label="Players"><button class="gp-chip fav' + (lib.fav ? ' on' : '') + '" data-lib-fav aria-pressed="' + lib.fav + '">♥ Favourites</button>' + N_CHIPS.map(c => '<button class="gp-chip' + (lib.n === c[0] ? ' on' : '') + '" data-lib-n="' + c[0] + '">' + (c[0] ? '👥 ' + c[1] : c[1]) + '</button>').join('') +
      '</div><label class="lib-sortdd"><span class="vh">Sort</span><select data-lib-sortsel aria-label="Sort games">' + SORTS.map(o => '<option value="' + o[0] + '"' + (lib.sort === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></label></div>' +
      '<div class="lib-list lay-' + lib.lay + '" data-lib-list>' + libList() + SOON.map(soonCard).join('') + '</div><p class="gp-none" id="lib-none"' + (rankOf().some(libOk) ? ' hidden' : '') + '>' + libNone() + '</p></section>';
    // filters work in place (nothing re-renders, nothing jumps); a new layout redraws only the list
    function libApply() {
      const list = document.querySelector('[data-lib-list]'); if (!list) return; let shown = 0;
      list.querySelectorAll('.lib-item').forEach(el => { const ok = libOk(el.dataset.gk); el.hidden = !ok; if (ok) shown++; });
      document.getElementById('lib-count').textContent = libCount();
      const none = document.getElementById('lib-none'); none.hidden = shown > 0; none.textContent = libNone();
    }
    // Continue: the room you were in (a few hours), then the games you played last
    const contHTML = () => {
      const lr = load('ba-last'), fresh = lr && lr.code && Date.now() - lr.t < 3 * 3600 * 1000;
      const rec = recentGames().slice(0, 4);
      if (!fresh && !rec.length) return '';
      const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 2 ? 'just now' : m < 60 ? m + ' min ago' : Math.round(m / 60) + ' h ago'; };
      const room = fresh ? '<a class="cont-card room" href="' + (lr.tv ? '?host&code=' : '?room=') + lr.code + '"><span class="cont-ico">' + (lr.game && GAMES[lr.game] ? GAMES[lr.game].icon : '🫧') + '</span><span class="cont-txt"><b>Back to room ' + lr.code + '</b><small>' + (lr.game && GAMES[lr.game] ? esc(GAMES[lr.game].short || GAMES[lr.game].name) + ' · ' : '') + (lr.tv ? 'big screen · ' : '') + ago(lr.t) + '</small></span><span class="cont-go">' + icon('join') + '</span></a>' : '';
      return '<section class="cont"><h2 class="sec ar-sec">↺ Continue</h2><div class="cont-row">' + room +
        rec.map(k => '<button class="cont-card" data-land="create" data-game="' + k + '"><span class="cont-thumb">' + art[k] + '</span><span class="cont-txt"><b>' + (GAMES[k].short || GAMES[k].name) + '</b><small>Play again · 👥 ' + GAMES[k].players + '</small></span></button>').join('') + '</div></section>';
    };
    // the header search: a dropdown of matches (names first, then descriptions); empty, it suggests recent + popular
    const libFind = '<div class="lib-find"><span class="lf-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg></span>' +
      '<input data-lib-q type="search" autocomplete="off" placeholder="Search games…" aria-label="Search games" aria-controls="lib-drop" aria-expanded="false" role="combobox">' +
      '<div class="lib-drop" id="lib-drop" role="listbox" hidden></div></div>';
    const soonCard = g => '<article class="gcard soon"><div class="gc-art soon"><span>' + g.icon + '</span></div><div class="gc-body"><h3>' + g.name + '</h3>' +
      '<p class="gc-meta">' + g.players + ' players</p><p>' + g.desc + '</p><span class="soon-tag">Coming soon</span></div></article>';
    $app.innerHTML = paint(
      '<div class="arena">' +
      '<header class="ar-top"><div class="ar-logo"><span class="ar-bubs" aria-hidden="true"><i></i><i></i><i></i></span><span><b>Bubble Arena</b><small>Đấu Trường Bọt Game</small></span></div>' +
      '<nav class="ar-tabs" aria-label="Game libraries" data-raw><a class="ar-tab on" href="./" aria-current="page">' + (I18.en ? 'Online games' : 'Game online') + '</a><a class="ar-tab" href="party/">' + (I18.en ? 'Party games' : 'Game tiệc') + '</a></nav>' + libFind +
      '<button class="btn sm ar-new" data-land="create">' + icon('play') + ' Create room</button>' +
      '<div class="ar-menu"><button class="icon-btn" data-armenu aria-haspopup="true" aria-expanded="false" aria-label="Menu">' + icon('menu') + '</button>' +
      '<div class="ar-drop" data-raw hidden><a href="?me">' + icon('trophy') + (I18.en ? ' My stats' : ' Thống kê của tôi') + '</a>' + langBtn('') + '</div></div></header>' +
      '<section class="ar-hero"><h1>Game night, <span>one link.</span></h1><p>Pick a game, make a room, everyone joins with their phone. Got a TV or laptop? Make it the big screen.</p>' +
      '<form id="joinf" class="entry-join ar-join"><input id="code" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="CODE" aria-label="Room code" value="' + esc(last || '') + '"><button class="btn">' + icon('join') + ' Join room</button></form></section>' +
      contHTML() + libHTML() +
      '<footer class="ar-foot"><a href="?me">Your profile</a></footer></div>' +
      '<div id="ar-dlg"></div>');
    const dlg = document.getElementById('ar-dlg');
    const pick = { game: null, dev: isPhone ? 'player' : 'screen' };
    const opt = (k, inList) => '<button class="ar-opt' + (pick.game === k ? ' on' : '') + '" data-land="g" data-game="' + k + '" data-gk="' + k + '"' + (inList && !gpMatch(k) ? ' hidden' : '') + '><span>' + GAMES[k].icon + '</span><b>' + (GAMES[k].short || GAMES[k].name) + '</b><small>' + GAMES[k].players + '</small></button>';
    function drawDlg() {
      dlg.innerHTML = paint('<div class="modal-bg" data-land="bg"><div class="modal ar-create" role="dialog" aria-label="Create a room"><button class="icon-btn ar-x" data-land="close" aria-label="Close">' + icon('close') + '</button>' +
        '<h3>Create a room</h3><p class="ar-q">Which game?</p><div class="gp-wrap' + (gp.open ? ' open' : '') + '"><div class="ar-choose g">' + shelfOf(5, pick.game).map(opt).join('') +
        '<button class="ar-opt' + (!pick.game ? ' on' : '') + '" data-land="g" data-game=""><span>🎲</span><b>Decide in the room</b></button></div>' +
        '<button class="gp-more-btn" data-gp-more="＋ More games · ' + byName().length + '">' + (gp.open ? '▴ Fewer games' : '＋ More games · ' + byName().length) + '</button>' +
        '<div class="gp-more">' + searchBar(byName().length) + '<div class="ar-choose g" data-gp-list>' + byName().map(k => opt(k, true)).join('') + '<button class="ar-opt' + (!pick.game ? ' on' : '') + '" data-land="g" data-game=""><span>🎲</span><b>Decide in the room</b></button></div><p class="gp-none" hidden>No game matches. Try another word.</p></div></div>' +
        '<p class="ar-q">What is this device?</p><div class="ar-choose d">' +
        '<button class="ar-opt dev' + (pick.dev === 'player' ? ' on' : '') + '" data-land="d" data-dev="player"><span>📱</span><b>I’m a player</b><small>This phone plays. Others join with the code.</small></button>' +
        '<button class="ar-opt dev' + (pick.dev === 'screen' ? ' on' : '') + '" data-land="d" data-dev="screen"><span>📺</span><b>I’m the big screen</b><small>This TV or laptop shows the table; everyone plays on their phone.</small></button></div>' +
        '<button class="btn big" data-land="go">' + icon('play') + ' Create room</button></div></div>');
    }
    function rules(k) {
      const nhap = window.TRIALS && TRIALS[k] ? '<a class="btn tr-try" data-raw href="?trial=' + k + '">' + nhapWord() + '</a>' : '';
      dlg.innerHTML = paint('<div class="modal-bg" data-land="bg"><div class="modal"><button class="icon-btn ar-x" data-land="close" aria-label="Close">' + icon('close') + '</button><h3>' + GAMES[k].icon + ' ' + GAMES[k].name + ' — how to play</h3>' + nhap + (k === 'phao' ? rulesTilesHTML() + '<button class="btn ghost tr-try" data-land="film">' + icon('tutorial') + ' Tutorial</button>' : MODS()[k].rulesHTML()) + '<button class="btn" data-land="create" data-game="' + k + '">' + icon('play') + (I18.en ? ' Play' : ' Chơi') + ' ' + GAMES[k].name + '</button></div></div>');
    }
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-land]'); if (!el) return;
      const a = el.dataset.land;
      if (a === 'bg' && e.target !== el) return;
      if (a === 'create') { pick.game = el.dataset.game || pick.game || null; drawDlg(); }
      else if (a === 'rules') rules(el.dataset.game);
      else if (a === 'film') { dlg.innerHTML = ''; Tutorial.open({ mega: true, bua: true }); }
      else if (a === 'close' || a === 'bg') dlg.innerHTML = '';
      else if (a === 'g') { pick.game = el.dataset.game || null; drawDlg(); }
      else if (a === 'd') { pick.dev = el.dataset.dev; drawDlg(); }
      else if (a === 'go') {
        const c = randomCode(), g = pick.game ? '&game=' + pick.game : '';
        if (pick.dev === 'screen') { store('phao-host', { code: c }); location.href = '?host&code=' + c + g; } else location.href = '?room=' + c + g;
      }
    });
    if (params.get('create') && GAMES[params.get('create')]) { pick.game = params.get('create'); drawDlg(); history.replaceState(null, '', baseUrl()); } // from the end of a practice round
    const q = document.querySelector('[data-lib-q]'), drop = document.getElementById('lib-drop');
    let hi = -1;
    const mark = (txt, qq) => { const f = foldTxt(txt), i = qq ? f.indexOf(qq) : -1; return i < 0 ? esc(txt) : esc(txt.slice(0, i)) + '<mark>' + esc(txt.slice(i, i + qq.length)) + '</mark>' + esc(txt.slice(i + qq.length)); };
    const hitRow = (k, qq) => '<button class="lf-row" role="option" data-land="create" data-game="' + k + '"><span class="lf-thumb">' + art[k] + '</span><span class="lf-txt"><b>' + mark(GAMES[k].name, qq) + '</b><small>👥 ' + GAMES[k].players + ' · ' + esc(GAMES[k].modes) + '</small></span>' + (isFav(k) ? '<i class="lf-fav">♥</i>' : '') + '</button>';
    function drawDrop() {
      const qq = foldTxt(q.value.trim()); let html;
      if (!qq) {
        const rec = recentGames().slice(0, 3), pop = rankOf().filter(k => rec.indexOf(k) < 0).slice(0, 5 - Math.min(rec.length, 3) + 1);
        html = (rec.length ? '<p class="lf-h">Played lately</p>' + rec.map(k => hitRow(k, '')).join('') : '') + '<p class="lf-h">Popular</p>' + pop.map(k => hitRow(k, '')).join('');
      } else {
        const byN = rankOf().filter(k => foldTxt(GAMES[k].name + ' ' + (GAMES[k].short || '') + ' ' + (GAMES[k].vi || '') + ' ' + (GAMES[k].alias || '') + ' ' + k).indexOf(qq) >= 0);
        const byD = qq.length < 3 ? [] : rankOf().filter(k => byN.indexOf(k) < 0 && (' ' + foldTxt(GAMES[k].desc).replace(/[^a-z0-9]+/g, ' ')).indexOf(' ' + qq) >= 0); // descriptions: 3+ letters, from the start of a word
        html = byN.concat(byD).slice(0, 8).map(k => hitRow(k, qq)).join('') || '<p class="lf-none">No game called “' + esc(q.value.trim()) + '”.</p>';
      }
      drop.innerHTML = paint(html); drop.hidden = false; q.setAttribute('aria-expanded', 'true'); hi = -1;
    }
    const closeDrop = () => { drop.hidden = true; q.setAttribute('aria-expanded', 'false'); hi = -1; };
    q.addEventListener('input', drawDrop);
    q.addEventListener('focus', drawDrop);
    q.addEventListener('keydown', e => {
      const rows = [...drop.querySelectorAll('.lf-row')];
      if (e.key === 'Escape') { closeDrop(); q.blur(); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (drop.hidden) drawDrop(); if (!rows.length) return; hi = (hi + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length; rows.forEach((r, i) => r.classList.toggle('on', i === hi)); rows[hi].scrollIntoView({ block: 'nearest' }); }
      if (e.key === 'Enter') { e.preventDefault(); const r = rows[hi >= 0 ? hi : 0]; if (r) { closeDrop(); r.click(); } }
    });
    document.addEventListener('pointerdown', e => { if (!drop.hidden && !e.target.closest('.lib-find')) closeDrop(); });
    document.addEventListener('change', e => {
      if (!e.target.matches || !e.target.matches('[data-lib-sortsel]')) return;
      lib.sort = e.target.value;
      const list = document.querySelector('[data-lib-list]'); list.innerHTML = paint(libList() + SOON.map(soonCard).join(''));
    });
    document.addEventListener('click', e => {
      if (e.target.closest('.lf-row')) { closeDrop(); q.value = ''; }
      const n = e.target.closest('[data-lib-n]');
      if (n) { lib.n = +n.dataset.libN; document.querySelectorAll('[data-lib-n]').forEach(b => b.classList.toggle('on', +b.dataset.libN === lib.n)); n.scrollIntoView({ block: 'nearest', inline: 'nearest' }); libApply(); return; }
      if (e.target.closest('[data-lib-fav]')) { lib.fav = !lib.fav; const b = document.querySelector('[data-lib-fav]'); b.classList.toggle('on', lib.fav); b.setAttribute('aria-pressed', lib.fav); libApply(); return; }
      const l = e.target.closest('[data-lib-lay]');
      if (l) { lib.lay = l.dataset.libLay; store('ba-lay', lib.lay); document.querySelectorAll('[data-lib-lay]').forEach(b => { b.classList.toggle('on', b === l); b.setAttribute('aria-pressed', b === l); });
        const list = document.querySelector('[data-lib-list]'); list.className = 'lib-list lay-' + lib.lay; list.innerHTML = paint(libList() + SOON.map(soonCard).join('')); return; }
      const f = e.target.closest('[data-fav]');
      if (f) { const k = f.dataset.fav, on = !isFav(k); store('ba-fav', on ? favGames().concat(k) : favGames().filter(x => x !== k));
        document.querySelectorAll('[data-fav="' + k + '"]').forEach(b => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
        if (on && f.animate) f.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.45)' }, { transform: 'scale(.9)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
        libApply(); }
    });
    document.getElementById('joinf').onsubmit = e => {
      e.preventDefault();
      const c = document.getElementById('code').value.trim().toUpperCase();
      if (c.length === 4) location.href = '?room=' + c;
    };
  }

  /* =====================================================================
     HOST / TV OBSERVER
     ===================================================================== */
  const randomCode = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ'[Math.floor(Math.random() * 23)]).join('');

  function startHost() {
    document.body.className = 'tv';
    const saved = load('phao-host');
    const want = String(params.get('code') || '').toUpperCase();
    const code = /^[A-Z]{4}$/.test(want) ? want : (saved && saved.code) || randomCode(); // ?code= watches a room a phone started
    store('phao-host', { code });
    let netStatus = 'Connecting…', lastSeq = null, guideOpen = false, seatsOpen = false, lastV = null, lastTickSec = -1, lastLift = null, lastDir = 1, dirAt = 0;
    const now = () => Date.now();
    let wantGame = params.get('game');
    const rerender = () => renderTV(lastV || Object.assign(E.view(E.newRoom(), null, now()), { online: [], room: code }));

    // The room lives on the server now: this screen just watches it (any number of TVs can).
    const link = roomLink(code, 'tv', 'tv', m => {
      if (m.type === 'error') { toast('⚠️ ' + esc(m.msg)); return; }
      if (m.type === 'react') { flyReact(m, true); return; }
      if (window.Chat && Chat.onTV(m, lastV && lastV.phase !== 'lobby' ? modOf(lastV) : null)) return; // chat: a small toast under the header (or where the game says)
      if (m.type === 'hold') { tbl.holds = { name: m.name, idx: m.idx || [] }; rerender(); return; }
      if (m.type !== 'state') return;
      const prevV = lastV;
      lastV = m.view; lastV.receivedAt = now(); I18.ctx(lastV);
      hostToast(prevV, lastV);
      if (lastV.phase === 'play' && lastV.gameId && (!prevV || prevV.phase !== 'play' || prevV.gameId !== lastV.gameId)) markPlayed(lastV.gameId);
      noteRoom(code, lastV.gameId, true);
      renderTV(lastV);
    }, st => { netStatus = st; renderStatus(); });

    // countdown ticks during the Đéo! window
    setInterval(() => {
      const v = lastV;
      if (!v || !v.pending) { lastTickSec = -1; return; }
      const left = Math.ceil((v.pending.ms - (now() - v.receivedAt)) / 1000);
      if (left !== lastTickSec && left <= 2 && left > 0) sfx('tick');
      lastTickSec = left;
    }, 250);

    // ---- admin controls on the TV ----
    function admin(kind, arg) {
      if (kind === 'kick' && !confirm('Remove ' + arg + ' from this game?')) return;
      if (kind === 'boot' && !confirm('Remove ' + arg + ' from the room?')) return;
      if (kind === 'spectate' && lastV && lastV.phase === 'play' && !confirm('Make ' + arg + ' a spectator?')) return;
      if (kind === 'abort' && !confirm('End this game and go back to the lobby?')) return;
      if (kind === 'seat') { const p = String(arg).split('|'); link.send({ type: 'admin', kind: 'seat', arg: { name: p[0], d: +p[1] } }); return; }
      if (kind === 'pack') { const p = String(arg).split('|'); link.send({ type: 'admin', kind: 'pack', arg: { pack: p[0], on: p[1] === '1' } }); return; }
      if (kind === 'tutorial') { Tutorial.open(lastV && lastV.packs); return; }
      if (kind === 'gopts') { const o = {}; String(arg).split(';').forEach(kv => { const p = kv.split('|'); o[p[0]] = p[1]; }); link.send({ type: 'admin', kind: 'gopts', arg: o }); return; } // 'k|v' or 'k|v;k2|v2'
      if (kind === 'pkopts') { const p = String(arg).split('|'); link.send({ type: 'admin', kind: 'pkopts', arg: { [p[0]]: p[1] } }); return; }
      if (['start', 'again', 'free', 'boot', 'spectate', 'sit', 'kick', 'abort', 'exp', 'seats-shuffle', 'game'].indexOf(kind) >= 0) {
        if (!link.send({ type: 'admin', kind, arg })) toast('Not connected — reconnecting…');
        return;
      }
      if (kind === 'newroom') {
        if (!confirm('Make a brand new room code? Everyone will need to re-join.')) return;
        store('phao-host', { code: randomCode() });
        link.close();
        location.href = baseUrl() + '?host';
        return;
      }
      if (kind === 'leave') { store('phao-host', null); link.close(); location.href = baseUrl(); return; }
      if (kind === 'noop') return;
      if (kind === 'guide') guideOpen = !guideOpen;
      else if (kind === 'seats') seatsOpen = !seatsOpen;
      else if (kind === 'sound') {
        if (arg === 'unlock') { Sound.unlock(); toast('🔊 Sound enabled'); }
        else toast(Sound.toggle() ? '🔊 Sound on' : '🔇 Sound off');
      }
      else if (kind === 'fs') { if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); else document.exitFullscreen(); return; }
      rerender();
    }
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-admin]');
      if (el) admin(el.dataset.admin, el.dataset.arg);
    });

    // ---- render ----
    let qrDone = '';
    function renderStatus() {
      const el = document.getElementById('net');
      if (el) { el.textContent = netStatus === 'online' ? '● live' : netStatus; el.className = 'net ' + (netStatus === 'online' ? 'ok' : 'bad'); }
    }

    function renderTV(v) {
      const joinUrl = baseUrl() + '?room=' + code;
      const watchers = v.watchers || [], cap = v.seatCap || 8, over = v.claims.length - cap;
      const watchPill = watchers.length ? '<span class="tv-watch" title="Watching: ' + esc(watchers.join(', ')) + '">👀 ' + watchers.length + '</span>' : '';
      let h = '<div class="tv-wrap phase-' + v.phase + (modOf(v) ? ' mod-game' : '') + '">' +
        '<header class="tv-head"><div class="logo">' + brandHTML(v, true) + '</div>' +
        '<div class="room">Join: <b>' + esc(baseUrl().replace(/^https?:\/\//, '')) + '</b> · code <b class="code">' + code + '</b></div>' +
        watchPill +
        (Sound.isOn() && !Sound.unlocked() ? '<button class="btn sound-btn" data-admin="sound" data-arg="unlock">' + icon('soundOn') + ' Click to enable sound</button>' : '<button class="icon-btn" data-admin="sound" title="Sound on/off">' + icon(Sound.isOn() ? 'soundOn' : 'soundOff') + '</button>') +
        '<button class="icon-btn" data-admin="fs" title="Fullscreen">' + icon('fullscreen') + '</button>' +
        '<div id="net" class="net"></div></header>';

      if (v.phase === 'lobby') seatsOpen = false;
      const mod = modOf(v), poker = !!mod;
      if (v.phase === 'lobby') h += tvLobby(v, joinUrl);
      else h += mod ? mod.tvHTML(v) : tvGame(v);

      if (v.phase === 'over' && v.startIn == null) h += '<div class="tv-end-bar"><button class="btn timed" data-admin="again">' + icon('again') + ' Back to waiting room' + (v.lobbyIn != null ? ring(v.receivedAt + v.lobbyIn, 30000) : '') + '</button></div>';
      h += '<div class="tv-controls">' +
        (v.phase === 'lobby' && over > 0 ? '<span class="tv-cap-warn">Max ' + cap + ' at this table · ' + over + ' must watch</span>' : '') +
        (v.phase === 'lobby' ? '<button class="btn" data-admin="start"' + (v.claims.length < 2 || over > 0 ? ' disabled' : '') + '>' + icon('play') + ' Start game</button>' +
          '' : '') +
        (v.phase === 'play' ? '<button class="btn ghost" data-admin="abort">End game</button>' : '') +
        (v.phase !== 'lobby' ? '<button class="btn ghost" data-admin="seats">👥 Seats</button>' : '') +
        (poker ? '' : '<button class="btn ghost" data-admin="tutorial">' + icon('tutorial') + ' Tutorial</button>' +
        '<button class="btn ghost" data-admin="guide">' + icon('guide') + ' ' + (guideOpen ? 'Hide cards' : 'Card guide') + '</button>') +
        '<button class="btn ghost" data-admin="fs">' + icon('fullscreen') + ' Fullscreen</button>' +
        '<button class="btn ghost" data-admin="newroom">New code</button>' +
        (!(v.online || []).length ? '<button class="btn" data-admin="leave">' + icon('leave') + ' Leave room</button>' : '') + '</div></div>';
      if (guideOpen) h += '<div class="tv-guide" data-admin="guide"><div class="tv-guide-in"><h2>Card guide</h2>' + guideHTML(C.inGame(v.packs)) + ghostRulesHTML() + '<p class="hint">Click anywhere to close</p></div></div>';
      if (seatsOpen && v.phase !== 'lobby') {
        const bots = v.bots || [], msNarr = v.phase === 'play' && gameOf(v) === 'masoi' && !v.auto ? v.narrator : null;
        const seated = (v.claims || []).filter(n => n !== msNarr);
        h += '<div class="tv-guide tv-seats-ov" data-admin="seats"><div class="tv-seats-in" data-admin="noop"><h2>👥 Room seats</h2>' +
          (seated.length ? '<div class="tv-seats-list">' + seated.map(n => '<div class="tv-seat-row">' + av(n, 'md') + '<b>' + esc(n) + '</b>' +
            (bots.indexOf(n) < 0 ? '<button class="btn ghost sm" data-admin="spectate" data-arg="' + esc(n) + '">👀 Make spectator</button>' : '') +
            '<button class="btn ghost sm btn-danger" data-admin="boot" data-arg="' + esc(n) + '">' + sym('icons/remove') + ' Remove</button></div>').join('') + '</div>' : '') +
          (watchers.length ? '<h3>👀 Watching</h3><div class="tv-seats-list">' + watchers.map(w => '<div class="tv-seat-row">' + av(w, 'md') + '<b>' + esc(w) + '</b>' +
            '<button class="btn ghost sm btn-danger" data-admin="boot" data-arg="' + esc(w) + '">' + sym('icons/remove') + ' Remove</button></div>').join('') + '</div>' : '') +
          '<button class="btn ghost" data-admin="seats">Close</button></div></div>';
      }
      morph($app, paint(h + startCountdown(v, v.receivedAt))); // only what changed is touched: running animations run on (the Ma Sói sky is data-keep)
      renderStatus();

      const q = document.getElementById('qr');
      if (q && window.QRCode) { q.innerHTML = ''; new QRCode(q, { text: joinUrl, width: 220, height: 220, colorDark: '#2b0a0f', colorLight: '#fff8e7' }); qrDone = joinUrl; }

      const lf = v.prompt && v.prompt.kind === 'pick' ? v.prompt.lifted : null;
      if (lf != null && lf !== lastLift) sfx('blip');
      lastLift = lf;
      // event effects (only for a real room state: the placeholder drawn before the first update must not mark events as seen,
      // or a screen joining mid-game would replay the last 30 events as if they just happened)
      if (!lastV) return;
      if (wantGame && v.phase === 'lobby' && GAMES[wantGame]) { if (gameOf(v) !== wantGame) link.send({ type: 'admin', kind: 'game', arg: wantGame }); wantGame = null; }
      if (poker) { const evs = v.events || [], first = lastSeq === null; if (first) lastSeq = 0; mod.tvEvents(evs, v, first, rerender); if (evs.length) lastSeq = evs[evs.length - 1].seq; return; }
      const evs = v.events || [];
      if (lastSeq === null) { lastSeq = evs.length ? evs[evs.length - 1].seq : 0; if (v.phase === 'play') { tableInit(evs, v); setTimeout(rerender, 0); } }
      curView = v;
      evs.forEach(e => { if (e.seq > lastSeq) { lastSeq = e.seq; fx(e, v); } });
      if (v.phase === 'play' && !v.pending && tableResolve(true)) setTimeout(rerender, 0);
      tableAim();
      tbl.prevLen = v.discardCount != null ? v.discardCount : (v.discard || []).length;
    }

    function tvLobby(v, joinUrl) {
      const on = v.online || [], watchers = v.watchers || [];
      const watchPanel = watchers.length ? '<div class="tv-wpanel"><span class="tv-wlbl">👀 Watching</span><div class="tv-wlist">' + watchers.map(w => {
        const live = on.indexOf(w) >= 0;
        return '<span class="tv-wchip' + (live ? '' : ' off') + '">' + av(w, 'sm') + '<b>' + esc(w) + '</b>' +
          '<button class="tv-wact" data-admin="sit" data-arg="' + esc(w) + '" title="Seat them" aria-label="Seat ' + esc(w) + '">🪑</button>' +
          '<button class="tv-wact" data-admin="boot" data-arg="' + esc(w) + '" title="Remove from room" aria-label="Remove ' + esc(w) + '">' + XSVG + '</button></span>';
      }).join('') + '</div></div>' : '';
      return '<main class="tv-lobby"><div class="tvl-left">' +
        '<div class="join"><div id="qr" class="qr"></div><div class="join-txt"><h2>Scan to join</h2>' +
        '<p><b>' + esc(joinUrl.replace(/^https?:\/\//, '')) + '</b></p>' +
        '<p class="hint">' + (GAMES[gameOf(v)] ? GAMES[gameOf(v)].players : '2–8') + ' players</p></div></div>' + // Tutorial lives in the bottom bar only
        '<div class="names">' + v.claims.map(n => {
          const live = on.indexOf(n) >= 0, bot = (v.bots || []).indexOf(n) >= 0;
          return '<div class="name-tile taken">' + av(n, 'xl') + '<b>' + esc(n) + '</b><span>' + (n === v.host ? '' + icon('crown') + ' host · ' : '') + (live ? '✅ ready' : '📵 offline') + '</span>' +
            (!bot ? '<button class="mini eye" data-admin="spectate" data-arg="' + esc(n) + '" title="Make spectator" aria-label="Make spectator">👀</button>' : '') +
            '<button class="mini" data-admin="boot" data-arg="' + esc(n) + '" title="Remove from room" aria-label="Remove from room">' + XSVG + '</button></div>';
        }).join('') + (v.claims.length < (v.seatCap || 8) ? '<div class="name-tile"><span class="av xl join-ico">' + icon('join') + '</span><b>Join</b><span>on your phone</span></div>' : '') + '</div>' + watchPanel + '</div>' +
        '<div class="tvl-right"><h2>Game</h2>' + gamePickHTML(v, 'data-admin') + '<div class="lobby-info">' + (modOf(v) ? '<h2>Table settings</h2>' + modOf(v).lobbyOptsHTML(v, 'data-admin') + seatsHTML(v, 'data-admin') + '<h2>How to play</h2>' + modOf(v).rulesHTML() + '</div></div></main>' :
        packsHTML(v, 'data-admin') + seatsHTML(v, 'data-admin') + '<h2>How to play</h2>' + rulesHTML() +
        (packList(v.packs).length ? '<h2>🆕 Pack cards in this game</h2><div class="ref-grid exp">' + C.reference(packList(v.packs)) + '</div>' : '') + '</div></div></main>');
    }

    function tvGame(v) {
      const on = v.online || [];
      if ((v.dir || 1) !== lastDir) { lastDir = v.dir || 1; dirAt = Date.now(); }
      const flip = Date.now() - dirAt < 900 ? ' flipping' : '', rev = (v.dir || 1) < 0 ? ' rev' : '';
      const arrowH = v.phase === 'play' ? '<i class="dir-ar' + rev + flip + '" aria-hidden="true"></i>' : '';
      const seats = '<section class="seats' + rev + '">' + v.players.map(p => {
        const isTurn = v.turn === p.name && v.phase === 'play';
        const seated = (v.claims || []).indexOf(p.name) >= 0, bot = (v.bots || []).indexOf(p.name) >= 0;
        const backs = Array.from({ length: Math.min(p.count, 12) }, (_, i) => '<i style="--i:' + i + '"></i>').join('');
        return '<div data-seat="' + esc(p.name) + '" class="seat ' + (isTurn ? 'turn ' : '') + (v.phase === 'play' && !isTurn && v.next === p.name ? 'next ' : '') + (p.alive ? '' : 'dead ') + (on.indexOf(p.name) >= 0 ? '' : 'off ') + (v.winner === p.name ? 'winner' : '') + '">' +
          av(p.name, 'lg') + '<div class="seat-name">' + esc(p.name) + (on.indexOf(p.name) >= 0 ? '' : ' <small title="offline">📵</small>') + '</div>' +
          (p.alive ? '<div class="fan">' + backs + '</div><div class="cnt">' + p.count + ' card' + (p.count === 1 ? '' : 's') + (p.blind ? ' · 🙈' : '') + '</div>' +
            (p.marked && p.marked.length ? '<div class="marked" title="Shown by Chỉ Điểm">👁️ ' + p.marked.map(t => C.card(t, { cls: 'mini-card', noDesc: true })).join('') + '</div>' : '')
            : '<div class="boom-badge">👻 GHOST</div>') +
          ((v.away || []).indexOf(p.name) >= 0 && p.alive ? '<div class="bot-badge">' + icon('bot') + ' bot is playing</div>' : '') +
          (isTurn && v.turnsLeft > 1 ? '<div class="turn-badge">×' + v.turnsLeft + ' turns</div>' : '') +
          (v.phase === 'play' && !isTurn && v.next === p.name ? '<div class="next-badge">next</div>' : '') +
          (seated && !bot ? '<button class="mini eye" data-admin="spectate" data-arg="' + esc(p.name) + '" title="Make spectator" aria-label="Make spectator">👀</button>' : '') +
          (seated ? '<button class="mini kick" data-admin="boot" data-arg="' + esc(p.name) + '" title="Remove from room" aria-label="Remove from room">' + XSVG + '</button>' : '') +
          '</div>';
      }).join(arrowH) + '</section>' + (v.phase === 'play' ? '<div class="seat-loop' + rev + flip + '"></div>' : '');

      const d = danger(v);
      const onTable = tbl.groups.length || tbl.sweep;
      // the discard pile shows its newest card that is not still lying on the table (counted from the top: the engine can also
      // slip cards in at the bottom, e.g. an exploded player's hand)
      let top = null;
      if (onTable) {
        const left = {};
        tbl.groups.concat(tbl.sweep ? tbl.sweep.groups : []).forEach(g => { g.cards.forEach(c => { left[c] = (left[c] || 0) + 1; }); if (g.nopes.length) left.nope = (left.nope || 0) + g.nopes.length; });
        for (let i = v.discard.length - 1; i >= 0; i--) { const c = v.discard[i]; if (left[c]) left[c]--; else { top = c; break; } }
        const sw = tbl.sweep;
        if (sw && sw.flights) { const el = now() - sw.t, landed = sw.flights.filter(f => el >= f.d + SWEEP_FLY); if (landed.length) top = landed[landed.length - 1].t; }
      } else top = v.discard[v.discard.length - 1];
      let center = '';
      if (v.phase === 'over') {
        center = '<div class="win-box over2"><div class="ow-left"><h2>' + icon('trophy') + ' ' + esc(v.winner) + ' wins!</h2>' + rankingHTML(v) + '</div>' + highlightHTML(v.highlight) + '</div>';
      } else {
        let status = '' +
          (v.megaPos >= 0 ? '<div class="mega-warn' + (v.megaPos === 0 ? ' top' : '') + '">🎆 Pháo Cụ is face-up <b>' + megaWhere(v) + '</b></div>' : '');
        if (v.pending) {
          status += '<div class="pending"><div>' + describePending(v.pending) + '</div>' +
            (v.pending.nopes ? '<div class="nopes">' + v.pending.nopers.map(n => '<span class="stamp">✋ ' + esc(n) + '</span>').join('') +
              '<em>' + (v.pending.nopes % 2 ? 'Currently BLOCKED' : 'Block was blocked: going through') + '</em></div>' : '') +
            (v.pending.instant ? instantLine(v.pending) : '<div class="hint">Anyone with <b>Đéo!</b> can block it…</div>') + tbar(v.receivedAt + v.pending.ms, E.NOPE_MS) + '</div>';
        } else if (v.prompt) status += '<div class="pending">' + describePrompt(v.prompt) +
          (v.prompt.kind === 'pick' ? pickFan(v.prompt.n, v.prompt.lifted, { big: true }) : v.prompt.kind === 'arrange' ? '<div class="arranging">' + pickFan(v.prompt.n, null) + '</div>' : '') +
          tbar(v.receivedAt + v.prompt.ms, v.prompt.total || 30000) + '</div>';
        else status += (v.turnIdle && v.turnIdle.ms < 20000 ? tbar(v.receivedAt + v.turnIdle.ms, 20000, '' + icon('bot') + ' a bot takes over in') : '');
        const picking = v.prompt && (v.prompt.kind === 'pick' || v.prompt.kind === 'arrange');
        center = (v.phase === 'play' && !picking ? turnHandHTML(v) : '') + playedHTML() + status;
      }
      const table = '<section class="table">' +
        '<div class="pile deck-pile"><div class="stack few' + (v.megaPos >= 0 ? ' has-mega' : '') + '" style="--n:' + Math.min(v.deckCount, 10) + '">' + (v.deckCount ? deckCards(v) : '<div class="empty-pile">Empty</div>') + '</div>' + '<div class="pile-lbl"><b>' + v.deckCount + '</b> card' + (v.deckCount === 1 ? '' : 's') + ' left' + (v.deckCount && v.lethal >= v.deckCount ? '<br><b class="all-boom">' + (v.deckCount === 1 ? 'and it’s a Pháo!' : 'all Pháo!') + '</b>' : '') + '</div>' +
        '<div class="danger"><div class="danger-bar"><i style="width:' + Math.min(100, d * 2) + '%"></i></div>🧨 ' + v.bombs + ' Pháo' + (v.megaIn ? ' + 🎆' : '') + ' · <b>' + d + '%</b> boom risk</div>' +
        '</div>' +
        '<div class="center' + (v.prompt && (v.prompt.kind === 'pick' || v.prompt.kind === 'arrange') ? ' compact' : '') + (v.pending || v.prompt ? ' busy' : '') + '">' + center + '</div>' +
        '<div class="pile discard-pile">' + (top ? C.card(top, { cls: 'tv-top' }) : '<div class="empty-pile">Discard pile</div>') + '<div class="pile-lbl">Discard pile</div></div>' +
        '</section>';
      const logH = '<aside class="tv-log"><h3>Play-by-play</h3>' + v.log.slice(-14).reverse().map((l, i) => '<div class="ll' + (i === 0 ? ' new' : '') + '">' + esc(l) + '</div>').join('') + '</aside>';
      return '<main class="tv-main">' + seats + '<div class="tv-mid">' + table + logH + '</div></main>';
    }

    /* ---- the table ----
       The player on turn holds their hand up (backs; the cards they lift on their phone rise). Played cards fly out of the player's seat,
       flip face-up and slap down (harder for bigger cards). A Đéo! lands beside the play it targets; when the Đéo! window closes the
       Đéo! cards settle on top of it and the play reads CANCELLED (odd number of Đéo!) or GOES THROUGH. The newest pile is marked LAST.
       When the turn passes, the piles fly to the discard pile in the order they were played; until then the discard pile shows what
       was on top before this turn, so nothing appears twice. */
    const tbl = { groups: [], sweep: null, holds: null, base: null, prevLen: 0 };
    const IMPACT = { attack: 1.5, targeted: 1.5, catomic: 1.5, blind: 1.3, garbage: 1.25, favor: 1.15, mark: 1.15, superskip: 1.1, reverse: 1.05, shuffle: 0.95, swap: 0.95, future: 0.85, bigfuture: 0.9, alter: 0.9, bigalter: 0.95, bottom: 0.9, skip: 0.85 };
    const impactOf = e => e.type === 'nope' ? 1.4 : e.count >= 5 ? 1.45 : e.count >= 2 ? 1.15 + 0.08 * e.count : (IMPACT[e.card] || 1);
    const tableCards = () => tbl.groups.reduce((n, g) => n + g.cards.length + g.nopes.length, 0);
    function tableAdd(e, live) {
      if (!tbl.groups.length && !tbl.sweep) tbl.base = live ? tbl.prevLen : null;
      const t = live ? now() : 0;
      if (e.type === 'nope') {
        const g = tbl.groups.slice().reverse().find(x => !x.res);
        if (g) g.nopes.push({ seq: e.seq, by: e.by, t, from: live ? null : 'none' });
      } else {
        const cards = e.cards || Array.from({ length: e.count || 1 }, () => e.card);
        tbl.groups.push({ seq: e.seq, by: e.by, target: e.target || null, cards, imp: impactOf(e), t, nopes: [], res: null, from: live ? null : 'none' });
        if (tbl.groups.length > 6) tbl.groups.shift();
      }
      if (live && impactOf(e) >= 1.35) setTimeout(() => { document.body.classList.add('quake-s'); setTimeout(() => document.body.classList.remove('quake-s'), 380); }, 420);
    }
    function tableResolve(live) { // the Đéo! window is over: every open pile is settled
      let changed = false;
      tbl.groups.forEach(g => { if (!g.res) { g.res = { t: live ? now() : 0, cancel: g.nopes.length % 2 === 1 }; changed = true; } });
      return changed;
    }
    function tableTurn() {
      // an instant card's play event can come right after the turn change in the same update, so the cut is taken once the update is in
      setTimeout(() => tableSweepAt(lastSeq), 0);
    }
    const SWEEP_STEP = 260, SWEEP_FLY = 520; // ms between cards leaving the table, and each card's flight to the discard pile
    function tableSweepAt(seq) {
      const last = tbl.groups.reduce((m, g) => Math.max(m, g.t, g.res ? g.res.t : 0, ...g.nopes.map(n => n.t)), 0), wait = Math.max(0, last + 1600 - now());
      setTimeout(() => {
        const out = tbl.groups.filter(g => g.seq <= seq);
        if (!out.length) return;
        if (out.some(g => !g.res)) { setTimeout(() => tableSweepAt(seq), 300); return; } // a Đéo! window is still open: let it settle (and show) first
        // measure where each card lies now and where the discard pile is, then let them go one by one, oldest first
        const pile = document.querySelector('.discard-pile .card, .discard-pile .empty-pile'), pr = pile && pile.getBoundingClientRect();
        const cards = [];
        out.forEach(g => {
          const el = document.querySelector('[data-g="' + g.seq + '"]');
          const base = el ? Array.from(el.querySelectorAll('.tpg-cards > .tp .tp-f .card')) : [];
          g.cards.forEach((c, k) => cards.push({ t: c, seq: g.seq + k / 100, el: base[k] }));
          g.nopes.forEach(n => { const ne = document.querySelector('[data-n="' + n.seq + '"] .card'); cards.push({ t: 'nope', seq: n.seq, el: ne }); });
        });
        cards.sort((a, b) => a.seq - b.seq);
        const flights = cards.map((c, i) => {
          const r = c.el ? c.el.getBoundingClientRect() : pr, w = c.el ? c.el.offsetWidth : 100;
          return { t: c.t, x: r.left + r.width / 2, y: r.top + r.height / 2, w, dx: pr ? pr.left + pr.width / 2 - (r.left + r.width / 2) : 0, dy: pr ? pr.top + pr.height / 2 - (r.top + r.height / 2) : 0,
            k: pr && w ? pr.width / w : 0.8, d: i * SWEEP_STEP };
        });
        tbl.groups = tbl.groups.filter(g => g.seq > seq);
        const sw = tbl.sweep = { groups: out, flights, t: now() };
        rerender();
        flights.forEach(f => setTimeout(() => { if (tbl.sweep === sw) { sfx('blip', 0.35); rerender(); } }, f.d + SWEEP_FLY));
        setTimeout(() => { if (tbl.sweep === sw) { tbl.sweep = null; if (!tbl.groups.length) tbl.base = null; rerender(); } }, (flights.length - 1) * SWEEP_STEP + SWEEP_FLY + 450);
      }, wait);
    }
    function tableInit(evs, v) { // joining mid-turn: lay down what was played since the turn began, no animation
      let k = -1; evs.forEach((e, i) => { if (e.type === 'turn') k = i; });
      evs.slice(k + 1).forEach(e => { if (e.type === 'play' || e.type === 'nope') tableAdd(e, false); });
      if (!v.pending) tableResolve(false);
      else tbl.groups.slice(0, -1).forEach(g => { g.res = { t: 0, cancel: g.nopes.length % 2 === 1 }; });
      tbl.base = tbl.groups.length ? (v.discardCount != null ? v.discardCount : (v.discard || []).length) - tableCards() : null;
    }
    // where each new card starts its flight: the centre of the seat of whoever played it
    function tableAim() {
      const fly = (item, el) => {
        if (item.from || !el) return;
        const seat = document.querySelector('.seat[data-seat="' + CSS.escape(item.by) + '"]');
        if (!seat) { item.from = 'none'; return; }
        const a = seat.getBoundingClientRect(), b = (el.classList.contains('tpn') ? el.parentElement : el).getBoundingClientRect(); // measure an untransformed box
        item.from = { x: Math.round(a.left + a.width / 2 - (b.left + b.width / 2)), y: Math.round(a.top + a.height / 2 - (b.top + b.height / 2)) };
        el.style.setProperty('--fx', item.from.x + 'px'); el.style.setProperty('--fy', item.from.y + 'px');
      };
      tbl.groups.forEach(g => {
        fly(g, document.querySelector('[data-g="' + g.seq + '"]'));
        g.nopes.forEach(n => fly(n, document.querySelector('[data-n="' + n.seq + '"]')));
      });
    }
    function turnHandHTML(v) {
      const p = v.players.find(x => x.name === v.turn);
      if (!p || !p.alive) return '';
      const held = tbl.holds && tbl.holds.name === p.name ? tbl.holds.idx : [], n = Math.min(p.count, 16);
      return '<div class="tz"><div class="tz-who">' + av(p.name, 'sm') + '<b>' + esc(p.name) + '</b>' + (v.turnsLeft > 1 ? ' <i class="tz-x">×' + v.turnsLeft + ' turns</i>' : '') + '</div>' +
        '<div class="tz-hand" style="--n:' + n + '">' + Array.from({ length: n }, (_, i) => '<i class="tzc' + (held.indexOf(i) >= 0 ? ' up' : '') + '" style="--i:' + i + '">' + C.back() + '</i>').join('') + '</div></div>';
    }
    function playedHTML() {
      const t = now();
      const from = it => it.from && it.from !== 'none' ? '--fx:' + it.from.x + 'px;--fy:' + it.from.y + 'px;' : '';
      // Glows: gold breathing on the newest card(s) while their Đéo! window is open; once settled, a blue glow marks the
      // newest pile that actually took effect (a cancelled play gets none, the next play that goes through takes it).
      const lastSeq = tbl.groups.reduce((m, g) => Math.max(m, g.seq, ...g.nopes.map(n => n.seq)), 0);
      const eff = tbl.groups.filter(g => g.res && !g.res.cancel).reduce((m, g) => Math.max(m, g.seq), -1);
      const groupHTML = (g, i, sweeping) => {
        const age = g.t ? t - g.t : 1e9, live = age < 1400 && !sweeping;
        const r = g.res, rAge = r && r.t ? t - r.t : 1e9;
        const cancel = r && r.cancel, under = r && !cancel && g.nopes.length; // an even number of Đéo! cancel each other out: they tuck under the play
        const beside = g.nopes.length && !r;
        const nopes = g.nopes.map((n, j) => {
          const nAge = n.t ? t - n.t : 1e9;
          return '<div class="tpn' + (nAge < 1400 && !sweeping ? ' slap' : '') + (n.seq === lastSeq && !r && !sweeping ? ' breathe' : '') + '" data-n="' + n.seq + '" style="--j:' + j + ';--imp:1.4;--d:' + (-nAge) + 'ms;' + from(n) + '">' + C.card('nope', { noDesc: true }) + '</div>';
        }).join('');
        return '<div class="tpg' + (g.seq === lastSeq && !r && !sweeping ? ' breathe' : '') + (g.seq === eff && !sweeping ? ' effect' : '') + (beside ? ' aimed' : '') + (cancel ? ' cancel' : '') + (under ? ' under' : '') + '" data-g="' + g.seq + '"' +
          ' style="--imp:' + g.imp + ';--sd:' + (i * 140) + 'ms;--rd:' + (rAge < 2000 ? -rAge : -5000) + 'ms;' + from(g) + '">' +
          '<div class="tpg-cards">' + g.cards.map((c, k) =>
            '<div class="tp' + (live ? ' slap' : '') + '" style="--i:' + k + ';--k:' + g.cards.length + ';--d:' + (k * 90 - age) + 'ms"><div class="tp-in"><div class="tp-f">' + C.card(c, { noDesc: true }) + '</div><div class="tp-b">' + C.back() + '</div></div></div>').join('') +
          (nopes ? '<div class="tp-nopes' + (cancel ? ' merged' : under ? ' tucked' : '') + '">' + nopes + (under ? '<b class="tp-nres">Cancelled</b>' : '') + '</div>' : '') +
          (cancel ? '<b class="tp-res">Cancelled</b>' : '') + '</div>' +
          '<div class="tpg-cap">' + av(g.by, 'sm') + esc(g.by) + (g.target ? ' → ' + esc(g.target) : '') +
          (g.nopes.length ? ' <span class="tp-nb">✋' + g.nopes.map(n => esc(n.by)).join(' ✋') + '</span>' : '') + '</div></div>';
      };
      const sw = tbl.sweep;
      const flying = sw && sw.flights ? '<div class="sweep-layer">' + sw.flights.map((f, i) => {
        const left = f.d + SWEEP_FLY - (t - sw.t);
        return left < -200 ? '' : '<div class="flight" style="left:' + f.x + 'px;top:' + f.y + 'px;--fw:' + f.w + 'px;--dx:' + f.dx + 'px;--dy:' + f.dy + 'px;--k:' + f.k + ';--d:' + (f.d - (t - sw.t)) + 'ms;--z:' + (i + 1) + '">' + C.card(f.t, { noDesc: true }) + '</div>';
      }).join('') + '</div>' : '';
      if (!tbl.groups.length && !sw) return '<div class="tv-played empty"></div>';
      return '<div class="tv-played">' + flying +
        tbl.groups.map((g, i) => groupHTML(g, i, false)).join('') + '</div>';
    }

    // ---- big screen effects ----
    const fxQ = []; let fxBusy = false, lastFxView = null, curView = null;
    const PLAY_SFX = { attack: 'attack', targeted: 'targeted', skip: 'skip', reverse: 'flick', bottom: 'bottom', favor: 'favor', future: 'flick', alter: 'flick', shuffle: 'flick', superskip: 'skip', catomic: 'attack', blind: 'miss', mark: 'peek' };
    function fx(e) {
      if (e.type === 'lobby' || e.type === 'start') { tbl.groups = []; tbl.sweep = null; tbl.base = null; }
      if (e.type === 'lobby') return;
      if (e.type === 'draw') { sfx('draw'); return; }
      if (e.type === 'play' || e.type === 'nope') { tableAdd(e, true); setTimeout(rerender, 0); }
      if (e.type === 'turn') { tbl.holds = null; tableTurn(); }
      fxQ.push(e); runFx();
    }
    function runFx() {
      if (fxBusy || !fxQ.length) return;
      const e = fxQ.shift(), v = curView || {};
      const long = { explode: 2800, bomb: 1700, win: 3500, play: 1700, turn: 1100, mega: 2200, megaPlaced: 2200, reverse: 1600 }[e.type] || 1500;
      const dur = fxQ.length > 2 ? 600 : long;
      fxBusy = true;
      let html = '', cls = 'fx-' + e.type;
      switch (e.type) {
        case 'start': html = '<div class="fx-big">🧨 Let’s go!</div>'; sfx('start'); break;
        case 'play':
          // the cards slap onto the table (tableAdd); effects that follow wait for them to land
          sfx('flick'); if (e.count === 1 && PLAY_SFX[e.card] && PLAY_SFX[e.card] !== 'flick') setTimeout(() => sfx(PLAY_SFX[e.card]), 120);
          setTimeout(() => { fxBusy = false; runFx(); }, 700); return;
        case 'playOld':
          html = '<div class="fx-cards' + (e.count > 3 ? ' many' : '') + '">' + (e.cards || Array.from({ length: e.count }, () => e.card)).map(t => C.card(t, { cls: 'fx-card' })).join('') + '</div>' +
            '<div class="fx-cap">' + av(e.by, 'md') + ' ' + esc(e.by) + (e.target ? ' → ' + esc(e.target) : '') + (e.kind === 'triple' ? ' (secret card 🤐)' : '') + '</div>';
          sfx('flick'); if (e.count === 1 && PLAY_SFX[e.card] && PLAY_SFX[e.card] !== 'flick') setTimeout(() => sfx(PLAY_SFX[e.card]), 120); break;
        case 'nope': sfx('nope'); setTimeout(() => { fxBusy = false; runFx(); }, 700); return;
        case 'nopeOld': html = '<div class="fx-stamp">ĐÉO!</div><div class="fx-cap">' + esc(e.by) + (e.nopes > 1 ? ' blocks the block!' : ' blocks it!') + '</div>'; sfx('nope'); break;
        case 'blocked': sfx('blocked'); fxBusy = false; runFx(); return; // the pile on the table says CANCELLED
        case 'bomb':
          if (e.mega) { html = C.card('mega', { cls: 'fx-card shake' }) + '<div class="fx-cap">' + esc(e.by) + ' drew the face-up PHÁO CỤ!!</div>'; sfx('rocket'); break; }
          html = C.card('bomb', { cls: 'fx-card shake' }) + '<div class="fx-cap">' + esc(e.by) + ' drew a PHÁO!!</div>'; sfx('fuse'); if (e.saved) fxQ.unshift({ type: 'saved', by: e.by }); break;
        case 'saved': html = C.card('defuse', { cls: 'fx-card' }) + '<div class="fx-cap">💦 Saved by the Xô Nước!</div>'; sfx('saved'); break;
        case 'explode':
          html = '<div class="boomfx tvboom">' + boomStage(e.by, e.mega) + '</div><div class="fx-cap huge">' + (e.mega ? 'MEGA BOOM! ' : 'BOOM! ') + esc(e.by) + ' is out!</div>';
          sfx(e.mega ? 'megaBoom' : 'explode'); document.body.classList.add('quake'); setTimeout(() => document.body.classList.remove('quake'), 900); break;
        case 'mega': cls += ' fx-explode-lite'; html = C.card('mega', { cls: 'fx-card shake' }) + '<div class="fx-cap">🎆 ' + esc(e.by) + ' drew the PHÁO CỤ!</div><div class="fx-cap">No Xô Nước can stop it. It goes back FACE-UP</div>'; sfx('rocket'); break;
        case 'megaPlaced': html = '<div class="fx-big">🎆</div><div class="fx-cap huge">Pháo Cụ is face-up</div><div class="fx-cap">' + megaWhere(v) + ': whoever draws it is OUT</div>'; sfx('megaPlaced'); break;
        case 'reverse': html = '<div class="fx-big spin-once">🔄</div><div class="fx-cap huge">Quay Xe!</div><div class="fx-cap">Turn order reversed</div>'; sfx('reverse'); break;
        case 'altered': html = '<div class="fx-big">🔮</div><div class="fx-cap">' + esc(e.by) + ' changed the future…</div>'; sfx('alter'); break;
        case 'hide': html = '<div class="fx-big">🤫</div><div class="fx-cap">' + esc(e.by) + ' hid the Pháo somewhere in the deck…</div>'; sfx('hide'); break;
        case 'shuffle': html = '<div class="fx-shuffle">' + C.back() + C.back() + C.back() + '</div><div class="fx-cap">Deck shuffled!</div>'; sfx('shuffle'); break;
        case 'peek': html = '<div class="fx-big">🔮</div><div class="fx-cap">' + esc(e.by) + (e.alter ? ' is changing the future…' : ' sees the future…') + '</div>'; sfx('peek'); break;
        case 'give': html = '<div class="fx-big">🧧</div><div class="fx-cap">' + esc(e.from) + ' chose a card to give ' + esc(e.to) + '</div>'; sfx('give'); break;
        case 'arrange': html = '<div class="fx-shuffle">' + C.back() + C.back() + C.back() + '</div><div class="fx-cap">' + esc(e.from) + ' hides their hand… ' + esc(e.to) + ' will pick one!</div>'; sfx('shuffle'); break;
        case 'present': fxBusy = false; runFx(); return;
        case 'steal': html = '<div class="fx-big">' + (e.hit ? '🫳' : '🙅') + '</div><div class="fx-cap">' + esc(e.by) + (e.hit ? ' steals from ' : ' comes up empty from ') + esc(e.from) + '</div>'; sfx(e.hit ? 'steal' : 'miss'); break;
        case 'dig': html = C.card(e.card, { cls: 'fx-card' }) + '<div class="fx-cap">♻️ ' + esc(e.by) + ' takes a ' + L[e.card] + ' from the discard pile</div>'; sfx('give'); break;
        case 'turn': sfx('turn'); fxBusy = false; runFx(); return; // the turn wheel shows it
        case 'turnOld': cls += ' quick'; html = av(e.who, 'xxl') + '<div class="fx-cap huge">' + esc(e.who) + (e.again ? ' goes again!' : '’s turn') + (e.turns > 1 ? ' ×' + e.turns : '') + '</div>' + (e.again ? '<div class="fx-cap">still owes ' + e.turns + ' more turn' + (e.turns > 1 ? 's' : '') + '</div>' : ''); sfx('turn'); break;
        case 'kick': html = '<div class="fx-big">🚪</div><div class="fx-cap">' + esc(e.who) + ' left the game</div>'; sfx('kick'); break;
        case 'ghost': cls += ' fx-ghost'; html = '<div class="fx-big ghost-float">👻</div><div class="fx-cap huge">Oooo…</div><div class="fx-cap">A ghost used a secret power. Which one? Nobody knows…</div>'; sfx('ghost'); break;
        case 'ghostgift': cls += ' fx-ghost'; html = '<div class="fx-big ghost-float">👻🧧</div>' + C.card(e.card, { cls: 'fx-card' }) + '<div class="fx-cap">Lì Xì từ cõi âm! ' + esc(e.by) + '’s ghost gives ' + esc(e.to) + ' a ' + L[e.card] + '</div>'; sfx('ghost'); setTimeout(() => sfx('give'), 500); break;
        case 'swap': html = '<div class="fx-big spin-once">🔃</div><div class="fx-cap huge">Đầu Đuôi!</div><div class="fx-cap">Top and bottom cards swapped</div>'; sfx('reverse'); break;
        case 'catomic': html = '<div class="fx-big">🏠🧨</div><div class="fx-cap huge">Pháo Lên Nóc!</div><div class="fx-cap">All ' + e.n + ' Pháo are on TOP of the deck now</div>'; sfx('fuse'); break;
        case 'mark': html = C.card(e.card, { cls: 'fx-card' }) + '<div class="fx-cap">👁️ Chỉ Điểm! ' + esc(e.target) + ' is holding this. Everyone can see it</div>'; sfx('peek'); break;
        case 'blind': html = '<div class="fx-big">🙈</div><div class="fx-cap huge">Bịt Mắt!</div><div class="fx-cap">' + esc(e.target) + ' plays the next turn blindfolded</div>'; sfx('miss'); break;
        case 'garbage': html = '<div class="fx-big">🗑️</div><div class="fx-cap huge">Gom Rác!</div><div class="fx-cap">Everyone throws one card into the deck</div>'; sfx('shuffle'); break;
        case 'win': html = '<div class="confetti">' + Array.from({ length: 60 }, (_, i) => '<i style="--x:' + Math.random() * 100 + ';--d:' + (Math.random() * 2 + 1.5) + 's;--h:' + Math.floor(Math.random() * 360) + ';--dl:' + Math.random() + 's"></i>').join('') + '</div>' +
          av(e.who, 'xxl') + '<div class="fx-cap huge">' + icon('trophy') + ' ' + esc(e.who) + ' WINS!</div>'; sfx('win'); break;
        default: fxBusy = false; runFx(); return;
      }
      $fx.className = 'on ' + cls; lastFxView = v;
      $fx.innerHTML = paint('<div class="fx-in">' + html + '</div>');
      setTimeout(() => { $fx.className = ''; $fx.innerHTML = ''; fxBusy = false; runFx(); }, dur);
    }

    rerender();
  }

  /* =====================================================================
     PHONE / PLAYER
     ===================================================================== */
  function startPlayer(code) {
    document.body.className = 'phone-body';
    const nhap = code === 'NHAP';                    // a practice round leaves no trace: no seat, no history
    if (!nhap) store('phao-room', { code, t: Date.now() });
    let clientId = params.get('cid') || load('phao-cid'); // ?cid= lets one browser test several players
    if (!clientId) { clientId = 'c' + Math.random().toString(36).slice(2, 12); store('phao-cid', clientId); }

    let link = null, view = null, status = 'Connecting…', wantGame = params.get('game');
    let autoClaimed = false, seatAsked = false, namesShown = false; // the name list opens by itself once: people did not see they had to tap “Join as…”
    const askName = () => { if (nhap || namesShown || !view || view.me || ui) return; namesShown = true; ui = { kind: 'names' }; render(); };
    const SHELL_UI = { room: 1, share: 1, names: 1, seats: 1, hostmenu: 1, giveup: 1 }; // the room's own popups (menu, Share, Join as…, Đổi chỗ ngồi, host actions): a state update never closes them
    // the game and its settings are the host's call, like Start (anyone can take the host role from the menu)
    const HOST_PICKS = { game: 1, gopts: 1, pkopts: 1, pack: 1 };
    const amHost = () => !!view && (!!view.demo || (!(view.claims || []).length && !view.watching) || (!!view.me && view.host === view.me));
    const watchView = v => v.watching ? Object.assign({}, v, { me: null, watchMe: v.me }) : v;
    let sel = new Set(), ui = null, receivedAt = 0, lastNotice = null, lastEvent = null, lastTurnKey = '', guide = false, lastPromptKey = '', alterOrder = [], arrangeOrder = [], lastLiftSeen = null, selfWatchAt = 0;
    let reactOpen = false, reactTimer = null, blindMin = null, blindKey = '', clubNames = [], gaveUpAsked = null;
    let lastDir = 1, dirAt = 0, lastHold = '', phHold = null, phSeenPlay = null, ghostKey = '', ghostIntroEnd = 0;
    if (!(window.Trial && Trial.game)) api('/api/club').then(b => { clubNames = (b.players || []).map(r => r.name); if (view && !view.me) render(); }).catch(() => {});
    /* Ván nháp over the room: a frame with its own private table (trial/trial.js), so the seat and the connection stay.
       The real game starting closes it. */
    let nhapEl = null;
    function openNhap(g) {
      if (nhapEl) return;
      nhapEl = document.createElement('iframe'); nhapEl.className = 'nhap-frame'; nhapEl.title = nhapWord(); nhapEl.allow = 'autoplay';
      nhapEl.src = baseUrl() + '?trial=' + g + '&in=1' + (I18.en ? '&lang=en' : '');
      document.body.appendChild(nhapEl); document.documentElement.classList.add('nhap-on');
      history.pushState({ nhap: 1 }, ''); send({ type: 'practice', on: true });
    }
    function closeNhap(popped) {
      if (!nhapEl) return;
      nhapEl.remove(); nhapEl = null; document.documentElement.classList.remove('nhap-on');
      if (!popped && history.state && history.state.nhap) history.back();
      send({ type: 'practice', on: false }); render();
    }
    if (!nhap) {
      addEventListener('popstate', () => closeNhap(true)); // the phone's back button leaves the practice, not the room
      addEventListener('message', e => {
        if (!nhapEl || e.origin !== location.origin || e.source !== nhapEl.contentWindow || !e.data) return;
        if (e.data.nhap === 'close') closeNhap();
        else if (e.data.nhap === 'done') store('ba-nhap', Object.assign({}, load('ba-nhap'), { [String(e.data.game)]: 1 }));
      });
    }
    function send(m) { if (!link || !link.send(m)) toast('Not connected — reconnecting…'); }

    function onMsg(m) {
      if (window.Chat && Chat.onMsg(m)) return; // chat / chatlog: their own channel, never the game state
      if (m.type === 'react') { flyReact(m, false); if (m.name !== (view && view.me)) buzz(15); return; }
      if (m.type === 'hold') { phHold = { name: m.name, idx: m.idx || [] }; if (view && !view.tvs) render(); return; }
      if (m.type === 'cheat-peek') { ui = { kind: 'peek', cards: m.cards, cheat: m.count }; render(); return; }
      if (m.type === 'kicked') {
        store('ba-seat', null); autoClaimed = true; namesShown = true;
        ui = view && view.phase !== 'lobby' ? { kind: 'names' } : null;
        sel.clear(); reactOpen = false;
        toast(sym('icons/remove') + ' The host removed you from the room', 4000);
        if (view) { view = Object.assign({}, view, { me: null, watching: false }); render(); }
        return;
      }
      if (m.type === 'error') {
        if (/^Chậm tay!/.test(m.msg)) { nudgeNope(m.msg); return; } // someone else's Đéo! landed first
        if (Date.now() - nopeSentAt < 3000 && /block|Đéo/.test(m.msg)) { nudgeNope(); return; }
        toast('⚠️ ' + esc(m.msg)); if (seatAsked) { seatAsked = false; askName(); } return; // your old seat is gone: pick again
      }
      if (m.type !== 'state') return;
      const prev = view;
      view = m.view; receivedAt = Date.now(); view.receivedAt = receivedAt;
      hostToast(prev, view);
      if (nhapEl && (!prev || prev.phase !== 'play') && view.phase === 'play') { closeNhap(); toast('▶ <span data-raw>' + (I18.en ? 'The real game is on!' : 'Vào ván thật!') + '</span>', 3000); }
      if (prev && prev.phase === 'play' && view.phase === 'play' && view.gaveUp) view.gaveUp.filter(n => n !== view.me && (prev.gaveUp || []).indexOf(n) < 0).forEach(n => toast('🏳️ <b>' + esc(n) + '</b> xin thua'));
      if (prev && prev.me && !prev.watching && view.watching && prev.me === view.me) {
        if (Date.now() - selfWatchAt > 3000) toast('👀 The host made you a spectator', 3600);
        selfWatchAt = 0;
      }
      if (!nhap) {
      if (view.phase === 'play' && view.gameId && (!prev || prev.phase !== 'play' || prev.gameId !== view.gameId)) markPlayed(view.gameId);
      noteRoom(code, view.gameId, false);
      const prof = profile();
      if (view.me && prof.name !== view.me) { prof.name = view.me; saveProfile(prof); } // the profile page and club history use it; a new room never does
      if (view.me) { const st = load('ba-seat'); if (!st || st.code !== code || st.name !== view.me) store('ba-seat', { code, name: view.me }); }
      if (view.me && ui && ui.kind === 'names') ui = null; // picked: the name list closes
      // Only the SAME room remembers you (a reload keeps your seat); a new room always asks who you are.
      const seat = load('ba-seat');
      if (!view.me && !autoClaimed && seat && seat.code === code && seat.name) {
        autoClaimed = true; // once per visit
        const lower = String(seat.name).toLowerCase(), on = (view.online || []).map(n => n.toLowerCase());
        if (on.indexOf(lower) < 0) { seatAsked = true; send({ type: 'claim', name: seat.name, key: prof.key }); }
      }
      if (view.me) seatAsked = false; else if (!seatAsked) askName();
      // a link that picked the game (?room=CODE&game=poker): switch the fresh room to it once
      if (wantGame && view.phase === 'lobby' && GAMES[wantGame]) { if (gameOf(view) !== wantGame) send({ type: 'admin', kind: 'game', arg: wantGame }); wantGame = null; history.replaceState(null, '', baseUrl() + '?room=' + code); }
      }
      if (modOf(view) && view.phase !== 'lobby') {
        const evs = view.events || [], first = lastEvent === null;
        if (first) lastEvent = evs.length ? evs[evs.length - 1].seq : 0;
        const modV = watchView(view);
        modOf(view).onEvents(evs.filter(e => e.seq > lastEvent), modV, pkCtx(), first);
        if (evs.length) lastEvent = Math.max(lastEvent, evs[evs.length - 1].seq);
        if (!view.watching && view.turn === view.me && view.options && (!prev || prev.turn !== view.me || prev.handNo !== view.handNo || prev.street !== view.street)) { buzz(200); sfx('yourturn', 0.6); }
        if (view.phase !== 'play' && ui && !SHELL_UI[ui.kind]) ui = null;
        render(); return;
      }
      // drop selections no longer in hand
      const ids = new Set(view.hand.map(c => c.id));
      sel.forEach(id => { if (!ids.has(id)) sel.delete(id); });
      if (view.phase !== 'play') { sel.clear(); if (ui && ui.kind !== 'peek' && !SHELL_UI[ui.kind]) ui = null; }
      // private notices
      const ns = view.notices || [];
      if (lastNotice === null || (prev && prev.game !== view.game)) lastNotice = ns.length ? ns[ns.length - 1].seq : 0;
      ns.forEach(n => {
        if (n.seq <= lastNotice) return;
        lastNotice = n.seq;
        if (n.kind === 'peek') { ui = { kind: 'peek', cards: n.cards }; sfx('peek', 0.7); }
        else { sfx(n.kind === 'lost' ? 'miss' : n.kind === 'miss' ? 'miss' : n.kind === 'got' ? 'give' : 'draw', 0.6); toast('<div class="nt">' + C.card(n.cards[0], { cls: 'mini-card', noDesc: true }) + '<span>' + esc(n.text) + ' <b>' + C.DEFS[n.cards[0]].name + '</b></span></div>', 3200); }
      });
      // public events → light toasts + buzz
      const evs = view.events || [];
      if (lastEvent === null) lastEvent = evs.length ? evs[evs.length - 1].seq : 0;
      evs.forEach(e => {
        if (e.seq <= lastEvent) return;
        lastEvent = e.seq;
        if (e.type === 'explode') {
          const mine = e.by === view.me;
          boomFX(e.by, { big: mine, me: mine, mega: e.mega });
          if (mine) { buzz([300, 100, 300]); sfx(e.mega ? 'megaBoom' : 'explode', 0.5); } else { buzz(80); sfx('explode', 0.25); }
        }
        else if (e.type === 'nope' && e.by !== view.me) { if (Date.now() - nopeSentAt > 3000) toast('✋ <b>' + esc(e.by) + '</b> played Đéo!'); sfx('nope', 0.5); } // my own Đéo! in flight: the nudge (or my Đéo!) says it instead
        else if (e.type === 'play' && e.by !== view.me && view.hand.some(c => c.t === 'nope') && view.inGame) { sfx('blip', 0.8); buzz(60); }
        else if (e.type === 'play' && e.target === view.me) { sfx(e.card === 'targeted' ? 'targeted' : 'favor', 0.6); buzz([80, 60, 80]); }
        else if (e.type === 'reverse') { toast('🔄 Turn order reversed!'); sfx('reverse', 0.5); }
        else if (e.type === 'ghost') { toast('👻 A ghost used a secret power…'); sfx('ghost', 0.5); }
        else if (e.type === 'ghostgift') toast('👻🧧 <b>' + esc(e.by) + '</b>’s ghost gave <b>' + esc(e.to) + '</b> a ' + L[e.card]);
        else if (e.type === 'catomic') { toast('🏠 Pháo Lên Nóc! All Pháo are on top!'); sfx('fuse', 0.5); }
        else if (e.type === 'blind' && e.target === view.me) { toast('🙈 You’re blindfolded for your next turn!'); buzz([200, 100, 200]); }
        else if (e.type === 'mark') toast('👁️ <b>' + esc(e.target) + '</b> holds a ' + L[e.card]);
        else if (e.type === 'megaPlaced') { toast('🎆 Pháo Cụ is face-up: check the TV'); sfx('megaPlaced', 0.5); }
        else if (e.type === 'win') { toast('' + icon('trophy') + ' <b>' + esc(e.who) + '</b> wins!', 4000); sfx('win', e.who === view.me ? 0.8 : 0.4); }
      });
      const tk = view.game + ':' + view.turn + ':' + view.turnsLeft;
      if (view.phase === 'play' && view.turn === view.me && tk !== lastTurnKey && (!prev || prev.turn !== view.me)) { buzz(200); toast('👉 <b>Your turn!</b>'); sfx('yourturn', 0.8); }
      // a game prompt just landed on me (Lì Xì, Mega placement, Đổi Vận)
      const pr = view.prompt, prK = pr ? pr.kind + (pr.from || pr.player) : '';
      if (pr && prK !== lastPromptKey && (pr.from === view.me || pr.player === view.me || (pr.kind === 'pick' && pr.to === view.me))) {
        buzz([100, 50, 100]);
        if (pr.kind === 'alter') alterOrder = (view.alterCards || []).map(c => c.id);
        if (pr.kind === 'arrange') { arrangeOrder = view.hand.map(c => c.id); for (let i = arrangeOrder.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = arrangeOrder[i]; arrangeOrder[i] = arrangeOrder[j]; arrangeOrder[j] = t; } }
      }
      const lf = pr && pr.kind === 'pick' ? pr.lifted : null;
      if (lf != null && lf !== lastLiftSeen && (pr.from === view.me || pr.to === view.me)) { sfx('blip', 0.7); if (pr.from === view.me) buzz(40); }
      lastLiftSeen = lf;
      lastPromptKey = prK;
      lastTurnKey = tk;
      render();
    }
    // A Đéo! that arrived after the window closed, or after someone else's (slow = "Chậm tay! Mít Đéo! trước rồi"):
    // the card shakes "no" and stays in your hand; the button comes back for the new state (Đéo! lại?).
    let nopeSentAt = 0;
    function nudgeNope(slow) {
      sfx('miss', 0.5); buzz([40, 40, 40]);
      nopeSentAt = 0; if (view) render();
      const cards = Array.from(document.querySelectorAll('.in-fan')).filter(e => e.textContent.indexOf('Đéo!') >= 0 || e.textContent.indexOf(I18.t('Đéo!')) >= 0);
      cards.forEach(e => { e.classList.remove('nudge'); void e.offsetWidth; e.classList.add('nudge'); });
      toast(slow ? '<span class="nope-slow">✋ ' + esc(slow) + '</span>' : '✋ Muộn rồi!', slow ? 2400 : 1800);
    }
    function buzz(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* ignore */ } }

    // ---------- selection logic ----------
    function selInfo() {
      const cards = Array.from(sel).map(id => view.hand.find(c => c.id === id)).filter(Boolean);
      if (!cards.length) return null;
      const t = cards[0].t;
      if (t === 'hidden') return cards.length === 1 ? { ok: true, kind: 'hidden', label: '🙈 Try it blind' } : { ok: false, label: 'Blindfolded: one card at a time' };
      if (cards.length === 1) {
        if (E.ACTIONS.indexOf(t) >= 0) return { ok: true, kind: t, label: 'Play ' + L[t], needTarget: E.TARGETED.indexOf(t) >= 0, anyTarget: t === 'targeted' || t === 'blind' };
        if (t === 'charm') return { ok: false, label: 'Keep it, it works by itself' };
        if (t === 'bomb') return { ok: false, label: 'A Pháo can’t be played' };
        if (t === 'nope') return { ok: false, label: 'Đéo! is for blocking others' };
        if (t === 'defuse') return { ok: false, label: 'Xô Nước is used automatically' };
        if (t === E.WILD) return { ok: false, label: 'Pair Nước Mắm with a food card' };
        return { ok: false, label: 'Tap a glowing card to pair' };
      }
      const ct = cards.length <= 3 ? E.comboType(cards) : 'x';
      if (typeof ct !== 'string') {
        if (cards.length === 2) return { ok: true, kind: 'pair', label: 'Play pair → steal', needTarget: true };
        return { ok: true, kind: 'triple', label: 'Play 3 → ask for a card', needTarget: true, needNamed: true };
      }
      const distinct = new Set(cards.map(c => c.t)).size === cards.length;
      if (distinct && fiveOK()) return cards.length === 5 ? { ok: true, kind: 'five', label: 'Play 5 → take from the discard' } : { ok: false, label: (5 - cards.length) + ' more different for 5 different' };
      return { ok: false, label: cards.length <= 3 ? ct : 'Pairs, threes, or 5 different' };
    }

    // ---------- combos: once a card is selected, matching cards join with one tap ----------
    const isFood = t => E.CATS.indexOf(t) >= 0 || t === E.WILD;
    const selCards = () => Array.from(sel).map(id => view.hand.find(c => c.id === id)).filter(Boolean);
    // 5 different: any five cards with different names (never a Pháo; Xô Nước and the charm are too precious to tap in).
    const NO_FIVE = ['bomb', 'mega', 'hidden', 'defuse', 'charm'];
    function fiveOK() { return !!view && (view.discardCount || 0) > 0 && new Set(view.hand.filter(c => NO_FIVE.indexOf(c.t) < 0).map(c => c.t)).size >= 5; }
    function fits(c) {
      const cards = selCards();
      if (!c || !cards.length || sel.has(c.id) || c.t === 'hidden') return false;
      if (cards.length < 3 && typeof E.comboType(cards.concat([c])) !== 'string') return true;
      const types = cards.map(x => x.t);
      return cards.length < 5 && fiveOK() && new Set(types).size === types.length && types.indexOf(c.t) < 0 && NO_FIVE.indexOf(c.t) < 0 && types.every(t => NO_FIVE.indexOf(t) < 0);
    }
    function partners(c) { return view.hand.filter(x => x.id !== c.id && (c.t === E.WILD ? isFood(x.t) : x.t === c.t || (isFood(c.t) && x.t === E.WILD))); }
    function comboTap(id) {
      if (!sel.size || view.blind) return false;
      if (sel.has(id)) { sel.delete(id); sfx('blip', 0.5); render(); return true; }
      const c = view.hand.find(x => x.id === id);
      if (fits(c)) { sel.add(id); sfx('blip', 0.7); buzz(15); render(); return true; }
      return false;
    }

    // ---------- clicks ----------
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-act]');
      if (!el) return;
      const a = el.dataset.act;
      const pre = PREFIX[a.split('-')[0]];
      if (pre && a.indexOf('-') > 0) { MODS()[pre].onAct(a, el, pkCtx()); return; }
      if (HOST_PICKS[a] && view && view.phase !== 'play' && !amHost()) { toast(icon('crown') + ' Only <b>' + esc(view.host || '?') + '</b> (host) picks'); return; } // the server says the same
      if (a === 'gopts') { const o = {}; el.dataset.arg.split(';').forEach(kv => { const p = kv.split('|'); o[p[0]] = p[1]; }); send({ type: 'admin', kind: 'gopts', arg: o }); return; }
      if (a === 'game') { send({ type: 'admin', kind: 'game', arg: el.dataset.arg }); return; }
      if (a === 'pkopts') { const p = el.dataset.arg.split('|'); send({ type: 'admin', kind: 'pkopts', arg: { [p[0]]: p[1] } }); return; }
      if (a === 'claim') {
        const n = el.dataset.name;
        if (el.dataset.takeover && !confirm(n + ' looks offline. Take over this seat?')) return;
        if (ui && ui.kind === 'names') { ui = null; render(); }
        send({ type: 'claim', name: n, key: profile().key });
      } else if (a === 'botadd') send({ type: 'bot', op: 'add' });
      else if (a === 'botrm') { e.stopPropagation(); send({ type: 'bot', op: 'rm', name: el.dataset.name }); }
      else if (a === 'lbkick') { e.stopPropagation(); if (confirm('Remove ' + el.dataset.name + ' from the room?')) send({ type: 'admin', kind: 'boot', arg: el.dataset.name }); }
      else if (a === 'hostmenu') { e.stopPropagation(); ui = { kind: 'hostmenu', name: el.dataset.name, role: el.dataset.role || 'player', bot: el.dataset.bot === '1' }; render(); }
      else if (a === 'host-spectate') {
        const nm = el.dataset.name;
        if (view && view.phase === 'play' && !confirm('Make ' + nm + ' a spectator? They will leave this game (or a bot will finish their seat).')) return;
        ui = null; render(); send({ type: 'admin', kind: 'spectate', arg: nm });
      }
      else if (a === 'host-sit') { ui = null; render(); send({ type: 'admin', kind: 'sit', arg: el.dataset.name }); }
      else if (a === 'host-boot') {
        const nm = el.dataset.name;
        if (!confirm('Remove ' + nm + ' from the room?')) return;
        ui = null; render(); send({ type: 'admin', kind: 'boot', arg: nm });
      }
      else if (a === 'watch') {
        if (view && view.phase === 'play' && !confirm('Watch instead? You will leave this game (or a bot will finish your seat if the game cannot drop a player).')) return;
        selfWatchAt = Date.now(); ui = null; render(); send({ type: 'watch' });
      }
      else if (a === 'sit') { sfx('blip', 0.5); send({ type: 'sit' }); }
      else if (a === 'release' || a === 'notme') {
        if (a === 'notme' && !confirm('Not ' + view.me + '? Pick your name again.')) return;
        store('ba-seat', null); namesShown = false; if (ui) { ui = null; render(); } send({ type: 'release' });
      }
      else if (a === 'joinas') { ui = { kind: 'names' }; render(); }
      else if (a === 'sharebox') { ui = { kind: 'share' }; render(); }
      else if (a === 'seatsbox') { ui = { kind: 'seats' }; render(); }
      else if (a === 'nhap') { ui = null; render(); openNhap(gameOf(view)); }
      else if (a === 'giveupbox') { ui = { kind: 'giveup' }; render(); }
      else if (a === 'giveup') { const on = el.dataset.on === '1'; send({ type: 'concede', on }); if (!on) { ui = null; render(); } }
      else if (a === 'takehost') { ui = null; render(); send({ type: 'takehost' }); }
      else if (a === 'copylink') copyText(baseUrl() + '?room=' + code, 'link', el);
      else if (a === 'copycode') copyText(code, 'mã phòng <b>' + code + '</b>', el);
      else if (a === 'tutorial') Tutorial.open(view && view.packs);
      else if (a === 'ghost') {
        const pw = el.dataset.arg;
        if (pw === 'lixi') { ui = { kind: 'glixi' }; render(); return; }
        const what = { peek: 'peek at the top card', bomb: 'put a Pháo on top of the deck', shuffle: 'shuffle the deck' }[pw];
        if (confirm('Use your one-time ghost power: ' + what + '?')) send({ type: 'ghost', power: pw });
      } else if (a === 'glixi') { send({ type: 'ghost', power: 'lixi', target: el.dataset.name }); ui = null; render(); }
      else if (a === 'junk') send({ type: 'junk', id: +el.dataset.id });
      else if (a === 'react-open') { reactOpen = !reactOpen; render(); }
      else if (a === 'react') {
        send({ type: 'react', e: el.dataset.e }); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
        clearTimeout(reactTimer); reactTimer = setTimeout(() => { reactOpen = false; render(); }, 5000);
      }
      else if (a === 'dig') send({ type: 'dig', t: el.dataset.t });
      else if (a === 'blind-min') { blindMin = true; render(); }
      else if (a === 'blind-open') { blindMin = false; render(); }
      else if (a === 'ghost-claimed') toast('🧨 Gài Pháo was claimed by <b>' + esc(el.dataset.by) + '</b>, the first ghost');
      else if (a === 'start') send({ type: 'start' });
      else if (a === 'back') send({ type: 'back' });
      else if (a === 'again') { if (view && view.phase === 'over' && view.lobbyView) { leftGame = (view.gameId || '') + view.game; sfx('blip', 0.4); send({ type: 'again' }); render(); } else send({ type: 'again' }); }
      else if (a === 'more') { sfx('blip', 0.5); send({ type: 'more' }); }
      else if (a === 'guide') { guide = !guide; render(); }
      else if (a === 'sel') {
        const id = +el.dataset.id;
        if (sel.has(id)) sel.delete(id); else sel.add(id);
        render();
      } else if (a === 'zoom') {
        const id = +el.dataset.id;
        if (comboTap(id)) return; // building a combo: matching cards go straight in
        ui = { kind: 'zoom', id, at: Date.now() }; zoomP = 0; render();
      }
      else if (a === 'znav') zoomStep(+el.dataset.d);
      else if (a === 'pick') {
        const id = +el.dataset.id, c = view.hand.find(x => x.id === id);
        if (sel.has(id)) sel.delete(id);
        else if (c) {
          if (sel.size && !fits(c)) sel.clear(); // "select instead"
          sel.add(id);
        }
        ui = null; render();
      } else if (a === 'playnow') {
        sel.clear(); sel.add(+el.dataset.id); ui = null;
        const si = selInfo();
        if (si && si.ok && si.needTarget) ui = { kind: 'target', si };
        else if (si && si.ok) { send({ type: 'play', ids: Array.from(sel) }); sel.clear(); }
        render();
      } else if (a === 'clear') { sel.clear(); render(); }
      else if (a === 'play') {
        const si = selInfo();
        if (!si || !si.ok) return;
        if (si.needTarget) { ui = { kind: 'target', si }; render(); }
        else { send({ type: 'play', ids: Array.from(sel) }); sel.clear(); render(); }
      } else if (a === 'target') {
        const si = ui && ui.si;
        if (!si) return;
        if (si.needNamed) { ui = { kind: 'named', si, target: el.dataset.name }; render(); }
        else { send({ type: 'play', ids: Array.from(sel), target: el.dataset.name }); sel.clear(); ui = null; render(); }
      } else if (a === 'named') {
        send({ type: 'play', ids: Array.from(sel), target: ui.target, named: el.dataset.t }); sel.clear(); ui = null; render();
      } else if (a === 'draw') { send({ type: 'draw' }); sel.clear(); }
      else if (a === 'nope') { el.disabled = true; el.textContent = 'Sending…'; nopeSentAt = Date.now(); send({ type: 'nope', at: view.pending ? view.pending.nopes : undefined }); } // at: the count I saw, so a near-tie can't flip it
      else if (a === 'give') send({ type: 'give', id: +el.dataset.id });
      else if (a === 'defuse') send({ type: 'defuse', pos: el.dataset.pos });
      else if (a === 'close') { if (ui && ui.kind === 'zoom') zoomClose(); else { ui = null; render(); } }
      else if (a === 'bgclose') { if (e.target === el) { ui = null; render(); } }
      else if (a === 'cheat-mode') { ui = { kind: 'room', cheat: el.dataset.arg }; render(); }
      else if (a === 'cheat') {
        const k = el.dataset.k, arg = el.dataset.arg;
        send({ type: 'cheat', kind: k, arg });
        if (k === 'pkhand' || k === 'pkchips') toast('🛠 Done');
        else if (k === 'give' || k === 'top') toast((k === 'give' ? '🛠 Added ' : '🛠 On top of the deck: ') + '<b>' + C.DEFS[arg].name + '</b>', 1400);
        else if (k !== 'speed' && k !== 'pause' && k !== 'peek' && k !== 'addbot' && k !== 'rmbot') { ui = null; render(); }
      }
      else if (a === 'amove') {
        const i = +el.dataset.i, j = i + (+el.dataset.d);
        if (j >= 0 && j < alterOrder.length) { const t = alterOrder[i]; alterOrder[i] = alterOrder[j]; alterOrder[j] = t; sfx('blip', 0.6); render(); }
      } else if (a === 'adone') send({ type: 'alter', order: alterOrder.slice() });
      else if (a === 'arr-move') {
        const i = +el.dataset.i, j = i + (+el.dataset.d);
        if (j >= 0 && j < arrangeOrder.length) { const t = arrangeOrder[i]; arrangeOrder[i] = arrangeOrder[j]; arrangeOrder[j] = t; sfx('blip', 0.6); render(); }
      } else if (a === 'arr-shuffle') {
        for (let i = arrangeOrder.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = arrangeOrder[i]; arrangeOrder[i] = arrangeOrder[j]; arrangeOrder[j] = t; }
        sfx('shuffle', 0.5); render();
      } else if (a === 'arr-done') send({ type: 'present', order: arrangeOrder.slice() });
      else if (a === 'pk') {
        const i = +el.dataset.i, pr = view.prompt;
        if (!pr || pr.kind !== 'pick') return;
        send(pr.lifted === i || pr.n === 1 ? { type: 'take', i } : { type: 'lift', i });
      }
      else if (a === 'room') { ui = { kind: 'room' }; render(); }
      else if (a === 'pack') { const p = el.dataset.arg.split('|'); send({ type: 'admin', kind: 'pack', arg: { pack: p[0], on: p[1] === '1' } }); }
      else if (a === 'seat') { const p = el.dataset.arg.split('|'); send({ type: 'admin', kind: 'seat', arg: { name: p[0], d: +p[1] } }); }
      else if (a === 'seats-shuffle') send({ type: 'admin', kind: 'seats-shuffle' });
      else if (a === 'abort') { if (confirm('End this game for everyone and go back to the lobby?')) { send({ type: 'admin', kind: 'abort' }); ui = null; render(); } }
      else if (a === 'kick') { if (confirm('Remove ' + el.dataset.name + ' from this game?')) { send({ type: 'admin', kind: 'kick', arg: el.dataset.name }); ui = null; render(); } }
      else if (a === 'sound') { const on = Sound.toggle(); toast(on ? '🔊 Sound on' : '🔇 Sound off'); render(); }
      else if (a === 'home') { if (nhap && Trial.leave()) return; const from = nhap && params.get('from'); location.href = baseUrl() + (from ? '?room=' + encodeURIComponent(from) : ''); }
    });
    document.addEventListener('submit', e => {
      if (e.target.id !== 'namef' && e.target.id !== 'namef2') return;
      e.preventDefault();
      const pop = e.target.id === 'namef2', n = E.cleanName(document.getElementById(pop ? 'newname2' : 'newname').value);
      if (n) send({ type: 'claim', name: n, key: profile().key });
      else if (pop) document.getElementById('newname2').focus();
      else { ui = { kind: 'names' }; render(); } // nothing typed: "Join as…" opens every known name
    });

    // ---------- Đổi Vận: drag a card to a slot; the cards in between slide over to make way ----------
    /* Zoomed card = a strip of the real cards, lifted out of the hand. zoomP is how far the strip has slid
       (-1 = the next card is in the middle, +1 = the previous one). Every card's pose comes from its distance to the
       middle (o), so dragging slides them all continuously: the middle card sinks back into the hand while its neighbour
       rises out of it, under your finger. Letting go glides on to where it was heading (with the finger's speed);
       only then does the state change — to exactly what is on screen, so nothing jumps. */
    let zoomDrag = null, zoomP = 0, zoomAnim = null;
    function zoomPose(o) {
      const a = Math.abs(o), sg = o < 0 ? -1 : 1, m = Math.min(a, 1), x = Math.max(0, a - 1);
      const tx = sg * (m * 64 + x * 48), ty = 73 * Math.pow(m, 1.5) + x * 6, rot = sg * (m * 11 + x * 7), sc = 1 - 0.14 * m;
      return 'transform:translate(' + tx.toFixed(2) + '%,' + ty.toFixed(2) + '%) rotate(' + rot.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ');' +
        'filter:brightness(' + (1 - 0.5 * m).toFixed(3) + ');opacity:' + (a > 1 ? Math.max(0, 2 - a) : 1).toFixed(3) + ';z-index:' + Math.round(100 - a * 20);
    }
    function zoomLayout(p) {
      zoomP = p;
      document.querySelectorAll('.zslot').forEach(el => { el.style.cssText = zoomPose(+el.dataset.k + p); });
    }
    function zoomLimits() { // how far the strip may slide: not past the first or last card
      const hand = sortedHand(), i = hand.findIndex(c => c.id === ui.id);
      return { hand, i, min: i < hand.length - 1 ? -1 : 0, max: i > 0 ? 1 : 0 };
    }
    const easeOut = t => 1 - Math.pow(1 - t, 3);
    function zoomGlide(to, ms, done) {
      cancelAnimationFrame(zoomAnim && zoomAnim.raf);
      const from = zoomP, t0 = performance.now(), A = zoomAnim = { raf: 0 };
      const f = t => {
        if (zoomAnim !== A) return;
        const k = Math.min(1, (t - t0) / ms);
        zoomLayout(from + (to - from) * easeOut(k));
        if (k < 1) A.raf = requestAnimationFrame(f); else { zoomAnim = null; done && done(); }
      };
      A.raf = requestAnimationFrame(f);
    }
    function zoomSettle(target, ms) { // glide to -1 / 0 / +1, then make that card the zoomed one
      const L = zoomLimits();
      target = Math.max(L.min, Math.min(L.max, target));
      zoomGlide(target, ms || Math.max(160, Math.min(340, Math.abs(target - zoomP) * 340)), () => {
        if (target && ui && ui.kind === 'zoom') { const n = L.hand[L.i - target]; if (n) { ui = { kind: 'zoom', id: n.id }; sfx('flick', 0.35); } }
        zoomP = 0; render();
      });
    }
    function zoomStep(d) {
      if (!ui || ui.kind !== 'zoom') return;
      const L = zoomLimits();
      if (L.hand[L.i + d]) zoomSettle(-d);
      else zoomGlide(-d * 0.12, 120, () => zoomGlide(0, 200)); // the end of the hand: a little nudge
    }
    function zoomClose() {
      const bg = document.querySelector('.zoom-bg');
      if (!bg) { ui = null; render(); return; }
      // the card flies back to its own spot in the fan below (same size, same tilt)
      const lift = bg.querySelector('.zslot[data-k="0"]'), hand = bg.querySelector('.zoom-hand'), home = document.querySelector('.in-fan[data-id="' + ui.id + '"]');
      if (lift && hand && home) {
        const hr = hand.getBoundingClientRect(), fr = home.getBoundingClientRect(), zw = hand.offsetWidth;
        const m = /rotate\((-?[\d.]+)deg\)/.exec(getComputedStyle(home).getPropertyValue('--r') ? 'rotate(' + parseFloat(getComputedStyle(home).getPropertyValue('--r')) + 'deg)' : '');
        lift.style.setProperty('--tx', (fr.left + fr.width / 2 - (hr.left + zw / 2)).toFixed(1) + 'px');
        lift.style.setProperty('--ty', (fr.top + fr.height / 2 - (hr.top + zw * 0.7)).toFixed(1) + 'px');
        lift.style.setProperty('--ts', (home.offsetWidth / zw).toFixed(3));
        lift.style.setProperty('--tr', (m ? +m[1] : 0) + 'deg');
        bg.classList.add('home');
      }
      bg.classList.add('closing');
      setTimeout(() => { if (ui && ui.kind === 'zoom') { ui = null; zoomP = 0; render(); } }, 300);
    }
    document.addEventListener('pointerdown', e => {
      const st = e.target.closest('.zoom-stage');
      if (!st || !ui || ui.kind !== 'zoom') return;
      if (zoomAnim) { cancelAnimationFrame(zoomAnim.raf); zoomAnim = null; } // catch the strip mid-glide
      const hand = st.querySelector('.zoom-hand'), slot = e.target.closest('.zslot');
      zoomDrag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, p0: zoomP, axis: null, step: (hand ? hand.offsetWidth : 260) * 0.64,
        slot: slot ? +slot.dataset.k : null, v: 0, lx: e.clientX, lt: performance.now() };
    });
    document.addEventListener('pointermove', e => {
      const d = zoomDrag;
      if (!d || e.pointerId !== d.id) return;
      d.dx = e.clientX - d.x0; d.dy = e.clientY - d.y0;
      if (!d.axis && Math.hypot(d.dx, d.dy) > 8) d.axis = d.dy > Math.abs(d.dx) ? 'y' : 'x';
      const t = performance.now();
      if (t > d.lt) { d.v = 0.7 * d.v + 0.3 * (e.clientX - d.lx) / (t - d.lt); d.lx = e.clientX; d.lt = t; }
      if (d.axis === 'x') {
        const L = zoomLimits();
        let p = d.p0 + d.dx / d.step;
        if (p > L.max) p = L.max + (p - L.max) * 0.25; else if (p < L.min) p = L.min + (p - L.min) * 0.25; // rubber band at the ends
        zoomLayout(p);
      } else if (d.axis === 'y') {
        const c = document.querySelector('.zslot[data-k="0"]');
        if (c) c.style.transform = 'translateY(' + Math.max(0, d.dy) + 'px) scale(' + Math.max(0.6, 1 - Math.max(0, d.dy) / 900) + ')';
      }
    });
    function zoomDrop(e) {
      const d = zoomDrag;
      if (!d || e.pointerId !== d.id) return;
      zoomDrag = null;
      if (d.axis === 'y') {
        if (d.dy > 70) { zoomClose(); return; }
        const c = document.querySelector('.zslot[data-k="0"]');
        if (c) { c.style.transition = 'transform .25s cubic-bezier(.3, 1.4, .5, 1)'; c.style.transform = ''; setTimeout(() => { c.style.transition = ''; zoomLayout(zoomP); }, 260); }
        if (d.stale) render();
        return;
      }
      if (d.axis === 'x') { // carry on with the finger's speed, settle on the nearest card
        const proj = zoomP + d.v * 180 / d.step;
        zoomSettle(Math.round(Math.max(-1, Math.min(1, proj))));
        return;
      }
      // a tap: on a neighbour → slide to it; beside the cards → put it back
      if (d.slot) zoomSettle(-Math.sign(d.slot));
      else if (d.slot === null) zoomClose();
      else if (d.stale) render();
    }
    document.addEventListener('pointerup', zoomDrop);
    document.addEventListener('pointercancel', zoomDrop);
    document.addEventListener('keydown', e => {
      if (!ui || ui.kind !== 'zoom') return;
      if (e.key === 'ArrowLeft') zoomStep(-1); else if (e.key === 'ArrowRight') zoomStep(1); else if (e.key === 'Escape' || e.key === 'ArrowDown') zoomClose();
    });

    let alterDrag = null;
    document.addEventListener('pointerdown', e => {
      const el = e.target.closest('.alter-h.drag .ah');
      if (!el) return;
      const row = el.parentElement, cards = Array.from(row.children);
      alterDrag = { el, from: +el.dataset.ai, to: +el.dataset.ai, x0: e.clientX, cards, xs: cards.map(c => c.getBoundingClientRect().left), id: e.pointerId, moved: false };
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      el.classList.add('lifted');
      e.preventDefault();
    });
    document.addEventListener('pointermove', e => {
      const d = alterDrag;
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x0;
      if (Math.abs(dx) > 4) d.moved = true;
      d.el.style.transform = 'translateX(' + dx + 'px) translateY(-10px) scale(1.06)';
      const here = d.xs[d.from] + dx;
      let to = 0, best = 1e9;
      d.xs.forEach((x, i) => { const k = Math.abs(x - here); if (k < best) { best = k; to = i; } });
      if (to !== d.to) { d.to = to; sfx('blip', 0.4); buzz(8); }
      d.cards.forEach((c, i) => {
        if (i === d.from) return;
        let j = i;
        if (d.from < to && i > d.from && i <= to) j = i - 1;
        else if (d.from > to && i >= to && i < d.from) j = i + 1;
        c.style.transform = j === i ? '' : 'translateX(' + (d.xs[j] - d.xs[i]) + 'px)';
      });
    });
    function alterDrop(e) {
      const d = alterDrag;
      if (!d || e.pointerId !== d.id) return;
      alterDrag = null;
      if (d.to !== d.from) { const id = alterOrder.splice(d.from, 1)[0]; alterOrder.splice(d.to, 0, id); sfx('flick', 0.6); }
      render();
    }
    document.addEventListener('pointerup', alterDrop);
    document.addEventListener('pointercancel', alterDrop);

    // the round table (Đổi chỗ ngồi): the face follows the finger; the nearest chair round the circle is where it goes,
    // a dashed chair shows it, and the others slide round to make room. Dropped: it snaps in and the whole order goes up.
    let ringDrag = null;
    const ringMove = (order, from, to) => { const o = order.slice(), x = o.splice(from, 1)[0]; o.splice(to, 0, x); return o; };
    function ringPlace(ring, order, f) { ring.querySelectorAll('.ring-seat').forEach(c => c.style.setProperty('--a', ringAngle(order.indexOf(c.dataset.ring), f) + 'deg')); }
    document.addEventListener('click', e => {
      const t = e.target.closest('[data-ringflip]');
      if (!t || !view || view.phase === 'play' || !ringFrame) return;
      const f = ringFrame, order = f.order.slice(0, 1).concat(f.order.slice(1).reverse()); // you stay first; the rest turn round
      ringLocal = { key: ringKey(view), order, ccw: !f.ccw };
      ringFrame = { order, ccw: !f.ccw, n: f.n };
      t.parentElement.classList.toggle('ccw', !f.ccw); ringPlace(t.parentElement, order, ringFrame); // nobody moves: same chairs, arrows flip
      sfx('flick', 0.5); buzz(10);
      send({ type: 'admin', kind: 'seats-flip' });
    });
    document.addEventListener('pointerdown', e => {
      const el = e.target.closest('.ring-seat');
      if (!el || !view || view.phase === 'play' || !ringFrame) return;
      const ring = el.parentElement, r = ring.getBoundingClientRect(), er = el.getBoundingClientRect(), f = ringFrame;
      const from = f.order.indexOf(el.dataset.ring); if (from < 0) return;
      ringDrag = { el, ring, f, from, to: from, order: f.order, id: e.pointerId, cx: r.left + r.width / 2, cy: r.top + r.height / 2, lim: r.width / 2 + 6,
        ox: e.clientX - (er.left + er.width / 2), oy: e.clientY - (er.top + er.height / 2), ghost: ring.querySelector('.ring-ghost') };
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      el.classList.add('lifted'); ring.classList.add('dragging');
      e.preventDefault();
    });
    document.addEventListener('pointermove', e => {
      const d = ringDrag;
      if (!d || e.pointerId !== d.id) return;
      let x = e.clientX - d.ox - d.cx, y = e.clientY - d.oy - d.cy;
      const len = Math.hypot(x, y); if (len > d.lim) { x *= d.lim / len; y *= d.lim / len; } // stays over the table, off the buttons
      d.el.style.transform = 'translate(-50%, -50%) translate(' + x.toFixed(1) + 'px, ' + y.toFixed(1) + 'px) scale(1.15)';
      let deg = Math.atan2(x, -y) * 180 / Math.PI; if (deg < 0) deg += 360; // the finger: degrees clockwise from the top
      const n = d.f.n, to = ((Math.round((d.f.ccw ? -1 : 1) * (deg - 180) * n / 360) % n) + n) % n;
      if (d.ghost) { d.ghost.hidden = false; d.ghost.style.setProperty('--a', ringAngle(to, d.f) + 'deg'); }
      if (to === d.to) return;
      d.to = to; sfx('blip', 0.4); buzz(8);
      const order = ringMove(d.f.order, d.from, to);
      d.ring.querySelectorAll('.ring-seat').forEach(c => { if (c !== d.el) c.style.setProperty('--a', ringAngle(order.indexOf(c.dataset.ring), d.f) + 'deg'); });
    });
    function ringDrop(e) {
      const d = ringDrag;
      if (!d || e.pointerId !== d.id) return;
      ringDrag = null;
      if (d.ghost) d.ghost.hidden = true;
      d.el.classList.remove('lifted'); d.ring.classList.remove('dragging');
      d.el.style.setProperty('--a', ringAngle(d.to, d.f) + 'deg'); d.el.style.transform = ''; // glides from the finger into its chair
      if (d.to !== d.from) {
        const order = ringMove(d.f.order, d.from, d.to), front = ringFront(order, view.me);
        ringLocal = { key: ringKey(view), order: front, ccw: d.f.ccw };
        sfx('flick', 0.6);
        send({ type: 'admin', kind: 'seat', arg: { order } });
        setTimeout(render, 300); // you back at the bottom if you moved yourself: the table turns round, everyone glides
      } else if (d.stale) setTimeout(render, 300);
    }
    document.addEventListener('pointerup', ringDrop);
    document.addEventListener('pointercancel', ringDrop);

    // ---------- render ----------
    // "Back to waiting room" is personal: this phone shows the waiting room (sent by the server as lobbyView) while the
    // room is still on the result screen for the others; the room itself goes back when the clock runs out.
    let leftGame = null;
    const inLobbyEarly = () => view && view.phase === 'over' && view.lobbyView && leftGame === (view.gameId || '') + view.game;
    function render() {
      if (!inLobbyEarly()) return renderNow();
      const real = view;
      view = Object.assign({}, real, real.lobbyView);
      try { renderNow(); } finally { view = real; }
    }
    function renderNow() {
      I18.ctx(view);
      if (alterDrag) { alterDrag.stale = true; return; }
      if (ringDrag) { ringDrag.stale = true; return; }
      if (ringLocal && view && ringLocal.key !== ringKey(view)) ringLocal = null; // the server answered
      if ((zoomDrag && zoomDrag.axis) || zoomAnim) { if (zoomDrag) zoomDrag.stale = true; return; } // never rebuild the cards under a moving finger
      if (!view) {
        $app.innerHTML = '<div class="phone"><header class="ph-head"><span class="brand">🫧 Bubble Arena</span><span class="pill">' + code + '</span></header>' +
          '<div class="connecting"><div class="spin">🧨</div><p>' + esc(status) + '</p><button class="btn ghost" data-act="home">Change code</button></div></div>';
        $modal.innerHTML = '';
        return;
      }
      giveUpOffer();
      const me = view.me, mod = modOf(view), watchingGame = view.phase === 'play' && (!!view.watching || !me);
      // nobody else here (bots don't count): you can leave in one tap
      const alone = () => { const bots = view.bots || []; return !(view.online || []).some(n => n !== me && bots.indexOf(n) < 0) && !(view.claims || []).some(n => n !== me && bots.indexOf(n) < 0) && !(view.watchers || []).some(n => n !== me); };
      let h = '<div class="phone">' +
        '<header class="ph-head"><span class="brand">' + brandHTML(view) + '</span>' +
        '<span class="ph-right">' + (alone() ? '<button class="icon-btn ph-leave" data-act="home" title="Leave room" aria-label="Leave room">' + icon('leave') + '</button>' : '') +
        (view.trial ? '<span class="tr-tag" data-raw>' + Trial.tag() + '</span>' : '<button class="icon-btn" data-act="room" title="Room: share code, controls">' + icon('menu') + '</button>') + '<button class="icon-btn" data-act="sound" title="Sound">' + icon(Sound.isOn() ? 'soundOn' : 'soundOff') + '</button>' +
        '<button class="pill code-chip ' + (view.stale ? 'bad' : 'ok') + (view.watching ? ' watching' : '') + '" data-act="copycode" title="' + (me ? esc(me) + (view.watching ? ' (watching)' : '') + ' · ' : '') + 'room ' + code + ' · tap to copy the code">' + (me ? av(me, 'sm') : 'Spectator · ') + code + (view.stale ? ' · offline' : '') + '</button></span></header>' +
        '';
      if (view.phase === 'lobby') h += phLobby();
      else if (mod) {
        const modV = watchView(view);
        if (watchingGame) h += spBannerHTML(view, receivedAt);
        h += mod.phone(modV, pkCtx());
        if (watchingGame) h += spectatorBarHTML(view, false);
      } else h += phGame();
      if (me) h += '<button class="react-fab' + (reactOpen ? ' on' : '') + '" data-act="react-open" title="React"><img src="art/emoji/laugh.webp?v=5" alt=""></button>' +
        (reactOpen ? '<div class="react-tray">' + Object.keys(REACT).map(k => '<button data-act="react" data-e="' + k + '"><img src="art/emoji/' + k + '.webp?v=5" alt=""></button>').join('') + '</div>' : '');
      h += (view.phase === 'lobby' ? startCountdown(view, receivedAt) : '') + '</div>'; // on the result screen the back button counts down instead
      h = paint(h);
      const inp = document.getElementById('newname'), typed = inp ? inp.value : null, focused = inp && document.activeElement === inp;
      morph($app, h); // only what changed is touched: running animations run on
      if (window.Chat) Chat.update(view, view.phase === 'lobby' ? null : mod, gameOf(view));
      const inp2 = document.getElementById('newname');
      if (inp2 && typed != null) { inp2.value = typed; if (focused) { inp2.focus(); try { inp2.setSelectionRange(typed.length, typed.length); } catch (e) { /* ignore */ } } }
      if (inp2) { inp2.oninput = () => { const g = document.getElementById('sugg'), b = document.getElementById('joinbtn'); if (g) g.innerHTML = paint(suggHTML(inp2.value)); if (b) b.textContent = joinLabel(inp2.value); };
        // tapping the name box opens Join as… (every known name + its own box), like the button next to it
        const openNames = e => { if (inp2.value.trim()) return; if (e) e.preventDefault(); inp2.blur(); ui = { kind: 'names' }; render(); };
        inp2.onpointerdown = openNames; inp2.onfocus = () => openNames(); } // typing turns "Join as…" into "Join", with matching names under it
      morph($modal, paint((view.phase === 'play' && me && !view.watching && (view.away || []).indexOf(me) >= 0)
        ? '<div class="away-ov" data-act="back"><div class="away-in"><div class="away-bot">' + icon('bot') + '</div><h2>You’re away</h2><p>A bot is playing for you.</p><button class="btn big away-back" data-act="back">' + icon('play') + ' I’m back</button></div></div>'
        : (ui && SHELL_UI[ui.kind]) || !mod || view.phase === 'lobby' ? modalHTML() : mod.phoneModal(watchView(view), pkCtx())));
      const q = document.getElementById('pqr');
      if (q && window.QRCode && !q.firstChild) new QRCode(q, { text: baseUrl() + '?room=' + code, width: 168, height: 168, colorDark: '#2b0a0f', colorLight: '#fff8e7' });
      document.body.classList.toggle('myturn', view.phase === 'play' && !view.watching && (view.turn === me || view.mustAct === me) && !!me);
      document.body.classList.toggle('pk-on', !!mod && view.phase !== 'lobby');
      document.body.classList.toggle('watching-game', watchingGame);
      document.body.classList.toggle('modal-open', !!$modal.firstElementChild); // the emoji button never floats over a dialog
      // poker: the emoji button floats just above the action panel (thumb reach), and rises with it when the raise sheet opens
      const pkAct = document.querySelector(watchingGame ? '.sp-bar' : '.pk-act');
      if (pkAct) document.body.style.setProperty('--pk-act-h', Math.max(0, Math.round(innerHeight - pkAct.getBoundingClientRect().top - 8)) + 'px');
      const ctHand = document.querySelector('.ct-hand'); document.body.style.setProperty('--hand-h', (ctHand ? ctHand.offsetHeight : 0) + 'px');
      placeFab();
      // the big screen shows your hand face-down with the cards you lift raised, like at a real table
      if (view.phase === 'play' && !view.watching && view.turn === me && me && link && gameOf(view) === 'phao') {
        const idx = sortedHand().map((c, i) => sel.has(c.id) ? i : -1).filter(i => i >= 0), k = view.game + ':' + idx.join(',');
        if (k !== lastHold) { lastHold = k; link.send({ type: 'hold', idx }); }
      } else lastHold = '';
    }

    const pkCtx = () => ({ view, send, render, receivedAt, buzz });
    /* Joining. Nobody is remembered from an earlier room: everyone picks a name. Empty box → "Join as…" opens every
       known profile (the regulars with photos, then everyone with a club history); typing → "Join", matching names under it. */
    const joinLabel = q => String(q || '').trim() ? 'Join' : 'Join as…';
    function quickNames(all) {
      const lc = x => String(x).toLowerCase(), here = view.claims.concat(view.watchers || []).map(lc), bots = (view.bots || []).map(lc), on = (view.online || []).map(lc).filter(x => bots.indexOf(x) < 0);
      const isHere = n => here.indexOf(lc(n)) >= 0 && on.indexOf(lc(n)) >= 0;
      const seen = {}, photo = [], rest = [];
      PEOPLE.concat(clubNames).forEach(n => {
        if (!n) return; const k = fold(RENAMED[fold(n)] || n);
        if (seen[k] || (!all && isHere(n))) return; // someone here already is that person
        seen[k] = 1; (photoOf(n) ? photo : rest).push(n);
      });
      const az = (x, y) => fold(x).localeCompare(fold(y));
      const out = photo.sort(az).concat(rest.sort(az)); out.here = all ? out.filter(isHere) : [];
      return out;
    }
    function spBannerHTML(v, rcv) {
      const turn = v.turn ? '<span class="sp-turn">· ' + av(v.turn, 'sm') + '<b>' + esc(v.turn) + '</b></span>' : '';
      const ms = v.ms != null ? v.ms : (v.result && v.nextMs != null ? v.nextMs : v.stageLeft != null ? v.stageLeft : v.talkMs != null ? v.talkMs : (v.turnIdle && v.turnIdle.ms != null ? v.turnIdle.ms : null));
      const clock = ms != null ? '<span class="sp-clock">' + icon('timer') + secs(rcv + ms) + '</span>' : '';
      return '<div class="sp-banner"><span>👀 Watching</span>' + turn + clock + '</div>';
    }
    function spectatorBarHTML(v, isPhao) {
      const cls = isPhao ? 'actionbar sp-bar' : 'pk-act sp-bar';
      if (!v.me) {
        return '<div class="' + cls + '"><p class="sp-hint sp-hint-slot" data-key="sp-hint" aria-live="polite">&nbsp;</p><div class="ab-row" data-key="sp-row"><button class="btn big sp-sit" data-act="joinas">Join as…</button></div></div>';
      }
      const queued = (v.sitNext || []).indexOf(v.me) >= 0;
      return '<div class="' + cls + '">' +
        '<p class="sp-hint sp-hint-slot' + (queued ? ' on' : '') + '" data-key="sp-hint" aria-live="polite">' + (queued ? sym('icons/tick') + ' You sit at the next game' : '&nbsp;') + '</p>' +
        '<div class="ab-row" data-key="sp-row"><span class="fab-spot sp-fab" aria-hidden="true"></span><button class="btn big' + (queued ? ' ghost sp-sit on' : ' sp-sit') + '" data-act="sit">' +
        (queued ? 'Stay watching' : '🪑 Sit next game') + '</button></div></div>';
    }
    function nameBtn(n, cls, size) {
      const lc = String(n).toLowerCase(), takeover = view.claims.some(x => x.toLowerCase() === lc) && (view.bots || []).every(x => x.toLowerCase() !== lc);
      return '<button class="' + cls + '" data-act="claim" data-name="' + esc(n) + '"' + (takeover ? ' data-takeover="1"' : '') + '>' + av(n, size) + '<b>' + esc(n) + '</b></button>';
    }
    function suggHTML(q) {
      const f = fold(q).trim(); if (!f) return '';
      const list = quickNames(), hits = list.filter(n => fold(n).indexOf(f) === 0).concat(list.filter(n => fold(n).indexOf(f) > 0));
      return hits.length ? hits.slice(0, 8).map(n => nameBtn(n, 'bubble', 'sm')).join('') : '<p class="hint">New name — tap Join to start a profile.</p>';
    }
    // a small "Đổi chỗ ngồi" by Start opens the seating order (games without turns round the table have none)
    const seatsMatter = v => (v.seats || []).length >= 2 && v.gameId !== 'matma' && v.gameId !== 'baucua';
    /* The waiting room, top to bottom: join (until you have picked) with Share beside it, the people here, the game,
       its options, Start (so everyone has been past the options first), then how to play. */
    function phLobby() {
      const me = view.me, on = view.online || [], bots = view.bots || [], watchers = view.watchers || [];
      const cap = view.seatCap || 8, over = view.claims.length - cap;
      const canBot = !!me && (view.host === me || (!view.watching && !!view.demo)); // the host seats bots and manages the room
      const shareBtn = '<button class="btn ghost lb-share" data-act="sharebox">' + icon('share') + ' Share</button>';
      let h = '<section class="ph-lobby">';
      if (!me) {
        const typed = (document.getElementById('newname') || {}).value || '';
        h += '<div class="lb-top"><form id="namef" class="namef lb-join"><input id="newname" maxlength="14" placeholder="Your name" autocomplete="off" autocapitalize="words">' +
          '<button class="btn" id="joinbtn">' + joinLabel(typed) + '</button></form>' + shareBtn + '</div>' +
          '<div class="sugg" id="sugg">' + suggHTML(typed) + '</div>';
      }
      const botTile = canBot && view.phase !== 'play' && view.claims.length < cap ? '<button class="ph-name add-bot" data-act="botadd"><span class="av lg bot-ico">🤖</span><b>+ Bot</b><small>add one</small></button>' : '';
      const picker = amHost() ? '' : ' <small>' + icon('crown') + ' ' + esc(view.host || '?') + ' picks</small>'; // guests see the host's choices; a tap says who picks
      // the emoji button sits in this row (.fab-spot), clear of the lobby below it
      h += '<div class="lb-top lb-head"><h3 class="sec">In this room <small' + (over > 0 ? ' class="over-cap"' : '') + '>' + view.claims.length + ' / ' + cap + '</small></h3>' + (view.watching ? '' : '<span class="chat-spot lb-chat"></span>') + (me ? '<span class="fab-spot lb-fab"></span>' + shareBtn : '') + '</div>' +
        (view.claims.length ? '<div class="ph-names">' + view.claims.map(n => {
          const mine = n === me && !view.watching, bot = bots.indexOf(n) >= 0, live = !bot && on.indexOf(n) >= 0, takeover = !mine && !live && !bot;
          const hostTile = canBot && !mine && !bot && view.phase !== 'play';
          const act = mine ? 'notme' : (hostTile ? 'hostmenu' : 'claim');
          const nhapNow = live && (view.practice || []).indexOf(n) >= 0;
          return '<button class="ph-name ' + (mine ? 'mine ' : '') + (!mine ? 'taken' : '') + (bot ? ' bot' : '') + (hostTile ? ' host-act' : '') + '" data-act="' + act + '" data-role="player" data-name="' + esc(n) + '"' + (takeover && !hostTile ? ' data-takeover="1"' : '') + (!mine && live && !hostTile ? ' disabled' : '') + '>' +
            av(n, 'lg') + '<b>' + esc(n) + '</b><small>' + (n === view.host ? icon('crown') + ' ' : '') + (mine ? 'you' : bot ? '🤖 bot' : nhapNow ? 'practising' : live ? 'here' : hostTile ? 'offline' : 'offline · tap to take over') + '</small>' +
            (bot && canBot ? '<span class="bot-x" data-act="botrm" data-name="' + esc(n) + '" title="Remove">✕</span>' : '') +
            (hostTile ? '<span class="bot-x host-dots" data-act="hostmenu" data-role="player" data-name="' + esc(n) + '" title="Host options">' + sym('icons/more') + '</span>' : '') + '</button>';
        }).join('') + botTile + '</div>' : '<p class="hint">Nobody seated yet. Share the code: <b>' + code + '</b></p>');
      if (watchers.length) {
        h += '<div class="lb-watch"><span class="lb-wlbl">👀 Watching</span><div class="lb-wlist">' + watchers.map(w => {
          const mine = w === me && view.watching, live = on.indexOf(w) >= 0;
          const hostW = canBot && !mine && view.phase !== 'play';
          const inner = '<span class="w-av">' + av(w, 'sm') + '<i class="w-eye" aria-hidden="true">👀</i></span><b>' + esc(w) + '</b>' + (mine ? '<small>you</small>' : !live ? '<small>📵</small>' : '') + (hostW ? '<i class="w-dots" aria-hidden="true">' + sym('icons/more') + '</i>' : '');
          return hostW
            ? '<button class="w-chip tap' + (live ? '' : ' off') + '" data-act="hostmenu" data-role="watch" data-name="' + esc(w) + '" title="Host options">' + inner + '</button>'
            : '<span class="w-chip' + (mine ? ' mine' : '') + (live ? '' : ' off') + '">' + inner + '</span>';
        }).join('') + '</div></div>';
      }
      h += '<h3 class="sec">Game' + picker + '</h3>' + gamePickHTML(view, 'data-act');
      h += '<h3 class="sec">Table settings' + picker + '</h3>' + (modOf(view) ? modOf(view).lobbyOptsHTML(view, 'data-act') : packsHTML(view, 'data-act'));
      if (over > 0) h += '<p class="lb-cap-warn">Max ' + cap + ' at this table · ' + over + ' must watch</p>';
      if (me) {
        h += (view.host === me
          ? '<button class="btn big" data-act="start"' + (view.claims.length < 2 || over > 0 ? ' disabled' : '') + '>' + icon('play') + ' Start game</button>'
          : '<p class="waiting-host">' + icon('timer') + (view.claims.length ? ' Waiting for ' + icon('crown') + ' <b>' + esc(view.host || '?') + '</b> to start…' : ' Waiting for players to sit…') + '</p>');
      }
      if (window.TRIALS && TRIALS[gameOf(view)]) { // everyone can practise, each on their own phone; gold for whoever has not yet and has no Start button
        const fresh = me && view.host !== me && !(load('ba-nhap') || {})[gameOf(view)];
        h += '<button class="btn lb-nhap' + (fresh ? '' : ' ghost') + '" data-act="nhap" data-raw>' + nhapWord() + '</button>';
      }
      const showSeats = seatsMatter(view) && !view.watching;
      if (showSeats || me) {
        h += '<div class="lb-tools">' +
          (showSeats ? '<button class="lb-seats" data-act="seatsbox">🪑 Đổi chỗ ngồi</button>' : '') +
          (me ? '<button class="lb-seats lb-switch' + (view.watching ? ' sit' : '') + '" data-act="' + (view.watching ? 'sit' : 'watch') + '">' + (view.watching ? '🪑 Sit down' : '👀 Watch') + '</button>' : '') +
          '</div>';
      }
      if (modOf(view)) return h + '<h3 class="sec">How to play</h3>' + modOf(view).rulesHTML() + '</section>';
      h += '<div class="learn"><button class="btn ghost" data-act="tutorial">' + icon('tutorial') + ' Tutorial</button></div>'; // Start is the one gold button
      h += '<h3 class="sec">How to play</h3>' + rulesTilesHTML() + libraryHTML(view.packs, true);
      return h + '</section>';
    }

    function phGame() {
      const v = view, me = v.me;
      const mine = v.watching ? null : v.players.find(p => p.name === me);
      const myTurn = v.phase === 'play' && v.turn === me;
      const ms = r => Math.max(0, r - (Date.now() - receivedAt));
      const np = v.players.length, ti = v.players.findIndex(p => p.name === v.turn), d = v.dir || 1;
      let until = null;
      if (v.phase === 'play' && mine && mine.alive && v.turn !== me) for (let k = 1, c = 0; k <= np; k++) { const q = v.players[((ti + d * k) % np + np) % np]; if (!q.alive) continue; c++; if (q.name === me) { until = c; break; } }
      const playing = v.phase === 'play';
      // The turn strip always fits one row at 390 px (2–8 players): up to 4 players every chip has a name; with more,
      // only who is on turn and who is next keep theirs (7–8: only next — the turn box already names who is on turn).
      // Hand counts sit on the avatar. The arrow from the player on turn towards the next one is lit.
      const named = p => np <= 4 || (playing && (p.name === v.next || (p.name === v.turn && np <= 6)));
      const litAr = playing && ti >= 0 ? (d > 0 ? ti : ti - 1) : -1;
      let h = '<section class="ph-status"><div class="chips order ph-strip' + (np > 4 ? ' compact' : '') + (d < 0 ? ' rev' : '') + '">' + v.players.map((p, i) => {
        const away = (v.away || []).indexOf(p.name) >= 0 && p.alive, nm = named(p);
        return (i ? (playing ? '<i class="dir-ar sm' + (d < 0 ? ' rev' : '') + (i - 1 === litAr ? ' lit' : '') + '"></i>' : '<i class="ps-gap"></i>') : '') +
          '<span class="chip ' + (v.turn === p.name && playing ? 'turn ' : '') + (playing && v.next === p.name && v.turn !== p.name ? 'next ' : '') + (p.alive ? '' : 'dead ') + (p.name === me ? 'me ' : '') + (nm ? 'ps-named' : 'ps-bare') + '" title="' + esc(p.name) + '">' +
          '<span class="cav">' + av(p.name, 'sm') + '<b class="cnt">' + (p.alive ? p.count : '👻') + '</b>' + (p.blind || away ? '<i class="cst">' + (p.blind ? '🙈' : '') + (away ? icon('bot') : '') + '</i>' : '') +
          (p.name === me && until > 1 ? '<i class="cin">in ' + until + '</i>' : '') + '</span>' + // when my turn comes, at every table size
          (nm ? '<span class="cn">' + esc(p.name) + '</span>' : '') +
          (p.marked && p.marked.length ? '<i class="mk">👁️ ' + p.marked.map(t => L[t]).join(', ') + '</i>' : '') + '</span>';
      }).join('') + '</div>';

      if (v.phase === 'over') {
        h += '<div class="ph-over"><h2>' + icon('trophy') + ' ' + esc(v.winner) + ' wins!</h2>' + rankingHTML(v, me) + highlightHTML(v.highlight) +
          '<div class="over-bar">' + backBtn(v, receivedAt, true) + '</div></div></section>';
        return h;
      }
      if (!mine && playing) {
        h += '<div class="sp-banner"><span>👀 Watching</span></div></section>';
        h += '<div class="sp-phao">' + tableBoxHTML(v, true) +
          (v.megaPos >= 0 ? '<div class="ph-mega' + (v.megaPos === 0 ? ' top' : '') + '">🎆 Pháo Cụ face-up: <b>' + megaWhere(v) + '</b></div>' : '');
        if (v.pending) {
          const pd = v.pending;
          h += '<div class="ph-pending sp-pend">' +
            '<b class="secs pd-secs" data-end="' + (receivedAt + pd.ms) + '">' + Math.ceil(pd.ms / 1000) + 's</b>' + describePending(pd, null) +
            (pd.nopes ? '<div class="nopes">✋×' + pd.nopes + ' · ' + (pd.nopes % 2 ? 'blocked' : 'going through') + '</div>' : '') +
            instantLine(pd) + '</div>';
        } else if (v.prompt) {
          h += '<div class="ph-pending sp-pend">' + describePrompt(v.prompt) + tbar(receivedAt + v.prompt.ms, v.prompt.total || 30000) + '</div>';
        }
        const logs = (v.log || []).slice(-5).reverse();
        if (logs.length) h += '<div class="sp-log"><h4>Play-by-play</h4>' + logs.map((l, i) => '<div class="sp-ll' + (i === 0 ? ' new' : '') + '">' + esc(l) + '</div>').join('') + '</div>';
        return h + '</div>' + spectatorBarHTML(v, true);
      }
      h += !myTurn && playing && !v.tvs ? tableBoxHTML(v, false)
        : myTurn
        ? '<div class="ph-turn mine"><div class="pt-big">👉 ' + (v.again ? 'EXTRA TURN' : 'YOUR TURN') + (v.turnsLeft > 1 ? ' ×' + v.turnsLeft : '') + '</div><div class="pt-sub">' +
          (v.pending && v.pending.instant ? 'Wait for the Đéo! timer, then play' : v.again ? 'You owe ' + v.turnsLeft + ' more turn' + (v.turnsLeft > 1 ? 's' : '') + ': play, then DRAW' : 'Play cards, then DRAW to end your turn') + '</div></div>'
        : '';
      h +=
        '<div class="ph-deck">' + deckLine(v) + '</div>' +
        (v.megaPos >= 0 ? '<div class="ph-mega' + (v.megaPos === 0 ? ' top' : '') + '">🎆 Pháo Cụ face-up: <b>' + megaWhere(v) + '</b></div>' : '');
      if (v.pending) {
        const r = ms(v.pending.ms);
        const haveNope = v.hand.some(c => c.t === 'nope') && mine && mine.alive;
        const nopeErr = haveNope ? E.nopeBlocked(v.pending, me) : null;
        // Loud (flashing red) only when it hurts me right now: I am the target and it is going through, or it is my card
        // being blocked. Everyone else who could Đéo! gets a calm button: same slot, no flashing.
        // Tấn Công has no chosen target but lands on the next player (pd.hits), so that player is "on me" too.
        // One clock only: the Đéo! button wears the ring; without a button the seconds sit in the box's corner.
        // The window floats over the top of the hand (.pd-win), so nothing below it jumps.
        const pd = v.pending, onMe = (pd.target || pd.hits) === me, odd = pd.nopes % 2 === 1, loud = onMe ? !odd : pd.by === me && odd;
        const btn = haveNope && !nopeErr;
        h += '<div class="ph-pending pd-win' + (onMe ? ' on-me' + (odd ? '' : ' hot') : '') + '">' +
          (btn ? '' : '<b class="secs pd-secs" data-end="' + (receivedAt + pd.ms) + '">' + Math.ceil(pd.ms / 1000) + 's</b>') + describePending(pd, me) +
          (v.pending.nopes ? '<div class="nopes">✋×' + v.pending.nopes + ' · ' + (v.pending.nopes % 2 ? 'blocked' : 'going through') + '</div>' : '') +
          (btn ? '' : instantLine(v.pending)) + // the button already says "undo it" / "bring it back"
          (haveNope ? (nopeErr ? '<div class="nope-ok">' + (v.pending.nopes ? '✓ ' : '') + esc(nopeErr) + '</div>' : '<button class="btn nope-btn timed' + (loud ? '' : ' calm') + '" data-act="nope">' + ring(receivedAt + v.pending.ms, E.NOPE_MS) + '✋ ' + (pd.nopes ? 'ĐÉO! LẠI?' : 'ĐÉO!') + ' <small>' + (v.pending.nopes ? (v.pending.instant ? 'bring it back' : 'block the block') : (v.pending.instant ? 'undo it' : 'block')) + '</small></button>') : '') + '</div>';
      } else if (v.prompt) h += '<div class="ph-pending">' + describePrompt(v.prompt) + tbar(receivedAt + v.prompt.ms, v.prompt.total || 30000) + '</div>';
      h += '</section>';

      if (!mine) return h + spectatorBarHTML(v, true);
      if (!mine.alive) {
        const left = v.players.filter(p => p.alive).length, g = v.ghost;
        const intro = ghostKey !== v.game + ':' + me || Date.now() < ghostIntroEnd;
        let gh = '';
        if (g) {
          const calm = !v.pending && !v.prompt;
          const btn = (k, icon, name, sub, secret) => (k === 'bomb' && g.bombBy)
            ? '<button class="gp claimed" data-act="ghost-claimed" data-by="' + esc(g.bombBy) + '"><span class="gp-i">' + icon + '</span><b>' + name + '</b><small>claimed by ' + esc(g.bombBy) + '</small>' + (secret ? '<i class="secret">secret</i>' : '') + '</button>'
            : '<button class="gp" data-act="ghost" data-arg="' + k + '"' + (g[k] && calm && !g.waitTurn && (k !== 'lixi' || g.foods) ? '' : ' disabled') + '>' +
            '<span class="gp-i">' + icon + '</span><b>' + name + '</b><small>' + (g[k] ? sub : 'used') + '</small>' + (secret ? '<i class="secret">secret</i>' : '') + '</button>';
          const wait = g.waitTurn ? 'Next one next turn' : !calm ? 'Wait for the table' : '';
          gh = '<div class="ghost-box"><h3>👻 Your ghost powers</h3>' + (intro && !g.used ? '<p class="hint">Once each. Use them wisely.</p>' : '') +
            (wait ? '<p class="hint gp-wait">' + icon('timer') + ' ' + wait + '</p>' : '') +
            '<div class="gp-grid">' + btn('peek', '🔮', 'Mở Quẻ', 'peek at the top card', 1) + btn('bomb', '🧨', 'Gài Pháo', 'a Pháo to the top', 1) +
            btn('shuffle', '🔀', 'Xào Bài', 'shuffle the deck', 1) + btn('lixi', '🧧', 'Lì Xì từ cõi âm', g.foods ? 'gift a food card' : 'no food in the discard yet') + '</div></div>';
        }
        // the big intro (ghost, title, where you finished) shows once, for a few seconds; then the powers move up
        const gk = v.game + ':' + me;
        if (ghostKey !== gk) { ghostKey = gk; ghostIntroEnd = Date.now() + 8000; setTimeout(render, 8100); }
        return h + (intro
          ? '<div class="ph-out"><div class="out-boom">' + C.img('ghost') + '</div><h2>Bạn đã thành ma!</h2><p class="out-en">You’re out, now you haunt the table</p>' +
            '<div class="out-place">Finished <b>' + ordinal(mine.place || left + 1) + '</b> of ' + v.players.length + '</div>' + gh + '</div>'
          : '<div class="ph-out compact"><div class="out-row">' + C.img('ghost') + '<div><b>Bạn đã thành ma!</b><span>You’re out, now you haunt the table</span></div></div>' + gh + '</div>');
      }
      if (v.blind) {
        const bk = v.game + ':' + (v.turn === me ? 'mine' : 'wait') + ':' + v.players.map(p => p.blind ? 1 : 0).join('');
        if (bk !== blindKey) { blindKey = bk; blindMin = false; const end = Date.now() + 6000; blindMin = { end }; setTimeout(() => { if (blindMin && blindMin.end === end) { blindMin = true; render(); } }, 6000); }
        h = blindMin === true ? h.replace('<div class="ph-deck">', '<div class="ph-deck"><button class="blind-badge" data-act="blind-open" title="Bịt Mắt">🙈</button>')
          : h + '<div class="blind-bar"><span>🙈 <b>Bịt Mắt!</b> You can’t see your cards. Tap one to try it.</span><button class="btn ghost sm" data-act="blind-min" title="Hide">–</button></div>';
      }

      const hand = v.hand.slice().sort((a, b) => C.ORDER.indexOf(a.t) - C.ORDER.indexOf(b.t) || a.id - b.id);
      h += fanHTML(hand);

      // detail + action bar
      const si = selInfo();
      let detail = '';
      if (sel.size === 1 && si && !si.ok && selCards().some(c => isFood(c.t))) detail = '';
      // clearing the selection lives on the selection line itself, so the button row stays just Play + Draw
      const clr = '<button class="detail-clear" data-act="clear" aria-label="Clear the selection">✕ Clear</button>';
      if (sel.size === 1 && !detail) { const c = v.hand.find(x => sel.has(x.id)); if (c) detail = '<div class="detail">' + clr + '<span><b>' + C.DEFS[c.t].name + '</b>: ' + C.DEFS[c.t].desc + '</span></div>'; }
      else if (sel.size > 1) detail = '<div class="detail">' + clr + '<span>' + sel.size + ' cards selected</span></div>';
      const canAct = myTurn && !v.pending && !v.prompt;
      h += '<div class="actionbar">' + detail + '<div class="ab-row">' +
        '<button class="btn play" data-act="play"' + (canAct && si && si.ok ? '' : ' disabled') + '>' + (si ? esc(si.label) : (myTurn ? 'Tap cards to play' : 'Play')) + '</button>' +
        '<button class="btn draw' + (canAct && v.turnIdle && v.turnIdle.name === me ? ' timed' : '') + '" data-act="draw"' + (canAct ? '' : ' disabled') + '>' +
        (canAct && v.turnIdle && v.turnIdle.name === me ? ring(receivedAt + v.turnIdle.ms, v.turnIdle.total) : '') + 'DRAW<small>ends turn</small></button>' +
        '</div></div>';
      return h;
    }

    /* No big screen watching (an online game): the turn box shows the table instead — whose turn it is, their hand
       face-down with the cards they lift raised, what they played this turn (slapped down), and the latest line of the log. */
    function tableBoxHTML(v, isWatch) {
      const p = v.players.find(x => x.name === v.turn);
      if (!p) return '';
      if (phHold && phHold.name !== p.name) phHold = null;
      const held = phHold ? phHold.idx : [], n = Math.min(p.count, 14);
      const evs = v.events || [];
      let k = -1; evs.forEach((e, i) => { if (e.type === 'turn') k = i; });
      const plays = evs.slice(k + 1).filter(e => e.type === 'play' || e.type === 'nope');
      if (phSeenPlay === null) phSeenPlay = evs.length ? evs[evs.length - 1].seq : 0;
      const fresh = plays.filter(e => e.seq > phSeenPlay).map(e => e.seq);
      phSeenPlay = Math.max(phSeenPlay, evs.length ? evs[evs.length - 1].seq : 0);
      const away = (v.away || []).indexOf(p.name) >= 0;
      const piles = [];
      plays.forEach(e => {
        if (e.type === 'nope') { if (piles.length) piles[piles.length - 1].nopes.push(e); }
        else piles.push({ e, cards: e.cards || Array.from({ length: e.count || 1 }, () => e.card), nopes: [] });
      });
      const newest = v.pending && plays.length ? plays[plays.length - 1].seq : -1; // gold: newest card(s) while the Đéo! window is open
      const shownPiles = piles.slice(-3);
      let effIdx = -1; shownPiles.forEach((pl, i) => { if (!(v.pending && i === shownPiles.length - 1) && pl.nopes.length % 2 === 0) effIdx = i; });
      const groups = shownPiles.map((pl, i, arr) => {
        const open = !!v.pending && i === arr.length - 1, e = pl.e;
        const cancel = !open && pl.nopes.length % 2 === 1; // odd: the Đéo! pile goes on top; even: it tucks under the play (they cancelled each other)
        const under = !open && pl.nopes.length && !cancel, effect = !open && !cancel && i === effIdx;
        return '<div class="pt-g' + (fresh.indexOf(e.seq) >= 0 ? ' slap' : '') + (cancel ? ' cancel' : '') + (open && pl.nopes.length ? ' aimed' : '') + (under ? ' under' : '') + (effect ? ' effect' : '') + (e.seq === newest ? ' breathe' : '') + '">' +
          '<div class="pt-gc">' + pl.cards.map((t, k) => C.card(t, { noDesc: true, cls: 'pt-card', style: '--i:' + k + ';--k:' + pl.cards.length })).join('') +
          (pl.nopes.length ? '<div class="pt-nopes' + (cancel ? ' merged' : under ? ' tucked' : '') + '">' + pl.nopes.map((n, j) => C.card('nope', { noDesc: true, cls: 'pt-card pt-nope' + (fresh.indexOf(n.seq) >= 0 ? ' slap' : '') + (n.seq === newest ? ' breathe' : ''), style: '--j:' + j })).join('') + (under ? '<b class="pt-nres">Cancelled</b>' : '') + '</div>' : '') +
          (cancel ? '<b class="pt-res">Cancelled</b>' : '') + '</div>' +
          '<small>' + (e.by !== p.name ? esc(e.by) + ' ' : '') + (e.target ? '→ ' + esc(e.target) : '') + (pl.nopes.length ? ' ✋' + pl.nopes.map(n => esc(n.by)).join(' ✋') : '') + '</small></div>';
      }).join('');
      const top = (v.discard || [])[v.discard.length - 1] || null;
      const clock = v.turnIdle && v.turnIdle.ms != null ? '<span class="pt-clock">' + icon('timer') + secs(receivedAt + v.turnIdle.ms) + '</span>' : '';
      const rowHead = '<div class="pt-row">' + av(p.name, 'md') + '<span><b>' + esc(p.name) + '</b>’s turn</span>' +
        (v.turnsLeft > 1 ? ' <i class="tz-x">×' + v.turnsLeft + '</i>' : '') + (away ? ' <span class="pt-bot">' + icon('bot') + '</span>' : '') + clock + '</div>';
      const handH = '<div class="pt-hand" style="--n:' + n + '">' + Array.from({ length: n }, (_, i) => '<i class="' + (held.indexOf(i) >= 0 ? 'up' : '') + '" style="--i:' + i + '">' + C.back() + '</i>').join('') + '</div>';
      if (isWatch) {
        const d = danger(v), dCnt = v.discardCount != null ? v.discardCount : (v.discard || []).length;
        const deckPile = '<div class="sp-pile">' + (v.deckCount ? C.back('sp-pile-card') : '<div class="sp-empty-pile">Empty</div>') +
          '<div class="sp-pile-meta"><b>' + v.deckCount + '</b> in deck<div class="danger-bar"><i style="width:' + Math.min(100, d * 2) + '%"></i></div><small>🧨 ' + v.bombs + (v.megaIn ? ' + 🎆' : '') + ' · <b>' + d + '%</b></small></div></div>';
        const discPile = '<div class="sp-pile">' + (top ? C.card(top, { noDesc: true, cls: 'sp-pile-card' }) : '<div class="sp-empty-pile">Discard</div>') +
          '<div class="sp-pile-meta"><b>Discard</b><small>' + (dCnt ? dCnt + ' card' + (dCnt === 1 ? '' : 's') : 'empty') + '</small></div></div>';
        return '<div class="ph-turn other table-box sp-table">' + rowHead +
          '<div class="sp-piles">' + deckPile + discPile + '</div>' +
          '<div class="pt-table">' + handH + '<div class="pt-played">' + (groups || '<span class="pt-none">' + esc(p.name) + ' is thinking…</span>') + '</div></div></div>';
      }
      const last = (v.log || [])[v.log.length - 1] || '';
      const fallback = top ? '<div class="pt-g"><div class="pt-gc">' + C.card(top, { noDesc: true, cls: 'pt-card' }) + '</div><small>Last discarded</small></div>' : '<span class="pt-none">Waiting for first play</span>';
      return '<div class="ph-turn other table-box">' + rowHead +
        '<div class="pt-table">' + handH +
        '<div class="pt-played">' + (groups || fallback) + '</div></div>' +
        (last ? '<div class="pt-log">' + esc(last) + '</div>' : '') + '</div>';
    }

    /* Cards held like a real hand: overlapping, fanned on an arc. Over 8 cards → two rows. */
    function fanHTML(hand) {
      if (!hand.length) return '<p class="hint center">No cards in hand.</p>';
      const rows = hand.length > 8 ? [hand.slice(0, Math.ceil(hand.length / 2)), hand.slice(Math.ceil(hand.length / 2))] : [hand];
      const cw = Math.min(document.documentElement.clientWidth || window.innerWidth, 560) - 24;
      const W = Math.min(Math.round(cw * 0.31), 140);
      const myTurn = view.phase === 'play' && view.turn === view.me;
      const pad = Math.round(W * 0.22); // room for the outer cards' tilt
      const combo = sel.size > 0 && sel.size < 3 && view.hand.some(fits);
      // Picked cards and the cards that would join them open up a wider gap, so the next one stays easy to tap
      // (a pair in the middle of the hand no longer hides its partner); the other cards squeeze together.
      const wide = c => sel.has(c.id) || (combo && fits(c));
      return '<section class="fan-hand' + (combo ? ' combo' : '') + (sel.size > 1 ? ' multi' : '') + (rows.length > 1 && !myTurn && !sel.size ? ' tight' : '') + '" style="--w:' + W + 'px">' + rows.map((row, ri) => {
        const n = row.length, mid = (n - 1) / 2, avail = cw - W - 2 * pad;
        const step = n > 1 ? Math.min(W * 0.7, avail / (n - 1)) : 0;
        let gaps = row.slice(0, -1).map(() => step);
        const k = row.slice(0, -1).filter(wide).length;
        if (k && sel.size) {
          const gmin = Math.min(step, W * 0.2), P = Math.min(W * 0.8, (avail - (n - 1 - k) * gmin) / k);
          if (P > step) {
            const g = n - 1 - k ? Math.min(step, (avail - k * P) / (n - 1 - k)) : 0;
            gaps = row.slice(0, -1).map(c => wide(c) ? P : g);
          }
        }
        const total = gaps.reduce((a, b) => a + b, 0), x0 = (cw - (W + total)) / 2;
        let x = x0;
        const ang = Math.min(6, 36 / n);
        return '<div class="fan-row">' + row.map((c, i) => {
          const d = i - mid, cx = x; x += gaps[i] || 0;
          const style = '--x:' + cx.toFixed(1) + 'px;--r:' + (d * ang).toFixed(1) + 'deg;--y:' + (Math.abs(d) * Math.abs(d) * 2.2).toFixed(1) + 'px;--z:' + (ri * 40 + i + 1) + ';z-index:var(--z)';
          return C.card(c.t, { cls: 'in-fan' + (sel.has(c.id) ? ' picked' : '') + (combo && fits(c) ? ' fits' : ''), attrs: ' data-act="zoom" data-id="' + c.id + '"', style: '--w:' + W + 'px;' + style });
        }).join('') + '</div>';
      }).join('') + '<p class="fan-hint">' + (combo ? 'Tap a glowing card to add it' : sel.size ? '&nbsp;' : 'Tap a card to see it big') + '</p></section>';
    }
    function sortedHand() { return view.hand.slice().sort((a, b) => C.ORDER.indexOf(a.t) - C.ORDER.indexOf(b.t) || a.id - b.id); }

    function zoomHTML() {
      const hand = sortedHand();
      const i = hand.findIndex(c => c.id === ui.id);
      if (i < 0) { ui = null; return ''; }
      const c = hand[i], picked = sel.has(c.id);
      const myTurn = view.phase === 'play' && view.turn === view.me && !view.pending && !view.prompt;
      const solo = E.ACTIONS.indexOf(c.t) >= 0 || c.t === 'hidden';
      const keepOnly = ['defuse', 'nope', 'charm', 'bomb', 'hidden'].indexOf(c.t) >= 0;
      const ps = keepOnly ? [] : partners(c);
      let tip = '';
      if (c.t === 'hidden') tip = 'Blindfolded! Play it and see what happens.';
      else if (c.t === 'charm' || c.t === 'defuse') tip = 'Keep it, it works by itself.';
      else if (c.t === 'bomb') tip = 'Held safe by your Bùa Hộ Mệnh. Don’t lose the charm!';
      else if (c.t === 'nope') tip = 'A big ĐÉO! button appears when someone plays a card.';
      else if (isFood(c.t)) tip = ps.length ? (ps.length === 1 ? 'You have a pair.' : 'You have ' + (ps.length + 1) + ', pair or three.') : fiveOK() ? 'No pair, but it fits in 5 different.' : 'No match in your hand yet.';
      else if (ps.length) tip = 'You have ' + (ps.length + 1) + ': 2–3 also work as a steal combo.';
      const canSel = !keepOnly && (!isFood(c.t) || ps.length > 0 || picked || fiveOK());
      const selLabel = picked ? '✓ Selected' : !canSel ? 'Needs a match' : sel.size && !fits(c) ? 'Select instead' : 'Select';
      const playBtn = solo && myTurn ? '<button class="btn" data-act="playnow" data-id="' + c.id + '">▶ Play now</button>' : '';
      const selBtn = keepOnly ? '' : '<button class="btn' + (playBtn ? ' ghost' : '') + '" data-act="pick" data-id="' + c.id + '"' + (canSel ? '' : ' disabled') + '>' + selLabel + '</button>';
      const btns = playBtn ? selBtn + playBtn : '<button class="btn ghost" data-act="close">Close</button>' + selBtn;
      const age = ui.at ? Date.now() - ui.at : 1e9, enter = age < 500 ? ' in-up' : '';
      const slots = [-2, -1, 0, 1, 2].filter(k => hand[i + k]).map(k => '<div class="zslot' + (k ? '' : ' zoom-lift') + '" data-k="' + k + '" style="' + zoomPose(k + zoomP) + '">' +
        C.card(hand[i + k].t, { cls: 'zoom-card' + (sel.has(hand[i + k].id) ? ' sel' : '') }) + '</div>').join('');
      return '<div class="modal-bg zoom-bg"><button class="zoom-corner" data-act="close" aria-label="Close"></button><div class="zoom">' +
        '<div class="zoom-nav"><button class="btn ghost sm" data-act="znav" data-d="-1"' + (i ? '' : ' disabled') + '>‹</button>' +
        '<span>' + (i + 1) + ' / ' + hand.length + '</span>' +
        '<button class="btn ghost sm" data-act="znav" data-d="1"' + (i < hand.length - 1 ? '' : ' disabled') + '>›</button>' +
        '<button class="icon-btn zoom-x" data-act="close" title="Close">' + icon('close') + '</button></div>' +
        '<div class="zoom-stage"><div class="zoom-hand' + enter + '" style="--d:' + (-Math.min(age, 1e4)) + 'ms">' + slots + '</div>' +
        '<p class="zoom-swipe">swipe ‹ › for the next card · down to put it back</p></div>' +
        (tip ? '<p class="zoom-tip">' + tip + '</p>' : '') +
        '<div class="zoom-btns">' + btns + '</div></div></div>';
    }

    // a popup that is only a menu or a list: nothing to cancel, a tap outside closes it
    const sheet = (title, body, cls, closeLabel) => wrapModal(title, body, true, null, closeLabel || 'Close').replace('<div class="modal-bg">', '<div class="modal-bg" data-act="bgclose">').replace('<div class="modal">', '<div class="modal ' + cls + '">');
    // Share: the one way to invite. Tap the code to copy the code, tap the link to copy the link; or scan the QR.
    function shareHTML() {
      const url = baseUrl() + '?room=' + code;
      return sheet('Share room', '<div class="sh-box"><div id="pqr" class="pqr"></div>' +
        '<button class="sh-copy sh-code" data-act="copycode"><small>Room code</small><b>' + code + '</b><em>Tap to copy</em></button>' +
        '<button class="sh-copy sh-link" data-act="copylink"><small>Link</small><b>' + esc(url.replace(/^https?:\/\//, '')) + '</b><em>Tap to copy</em></button></div>', 'share-modal');
    }
    // Join as…: every known name at once, photos first; a first-timer types a new one at the bottom
    function namesHTML() {
      const list = quickNames(true); // a name taken while you look stays in place, greyed: no tile moves under your finger
      return sheet('Who are you?', (list.length ? '<div class="nm-grid">' + list.map(n => list.here.indexOf(n) >= 0 ? nameBtn(n, 'nm-tile', 'md').replace(' data-takeover="1"', '').replace('<button', '<button disabled') : nameBtn(n, 'nm-tile', 'md')).join('') + '</div>' : '') +
        '<form id="namef2" class="namef nm-new"><label for="newname2">Not listed? Type your name</label><span class="nm-row"><input id="newname2" maxlength="14" placeholder="Your name" autocomplete="off" autocapitalize="words"><button class="btn">Join</button></span></form>', 'names-modal');
    }
    // Đổi chỗ ngồi: the seating order, out of the waiting room's way
    function seatsBoxHTML() {
      return sheet('🪑 Đổi chỗ ngồi', seatsHTML(view, 'data-act', true), 'seats-modal', 'Xong');
    }
    function hostMenuHTML() {
      const v = view, nm = ui && ui.name, role = (ui && ui.role) || 'player', isBot = !!(ui && ui.bot);
      if (!nm) return '';
      if (role === 'player' && v.phase === 'play' && gameOf(v) === 'masoi' && !v.auto && v.narrator === nm) return '';
      let b = '';
      if (role === 'player') {
        if (!isBot) b += '<button class="btn ghost" data-act="host-spectate" data-name="' + esc(nm) + '">👀 Make spectator</button>';
        b += '<button class="btn ghost btn-danger" data-act="host-boot" data-name="' + esc(nm) + '">' + sym('icons/remove') + ' Remove from room</button>';
      } else {
        if (v.phase === 'lobby') b += '<button class="btn ghost" data-act="host-sit" data-name="' + esc(nm) + '">🪑 Seat them</button>';
        b += '<button class="btn ghost btn-danger" data-act="host-boot" data-name="' + esc(nm) + '">' + sym('icons/remove') + ' Remove from room</button>';
      }
      return sheet(av(nm, 'sm') + ' ' + esc(nm) + (role === 'watch' ? ' <small>(watching)</small>' : ''), b, 'host-modal');
    }
    /* Xin thua: the game is decided (view.decided, from games/odds.js). The offer opens once a game, never over a running
       move or another popup; "Chơi tiếp" closes it for good and it stays reachable in the menu. */
    const canGiveUp = v => !!(v && !v.trial && v.phase === 'play' && v.decided && v.me && !v.watching && v.odds && v.me in v.odds && v.decided !== v.me);
    function giveUpOffer() {
      if (!canGiveUp(view)) { if (ui && ui.kind === 'giveup') ui = null; return; }
      if (gaveUpAsked === view.game || ui || view.beat || view.stage === 'beat' || view.myTurn === false && view.stage === 'move' && view.last && view.last.ago < 1500) return;
      if ($modal.firstElementChild) return;
      gaveUpAsked = view.game; ui = { kind: 'giveup' };
    }
    function giveUpHTML() {
      const v = view, pct = n => Math.max(1, Math.min(99, Math.round(v.odds[n] * 100))) + '%', did = v.gaveUp.indexOf(v.me) >= 0, wait = v.giveUpWait.filter(n => n !== v.me);
      return '<div class="modal-bg" data-act="bgclose"><div class="modal giveup-modal" role="dialog" aria-label="Xin thua">' +
        '<h3>Ván này gần như ngã ngũ</h3><div class="gu-odds"><span>' + av(v.decided, 'lg') + '<b>' + esc(v.decided) + '</b><i>' + pct(v.decided) + '</i></span><span class="lo">' + av(v.me, 'lg') + '<b>' + esc(v.me) + '</b><i>' + pct(v.me) + '</i></span></div>' +
        '<p class="hint">Cơ hội thắng, tính từ hàng nghìn ván chơi thử</p>' +
        (did ? '<p class="gu-wait">Bạn đã xin thua, chờ ' + wait.map(esc).join(', ') + '</p><button class="btn ghost" data-act="giveup" data-on="0">Đổi ý, chơi tiếp</button>'
          : (wait.length ? '<p class="gu-wait">Ván dừng khi cả ' + wait.map(esc).join(', ') + ' cũng xin thua</p>' : '') +
            '<div class="gu-btns"><button class="btn ghost" data-act="close">Chơi tiếp</button><button class="btn" data-act="giveup" data-on="1">Xin thua</button></div>') + '</div></div>';
    }
    function roomMenuHTML() {
      const v = view, me = v.me, bots = v.bots || [];
      const seated = !!(me && !v.watching && (v.claims || []).indexOf(me) >= 0);
      const msNarr = v.phase === 'play' && gameOf(v) === 'masoi' && !v.auto ? v.narrator : null;
      const amNarrMid = !!msNarr && (v.isNarrator || msNarr === me);
      let b = langBtn('btn ghost'); // Share lives in the waiting room (and the code chip copies the code), not here too
      if (me && !v.watching && v.host !== me) b += '<button class="btn ghost" data-act="takehost">' + icon('crown') + ' Làm chủ phòng</button>'; // anyone seated can take over running the room
      if (seated && (v.phase === 'play' || v.phase === 'over') && !amNarrMid) b += '<button class="btn ghost" data-act="watch">👀 Watch instead</button>';
      if (me && v.phase === 'lobby') b += '<button class="btn ghost" data-act="release">Not me? Pick again</button>';
      if ((v.phase === 'play' || v.phase === 'over') && amHost()) {
        const seatList = (v.claims || []).filter(n => n !== me && n !== msNarr);
        const watchList = (v.watchers || []).filter(n => n !== me);
        if (seatList.length || watchList.length || v.phase === 'play') b += '<h4>Host controls</h4>';
        if (seatList.length) b += '<div class="rm-kick"><span>Players</span>' + seatList.map(n => '<button class="chip-btn" data-act="hostmenu" data-role="player" data-bot="' + (bots.indexOf(n) >= 0 ? '1' : '0') + '" data-name="' + esc(n) + '">' + av(n, 'sm') + esc(n) + '</button>').join('') + '</div>';
        if (watchList.length) b += '<div class="rm-kick"><span>Watching</span>' + watchList.map(n => '<button class="chip-btn watch" data-act="hostmenu" data-role="watch" data-name="' + esc(n) + '">' + av(n, 'sm') + esc(n) + '</button>').join('') + '</div>';
        if (v.phase === 'play') b += '<button class="btn ghost" data-act="abort">⏹ End game for everyone</button>';
      }
      if (v.watching && v.phase === 'play' && window.TRIALS && TRIALS[gameOf(v)]) b += '<button class="btn ghost" data-act="nhap" data-raw>' + nhapWord() + '</button>';
      if (canGiveUp(v)) b += '<button class="btn ghost" data-act="giveupbox">Xin thua</button>';
      if (v.demo) b += cheatsHTML();
      b += '<button class="btn ghost" data-act="home">' + icon('leave') + ' Leave room</button>';
      return sheet('Room ' + code, b, 'room-modal');
    }
    // DEMO room only (demo.js): hand yourself cards, rig the deck, jump the turn, sit in another seat
    function cheatsHTML() {
      const v = view, d = v.demo, play = v.phase === 'play', mode = (ui && ui.cheat) || 'give';
      if (modOf(v)) {
        const seatP = (play ? v.players.map(p => p.name) : v.claims).filter(n => n !== v.me);
        return '<h4>🛠 Cheats <small>demo room only</small></h4><div class="cheats">' +
          (play && gameOf(v) === 'poker' ? '<div class="ch-row"><span>Deal me</span>' + [['AA', 'A♠ A♥'], ['KK', 'K♠ K♦'], ['AKs', 'A♥ K♥'], ['72', '7♣ 2♦']].map(x => '<button class="btn sm ghost" data-act="cheat" data-k="pkhand" data-arg="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' +
            '<div class="ch-row"><button class="btn sm ghost" data-act="cheat" data-k="pkchips">+1.000 chips</button><button class="btn sm ghost" data-act="cheat" data-k="pkpeek">See everyone’s cards</button></div>' : '') +
          (play ? '' : '<div class="ch-row"><span>Seats</span><button class="btn sm ghost" data-act="cheat" data-k="addbot"' + (v.claims.length >= (v.seatCap || 8) ? ' disabled' : '') + '>+ bot</button><button class="btn sm ghost" data-act="cheat" data-k="rmbot">− bot</button><small>' + v.claims.length + ' / ' + (v.seatCap || 8) + '</small></div>') +
          '<div class="ch-row"><span>Bots</span>' + ['fast', 'normal', 'slow'].map(k => '<button class="btn sm' + (d.speed === k ? '' : ' ghost') + '" data-act="cheat" data-k="speed" data-arg="' + k + '">' + k + '</button>').join('') +
          '<button class="btn sm' + (d.paused ? '' : ' ghost') + '" data-act="cheat" data-k="pause">' + (d.paused ? '▶ resume' : '⏸ pause') + '</button></div>' +
          (seatP.length ? '<div class="ch-row"><span>Play as</span>' + seatP.map(n => '<button class="btn sm ghost" data-act="cheat" data-k="seat" data-arg="' + esc(n) + '">' + av(n, 'sm') + esc(n) + '</button>').join('') + '</div>' : '') +
          '<div class="ch-row"><button class="btn sm ghost" data-act="cheat" data-k="reset">↺ Reset the room</button></div></div>';
      }
      const types = C.ORDER.concat(['bomb', 'mega']).filter((t, i, a) => a.indexOf(t) === i && C.DEFS[t]);
      const seat = (play ? v.players.map(p => p.name) : v.claims).filter(n => n !== v.me);
      return '<h4>🛠 Cheats <small>demo room only</small></h4><div class="cheats">' +
        '<div class="ch-row"><button class="btn sm' + (mode === 'give' ? '' : ' ghost') + '" data-act="cheat-mode" data-arg="give">Give me</button>' +
        '<button class="btn sm' + (mode === 'top' ? '' : ' ghost') + '" data-act="cheat-mode" data-arg="top"' + (play ? '' : ' disabled') + '>Put on top of deck</button></div>' +
        '<div class="ch-cards">' + types.map(t => '<button data-act="cheat" data-k="' + mode + '" data-arg="' + t + '" title="' + esc(C.DEFS[t].name) + '">' + C.card(t, { cls: 'mini-card', noDesc: true }) + '</button>').join('') + '</div>' +
        (play ? '<div class="ch-row"><button class="btn sm ghost" data-act="cheat" data-k="myturn">▶ My turn now</button><button class="btn sm ghost" data-act="cheat" data-k="peek">Peek deck</button>' +
          '<button class="btn sm ghost" data-act="cheat" data-k="shortdeck">Deck → 3</button><button class="btn sm ghost" data-act="cheat" data-k="clearhand">Empty my hand</button></div>' : '') +
        (play ? '' : '<div class="ch-row"><span>Seats</span><button class="btn sm ghost" data-act="cheat" data-k="addbot"' + (v.claims.length >= (v.seatCap || 8) ? ' disabled' : '') + '>+ bot</button><button class="btn sm ghost" data-act="cheat" data-k="rmbot">− bot</button><small>' + v.claims.length + ' / ' + (v.seatCap || 8) + '</small></div>') +
          '<div class="ch-row"><span>Bots</span>' + ['fast', 'normal', 'slow'].map(k => '<button class="btn sm' + (d.speed === k ? '' : ' ghost') + '" data-act="cheat" data-k="speed" data-arg="' + k + '">' + k + '</button>').join('') +
        '<button class="btn sm' + (d.paused ? '' : ' ghost') + '" data-act="cheat" data-k="pause">' + (d.paused ? '▶ resume' : '⏸ pause') + '</button></div>' +
        (seat.length ? '<div class="ch-row"><span>Play as</span>' + seat.map(n => '<button class="btn sm ghost" data-act="cheat" data-k="seat" data-arg="' + esc(n) + '">' + av(n, 'sm') + esc(n) + '</button>').join('') + '</div>' : '') +
        '<div class="ch-row"><button class="btn sm ghost" data-act="cheat" data-k="reset">↺ Reset the room</button></div></div>';
    }

    function modalHTML() {
      if (!view) return '';
      const v = view, me = v.me;
      if (ui && ui.kind === 'giveup' && canGiveUp(v)) return giveUpHTML();
      const pr = v.prompt;
      const tm = pr ? { end: receivedAt + pr.ms, total: pr.total || 30000 } : null;
      // forced prompts from the game come first
      if (v.phase === 'play' && pr && pr.kind === 'arrange' && pr.from === me) {
        const byId = {}; v.hand.forEach(c => { byId[c.id] = c; });
        if (arrangeOrder.length !== v.hand.length || arrangeOrder.some(id => !byId[id])) arrangeOrder = v.hand.map(c => c.id);
        const an = arrangeOrder.length, aw = Math.round(Math.min(120, (Math.min(document.documentElement.clientWidth || 390, 520) - 70) / (1 + (an - 1) * 0.55)));
        return wrapModal('🫳 ' + esc(pr.to) + ' picks one of your cards', '<div class="arr-fan" style="--w:' + aw + 'px">' +
          arrangeOrder.map((id, i) => C.card(byId[id].t, { cls: 'arr-card', noDesc: true, style: '--i:' + i + ';--n:' + an })).join('') + '</div>' +
          '<div class="ab-row arr-btns"><button class="btn ghost" data-act="arr-shuffle">🔀 Shuffle</button><button class="btn" data-act="arr-done">✋ Hold out</button></div>', false, tm);
      }
      if (v.phase === 'play' && pr && pr.kind === 'pick' && pr.to === me) {
        return wrapModal('🫳 Pick a card from ' + esc(pr.from), pickFan(pr.n, pr.lifted, { click: true, big: true }), false, tm);
      }
      if (v.phase === 'play' && pr && pr.kind === 'pick' && pr.from === me) {
        return wrapModal('😬 ' + esc(pr.to) + ' is picking one of your cards', pickFan(v.hand.length, pr.lifted, { cards: v.hand, big: true }), false, tm);
      }
      if (v.phase === 'play' && pr && pr.kind === 'garbage' && (pr.waiting || []).indexOf(me) >= 0) {
        return wrapModal('🗑️ Gom Rác!', '<p>Throw <b>one card</b> into the deck.' + (v.blind ? ' (Blind!)' : '') + '</p>' +
          fitGrid(grouped(v.hand, 'junk')), false, tm);
      }
      if (v.phase === 'play' && pr && pr.kind === 'favor' && pr.from === me) {
        return wrapModal('🧧 ' + esc(pr.to) + ' played Lì Xì on you', '<p>Choose a card to give.</p>' +
          fitGrid(grouped(v.hand, 'give')), false, tm);
      }
      if (v.phase === 'play' && pr && pr.kind === 'dig' && pr.player === me && v.digCards) {
        const types = C.ORDER.filter(t => v.digCards[t]);
        return wrapModal('♻️ Take one from the discard pile', fitGrid(types.map(t => [t, ' data-act="dig" data-t="' + t + '"', v.digCards[t] > 1 ? '×' + v.digCards[t] : ''])), false, tm);
      }
      if (v.phase === 'play' && pr && pr.kind === 'defuse' && pr.player === me) {
        const n = v.deckCount;
        const opts = [['0', 'Top: next draw!'], ['1', '2nd from top'], ['2', '3rd from top'], ['-1', 'Bottom'], ['random', '🎲 Random']]
          .filter(o => o[0] === '-1' || o[0] === 'random' || +o[0] <= n);
        return wrapModal('💦 Phew! You doused the Pháo', C.card('defuse', { cls: 'modal-card' }) +
          '<p>Hide it back in the deck (' + n + ' cards).</p><div class="opt-list">' +
          opts.map(o => '<button class="btn" data-act="defuse" data-pos="' + o[0] + '">' + o[1] + '</button>').join('') + '</div>', false, tm);
      }
      if (v.phase === 'play' && pr && pr.kind === 'mega' && pr.player === me) {
        const n = v.deckCount;
        const opts = [['0', 'Top: next player draws it!'], ['1', '2nd from top'], ['2', '3rd from top'], ['3', '4th from top'], ['4', '5th from top'], ['-1', 'Bottom'], ['random', '🎲 Random']]
          .filter(o => o[0] === '-1' || o[0] === 'random' || +o[0] <= n);
        return wrapModal('🎆 You drew the PHÁO CỤ!', C.card('mega', { cls: 'modal-card' }) +
          '<p>It goes back <b>face-up</b>. Whoever draws it is out.</p><div class="opt-list">' +
          opts.map(o => '<button class="btn" data-act="defuse" data-pos="' + o[0] + '">' + o[1] + '</button>').join('') + '</div>', false, tm);
      }
      if (v.phase === 'play' && pr && pr.kind === 'alter' && pr.player === me && v.alterCards) {
        const byId = {}; v.alterCards.forEach(c => { byId[c.id] = c; });
        if (alterOrder.length !== v.alterCards.length || alterOrder.some(id => !byId[id])) alterOrder = v.alterCards.map(c => c.id);
        const n = alterOrder.length, aw = Math.min(120, Math.floor((Math.min(document.documentElement.clientWidth || 400, 520) - 64 - (n - 1) * 6) / n));
        return wrapModal('🔮 Change the future', '<p><b>Drag</b> cards into place. <b>#1 is drawn next.</b></p>' +
          '<div class="alter-slots" style="--w:' + aw + 'px">' + alterOrder.map((id, i) => '<b class="as-n">#' + (i + 1) + (i ? '' : ' next') + '</b>').join('') + '</div>' +
          '<div class="alter-h drag" style="--w:' + aw + 'px">' +
          alterOrder.map((id, i) => '<div class="ah" data-ai="' + i + '">' + C.card(byId[id].t, { cls: 'alter-card', noDesc: true }) + '</div>').join('') +
          '</div><button class="btn big" data-act="adone">✓ Done</button>', false, tm);
      }
      if (!ui) return '';
      if (ui.kind === 'zoom') return zoomHTML();
      if (ui.kind === 'glixi') {
        return wrapModal('🧧 Lì Xì từ cõi âm', '<p>Send a random food card from the discard pile.</p><div class="opt-list">' +
          v.players.filter(p => p.alive).map(p => '<button class="btn target" data-act="glixi" data-name="' + esc(p.name) + '">' + av(p.name, 'md') + '<span class="tg-name">' + esc(p.name) + '</span>' + miniStack(p.count) + '</button>').join('') + '</div>', true);
      }
      if (ui.kind === 'room') return roomMenuHTML();
      if (ui.kind === 'hostmenu') return hostMenuHTML();
      if (ui.kind === 'share') return shareHTML();
      if (ui.kind === 'names') return view.me ? '' : namesHTML();
      if (ui.kind === 'seats') return seatsMatter(v) ? seatsBoxHTML() : '';
      if (ui.kind === 'peek') {
        return wrapModal('🔮 The future…', '<p><b>#1 is drawn next.</b></p><div class="modal-hand peek">' +
          (ui.cards.length ? ui.cards.map((t, i) => '<div class="peek-slot"><span>#' + (i + 1) + '</span>' + C.card(t) + '</div>').join('') : '<p>The deck is empty.</p>') +
          '</div><button class="btn big" data-act="close">Got it</button>', false);
      }
      if (ui.kind === 'target') {
        const others = v.players.filter(p => p.alive && p.name !== me);
        return wrapModal('Who are you targeting?', '<div class="opt-list">' + others.map(p =>
          '<button class="btn target" data-act="target" data-name="' + p.name + '"' + (p.count || (ui.si && ui.si.anyTarget) ? '' : ' disabled') + '>' + av(p.name, 'md') + '<span class="tg-name">' + esc(p.name) + '</span>' + miniStack(p.count) + '</button>').join('') + '</div>', true);
      }
      if (ui.kind === 'named') {
        return wrapModal('Which card do you want from ' + esc(ui.target) + '?', '<div class="named-grid">' +
          C.ORDER.filter(t => t !== 'bomb' && t !== 'mega' && t !== 'hidden' && C.inGame(v.packs).indexOf(t) >= 0).map(t => '<button class="named" data-act="named" data-t="' + t + '"><span>' + C.art(t) + '</span>' + L[t] + '</button>').join('') + '</div>', true);
      }
      return '';
    }
    // One card per name, in hand order, with ×N when you hold more than one (any copy is the same card to give away).
    function grouped(hand, act) {
      if (hand.some(c => c.t === 'hidden')) return hand.map(c => [c.t, ' data-act="' + act + '" data-id="' + c.id + '"']); // blind: each face-down card is its own guess
      const by = {};
      hand.forEach(c => { (by[c.t] = by[c.t] || []).push(c); });
      return C.ORDER.filter(t => by[t]).concat(Object.keys(by).filter(t => C.ORDER.indexOf(t) < 0))
        .map(t => [t, ' data-act="' + act + '" data-id="' + by[t][0].id + '"', by[t].length > 1 ? '×' + by[t].length : '']);
    }
    /* Cards to choose from, all on one screen: more cards → smaller cards and more columns, never a scroll. */
    function fitGrid(items) {
      const n = Math.max(1, items.length), W = Math.min(document.documentElement.clientWidth || 390, 520) - 56,
        H = (window.innerHeight || 760) - 210;
      let best = { w: 0, cols: 3 };
      for (let cols = 2; cols <= 6; cols++) {
        const rows = Math.ceil(n / cols), w = Math.min((W - (cols - 1) * 8) / cols, ((H - (rows - 1) * 8) / rows) * 5 / 7, 170);
        if (w > best.w + 0.5) best = { w, cols };
      }
      const w = Math.floor(best.w);
      return '<div class="fit-grid" style="--w:' + w + 'px;grid-template-columns:repeat(' + best.cols + ',' + w + 'px)">' +
        items.map(it => '<div class="fg">' + C.card(it[0], { attrs: it[1], cls: 'pick', noDesc: w < 115 }) + (it[2] ? '<b class="fg-n">' + it[2] + '</b>' : '') + '</div>').join('') + '</div>';
    }
    function wrapModal(title, body, closable, timer, closeLabel) {
      return '<div class="modal-bg"><div class="modal"><h3>' + title + '</h3>' + (timer ? tbar(timer.end, timer.total) : '') + body +
        (closable ? '<button class="btn ghost" data-act="close">' + (closeLabel || 'Cancel') + '</button>' : '') + '</div></div>';
    }

    render();
    if (window.Chat) Chat.player({ code, send: m => send(m) }); // chat/chat.js: the 💬 button and the chat screen
    link = roomLink(code, 'player', clientId, onMsg, st => {
      status = st; if (st === 'online' && nhapEl) setTimeout(() => send({ type: 'practice', on: true }), 300);
      if (st !== 'online' && view) view.stale = true;
      render();
    });
  }

  /* =====================================================================
     PROFILE (remembered on this device)
     ===================================================================== */
  function profilePage() {
    document.body.className = 'landing';
    const imp = params.get('import');
    if (imp && /^[a-z0-9]{12,40}$/.test(imp)) { // moving a profile to this device
      const p = profile();
      if (p.key !== imp && confirm('Use this profile on this device? (This device’s current profile will be replaced.)')) { saveProfile({ key: imp }); }
      history.replaceState(null, '', baseUrl() + '?me');
    }
    const p = profile();
    let data = null, board = null, err = '';
    function draw() {
      const t = data && data.totals, prof = data && data.profile;
      const name = (prof && prof.name) || p.name || '';
      let h = '<div class="land prof"><p><a href="' + baseUrl() + '" class="btn ghost sm">← Bubble Arena</a></p>' +
        '<div class="prof-head">' + av(name || '?', 'xxl') + '<div><h1>' + (name ? esc(name) : 'No profile yet') + '</h1>' +
        '<form id="renf"><input id="ren" maxlength="14" value="' + esc(name) + '" placeholder="Your name"><button class="btn sm">Save name</button></form></div></div>';
      if (err) h += '<p class="hint">⚠️ ' + esc(err) + '</p>';
      if (!data && !err) h += '<p>Loading…</p>';
      if (t) {
        const stat = (n, l) => '<div class="st"><b>' + n + '</b><span>' + l + '</span></div>', A = t.all || {};
        h += '<div class="stats">' + stat(t.games, 'games') + stat(t.wins, 'wins') + stat(t.games ? Math.round(100 * t.wins / t.games) + '%' : '–', 'win rate') +
          stat(t.bestStreak, 'best streak') + stat(A.nights || 0, 'nights') + stat(A.kinds || 0, 'games tried') + '</div>';
        // trophies: three levels each (đồng, bạc, vàng), grouped club first, then one section per game
        const tr = data.trophies || [], LV = ['Đồng', 'Bạc', 'Vàng'], gotN = tr.reduce((n, x) => n + x.level, 0);
        const SCOPES = [['club', '🫧 Câu lạc bộ'], ['phao', '🧨 Pháo Nổ'], ['tala', '🀄 Tá Lả'], ['sam', '🎴 Sâm Lốc'], ['tienlen', '🂡 Tiến Lên'], ['uno', '🌈 Unô'], ['masoi', '🐺 Ma Sói'], ['poker', '🃏 Poker']];
        h += '<h2 class="sec">' + icon('medal') + ' Trophies <small>' + gotN + ' / ' + tr.length * 3 + '</small></h2>';
        SCOPES.forEach(([sc, title]) => {
          const list = tr.filter(x => x.scope === sc); if (!list.length) return;
          h += '<h3 class="tr-scope">' + title + '</h3><div class="tr-grid">' + list.map(x => {
            const pct = x.next ? Math.round(100 * (x.value - x.prev) / Math.max(1, x.next - x.prev)) : 100;
            return '<div class="tr lv' + x.level + '"><span class="tr-ic">' + x.icon + '<i class="tr-medal">' + (x.level ? LV[x.level - 1] : '') + '</i></span>' +
              '<b>' + esc(x.name) + '</b><small>' + (x.next ? x.value + ' / ' + x.next + ' ' + esc(x.what) : x.value + ' ' + esc(x.what) + ' · max') + '</small>' +
              '<span class="tr-bar"><i style="width:' + Math.max(0, Math.min(100, pct)) + '%"></i></span>' +
              '<span class="tr-pips">' + x.lv.map((n, i) => '<i class="' + (i < x.level ? 'on' : '') + '">' + n + '</i>').join('') + '</span></div>';
          }).join('') + '</div>';
        });
        h += '<h2 class="sec">🕘 Recent games</h2>' + (data.history.length ? '<ol class="hist">' + data.history.map(g =>
          '<li>' + ({ phao: '🧨', poker: '🃏', tala: '🀄', sam: '🎴', tienlen: '🂡', uno: '🌈', masoi: '🐺' }[g.game] || '🧨') + ' ' + (g.place === 1 ? '' + icon('trophy') + ' Won' : ordinalOf(g.place) + ' of ' + g.n) + ' <small>' + new Date(g.at).toLocaleDateString() + ' · room ' + esc(g.room) + (g.place !== 1 && g.winner ? ' · ' + esc(g.winner) + ' won' : '') + '</small></li>').join('') + '</ol>'
          : '<p class="hint">No games yet. Play one with this phone and it shows up here.</p>');
      }
      if (board && board.players.length) {
        h += '<h2 class="sec">' + icon('crown') + ' Club leaderboard</h2><ol class="board">' + board.players.map(r => '<li>' + av(r.name, 'sm') + ' <b>' + esc(r.name) + '</b> <span>' + r.wins + ' wins · ' + r.games + ' games · ' + icon('medal') + r.badges + '</span></li>').join('') + '</ol>';
      }
      const move = baseUrl() + '?me&import=' + p.key;
      h += '<h2 class="sec">' + icon('join') + ' Use this profile on another device</h2><p class="hint">Your profile is remembered on this device. Open this link on your other phone or laptop to carry it over — keep it to yourself, it’s like a key.</p>' +
        '<div class="share-box"><div id="pqr" class="pqr"></div><div class="share-txt"><button class="btn sm" id="copyk">🔗 Copy my link</button></div></div>' +
        '</div>';
      $app.innerHTML = h;
      const q = document.getElementById('pqr');
      if (q && window.QRCode) new QRCode(q, { text: move, width: 120, height: 120, colorDark: '#2b0a0f', colorLight: '#fff8e7' });
      document.getElementById('copyk').onclick = () => { if (navigator.clipboard) navigator.clipboard.writeText(move).then(() => toast('🔗 Link copied — open it on your other device')); else toast(esc(move)); };
      document.getElementById('renf').onsubmit = e => {
        e.preventDefault();
        const n = E.cleanName(document.getElementById('ren').value);
        if (!n) return;
        p.name = n; saveProfile(p);
        api('/api/rename', { key: p.key, name: n }).catch(() => {});
        if (data && data.profile) data.profile.name = n;
        toast('✅ Saved — you’ll join rooms as ' + esc(n)); draw();
      };
    }
    const ordinalOf = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
    draw();
    api('/api/me', { key: p.key, name: p.name || '' }).then(d => { data = d; if (d.profile && !p.name) { p.name = d.profile.name; saveProfile(p); } draw(); }).catch(() => { err = 'Could not reach the club server'; draw(); });
    api('/api/club').then(b => { board = b; draw(); }).catch(() => {});
  }

  /* ---------------- boot ---------------- */
  // A phone that opens the TV page (e.g. a link copied from the laptop's address bar) would host its own empty room.
  if (params.has('host') && looksLikePhone && !params.has('really')) {
    document.body.className = 'landing';
    $app.innerHTML = '<div class="land"><h1>📱 This is the TV page</h1>' +
      '<p>It looks like you’re on a phone. The TV page makes its <b>own new room</b> — that’s why it would be empty.</p>' +
      '<h2>Joining as a player?</h2><p>Type the 4-letter code shown on the TV:</p>' +
      '<form id="joinf"><input id="code" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="CODE"> <button class="btn big">Join</button></form>' +
      '<p class="hint" style="margin-top:2em"><a href="?host&really" style="color:inherit">No — I really want to host on this device</a></p></div>';
    document.getElementById('joinf').onsubmit = e => {
      e.preventDefault();
      const c = document.getElementById('code').value.trim().toUpperCase();
      if (c.length === 4) location.href = baseUrl() + '?room=' + c;
    };
  } else if (params.has('host')) startHost();
  else if (params.get('trial') && window.Trial) startPlayer('NHAP');
  else if (params.get('room')) startPlayer(params.get('room').toUpperCase().slice(0, 4));
  else if (params.has('me')) profilePage();
  else if (params.has('tutorial')) { landing(); Tutorial.open({ mega: true, bua: true }, () => { history.replaceState(null, '', baseUrl()); }); }
  else landing();
})();
