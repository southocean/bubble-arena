/* Pháo Party — networking (PeerJS, TV is the host) + TV observer UI + phone player UI. */
(function () {
  'use strict';
  const E = window.Engine, C = window.Cards, L = E.LABEL;
  const PREFIX = 'phaoparty-v1-';
  const COLORS = { Huy: '#ef476f', Nam: '#118ab2', Mit: '#06d6a0', Dau: '#ffd166', Ut: '#9b5de5', Thu: '#f77f00' };
  const $app = document.getElementById('app'), $modal = document.getElementById('modal'),
    $toasts = document.getElementById('toasts'), $fx = document.getElementById('fx');
  const params = new URLSearchParams(location.search);

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } };
  const baseUrl = () => location.origin + location.pathname;
  const av = (n, cls) => '<span class="av ' + (cls || '') + '" style="background:' + COLORS[n] + '">' + esc(n[0]) + '</span>';

  function toast(html, ms) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = html;
    $toasts.appendChild(el);
    setTimeout(() => el.classList.add('out'), ms || 2600);
    setTimeout(() => el.remove(), (ms || 2600) + 400);
    while ($toasts.children.length > 4) $toasts.firstChild.remove();
  }

  /* ---------------- tiny sound kit (TV only) ---------------- */
  let actx = null;
  function sfx(kind) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const t = actx.currentTime, g = actx.createGain();
      g.connect(actx.destination);
      if (kind === 'boom') {
        const len = actx.sampleRate * 1.4, buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5);
        const src = actx.createBufferSource(), f = actx.createBiquadFilter();
        f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(80, t + 1.2);
        src.buffer = buf; src.connect(f); f.connect(g); g.gain.setValueAtTime(1.2, t); src.start(t);
        return;
      }
      const o = actx.createOscillator(); o.connect(g);
      const notes = { play: [520, 780, 0.15], nope: [220, 110, 0.35], win: [523, 1046, 0.6], save: [900, 300, 0.4], alarm: [880, 660, 0.5] }[kind] || [440, 440, 0.1];
      o.type = kind === 'nope' ? 'square' : 'triangle';
      o.frequency.setValueAtTime(notes[0], t); o.frequency.exponentialRampToValueAtTime(notes[1], t + notes[2]);
      g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + notes[2] + 0.1);
      o.start(t); o.stop(t + notes[2] + 0.15);
    } catch (e) { /* no audio */ }
  }

  /* ---------------- shared bits ---------------- */
  function rulesHTML() {
    return '<ol class="rules">' +
      '<li>On your turn, play as many cards as you like — or none.</li>' +
      '<li>End your turn by <b>drawing</b> a card from the deck.</li>' +
      '<li>Draw a <b>Pháo</b> 🧨 without a <b>Water Bucket</b> → you explode and you’re out.</li>' +
      '<li>Anyone can shout <b>Không!</b> to block an action within a few seconds.</li>' +
      '<li>Last player standing wins! 🏆</li></ol>';
  }
  function guideHTML() {
    return '<div class="guide">' + C.ORDER.map(t => C.card(t)).join('') + '</div>';
  }
  function danger(v) {
    if (!v.deckCount) return 0;
    return Math.round(100 * v.bombs / v.deckCount);
  }
  function describePending(pd) {
    if (pd.kind === 'pair') return '<b>' + esc(pd.by) + '</b> plays a pair of ' + L[pd.card] + ' → steal from <b>' + esc(pd.target) + '</b>';
    if (pd.kind === 'triple') return '<b>' + esc(pd.by) + '</b> plays 3× ' + L[pd.card] + ' → asks <b>' + esc(pd.target) + '</b> for ' + (pd.named ? L[pd.named] : 'a secret card 🤐');
    if (pd.kind === 'favor') return '<b>' + esc(pd.by) + '</b> plays Lì Xì → <b>' + esc(pd.target) + '</b> must give a card';
    return '<b>' + esc(pd.by) + '</b> plays ' + L[pd.card];
  }
  function describePrompt(pr) {
    if (pr.kind === 'favor') return '🧧 Waiting for <b>' + esc(pr.from) + '</b> to give <b>' + esc(pr.to) + '</b> a card…';
    return '🤫 <b>' + esc(pr.player) + '</b> is hiding the Pháo back in the deck…';
  }
  function bar(ms, total) {
    const pct = Math.max(0, Math.min(100, 100 * ms / total));
    return '<div class="bar"><i style="width:' + pct + '%;animation-duration:' + ms + 'ms"></i></div>';
  }

  /* =====================================================================
     LANDING
     ===================================================================== */
  function landing() {
    document.body.className = 'landing';
    const last = load('phao-room');
    $app.innerHTML =
      '<div class="land">' +
      '<div class="hero"><svg viewBox="0 0 100 80" class="hero-art">' + '<g>' + C.art('bomb').replace(/^<svg[^>]*>|<\/svg>$/g, '') + '</g></svg>' +
      '<h1>Pháo Party</h1><p>The firecracker card game. Don’t be the one who goes 💥</p></div>' +
      '<div class="land-grid">' +
      '<div class="land-box"><h2>📺 TV / Observer</h2><p>Open this on the laptop you cast to the TV. It hosts the game and shows everyone’s progress.</p>' +
      '<a class="btn big" href="?host">Host on this screen</a></div>' +
      '<div class="land-box"><h2>📱 Player</h2><p>Enter the 4-letter code shown on the TV (or scan its QR code).</p>' +
      '<form id="joinf"><input id="code" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="CODE" value="' + esc(last || '') + '"><button class="btn big">Join</button></form></div>' +
      '</div>' +
      '<h2 class="sec">How to play</h2>' + rulesHTML() +
      '<h2 class="sec">The cards</h2>' + guideHTML() + '</div>';
    document.getElementById('joinf').onsubmit = e => {
      e.preventDefault();
      const c = document.getElementById('code').value.trim().toUpperCase();
      if (c.length === 4) location.href = '?room=' + c;
    };
  }

  /* =====================================================================
     HOST / TV OBSERVER
     ===================================================================== */
  function startHost() {
    document.body.className = 'tv';
    const saved = load('phao-host');
    const code = (saved && saved.code) || Array.from({ length: 4 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ'[Math.floor(Math.random() * 23)]).join('');
    const S = (saved && saved.state) || E.newRoom();
    const conns = new Set();
    let peer = null, netStatus = 'Connecting…', lastOnline = '', lastSeq = null, guideOpen = false;
    const now = () => Date.now();

    const save = () => store('phao-host', { code, state: S });
    function online() {
      const set = new Set();
      conns.forEach(c => { if (c.clientId && now() - c.lastSeen < 12000) { const n = E.nameOf(S, c.clientId); if (n) set.add(n); } });
      return Array.from(set);
    }
    function send(c, m) { try { if (c.open) c.send(m); } catch (e) { /* closed */ } }
    function broadcast() {
      save();
      const on = online(), t = now();
      conns.forEach(c => {
        const n = c.clientId ? E.nameOf(S, c.clientId) : null;
        const v = E.view(S, n, t); v.online = on; v.room = code;
        send(c, { type: 'state', view: v });
      });
      const v = E.view(S, null, t); v.online = on; v.room = code;
      renderTV(v);
    }

    function handle(c, msg) {
      if (!msg || typeof msg !== 'object') return;
      c.lastSeen = now();
      if (msg.type === 'ping') { send(c, { type: 'pong' }); return; }
      if (msg.type === 'hello') { c.clientId = String(msg.clientId || '').slice(0, 40); broadcast(); return; }
      if (!c.clientId) return;
      const name = E.nameOf(S, c.clientId);
      let err = null;
      switch (msg.type) {
        case 'claim': {
          const owner = S.claims[msg.name];
          if (owner && owner !== c.clientId && online().indexOf(msg.name) >= 0) err = msg.name + ' is already taken';
          else err = E.claim(S, c.clientId, msg.name, !!owner);
          break;
        }
        case 'release': err = E.release(S, c.clientId); break;
        case 'start': err = name ? E.start(S) : 'Pick your name first'; break;
        case 'again': err = E.again(S); break;
        default: err = name ? E.act(S, name, msg, now()) : 'Pick your name first';
      }
      if (err) send(c, { type: 'error', msg: err });
      broadcast();
    }

    function createPeer() {
      netStatus = 'Connecting…'; renderStatus();
      peer = new Peer(PREFIX + code.toLowerCase(), { debug: 1 });
      peer.on('open', () => { netStatus = 'online'; broadcast(); });
      peer.on('connection', c => {
        c.lastSeen = now();
        conns.add(c);
        c.on('data', m => handle(c, m));
        c.on('close', () => { conns.delete(c); broadcast(); });
        c.on('error', () => { conns.delete(c); });
      });
      peer.on('disconnected', () => {
        netStatus = 'Reconnecting…'; renderStatus();
        setTimeout(() => { if (peer && !peer.destroyed) try { peer.reconnect(); } catch (e) { /* retry later */ } }, 1500);
      });
      peer.on('error', e => {
        console.warn('peer error', e.type, e);
        if (['unavailable-id', 'network', 'server-error', 'socket-error', 'socket-closed'].indexOf(e.type) >= 0) {
          netStatus = e.type === 'unavailable-id' ? 'Room code still in use — retrying…' : 'Network problem — retrying…';
          renderStatus();
          try { peer.destroy(); } catch (x) { /* ignore */ }
          setTimeout(createPeer, 4000);
        }
      });
    }

    setInterval(() => {
      let changed = E.tick(S, now());
      const on = online().sort().join();
      if (on !== lastOnline) { lastOnline = on; changed = true; }
      conns.forEach(c => { if (now() - c.lastSeen > 30000) { try { c.close(); } catch (e) { /* ignore */ } conns.delete(c); } });
      if (changed) broadcast();
    }, 250);

    // ---- admin controls on the TV ----
    function admin(kind, arg) {
      let err = null;
      if (kind === 'start') err = E.start(S);
      else if (kind === 'again') err = E.again(S);
      else if (kind === 'free') { if (S.phase === 'lobby') delete S.claims[arg]; }
      else if (kind === 'kick') { if (confirm('Remove ' + arg + ' from this game?')) err = E.kick(S, arg); }
      else if (kind === 'abort') { if (confirm('End this game and go back to the lobby?')) { S.phase = 'over'; E.again(S); } }
      else if (kind === 'newroom') { if (confirm('Make a brand new room code? Everyone will need to re-join.')) { localStorage.removeItem('phao-host'); location.reload(); } return; }
      else if (kind === 'guide') { guideOpen = !guideOpen; }
      else if (kind === 'fs') { if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); else document.exitFullscreen(); return; }
      if (err) toast(esc(err));
      broadcast();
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
      let h = '<div class="tv-wrap phase-' + v.phase + '">' +
        '<header class="tv-head"><div class="logo">🧨 Pháo Party</div>' +
        '<div class="room">Join: <b>' + esc(baseUrl().replace(/^https?:\/\//, '')) + '</b> · code <b class="code">' + code + '</b></div>' +
        '<div id="net" class="net"></div></header>';

      if (v.phase === 'lobby') h += tvLobby(v, joinUrl);
      else h += tvGame(v);

      h += '<div class="tv-controls">' +
        (v.phase === 'lobby' ? '<button class="btn" data-admin="start"' + (v.claims.length < 2 ? ' disabled' : '') + '>▶ Start game</button>' : '') +
        (v.phase === 'over' ? '<button class="btn" data-admin="again">↺ Back to lobby</button>' : '') +
        (v.phase === 'play' ? '<button class="btn ghost" data-admin="abort">End game</button>' : '') +
        '<button class="btn ghost" data-admin="guide">' + (guideOpen ? 'Hide cards' : 'Card guide') + '</button>' +
        '<button class="btn ghost" data-admin="fs">⛶ Fullscreen</button>' +
        '<button class="btn ghost" data-admin="newroom">New code</button></div></div>';
      if (guideOpen) h += '<div class="tv-guide" data-admin="guide"><div class="tv-guide-in"><h2>Card guide</h2>' + guideHTML() + '<p class="hint">Click anywhere to close</p></div></div>';
      $app.innerHTML = h;
      renderStatus();

      const q = document.getElementById('qr');
      if (q && window.QRCode) { q.innerHTML = ''; new QRCode(q, { text: joinUrl, width: 220, height: 220, colorDark: '#2b0a0f', colorLight: '#fff8e7' }); qrDone = joinUrl; }

      // event effects
      const evs = v.events || [];
      if (lastSeq === null) lastSeq = evs.length ? evs[evs.length - 1].seq : 0;
      evs.forEach(e => { if (e.seq > lastSeq) { lastSeq = e.seq; fx(e, v); } });
    }

    function tvLobby(v, joinUrl) {
      const on = v.online || [];
      return '<main class="tv-lobby">' +
        '<div class="join"><div id="qr" class="qr"></div><div class="join-txt"><h2>Grab your phone!</h2>' +
        '<p>Scan the QR code, or go to<br><b>' + esc(joinUrl.replace(/^https?:\/\//, '')) + '</b></p>' +
        '<p class="hint">Then tap your name. Need 2–6 players.</p></div></div>' +
        '<div class="names">' + E.NAMES.map(n => {
          const taken = v.claims.indexOf(n) >= 0, live = on.indexOf(n) >= 0;
          return '<div class="name-tile ' + (taken ? 'taken' : '') + '">' + av(n, 'xl') + '<b>' + n + '</b><span>' +
            (taken ? (live ? '✅ ready' : '📵 offline') : 'waiting…') + '</span>' +
            (taken ? '<button class="mini" data-admin="free" data-arg="' + n + '" title="Free this seat">✕</button>' : '') + '</div>';
        }).join('') + '</div>' +
        '<div class="lobby-info"><h2>How to play</h2>' + rulesHTML() + '</div></main>';
    }

    function tvGame(v) {
      const on = v.online || [];
      const seats = '<section class="seats">' + v.players.map(p => {
        const isTurn = v.turn === p.name && v.phase === 'play';
        const backs = Array.from({ length: Math.min(p.count, 12) }, (_, i) => '<i style="--i:' + i + '"></i>').join('');
        return '<div class="seat ' + (isTurn ? 'turn ' : '') + (p.alive ? '' : 'dead ') + (on.indexOf(p.name) >= 0 ? '' : 'off ') + (v.winner === p.name ? 'winner' : '') + '">' +
          av(p.name, 'lg') + '<div class="seat-name">' + esc(p.name) + (on.indexOf(p.name) >= 0 ? '' : ' <small title="offline">📵</small>') + '</div>' +
          (p.alive ? '<div class="fan">' + backs + '</div><div class="cnt">' + p.count + ' card' + (p.count === 1 ? '' : 's') + '</div>' : '<div class="boom-badge">💥 OUT</div>') +
          (isTurn ? '<div class="turn-arrow">▼</div><div class="turn-badge">' + (v.turnsLeft > 1 ? '×' + v.turnsLeft + ' TURNS' : 'THEIR TURN') + '</div>' : '') +
          (v.phase === 'play' && p.alive ? '<button class="mini kick" data-admin="kick" data-arg="' + p.name + '" title="Remove player">✕</button>' : '') +
          '</div>';
      }).join('') + '</section>';

      const d = danger(v);
      const top = v.discard[v.discard.length - 1];
      let center = '';
      if (v.phase === 'over') {
        center = '<div class="win-box">' + av(v.winner, 'xxl') + '<h2>🏆 ' + esc(v.winner) + ' wins!</h2><p>Last one standing. Press “Back to lobby” or tap “Play again” on a phone.</p></div>';
      } else {
        let status = '<div class="turnline" style="--pc:' + COLORS[v.turn] + '">' + av(v.turn, 'xl') + '<div><div class="tl-big">' + esc(v.turn).toUpperCase() + '’S ' + (v.again ? 'EXTRA ' : '') + 'TURN</div>' +
          (v.turnsLeft > 1 ? '<div class="x2">must take ' + v.turnsLeft + ' turns in a row</div>' : v.again ? '<div class="x2">last turn owed from Pass It On</div>' : '') + '</div></div>';
        if (v.pending) {
          status += '<div class="pending"><div>' + describePending(v.pending) + '</div>' +
            (v.pending.nopes ? '<div class="nopes">' + v.pending.nopers.map(n => '<span class="stamp">✋ ' + esc(n) + '</span>').join('') +
              '<em>' + (v.pending.nopes % 2 ? 'Currently BLOCKED' : 'Block was blocked — going through') + '</em></div>' : '') +
            '<div class="hint">Anyone with <b>Không!</b> can block it…</div>' + bar(v.pending.ms, E.NOPE_MS) + '</div>';
        } else if (v.prompt) status += '<div class="pending">' + describePrompt(v.prompt) + bar(v.prompt.ms, 30000) + '</div>';
        else status += '<div class="hint big">Play cards… or draw to end the turn.</div>';
        center = status;
      }
      const table = '<section class="table">' +
        '<div class="pile deck-pile"><div class="stack">' + C.back('deck') + '</div><div class="pile-lbl"><b>' + v.deckCount + '</b> cards left</div>' +
        '<div class="danger"><div class="danger-bar"><i style="width:' + Math.min(100, d * 2) + '%"></i></div>🧨 ' + v.bombs + ' Pháo · <b>' + d + '%</b> boom risk</div></div>' +
        '<div class="center">' + center + '</div>' +
        '<div class="pile discard-pile">' + (top ? C.card(top, { cls: 'tv-top' }) : '<div class="empty-pile">Discard pile</div>') + '<div class="pile-lbl">Last played</div></div>' +
        '</section>';
      const logH = '<aside class="tv-log"><h3>Play-by-play</h3>' + v.log.slice(-14).reverse().map((l, i) => '<div class="ll' + (i === 0 ? ' new' : '') + '">' + esc(l) + '</div>').join('') + '</aside>';
      const ref = '<section class="tv-ref"><h3>📖 What does what</h3><div class="ref-grid">' + C.reference() + '</div></section>';
      return '<main class="tv-main">' + seats + '<div class="tv-mid">' + table + logH + '</div>' + ref + '</main>';
    }

    // ---- big screen effects ----
    const fxQ = []; let fxBusy = false;
    function fx(e) {
      if (e.type === 'draw' || e.type === 'lobby') return;
      fxQ.push(e); runFx();
    }
    function runFx() {
      if (fxBusy || !fxQ.length) return;
      const e = fxQ.shift();
      const long = { explode: 2800, bomb: 1700, win: 3500, play: 1700, turn: 1100 }[e.type] || 1500;
      const dur = fxQ.length > 2 ? 600 : long;
      fxBusy = true;
      let html = '', cls = 'fx-' + e.type;
      switch (e.type) {
        case 'start': html = '<div class="fx-big">🧨 Let’s go!</div>'; sfx('play'); break;
        case 'play':
          html = '<div class="fx-cards">' + Array.from({ length: e.count }, () => C.card(e.card, { cls: 'fx-card' })).join('') + '</div>' +
            '<div class="fx-cap">' + av(e.by, 'md') + ' ' + esc(e.by) + (e.target ? ' → ' + esc(e.target) : '') + (e.kind === 'triple' ? ' (secret card 🤐)' : '') + '</div>';
          sfx('play'); break;
        case 'nope': html = '<div class="fx-stamp">KHÔNG!</div><div class="fx-cap">' + esc(e.by) + (e.nopes > 1 ? ' blocks the block!' : ' blocks it!') + '</div>'; sfx('nope'); break;
        case 'blocked': html = '<div class="fx-big">🚫 Blocked!</div>'; break;
        case 'bomb': html = C.card('bomb', { cls: 'fx-card shake' }) + '<div class="fx-cap">' + esc(e.by) + ' drew a PHÁO!!</div>'; sfx('alarm'); if (e.saved) fxQ.unshift({ type: 'saved', by: e.by }); break;
        case 'saved': html = C.card('defuse', { cls: 'fx-card' }) + '<div class="fx-cap">💦 Saved by the Water Bucket!</div>'; sfx('save'); break;
        case 'explode': html = '<div class="fx-boom">💥</div><div class="fx-cap huge">BOOM! ' + esc(e.by) + ' is out!</div>'; sfx('boom'); document.body.classList.add('quake'); setTimeout(() => document.body.classList.remove('quake'), 900); break;
        case 'hide': html = '<div class="fx-big">🤫</div><div class="fx-cap">' + esc(e.by) + ' hid the Pháo somewhere in the deck…</div>'; break;
        case 'shuffle': html = '<div class="fx-shuffle">' + C.back() + C.back() + C.back() + '</div><div class="fx-cap">Deck shuffled!</div>'; break;
        case 'peek': html = '<div class="fx-big">🔮</div><div class="fx-cap">' + esc(e.by) + ' sees the future…</div>'; break;
        case 'give': html = '<div class="fx-big">🧧</div><div class="fx-cap">' + esc(e.from) + ' gives ' + esc(e.to) + ' a card</div>'; break;
        case 'steal': html = '<div class="fx-big">' + (e.hit ? '🫳' : '🙅') + '</div><div class="fx-cap">' + esc(e.by) + (e.hit ? ' steals from ' : ' comes up empty from ') + esc(e.from) + '</div>'; break;
        case 'turn': cls += ' quick'; html = av(e.who, 'xxl') + '<div class="fx-cap huge">' + esc(e.who) + (e.again ? ' goes again!' : '’s turn') + (e.turns > 1 ? ' ×' + e.turns : '') + '</div>' + (e.again ? '<div class="fx-cap">still owes ' + e.turns + ' turn' + (e.turns > 1 ? 's' : '') + ' from Pass It On</div>' : ''); break;
        case 'kick': html = '<div class="fx-big">🚪</div><div class="fx-cap">' + esc(e.who) + ' left the game</div>'; break;
        case 'win': html = '<div class="confetti">' + Array.from({ length: 60 }, (_, i) => '<i style="--x:' + Math.random() * 100 + ';--d:' + (Math.random() * 2 + 1.5) + 's;--h:' + Math.floor(Math.random() * 360) + ';--dl:' + Math.random() + 's"></i>').join('') + '</div>' +
          av(e.who, 'xxl') + '<div class="fx-cap huge">🏆 ' + esc(e.who) + ' WINS!</div>'; sfx('win'); break;
        default: fxBusy = false; runFx(); return;
      }
      $fx.className = 'on ' + cls;
      $fx.innerHTML = '<div class="fx-in">' + html + '</div>';
      setTimeout(() => { $fx.className = ''; $fx.innerHTML = ''; fxBusy = false; runFx(); }, dur);
    }

    renderTV(Object.assign(E.view(S, null, now()), { online: [], room: code }));
    createPeer();
    window.addEventListener('beforeunload', () => { save(); try { peer && peer.destroy(); } catch (e) { /* ignore */ } });
  }

  /* =====================================================================
     PHONE / PLAYER
     ===================================================================== */
  function startPlayer(code) {
    document.body.className = 'phone-body';
    store('phao-room', code);
    let clientId = params.get('cid') || load('phao-cid'); // ?cid= lets one browser test several players
    if (!clientId) { clientId = 'c' + Math.random().toString(36).slice(2, 12); store('phao-cid', clientId); }

    let peer = null, conn = null, view = null, status = 'Connecting to the TV…', lastMsg = 0, connecting = false;
    let sel = new Set(), ui = null, receivedAt = 0, lastNotice = null, lastEvent = null, lastTurnKey = '', guide = false;

    function send(m) { if (conn && conn.open) { try { conn.send(m); } catch (e) { /* ignore */ } } else toast('Not connected — reconnecting…'); }

    function makePeer() {
      if (peer && !peer.destroyed) return;
      peer = new Peer({ debug: 1 });
      peer.on('open', connect);
      peer.on('disconnected', () => { setTimeout(() => { if (peer && !peer.destroyed) try { peer.reconnect(); } catch (e) { /* ignore */ } }, 1000); });
      peer.on('error', e => {
        console.warn('peer error', e.type);
        connecting = false;
        if (e.type === 'peer-unavailable') status = 'Can’t find room ' + code + '. Is the TV page open? Retrying…';
        else status = 'Connection problem — retrying…';
        render();
        if (['network', 'server-error', 'socket-error', 'socket-closed'].indexOf(e.type) >= 0) { try { peer.destroy(); } catch (x) { /* ignore */ } peer = null; setTimeout(makePeer, 2500); }
        else setTimeout(connect, 2500);
      });
    }
    function connect() {
      if (!peer || peer.destroyed || !peer.open) { makePeer(); return; }
      if (connecting) return;
      connecting = true;
      try { conn && conn.close(); } catch (e) { /* ignore */ }
      const c = peer.connect(PREFIX + code.toLowerCase(), { reliable: true });
      conn = c;
      c.on('open', () => { connecting = false; lastMsg = Date.now(); c.send({ type: 'hello', clientId }); });
      c.on('data', m => { if (c === conn) onMsg(m); });
      c.on('close', () => { if (c === conn) { connecting = false; status = 'Lost connection — reconnecting…'; view && (view.stale = true); render(); setTimeout(connect, 1500); } });
      c.on('error', () => { if (c === conn) connecting = false; });
      setTimeout(() => { if (c === conn && !c.open) { connecting = false; connect(); } }, 8000);
    }
    setInterval(() => {
      if (conn && conn.open) { try { conn.send({ type: 'ping' }); } catch (e) { /* ignore */ } }
      if (Date.now() - lastMsg > 10000 && !connecting) { status = 'Reconnecting…'; if (view) view.stale = true; render(); connect(); }
    }, 3000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - lastMsg > 5000) connect(); });

    function onMsg(m) {
      lastMsg = Date.now();
      if (m.type === 'pong') return;
      if (m.type === 'error') { toast('⚠️ ' + esc(m.msg)); return; }
      if (m.type !== 'state') return;
      const prev = view;
      view = m.view; receivedAt = Date.now();
      // drop selections no longer in hand
      const ids = new Set(view.hand.map(c => c.id));
      sel.forEach(id => { if (!ids.has(id)) sel.delete(id); });
      if (view.phase !== 'play') { sel.clear(); if (ui && ui.kind !== 'peek') ui = null; }
      // private notices
      const ns = view.notices || [];
      if (lastNotice === null || (prev && prev.game !== view.game)) lastNotice = ns.length ? ns[ns.length - 1].seq : 0;
      ns.forEach(n => {
        if (n.seq <= lastNotice) return;
        lastNotice = n.seq;
        if (n.kind === 'peek') ui = { kind: 'peek', cards: n.cards };
        else toast('<div class="nt">' + C.card(n.cards[0], { cls: 'mini-card', noDesc: true }) + '<span>' + esc(n.text) + ' <b>' + L[n.cards[0]] + '</b></span></div>', 3200);
      });
      // public events → light toasts + buzz
      const evs = view.events || [];
      if (lastEvent === null) lastEvent = evs.length ? evs[evs.length - 1].seq : 0;
      evs.forEach(e => {
        if (e.seq <= lastEvent) return;
        lastEvent = e.seq;
        if (e.type === 'explode') { toast('💥 <b>' + esc(e.by) + '</b> exploded!'); if (e.by === view.me) buzz([300, 100, 300]); }
        else if (e.type === 'nope' && e.by !== view.me) toast('✋ <b>' + esc(e.by) + '</b> played Không!');
        else if (e.type === 'win') toast('🏆 <b>' + esc(e.who) + '</b> wins!', 4000);
      });
      const tk = view.game + ':' + view.turn + ':' + view.turnsLeft;
      if (view.phase === 'play' && view.turn === view.me && tk !== lastTurnKey && (!prev || prev.turn !== view.me)) { buzz(200); toast('👉 <b>Your turn!</b>'); }
      lastTurnKey = tk;
      render();
    }
    function buzz(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* ignore */ } }

    // ---------- selection logic ----------
    function selInfo() {
      const cards = Array.from(sel).map(id => view.hand.find(c => c.id === id)).filter(Boolean);
      if (!cards.length) return null;
      const t = cards[0].t, same = cards.every(c => c.t === t);
      if (cards.length === 1) {
        if (E.ACTIONS.indexOf(t) >= 0) return { ok: true, kind: t, label: 'Play ' + L[t], needTarget: t === 'favor' };
        if (t === 'nope') return { ok: false, label: 'Không! is for blocking others' };
        if (t === 'defuse') return { ok: false, label: 'Bucket is used automatically' };
        return { ok: false, label: 'Pick a matching 2nd card' };
      }
      if (!same) return { ok: false, label: 'Combo cards must match' };
      if (t === 'nope' || t === 'defuse') return { ok: false, label: 'Can’t combo this card' };
      if (cards.length === 2) return { ok: true, kind: 'pair', label: 'Play pair → steal', needTarget: true };
      if (cards.length === 3) return { ok: true, kind: 'triple', label: 'Play 3 → ask for a card', needTarget: true, needNamed: true };
      return { ok: false, label: 'Max 3 cards' };
    }

    // ---------- clicks ----------
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-act]');
      if (!el) return;
      const a = el.dataset.act;
      if (a === 'claim') {
        const n = el.dataset.name;
        if (el.dataset.takeover && !confirm(n + ' looks offline. Take over this seat?')) return;
        send({ type: 'claim', name: n });
      } else if (a === 'release') send({ type: 'release' });
      else if (a === 'start') send({ type: 'start' });
      else if (a === 'again') send({ type: 'again' });
      else if (a === 'guide') { guide = !guide; render(); }
      else if (a === 'sel') {
        const id = +el.dataset.id;
        if (sel.has(id)) sel.delete(id); else sel.add(id);
        render();
      } else if (a === 'zoom') { ui = { kind: 'zoom', id: +el.dataset.id }; render(); }
      else if (a === 'znav') {
        const hand = sortedHand(), i = hand.findIndex(c => c.id === ui.id), n = hand[i + (+el.dataset.d)];
        if (n) { ui = { kind: 'zoom', id: n.id }; render(); }
      } else if (a === 'pick') {
        const id = +el.dataset.id;
        if (sel.has(id)) sel.delete(id); else sel.add(id);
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
      else if (a === 'nope') { el.disabled = true; el.textContent = 'Sending…'; send({ type: 'nope' }); }
      else if (a === 'give') send({ type: 'give', id: +el.dataset.id });
      else if (a === 'defuse') send({ type: 'defuse', pos: el.dataset.pos });
      else if (a === 'close') { ui = null; render(); }
      else if (a === 'home') { location.href = baseUrl(); }
    });

    // ---------- render ----------
    function render() {
      if (!view) {
        $app.innerHTML = '<div class="phone"><header class="ph-head"><span class="brand">🧨 Pháo Party</span><span class="pill">' + code + '</span></header>' +
          '<div class="connecting"><div class="spin">🧨</div><p>' + esc(status) + '</p><button class="btn ghost" data-act="home">Change code</button></div></div>';
        $modal.innerHTML = '';
        return;
      }
      const me = view.me;
      let h = '<div class="phone">' +
        '<header class="ph-head"><span class="brand">🧨 Pháo Party</span>' +
        '<span class="pill ' + (view.stale ? 'bad' : 'ok') + '">' + (me ? av(me, 'sm') + esc(me) : 'Spectator') + ' · ' + code + (view.stale ? ' · offline' : '') + '</span></header>';
      h += view.phase === 'lobby' ? phLobby() : phGame();
      h += '</div>';
      $app.innerHTML = h;
      $modal.innerHTML = modalHTML();
      document.body.classList.toggle('myturn', view.phase === 'play' && view.turn === me && !!me);
    }

    function phLobby() {
      const me = view.me, on = view.online || [];
      let h = '<section class="ph-lobby"><h2>' + (me ? 'You are <span style="color:' + COLORS[me] + '">' + esc(me) + '</span> 🎉' : 'Who are you?') + '</h2>' +
        '<div class="ph-names">' + E.NAMES.map(n => {
          const taken = view.claims.indexOf(n) >= 0, mine = n === me, live = on.indexOf(n) >= 0;
          const takeover = taken && !mine && !live;
          return '<button class="ph-name ' + (mine ? 'mine ' : '') + (taken && !mine ? 'taken' : '') + '" data-act="claim" data-name="' + n + '"' +
            (takeover ? ' data-takeover="1"' : '') + (taken && !mine && live ? ' disabled' : '') + '>' + av(n, 'lg') + '<b>' + n + '</b><small>' +
            (mine ? 'that’s you' : taken ? (live ? 'taken' : 'offline · tap to take over') : 'tap to pick') + '</small></button>';
        }).join('') + '</div>';
      if (me) {
        h += '<p class="hint">' + view.claims.length + ' player' + (view.claims.length === 1 ? '' : 's') + ' ready. Start when everyone is in.</p>' +
          '<button class="btn big" data-act="start"' + (view.claims.length < 2 ? ' disabled' : '') + '>▶ Start game</button>' +
          '<button class="btn ghost" data-act="release">Not me — pick again</button>';
      }
      h += '<button class="btn ghost" data-act="guide">' + (guide ? 'Hide' : 'Show') + ' rules & cards</button>';
      if (guide) h += rulesHTML() + guideHTML();
      return h + '</section>';
    }

    function phGame() {
      const v = view, me = v.me;
      const mine = v.players.find(p => p.name === me);
      const myTurn = v.phase === 'play' && v.turn === me;
      const ms = r => Math.max(0, r - (Date.now() - receivedAt));
      let h = '<section class="ph-status"><div class="chips">' + v.players.map(p =>
        '<span class="chip ' + (v.turn === p.name && v.phase === 'play' ? 'turn ' : '') + (p.alive ? '' : 'dead ') + (p.name === me ? 'me' : '') + '">' +
        av(p.name, 'sm') + esc(p.name) + ' <b>' + (p.alive ? p.count : '💥') + '</b></span>').join('') + '</div>';

      if (v.phase === 'over') {
        h += '<div class="ph-over">' + av(v.winner, 'xl') + '<h2>🏆 ' + esc(v.winner) + ' wins!</h2>' +
          (v.winner === me ? '<p>Chúc mừng! You survived the firecrackers.</p>' : '') +
          '<button class="btn big" data-act="again">↺ Play again</button></div></section>';
        return h;
      }
      h += myTurn
        ? '<div class="ph-turn mine"><div class="pt-big">👉 ' + (v.again ? 'EXTRA TURN' : 'YOUR TURN') + (v.turnsLeft > 1 ? ' ×' + v.turnsLeft : '') + '</div><div class="pt-sub">' +
          (v.again ? 'You still owe ' + v.turnsLeft + ' turn' + (v.turnsLeft > 1 ? 's' : '') + ' from Pass It On — play cards, then DRAW' : 'Play cards if you want, then DRAW to end your turn') + '</div></div>'
        : '<div class="ph-turn" style="--pc:' + COLORS[v.turn] + '">' + av(v.turn, 'md') + '<div><div class="pt-big">' + esc(v.turn).toUpperCase() + '’S ' + (v.again ? 'EXTRA ' : '') + 'TURN' + (v.turnsLeft > 1 ? ' ×' + v.turnsLeft : '') + '</div><div class="pt-sub">' + (v.again ? 'Still owes turns from Pass It On' : 'Watch out — you can still play Không!') + '</div></div></div>';
      h +=
        '<div class="ph-deck">🂠 <b>' + v.deckCount + '</b> in deck · 🧨 <b>' + v.bombs + '</b> Pháo · <b>' + danger(v) + '%</b> boom risk</div>';
      if (v.pending) {
        const r = ms(v.pending.ms);
        const haveNope = v.hand.some(c => c.t === 'nope') && mine && mine.alive;
        const nopeErr = haveNope ? E.nopeBlocked(v.pending, me) : null;
        h += '<div class="ph-pending">' + describePending(v.pending) +
          (v.pending.nopes ? '<div class="nopes">✋×' + v.pending.nopes + ' — ' + (v.pending.nopes % 2 ? 'blocked' : 'going through') + '</div>' : '') +
          bar(r, E.NOPE_MS) +
          (haveNope ? (nopeErr ? '<div class="nope-ok">' + (v.pending.nopes ? '✓ ' : '') + esc(nopeErr) + '</div>' : '<button class="btn nope-btn" data-act="nope">✋ KHÔNG! (' + (v.pending.nopes ? 'block the block' : 'block') + ')</button>') : '') + '</div>';
      } else if (v.prompt) h += '<div class="ph-pending">' + describePrompt(v.prompt) + '</div>';
      h += '</section>';

      if (!mine) return h + '<p class="hint center">You’re watching this round. Join the next one from the lobby!</p>';
      if (!mine.alive) return h + '<div class="ph-dead">💥<h2>You exploded!</h2><p>Watch the TV and heckle your friends.</p></div>';

      const hand = v.hand.slice().sort((a, b) => C.ORDER.indexOf(a.t) - C.ORDER.indexOf(b.t) || a.id - b.id);
      h += fanHTML(hand);

      // detail + action bar
      const si = selInfo();
      let detail = '';
      if (sel.size === 1) { const c = v.hand.find(x => sel.has(x.id)); if (c) detail = '<div class="detail"><b>' + L[c.t] + '</b> — ' + C.DEFS[c.t].desc + '</div>'; }
      else if (si) detail = '<div class="detail">' + sel.size + ' cards selected</div>';
      const canAct = myTurn && !v.pending && !v.prompt;
      h += '<div class="actionbar">' + detail + '<div class="ab-row">' +
        (sel.size ? '<button class="btn ghost sm" data-act="clear">✕</button>' : '') +
        '<button class="btn play" data-act="play"' + (canAct && si && si.ok ? '' : ' disabled') + '>' + (si ? esc(si.label) : (myTurn ? 'Tap cards to play' : 'Play')) + '</button>' +
        '<button class="btn draw" data-act="draw"' + (canAct ? '' : ' disabled') + '>DRAW<small>ends turn</small></button>' +
        '</div></div>';
      return h;
    }

    /* Cards held like a real hand: overlapping, fanned on an arc. Over 8 cards → two rows. */
    function fanHTML(hand) {
      if (!hand.length) return '<p class="hint center">No cards in hand.</p>';
      const rows = hand.length > 8 ? [hand.slice(0, Math.ceil(hand.length / 2)), hand.slice(Math.ceil(hand.length / 2))] : [hand];
      const cw = Math.min(document.documentElement.clientWidth || window.innerWidth, 560) - 24;
      const W = Math.min(Math.round(cw * 0.36), 160);
      const pad = Math.round(W * 0.22); // room for the outer cards' tilt
      return '<section class="fan-hand" style="--w:' + W + 'px">' + rows.map(row => {
        const n = row.length, mid = (n - 1) / 2;
        const step = n > 1 ? Math.min(W * 0.7, (cw - W - 2 * pad) / (n - 1)) : 0;
        const x0 = (cw - (W + step * (n - 1))) / 2;
        const ang = Math.min(6, 36 / n);
        return '<div class="fan-row">' + row.map((c, i) => {
          const d = i - mid;
          const style = '--x:' + (x0 + i * step).toFixed(1) + 'px;--r:' + (d * ang).toFixed(1) + 'deg;--y:' + (Math.abs(d) * Math.abs(d) * 2.2).toFixed(1) + 'px;z-index:' + (i + 1);
          return C.card(c.t, { cls: 'in-fan' + (sel.has(c.id) ? ' picked' : ''), attrs: ' data-act="zoom" data-id="' + c.id + '"', style: '--w:' + W + 'px;' + style });
        }).join('') + '</div>';
      }).join('') + '<p class="fan-hint">Tap a card to see it big · ' + (sel.size ? '<b>' + sel.size + ' selected</b>' : 'select cards to play') + '</p></section>';
    }
    function sortedHand() { return view.hand.slice().sort((a, b) => C.ORDER.indexOf(a.t) - C.ORDER.indexOf(b.t) || a.id - b.id); }

    function zoomHTML() {
      const hand = sortedHand();
      const i = hand.findIndex(c => c.id === ui.id);
      if (i < 0) { ui = null; return ''; }
      const c = hand[i], picked = sel.has(c.id);
      const myTurn = view.phase === 'play' && view.turn === view.me && !view.pending && !view.prompt;
      const solo = E.ACTIONS.indexOf(c.t) >= 0;
      const matches = hand.filter(x => x.t === c.t).length;
      let tip = '';
      if (c.t === 'nope') tip = 'Use it when someone else plays a card — a big KHÔNG! button appears.';
      else if (c.t === 'defuse') tip = 'Keep it! It’s used automatically if you draw a Pháo.';
      else if (C.DEFS[c.t].combo) tip = matches >= 2 ? 'You have ' + matches + ' of these — select 2 or 3 to combo.' : 'You need a matching card to use this.';
      else if (matches >= 2) tip = 'You have ' + matches + ' — you can also play 2–3 as a steal combo.';
      return '<div class="modal-bg zoom-bg" data-act="close"><div class="zoom" data-act="noop">' +
        '<div class="zoom-nav"><button class="btn ghost sm" data-act="znav" data-d="-1"' + (i ? '' : ' disabled') + '>‹</button>' +
        '<span>' + (i + 1) + ' / ' + hand.length + '</span>' +
        '<button class="btn ghost sm" data-act="znav" data-d="1"' + (i < hand.length - 1 ? '' : ' disabled') + '>›</button></div>' +
        C.card(c.t, { cls: 'zoom-card' + (picked ? ' sel' : '') }) +
        (tip ? '<p class="zoom-tip">' + tip + '</p>' : '') +
        '<div class="zoom-btns">' +
        (solo && myTurn ? '<button class="btn big" data-act="playnow" data-id="' + c.id + '">▶ Play now</button>' : '') +
        (c.t !== 'defuse' && c.t !== 'nope' ? '<button class="btn ' + (solo && myTurn ? 'ghost' : '') + '" data-act="pick" data-id="' + c.id + '">' + (picked ? '✓ Selected — tap to unselect' : 'Select') + '</button>' : '') +
        '<button class="btn ghost" data-act="close">Close</button></div></div></div>';
    }

    function modalHTML() {
      if (!view) return '';
      const v = view, me = v.me;
      const pr = v.prompt;
      // forced prompts from the game come first
      if (v.phase === 'play' && pr && pr.kind === 'favor' && pr.from === me) {
        return wrapModal('🧧 ' + esc(pr.to) + ' played Lì Xì on you', '<p>Pick a card to give them:</p><div class="modal-hand">' +
          v.hand.map(c => C.card(c.t, { attrs: ' data-act="give" data-id="' + c.id + '"', cls: 'pick' })).join('') + '</div>', false);
      }
      if (v.phase === 'play' && pr && pr.kind === 'defuse' && pr.player === me) {
        const n = v.deckCount;
        const opts = [['0', 'Top — next draw!'], ['1', '2nd from top'], ['2', '3rd from top'], ['-1', 'Bottom'], ['random', '🎲 Random']]
          .filter(o => o[0] === '-1' || o[0] === 'random' || +o[0] <= n);
        return wrapModal('💦 Phew! You doused the Pháo', C.card('defuse', { cls: 'modal-card' }) +
          '<p>Now secretly hide it back in the deck (' + n + ' cards). Where?</p><div class="opt-list">' +
          opts.map(o => '<button class="btn" data-act="defuse" data-pos="' + o[0] + '">' + o[1] + '</button>').join('') + '</div>', false);
      }
      if (!ui) return '';
      if (ui.kind === 'zoom') return zoomHTML();
      if (ui.kind === 'peek') {
        return wrapModal('🔮 The future…', '<p>Top of the deck is on the left. Keep it secret!</p><div class="modal-hand peek">' +
          (ui.cards.length ? ui.cards.map((t, i) => '<div class="peek-slot"><span>#' + (i + 1) + '</span>' + C.card(t) + '</div>').join('') : '<p>The deck is empty.</p>') +
          '</div><button class="btn big" data-act="close">Got it</button>', false);
      }
      if (ui.kind === 'target') {
        const others = v.players.filter(p => p.alive && p.name !== me);
        return wrapModal('Who are you targeting?', '<div class="opt-list">' + others.map(p =>
          '<button class="btn target" data-act="target" data-name="' + p.name + '"' + (p.count ? '' : ' disabled') + '>' + av(p.name, 'md') + ' ' + esc(p.name) + ' <small>' + p.count + ' cards</small></button>').join('') + '</div>', true);
      }
      if (ui.kind === 'named') {
        return wrapModal('Which card do you want from ' + esc(ui.target) + '?', '<div class="named-grid">' +
          C.ORDER.filter(t => t !== 'bomb').map(t => '<button class="named" data-act="named" data-t="' + t + '"><span>' + C.art(t) + '</span>' + L[t] + '</button>').join('') + '</div>', true);
      }
      return '';
    }
    function wrapModal(title, body, closable) {
      return '<div class="modal-bg"><div class="modal"><h3>' + title + '</h3>' + body +
        (closable ? '<button class="btn ghost" data-act="close">Cancel</button>' : '') + '</div></div>';
    }

    render();
    makePeer();
  }

  /* ---------------- boot ---------------- */
  if (!window.Peer) {
    $app.innerHTML = '<div class="land"><h1>Pháo Party</h1><p>Couldn’t load the networking library. Check the internet connection and reload.</p></div>';
    return;
  }
  if (params.has('host')) startHost();
  else if (params.get('room')) startPlayer(params.get('room').toUpperCase().slice(0, 4));
  else landing();
})();
