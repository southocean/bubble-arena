/* Pháo Nổ — the DEMO room (cheat room for testing). Room code DEMO never touches the server: the whole room runs in
   this browser, with bots in the empty seats and a cheat menu on the phone (☰ → Cheats).
   Open ?room=DEMO in one tab and ?host&code=DEMO in another tab of the same browser: the first tab holds the room and
   the others plug into it through a BroadcastChannel, so phone + big screen can be tested side by side. */
(function (root) {
  'use strict';
  const E = root.Engine, G = root.Games;
  if (!E || !G) return;
  // Bots are 3 random people from the club, never the name this phone plays as (so you can always sit as yourself).
  const POOL = ['Huy', 'Nam', 'Mít', 'Emma', 'Út', 'Thu', 'Tony', 'Dauto', 'Joakim', 'Toàn', 'Sơn', 'Xuân'];
  const myName = () => { try { const p = JSON.parse(localStorage.getItem('phao-me')) || {}; return String(p.name || '').toLowerCase(); } catch (e) { return ''; } };
  const shuffled = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const BOTS = shuffled(POOL.filter(n => n.toLowerCase() !== myName())).slice(0, 3);
  const isBot = (S, n) => /^bot\d+$/.test(S.claims[n] || '');
  const freeBotName = S => { const me = myName(), taken = Object.keys(S.claims).map(n => n.toLowerCase()); return shuffled(POOL).find(n => n.toLowerCase() !== me && taken.indexOf(n.toLowerCase()) < 0); };
  const SPEED = { fast: 450, normal: 1500, slow: 3500 }; // how long a bot "thinks" before each move
  const ch = 'BroadcastChannel' in root ? new BroadcastChannel('phao-demo-v1') : null;
  const rnd = n => Math.floor(Math.random() * n);
  let room = null;          // only in the tab that holds the room
  const local = new Map();  // sockets of this tab: id -> { role, cid, deliver }

  /* ---------------- the room (lives in one tab) ---------------- */
  function makeRoom() {
    const r = { S: E.newRoom(), socks: new Map(), speed: 'normal', paused: false, wait: {}, botPlays: {}, noped: {}, timer: null };
    shuffled(POOL.filter(n => n.toLowerCase() !== myName())).slice(0, 3).forEach((n, i) => E.claim(r.S, 'bot' + i, n));
    r.S.host = null;
    r.timer = setInterval(() => step(r), 150);
    return r;
  }
  const online = r => { const s = new Set(); r.socks.forEach(k => { const w = k.cid && E.whoOf(r.S, k.cid); if (w) s.add(w.name); }); return Array.from(s); };
  const humans = r => { const s = new Set(); r.socks.forEach(k => { const n = k.cid && E.nameOf(r.S, k.cid); if (n) s.add(n); }); return Array.from(s); };
  const botNames = r => {
    if (r.S.phase !== 'play') return [];
    const b = r.S.players.filter(p => (p.alive || G.id(r.S) === 'masoi') && humans(r).indexOf(p.name) < 0).map(p => p.name);
    if (G.id(r.S) === 'masoi' && r.S.ms && humans(r).indexOf(r.S.ms.narrator) < 0) b.push(r.S.ms.narrator); // a bot narrator runs the script
    return b;
  };
  const nextId = S => { let m = S.nid || 1; [S.deck, S.discard].concat(S.players.map(p => p.hand)).forEach(a => a.forEach(c => { if (c.id >= m) m = c.id + 1; })); S.nid = m + 1; return m; };
  const P = (S, n) => S.players.find(p => p.name === n);

  function broadcast(r) {
    const t = Date.now(), on = online(r), S = r.S;
    const tvs = Array.from(r.socks.values()).filter(k => k.role === 'tv').length;
    const away = botNames(r);
    r.socks.forEach(k => {
      const who = k.role === 'player' && k.cid ? E.whoOf(S, k.cid) : null;
      const name = who ? who.name : null;
      if (who && who.role === 'player') S.host = name; // the demo has no fixed host: each seated phone is the host of its own view (end game, start)
      const v = G.view(S, name, t);
      // the bots count as online (they are sitting right there); spectators online too
      v.online = Object.keys(S.claims).concat(on.filter(n => !S.claims[n])); v.bots = Object.keys(S.claims).filter(n => isBot(S, n)); v.room = 'DEMO'; v.practice = Array.from(r.socks.values()).filter(k => k.pr && k.cid).map(k => (E.whoOf(S, k.cid) || {}).name).filter(Boolean); v.serverTime = t; v.away = away; v.tvs = tvs; v.turnIdle = null; v.lobbyIn = null; v.demo = { speed: r.speed, paused: r.paused };
      v.host = (who && who.role === 'player' ? name : null) || humans(r)[0] || v.host; // anyone seated may start the demo
      k.deliver({ type: 'state', view: v });
    });
  }
  function sendAll(r, m, skipCid) { r.socks.forEach(k => { if (!skipCid || k.cid !== skipCid) k.deliver(m); }); }

  // Bots: a little livelier than the server's away-bot (which only draws), so there is something to watch.
  function botTurn(r, n) {
    const S = r.S, p = P(S, n), now = Date.now();
    if (G.id(S) !== 'phao') { const m = G.botMove(S, n); if (m && G.act(S, n, m, now)) G.act(S, n, { type: 'fold' }, now); return true; }
    const key = S.turnNo + ':' + n, plays = r.botPlays[key] || 0;
    if (!S.prompt && plays < 2 && Math.random() < 0.55) {
      r.botPlays[key] = plays + 1;
      const others = S.players.filter(q => q.alive && q.name !== n && q.hand.length);
      const target = others.length ? others[rnd(others.length)].name : null;
      const byT = {}; p.hand.forEach(c => { (byT[c.t] = byT[c.t] || []).push(c); });
      const pairs = Object.keys(byT).filter(t => byT[t].length >= 2 && E.CATS.indexOf(t) >= 0);
      const acts = p.hand.filter(c => ['skip', 'attack', 'shuffle', 'future', 'favor', 'reverse', 'bottom'].indexOf(c.t) >= 0);
      let msg = null;
      if (pairs.length && target && Math.random() < 0.5) { const t = pairs[rnd(pairs.length)]; msg = { type: 'play', ids: byT[t].slice(0, 2).map(c => c.id), target }; }
      else if (acts.length) { const c = acts[rnd(acts.length)]; msg = { type: 'play', ids: [c.id], target }; }
      if (msg && !E.act(S, n, msg, now)) return true;
    }
    const m = E.botMove(S, n);
    if (m) { const err = E.act(S, n, m, now); if (err && m.type !== 'draw') E.act(S, n, { type: 'draw' }, now); }
    return true;
  }
  function step(r) {
    const S = r.S, now = Date.now();
    // the bots stand in like the server's away-bot, so engines that play their bots on their own clock (Đồng Tâm,
    // Nhanh Mắt: s.away) move them at the planned moment instead of waiting for this loop's polling
    if (S.phase === 'play' && G.id(S) !== 'masoi') { S.away = {}; botNames(r).forEach(n => { S.away[n] = true; }); } else S.away = {};
    let changed = G.tick(S, now);
    if (S.phase === 'play' && !r.paused) {
      const bots = botNames(r);
      // a bot with a Đéo! sometimes answers a play (never its own)
      const pd = G.id(S) === 'phao' && S.pending;
      if (pd && pd.deadline - now > 900) {
        bots.forEach(n => {
          const k = pd.by + ':' + pd.card + ':' + pd.deadline + ':' + n;
          if (r.noped[k] || n === pd.by || pd.nopers && pd.nopers[pd.nopers.length - 1] === n) return;
          r.noped[k] = 1;
          const p = P(S, n);
          if (p.hand.some(c => c.t === 'nope') && Math.random() < 0.3) setTimeout(() => { if (S.pending && !E.act(S, n, { type: 'nope' }, Date.now())) broadcast(r); }, 500 + rnd(1200));
        });
      }
      const need = G.needed(S);
      need.forEach(n => { if (!r.wait[n]) r.wait[n] = now; });
      Object.keys(r.wait).forEach(n => { if (need.indexOf(n) < 0) delete r.wait[n]; });
      for (const n of need) {
        if (bots.indexOf(n) < 0 || now < r.wait[n] + SPEED[r.speed]) continue;
        botTurn(r, n); r.wait[n] = now; changed = true; break;
      }
    }
    if (changed) broadcast(r);
  }

  function cheat(r, name, cid, kind, arg) {
    const S = r.S, me = name && P(S, name);
    switch (kind) {
      case 'give': if (!me || !E.ALL.concat(['bomb', 'mega']).includes(arg)) return 'Pick a card'; me.hand.push({ id: nextId(S), t: arg }); return null;
      case 'top': if (S.phase !== 'play') return 'Start the game first'; S.deck.unshift({ id: nextId(S), t: arg, up: arg === 'mega' || undefined }); return null;
      case 'myturn': {
        if (!me || !me.alive) return 'You are not in the game';
        S.pending = null; S.prompt = null; S.turn = S.players.indexOf(me); S.turnsLeft = 1; return null;
      }
      case 'addbot': {
        if (S.phase === 'play') return 'Add bots between games';
        const cap = G.cap(G.id(S));
        if (Object.keys(S.claims).length >= cap) return 'The room is full (' + cap + ')';
        const nm = freeBotName(S); if (!nm) return 'No more bot names';
        const host = S.host; let k = 0; while (Object.values(S.claims).indexOf('bot' + k) >= 0) k++;
        const err = E.claim(S, 'bot' + k, nm); S.host = host; return err;
      }
      case 'rmbot': {
        if (S.phase === 'play') return 'Remove bots between games';
        const bots = Object.keys(S.claims).filter(n => isBot(S, n));
        if (!bots.length) return 'No bots left';
        const out = arg && bots.indexOf(arg) >= 0 ? arg : bots[bots.length - 1];
        delete S.claims[out]; S.seats = (S.seats || []).filter(n => n !== out); return null;
      }
      case 'clearhand': if (me) me.hand = []; return null;
      case 'shortdeck': S.deck = S.deck.slice(0, 3); return null;
      case 'seat': {
        if (S.phase === 'play' && !P(S, arg)) return 'No such player';
        if (online(r).indexOf(arg) >= 0) return arg + ' is someone else';
        return E.claim(S, cid, arg, true);
      }
      case 'pkhand': { // deal me a chosen starting hand (swapped with the deck so nothing is duplicated)
        if (!me || !S.pk || !me.hole.length) return 'Wait for the next hand';
        const want = { AA: ['As', 'Ah'], KK: ['Ks', 'Kd'], AKs: ['Ah', 'Kh'], '72': ['7c', '2d'] }[arg];
        if (!want) return 'Pick a hand';
        want.forEach((c, i) => {
          const holder = S.players.find(q => q !== me && q.hole.indexOf(c) >= 0), di = S.pk.deck.indexOf(c), bi = S.pk.board.indexOf(c), old = me.hole[i];
          if (old === c) return;
          if (holder) holder.hole[holder.hole.indexOf(c)] = old; else if (di >= 0) S.pk.deck[di] = old; else if (bi >= 0) S.pk.board[bi] = old;
          if (me.hole.indexOf(c) >= 0) me.hole[me.hole.indexOf(c)] = old;
          me.hole[i] = c;
        });
        return null;
      }
      case 'pkchips': if (!me) return 'You are not in the game'; me.chips += 1000; return null;
      case 'pkpeek': if (!S.pk) return 'No hand running'; S.pk.reveal = !S.pk.reveal; S.players.forEach(q => { if (q.hole.length && S.pk.board.length >= 0) q.shown = null; }); return null;
      case 'speed': if (SPEED[arg]) r.speed = arg; return null;
      case 'pause': r.paused = !r.paused; return null;
      case 'reset': { clearInterval(r.timer); const n = makeRoom(); n.socks = r.socks; room = n; Object.assign(r, { dead: true }); return null; }
      default: return 'Unknown cheat';
    }
  }

  function handle(r, sock, msg) {
    const S = r.S, now = Date.now();
    if (msg.type === 'ping') { sock.deliver({ type: 'pong' }); return; }
    const name = sock.role === 'player' && sock.cid ? E.nameOf(S, sock.cid) : null;
    const reactName = sock.role === 'player' && sock.cid ? G.canReact(S, sock.cid) : null;
    if (msg.type === 'react') { if (reactName) sendAll(r, { type: 'react', name: reactName, e: msg.e, id: now + '' + rnd(1000) }); return; }
    if (msg.type === 'practice') { sock.pr = !!msg.on; broadcast(r); return; }
    if (msg.type === 'hold') { if (name) sendAll(r, { type: 'hold', name, idx: msg.idx || [] }, sock.cid); return; }
    if (msg.type === 'chat') { // like the Worker: its own message, a short history, never in the state (docs/CHAT.md)
      const text = typeof msg.text === 'string' ? msg.text.replace(/\s+/g, ' ').trim() : '';
      if (!name) { sock.deliver({ type: 'error', msg: 'Chọn tên để chat' }); return; }
      if (!text || Array.from(text).length > 300) { if (text) sock.deliver({ type: 'error', msg: 'Tin nhắn dài quá (tối đa 300 ký tự)' }); return; }
      r.chat = r.chat || []; r.chatAt = r.chatAt || {};
      if (now - (r.chatAt[sock.cid] || 0) < 500) return;
      r.chatAt[sock.cid] = now;
      const last = r.chat.length ? r.chat[r.chat.length - 1].id : 0, line = { id: Math.max(now, last + 1), name, text, mic: msg.mic ? 1 : 0 };
      r.chat.push(line); if (r.chat.length > 20) r.chat.shift();
      sendAll(r, { type: 'chat', m: line });
      return;
    }
    let err = null;
    if (msg.type === 'cheat') {
      err = cheat(r, name, sock.cid, msg.kind, msg.arg);
      if (msg.kind === 'peek' && S.phase === 'play') { sock.deliver({ type: 'cheat-peek', cards: S.deck.slice(0, 8).map(c => c.t), count: S.deck.length }); return; }
      if (!err && msg.kind === 'reset') { broadcast(room); return; }
    } else if (msg.type === 'admin') {
      const a = msg.arg;
      switch (msg.kind) {
        case 'start': err = G.start(S); break;
        case 'again': err = G.again(S); break;
        case 'game': err = G.setGame(S, a); break;
        case 'pkopts': err = G.setPokerOpts(S, a); break;
        case 'gopts': err = G.setOpts(S, a); break;
        case 'host': if (S.claims[a]) S.host = a; break;
        case 'free':
        case 'boot': { const res = G.boot(S, a, online(r)); err = res.err; if (!err && res.cid) r.socks.forEach(k => { if (k.cid === res.cid) k.deliver({ type: 'kicked' }); }); break; }
        case 'spectate': err = G.watch(S, a, online(r)); break;
        case 'sit': err = G.sit(S, a, online(r)); break;
        case 'kick': err = G.kick(S, a); break;
        case 'abort': if (S.phase === 'play') { S.phase = 'over'; G.again(S); } break;
        case 'exp': err = E.setExpansion(S, !(S.expansion !== false)); break;
        case 'pack': err = E.setPack(S, a && a.pack, !!(a && a.on)); break;
        case 'seat': err = E.seat(S, a && a.name, a && a.d); break;
        case 'seats-shuffle': err = E.shuffleSeats(S); break;
        default: return;
      }
    } else if (sock.role === 'player') {
      switch (msg.type) {
        case 'claim': {
          const want = E.cleanName(msg.name).toLowerCase(), nm = Object.keys(S.claims).find(x => x.toLowerCase() === want);
          if (nm && isBot(S, nm) && S.phase !== 'play') { // the bot was sitting under your name: it moves to another name
            const bid = S.claims[nm], host = S.host, alt = freeBotName(S);
            delete S.claims[nm]; S.seats = (S.seats || []).map(n => n === nm && alt ? alt : n);
            if (alt) E.claim(S, bid, alt); S.host = host;
          }
          err = E.claim(S, sock.cid, msg.name, !nm || online(r).indexOf(nm) < 0); // a bot's seat is yours for the taking
          break;
        }
        case 'release': err = E.release(S, sock.cid); break;
        case 'watch': err = G.watch(S, name, online(r)); break;
        case 'sit': err = G.sit(S, E.watchNameOf(S, sock.cid), online(r)); break;
        case 'takehost': err = E.takeHost(S, sock.cid); break;
        case 'bot': err = cheat(r, name, sock.cid, msg.op === 'add' ? 'addbot' : 'rmbot', msg.name); break;
        case 'start': err = G.start(S); break; // anyone may start the demo
        case 'back': break;
        case 'again': err = G.again(S); break;
        default: if (name) S.host = name; err = name ? G.act(S, name, msg, now) : 'Pick your name first';
      }
    } else return;
    if (err) sock.deliver({ type: 'error', msg: err });
    broadcast(r);
  }

  /* ---------------- plumbing: this tab, or the tab that holds the room ---------------- */
  const tab = Math.random().toString(36).slice(2);
  let leaderSeen = false;
  if (ch) ch.onmessage = e => {
    const m = e.data || {};
    if (m.kind === 'who' && room) ch.postMessage({ kind: 'here', to: m.from });
    else if (m.kind === 'here' && m.to === tab) leaderSeen = true;
    else if (m.kind === 'open' && room) { // another tab's socket joins the room
      room.socks.set(m.id, { role: m.role, cid: m.cid, deliver: msg => ch.postMessage({ kind: 'deliver', id: m.id, msg }) });
      if (room.chat && room.chat.length) room.socks.get(m.id).deliver({ type: 'chatlog', list: room.chat });
      broadcast(room);
    } else if (m.kind === 'close' && room) { room.socks.delete(m.id); broadcast(room); }
    else if (m.kind === 'poke' && room) step(room);
    else if (m.kind === 'send' && room) { const s = room.socks.get(m.id); if (s) handle(room, s, m.msg); }
    else if (m.kind === 'deliver') { const s = local.get(m.id); if (s) s.deliver(m.msg); }
    else if (m.kind === 'gone' && !room) { // the room's tab closed: carry on in a fresh room here
      room = makeRoom();
      local.forEach((s, id) => room.socks.set(id, s));
      broadcast(room);
    }
  };
  root.addEventListener('pagehide', () => { if (room && ch) ch.postMessage({ kind: 'gone' }); local.forEach((s, id) => ch && ch.postMessage({ kind: 'close', id })); });

  // Same shape as app.js roomLink(): { send, close }
  function link(role, cid, onMsg, onStatus) {
    const id = tab + ':' + Math.random().toString(36).slice(2);
    const sock = { role, cid, deliver: m => { if (m.type !== 'pong') setTimeout(() => onMsg(m), 0); } };
    local.set(id, sock);
    onStatus('Connecting…');
    const go = () => {
      if (!leaderSeen && !room) room = makeRoom();
      if (room) { room.socks.set(id, sock); if (room.chat && room.chat.length) sock.deliver({ type: 'chatlog', list: room.chat }); broadcast(room); }
      else ch.postMessage({ kind: 'open', id, role, cid });
      onStatus('online');
    };
    if (room || !ch) go();
    else { ch.postMessage({ kind: 'who', from: tab }); setTimeout(go, 250); }
    return {
      send(m) {
        if (room) { const s = room.socks.get(id); if (s) handle(room, s, m); }
        else if (ch) ch.postMessage({ kind: 'send', id, msg: m });
        return true;
      },
      close() { local.delete(id); if (room) room.socks.delete(id); else if (ch) ch.postMessage({ kind: 'close', id }); }
    };
  }
  // The room lives in the first tab that opened it. If that tab is in the background its timers barely run, and the
  // bots seemed to wait for a clock to run out. A visible tab without the room keeps it stepping over the channel.
  setInterval(() => { if (ch && !room && local.size && document.visibilityState === 'visible') ch.postMessage({ kind: 'poke' }); }, 200);
  root.PhaoDemo = { link, BOTS };
})(this);
