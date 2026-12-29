/* Pháo Nổ — game engine (host-authoritative, pure state machine).
   Runs on the TV/observer device. Works in the browser (window.Engine) and in Node (tests). */
(function (root) {
  'use strict';

  const NAMES = ['Huy', 'Nam', 'Mít', 'Emma', 'Út', 'Thu', 'Tony', 'Dauto', 'Joakim', 'Toàn', 'Sơn', 'Xuân'];
  const CATS = ['banhmi', 'pho', 'trasua', 'chagio', 'saurieng'];
  const WILD = 'nuocmam';                       // expansion wild combo card
  const EXP = ['mega', 'reverse', 'bottom', 'nuocmam', 'alter', 'targeted'];        // Gói Pháo Cụ
  const BUA = ['charm', 'superskip', 'future5', 'alter5', 'swap', 'garbage', 'catomic', 'mark', 'blind']; // Gói Bùa Chú
  const PACKS = { mega: EXP, bua: BUA };
  // cards that do something when played alone
  const ACTIONS = ['attack', 'skip', 'favor', 'shuffle', 'future', 'reverse', 'bottom', 'alter', 'targeted',
    'superskip', 'future5', 'alter5', 'swap', 'garbage', 'catomic', 'mark', 'blind'];
  const TARGETED = ['favor', 'pair', 'triple', 'targeted', 'mark', 'blind'];
  const ALL = ['bomb', 'defuse', 'nope', 'attack', 'skip', 'favor', 'shuffle', 'future'].concat(CATS, EXP, BUA);
  const LABEL = {
    bomb: 'Pháo', defuse: 'Xô Nước', nope: 'Đéo!', attack: 'Tấn Công', skip: 'Trốn Tiết',
    favor: 'Lì Xì', shuffle: 'Xào Bài', future: 'Mở Quẻ',
    banhmi: 'Bánh Mì', pho: 'Phở', trasua: 'Trà Sữa', chagio: 'Chả Giò', saurieng: 'Sầu Riêng',
    mega: 'Pháo Cụ', reverse: 'Quay Xe', bottom: 'Vét Đáy', nuocmam: 'Nước Mắm', alter: 'Đổi Vận', targeted: 'Úp Sọt',
    charm: 'Bùa Hộ Mệnh', superskip: 'Trốn Học Cả Tuần', future5: 'Mở Quẻ Lớn', alter5: 'Đổi Vận Lớn', swap: 'Đầu Đuôi',
    garbage: 'Gom Rác', catomic: 'Pháo Lên Nóc', mark: 'Chỉ Điểm', blind: 'Bịt Mắt'
  };
  const GHOST_POWERS = ['peek', 'bomb', 'shuffle', 'lixi']; // each once per game; the first three are secret
  const NOPE_MS = 4000;     // window for anyone to play Đéo!
  const PROMPT_MS = 30000;
  const ARRANGE_MS = 20000; // victim arranges their hand for a steal
  const PICK_MS = 15000;    // thief picks — its own clock, never what the victim left over
  const PROMPT_TOTAL = { arrange: ARRANGE_MS, pick: PICK_MS };
  const NO_DIG = ['bomb', 'mega']; // never fished out of the discard pile
  const digPool = (s, exclude) => s.discard.filter(c => NO_DIG.indexOf(c.t) < 0 && (exclude || []).indexOf(c.id) < 0);
  // Cards that take effect straight away. The Đéo! window still runs, and a Đéo! rewinds the table to
  // just before the card. Everything that reveals a card or moves cards between players waits instead.
  const INSTANT = ['skip', 'attack', 'targeted', 'reverse', 'shuffle', 'superskip', 'swap', 'catomic', 'blind'];
  const TABLE = ['players', 'deck', 'discard', 'turn', 'turnsLeft', 'again', 'dir'];
  const snap = s => JSON.parse(JSON.stringify(TABLE.reduce((o, k) => (o[k] = s[k], o), {})));
  const restore = (s, t) => { const c = JSON.parse(JSON.stringify(t)); TABLE.forEach(k => { s[k] = c[k]; }); };  // favor / defuse / alter auto-resolve if a player stalls

  const rnd = n => Math.floor(Math.random() * n);
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  const ord = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');

  function newRoom() {
    return {
      phase: 'lobby', claims: {}, watch: {}, sitNext: [], away: {}, players: [], deck: [], discard: [], turn: 0, turnsLeft: 1, dir: 1, expansion: false, packs: {}, seats: [],
      pending: null, prompt: null, log: [], events: [], seq: 0, winner: null, nid: 1, game: 0, turnNo: 0, stats: {}
    };
  }
  const packOn = (s, k) => k === 'mega' ? !!s.expansion : !!(s.packs && s.packs[k]);
  function stat(s, name, k, n) { const st = s.stats[name] || (s.stats[name] = {}); st[k] = (st[k] || 0) + (n == null ? 1 : n); }
  // A card that changes hands stops being "marked" (Chỉ Điểm).
  const moved = c => { delete c.mk; return c; };
  // Any display name: 1–14 characters, matched without caring about upper/lower case.
  function cleanName(n) { return String(n == null ? '' : n).replace(/[<>&"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14); }
  function findName(s, n) { const k = cleanName(n).toLowerCase(); return Object.keys(s.claims).find(x => x.toLowerCase() === k) || null; }

  function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
  function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
  function notify(s, p, n) { n.seq = ++s.seq; p.notices.push(n); if (p.notices.length > 6) p.notices.shift(); }
  const byName = (s, n) => s.players.find(p => p.name === n);
  const cur = s => s.players[s.turn];
  const alive = s => s.players.filter(p => p.alive);

  function nameOf(s, clientId) {
    for (const n in s.claims) if (s.claims[n] === clientId) return n;
    return null;
  }
  function watchNameOf(s, clientId) {
    const w = s.watch || {};
    for (const n in w) if (w[n] === clientId) return n;
    return null;
  }
  function whoOf(s, clientId) {
    const n = nameOf(s, clientId);
    if (n) return { name: n, role: 'player' };
    const w = watchNameOf(s, clientId);
    if (w) return { name: w, role: 'watch' };
    return null;
  }
  const watchers = s => Object.keys(s.watch || {});
  const isBotId = cid => /^bot(:|\d)/.test(cid || '');
  function pickHost(s, online) {
    const humans = seatOrder(s).filter(n => !isBotId(s.claims[n]));
    if (s.host && s.claims[s.host] && !isBotId(s.claims[s.host]) && (!online || online.indexOf(s.host) >= 0)) return s.host;
    if (online) { const live = humans.find(n => online.indexOf(n) >= 0); if (live) return live; }
    if (humans.length) return humans[0];
    // Never pick a bot: when no human is seated, keep the host on the human who left the seat (or another watcher).
    if (s.host && s.watch && s.watch[s.host]) return s.host;
    const ws = watchers(s);
    if (online) { const liveW = ws.find(n => online.indexOf(n) >= 0); if (liveW) return liveW; }
    return ws[0] || null;
  }

  /* ---------- lobby ---------- */
  function claim(s, clientId, name, force) {
    s.watch = s.watch || {}; s.sitNext = s.sitNext || [];
    const clean = cleanName(name);
    if (!clean) return 'Type a name';
    const lc = clean.toLowerCase();
    const inClaims = Object.keys(s.claims).find(x => x.toLowerCase() === lc) || null;
    const inWatch = Object.keys(s.watch).find(x => x.toLowerCase() === lc) || null;
    const inPlay = s.phase !== 'lobby' ? s.players.find(p => p.name.toLowerCase() === lc) : null;
    const inNarr = s.phase !== 'lobby' && s.gameId === 'masoi' && s.ms && s.ms.narrator && s.ms.narrator.toLowerCase() === lc ? s.ms.narrator : null;
    name = inClaims || inWatch || (inPlay && inPlay.name) || inNarr || clean;
    const owner = s.claims[name] || s.watch[name];
    if (owner && owner !== clientId && !force) return name + ' is already taken';
    const mine = nameOf(s, clientId), myWatch = watchNameOf(s, clientId);
    if (s.phase !== 'lobby') {
      const seatTarget = (inPlay || inNarr) && !s.watch[name];
      if (seatTarget) {
        if (mine && mine !== name) return 'You are already playing as ' + mine;
        if (myWatch) { delete s.watch[myWatch]; s.sitNext = s.sitNext.filter(x => x !== myWatch); }
        s.claims[name] = clientId;
        if (!isBotId(clientId) && (!s.host || !s.claims[s.host] || isBotId(s.claims[s.host]))) s.host = name;
        return null;
      }
      // mid-game / over: any name not in this game (or already watching) joins as a spectator
      if (mine) return 'You are already playing as ' + mine;
      if (myWatch && myWatch !== name) { delete s.watch[myWatch]; s.sitNext = s.sitNext.filter(x => x !== myWatch); }
      s.watch[name] = clientId;
      return null;
    }
    // lobby: humans may take a seat even beyond the game's cap; Start refuses when over the cap
    if (mine && mine !== name) {
      delete s.claims[mine];
      s.seats = (s.seats || []).filter(x => x !== mine);
    }
    if (myWatch) { delete s.watch[myWatch]; s.sitNext = s.sitNext.filter(x => x !== myWatch); }
    if (s.watch[name]) { delete s.watch[name]; s.sitNext = s.sitNext.filter(x => x !== name); }
    s.claims[name] = clientId;
    if (!isBotId(clientId) && (!s.host || !s.claims[s.host] || isBotId(s.claims[s.host]))) s.host = name; // the first human in runs the room
    return null;
  }

  function release(s, clientId) {
    s.watch = s.watch || {}; s.sitNext = s.sitNext || [];
    const w = watchNameOf(s, clientId);
    if (w) {
      delete s.watch[w]; s.sitNext = s.sitNext.filter(x => x !== w);
      if (s.host === w) { s.host = null; s.host = pickHost(s); }
      return null;
    }
    if (s.phase !== 'lobby') return 'Game in progress';
    const n = nameOf(s, clientId);
    if (n) { delete s.claims[n]; s.seats = (s.seats || []).filter(x => x !== n); }
    if (s.host === n) s.host = null;
    if (!s.host || !s.claims[s.host] || isBotId(s.claims[s.host])) s.host = pickHost(s);
    return null;
  }

  /* Move a seated player to spectator. Lobby/over: claim → watch at once. During play: try kickFn; if the game can't
     drop a player, an away-bot finishes their seat until the game ends while their phone switches to spectator view now. */
  function watch(s, name, kickFn, online) {
    s.watch = s.watch || {}; s.sitNext = s.sitNext || [];
    if (!name || !s.claims[name]) return 'Not seated';
    const cid = s.claims[name];
    if (isBotId(cid)) return 'Bots cannot watch';
    if (s.phase === 'play' && s.gameId === 'masoi' && s.ms && s.ms.narrator === name) return 'The narrator runs this game: end it first (no bot can narrate)'; // nobody (not even the away-bot) can narrate Ma Sói
    if (s.phase === 'play' && kickFn) {
      const kerr = kickFn(s, name);
      if (kerr) {
        const p = byName(s, name);
        if (!p || p.alive !== false) { s.away = s.away || {}; s.away[name] = true; }
      }
    }
    delete s.claims[name];
    s.seats = (s.seats || []).filter(x => x !== name);
    if (Array.isArray(s.more)) s.more = s.more.filter(x => x !== name);
    s.watch[name] = cid;
    s.sitNext = s.sitNext.filter(x => x !== name);
    if (s.host === name || !s.host || !s.claims[s.host] || isBotId(s.claims[s.host])) s.host = pickHost(s, online);
    return null;
  }

  /* Move a spectator to a seat (lobby: immediately; play/over: toggle sitNext for the next waiting room or game). */
  function sit(s, name, online) {
    s.watch = s.watch || {}; s.sitNext = s.sitNext || [];
    if (!name || !s.watch[name]) return 'Not watching';
    if (s.phase === 'lobby') {
      const cid = s.watch[name];
      delete s.watch[name];
      s.sitNext = s.sitNext.filter(x => x !== name);
      s.claims[name] = cid;
      if (!s.host || !s.claims[s.host] || isBotId(s.claims[s.host])) s.host = pickHost(s, online);
      return null;
    }
    const i = s.sitNext.indexOf(name);
    if (i >= 0) s.sitNext.splice(i, 1);
    else s.sitNext.push(name);
    return null;
  }

  /* Seat everyone queued in sitNext (called before Start's cap check and when returning to the waiting room). */
  function flushSitNext(s, online) {
    s.watch = s.watch || {};
    const q = (s.sitNext || []).slice();
    s.sitNext = [];
    q.forEach(name => {
      if (!s.watch[name]) return;
      const cid = s.watch[name];
      delete s.watch[name];
      s.claims[name] = cid;
    });
    if (!s.host || !s.claims[s.host] || isBotId(s.claims[s.host])) s.host = pickHost(s, online);
  }

  /* Host removes someone from the room (player or spectator). Returns { err, cid } so the server can send {type:'kicked'}. */
  function boot(s, name, kickFn, online) {
    s.watch = s.watch || {}; s.sitNext = s.sitNext || [];
    const cid = s.claims[name] || s.watch[name] || null;
    if (!name || !cid) return { err: 'Not in this room', cid: null };
    if (s.claims[name] && s.phase === 'play' && s.gameId === 'masoi' && s.ms && s.ms.narrator === name) return { err: 'The narrator runs this game: end it first (no bot can narrate)', cid: null };
    if (s.claims[name] && s.phase === 'play' && kickFn) {
      const kerr = kickFn(s, name);
      if (kerr) {
        const p = byName(s, name);
        if (!p || p.alive !== false) { s.away = s.away || {}; s.away[name] = true; }
      }
    }
    delete s.claims[name];
    delete s.watch[name];
    s.seats = (s.seats || []).filter(x => x !== name);
    if (Array.isArray(s.more)) s.more = s.more.filter(x => x !== name);
    s.sitNext = s.sitNext.filter(x => x !== name);
    if (s.host === name) s.host = null;
    if (!s.host || !s.claims[s.host] || isBotId(s.claims[s.host])) s.host = pickHost(s, online);
    return { err: null, cid };
  }

  /* Làm chủ phòng: anyone seated may take the host role (only the host starts games). hostTook counts the takeovers,
     so every screen can say who runs the room now. */
  function takeHost(s, clientId) {
    const n = nameOf(s, clientId);
    if (!n) return watchNameOf(s, clientId) ? 'Sit down first' : 'Pick your name first';
    if (s.host !== n) { s.host = n; s.hostTook = { name: n, n: ((s.hostTook && s.hostTook.n) || 0) + 1 }; }
    return null;
  }

  /* Seating: the order turns go round the table. Everyone claimed is in it; newcomers sit at the end. */
  function seatOrder(s) {
    const claimed = Object.keys(s.claims);
    const seats = (s.seats || []).filter(n => s.claims[n]);
    claimed.forEach(n => { if (seats.indexOf(n) < 0) seats.push(n); });
    return seats;
  }
  function seat(s, name, d, to, order) {
    if (s.phase === 'play') return 'Change seats between games';
    const seats = seatOrder(s), i = seats.indexOf(name);
    if (Array.isArray(order)) { // the round table sends the whole new order; ignored if someone came or left meanwhile
      if (order.length === seats.length && seats.every(n => order.indexOf(n) >= 0)) s.seats = order.slice();
      return null;
    }
    if (to != null && isFinite(+to)) { // the round table on the phone: drop a player on a chair, the others move round
      if (i < 0) return null;
      seats.splice(i, 1); seats.splice(Math.max(0, Math.min(seats.length, Math.round(+to))), 0, name);
      s.seats = seats;
      return null;
    }
    const j = i + (d < 0 ? -1 : 1);
    if (i < 0 || j < 0 || j >= seats.length) return null;
    seats[i] = seats[j]; seats[j] = name;
    s.seats = seats;
    return null;
  }
  // Flip the way turns go round the table: the first chair stays, the rest reverse. Everyone keeps their chair on the
  // round table; only the arrow turns (seatRev is how the table is drawn: false clockwise, true counter-clockwise).
  function flipSeats(s) {
    if (s.phase === 'play') return 'Change seats between games';
    const seats = seatOrder(s);
    s.seats = seats.slice(0, 1).concat(seats.slice(1).reverse());
    s.seatRev = !s.seatRev;
    return null;
  }
  function shuffleSeats(s) {
    if (s.phase === 'play') return 'Change seats between games';
    s.seats = shuffle(seatOrder(s));
    return null;
  }

  function setExpansion(s, on) {
    if (s.phase === 'play') return 'Change this between games';
    s.expansion = !!on;
    return null;
  }
  function setPack(s, k, on) {
    if (s.phase === 'play') return 'Change this between games';
    if (k === 'mega') return setExpansion(s, on);
    if (!PACKS[k]) return 'Unknown pack';
    s.packs = Object.assign({}, s.packs, { [k]: !!on });
    return null;
  }

  function start(s) {
    if (s.phase === 'play') return 'Game already running';
    const names = seatOrder(s); // turns follow the seating order set in the lobby
    const n = names.length;
    if (n < 2) return 'Need at least 2 players';
    if (n > 8) return 'Max 8 at this table (' + (n - 8) + ' must watch)';
    const big = n >= 5, exp = s.expansion !== false, bua = packOn(s, 'bua');
    const deck = [];
    const add = (t, c) => { for (let i = 0; i < c; i++) deck.push({ id: s.nid++, t }); };
    add('attack', big ? 6 : 4); add('skip', big ? 6 : 4); add('favor', big ? 5 : 4);
    add('shuffle', big ? 5 : 4); add('future', big ? 7 : 5); add('nope', big ? 7 : 5);
    CATS.forEach(c => add(c, big ? 5 : 4));
    if (exp) {
      add('reverse', big ? 5 : 4); add('bottom', big ? 5 : 4); add('nuocmam', big ? 5 : 4);
      add('alter', big ? 5 : 4); add('targeted', big ? 4 : 3);
    }
    if (bua) { // like the real "streaking" pack: one of each big card, a few of the small ones
      add('superskip', 1); add('future5', 1); add('alter5', 1); add('garbage', 1); add('catomic', 1);
      add('swap', 3); add('mark', 3); add('blind', 2);
    }
    shuffle(deck);
    const handSize = n >= 7 ? 5 : big ? 6 : 7;
    s.players = names.map(name => {
      const hand = deck.splice(0, handSize);
      hand.push({ id: s.nid++, t: 'defuse' });
      return { name, alive: true, hand, notices: [] };
    });
    // Always (players − 1) deadly cards; with the expansion one of them is the Pháo Cụ.
    // Bùa Chú adds the charm (which can hold a Pháo) and one extra Pháo to make up for it.
    const bombs = (exp ? Math.max(1, n - 2) : n - 1) + (bua ? 1 : 0);
    add('bomb', bombs); // 2 players + expansion: 1 Pháo + Mega
    if (exp) add('mega', 1);
    if (bua) add('charm', 1);
    add('defuse', n <= 4 ? 2 : 1);
    shuffle(deck);
    s.deck = deck; s.discard = []; s.turn = rnd(n); s.turnsLeft = 1; s.again = false; s.dir = 1; s.turnNo = 1;
    s.pending = null; s.prompt = null; s.winner = null; s.phase = 'play'; s.log = []; s.game++; s.stats = {}; s.awards = null;
    s.firstGhost = null; s.moments = []; s.highlight = null;
    log(s, '🧨 New game! ' + n + ' players, ' + bombs + ' Pháo' + (exp ? ' + 1 Pháo Cụ' : '') + ' hidden in the deck.');
    log(s, cur(s).name + ' goes first.');
    ev(s, { type: 'start' });
    ev(s, { type: 'turn', who: cur(s).name, turns: 1 });
    return null;
  }

  function again(s) {
    if (s.phase === 'play') return 'Game still running';
    s.phase = 'lobby'; s.players = []; s.deck = []; s.discard = []; s.pending = null; s.prompt = null; s.winner = null; s.awards = null;
    ev(s, { type: 'lobby' });
    return null;
  }

  /* ---------- turn flow ---------- */
  function nextAlive(s, from) {
    const n = s.players.length, d = s.dir || 1;
    let i = from;
    for (let k = 0; k < n; k++) { i = ((i + d) % n + n) % n; if (s.players[i].alive) return i; }
    return from;
  }

  function setTurn(s, i, turns) {
    const was = cur(s);
    if (was && was.blind && was !== s.players[i]) { was.blind = false; log(s, '👀 ' + was.name + ' can see again'); } // Bịt Mắt lasts one turn
    s.turn = i; s.turnsLeft = turns; s.again = false; s.turnNo = (s.turnNo || 0) + 1;
    ev(s, { type: 'turn', who: cur(s).name, turns });
  }
  function advance(s, turns) { setTurn(s, nextAlive(s, s.turn), turns); }

  function endTurn(s) {
    s.turnsLeft--;
    if (s.turnsLeft <= 0) advance(s, 1);
    else {
      s.again = true; // still owes turns from a Tấn Công / Úp Sọt
      log(s, '↪ ' + cur(s).name + ' still owes ' + s.turnsLeft + ' more turn' + (s.turnsLeft > 1 ? 's' : ''));
      ev(s, { type: 'turn', who: cur(s).name, turns: s.turnsLeft, again: true });
    }
  }

  function checkWin(s) {
    const a = alive(s);
    if (a.length === 1) {
      s.winner = a[0].name; s.phase = 'over'; s.pending = null; s.prompt = null;
      a[0].lastHand = a[0].hand.map(c => c.t);
      const ms = (s.moments || []).slice().sort((x, y) => y.score - x.score || y.turnNo - x.turnNo);
      s.highlight = ms[0] || { score: 0, kind: 'win', who: a[0].name, text: a[0].name + ' outlasts everyone', cards: ['defuse'], turnNo: s.turnNo, deck: s.deck.length, shot: shot(a[0]),
        table: s.players.map(p => ({ name: p.name, alive: p.alive, count: p.hand.length })) };
      log(s, '🏆 ' + s.winner + ' is the last one standing!');
      ev(s, { type: 'win', who: s.winner });
      return true;
    }
    return false;
  }

  function eliminate(s, p) {
    const wasTurn = cur(s) === p;
    p.alive = false;
    p.place = alive(s).length + 1; // 2nd, 3rd… (the winner is 1st)
    p.lastHand = p.hand.map(c => c.t); // shown face-up when the game ends
    p.blind = false;
    const first = !s.firstGhost; // Gài Pháo (a Pháo to the top) is strong: only the first ghost gets it
    if (first) s.firstGhost = p.name;
    p.ghost = { peek: 1, bomb: first ? 1 : 0, noBomb: !first, shuffle: 1, lixi: 1, used: 0 }; // 👻 powers for the rest of the game
    s.discard.unshift.apply(s.discard, p.hand.map(moved)); // bottom of the pile, so the top stays meaningful
    p.hand = [];
    if (!checkWin(s) && wasTurn) advance(s, 1);
  }

  function explode(s, p, bomb) {
    s.discard.push(bomb);
    if (bomb.t === 'mega') log(s, '🎆 MEGA BOOM! ' + p.name + ' drew the face-up Pháo Cụ, no Xô Nước can help. Out!');
    else log(s, '💥 ' + p.name + ' EXPLODED and is out!');
    ev(s, { type: 'explode', by: p.name, mega: bomb.t === 'mega' });
    const left = s.deck.length, last = alive(s).length === 2;
    moment(s, (bomb.t === 'mega' ? 75 : 50) + (left <= 3 ? 25 : left <= 8 ? 10 : 0) + (last ? 30 : 0), 'boom', p.name,
      (bomb.t === 'mega' ? 'MEGA BOOM! ' : 'BOOM! ') + p.name + (last ? ' explodes in the final duel' : ' explodes') + (left <= 8 ? ' with ' + left + ' card' + (left === 1 ? '' : 's') + ' left' : ''), [bomb.t], null, null, shot(p, [bomb.t], [bomb.t]));
    eliminate(s, p);
  }

  /* ---------- player actions ---------- */
  function act(s, name, msg, now) {
    if (s.phase !== 'play') return 'The game is not running';
    const p = byName(s, name);
    if (!p) return 'You are not in this game';
    if (msg.type === 'ghost') return ghost(s, p, msg, now);
    if (!p.alive) return 'You have exploded 💥, enjoy the show';
    switch (msg.type) {
      case 'junk': return junk(s, p, msg, now);
      case 'play': return play(s, p, msg, now);
      case 'nope': return nope(s, p, msg, now);
      case 'draw': return draw(s, p, now);
      case 'give': return give(s, p, msg, now);
      case 'defuse': return hide(s, p, msg);
      case 'alter': return alter(s, p, msg);
      case 'present': return present(s, p, msg, now);
      case 'lift': return lift(s, p, msg);
      case 'take': return take(s, p, msg, now);
      case 'dig': return dig(s, p, msg);
      default: return 'Unknown action';
    }
  }

  function busy(s) {
    if (s.pending) return s.pending.instant ? 'Wait a moment, players can still Đéo! that' : 'Wait, an action is resolving';
    const pr = s.prompt;
    if (pr) {
      if (pr.kind === 'favor') return 'Waiting for ' + pr.from + ' to choose a card to give';
      if (pr.kind === 'arrange') return 'Waiting for ' + pr.from + ' to arrange their hand';
      if (pr.kind === 'pick') return 'Waiting for ' + pr.to + ' to pick a card';
      if (pr.kind === 'alter') return 'Waiting for ' + pr.player + ' to change the future';
      if (pr.kind === 'garbage') return 'Waiting for everyone to throw a card in';
      if (pr.kind === 'dig') return 'Waiting for ' + pr.player + ' to take a card from the discard pile';
      return 'Waiting for ' + pr.player + ' to put the ' + (pr.kind === 'mega' ? 'Pháo Cụ' : 'Pháo') + ' back';
    }
    return null;
  }

  /* Validate a 2–3 card combo. Nước Mắm is wild: it matches any food card. Returns {t} or an error string. */
  function comboType(cards) {
    const plain = cards.filter(c => c.t !== WILD);
    const wilds = cards.length - plain.length;
    if (!plain.length) return { t: WILD };
    const t = plain[0].t;
    if (plain.some(c => c.t !== t)) return 'Combo cards must all match';
    if (t === 'nope' || t === 'defuse' || t === 'bomb' || t === 'mega' || t === 'charm') return 'That card cannot be used in a combo';
    if (wilds && CATS.indexOf(t) < 0) return 'Nước Mắm only matches food cards';
    return { t };
  }

  function play(s, p, msg, now) {
    const b = busy(s); if (b) return b;
    if (cur(s) !== p) return "It's not your turn";
    // A blindfolded player only knows positions (-1 = 1st card…), never the real card ids.
    const ids = Array.from(new Set((msg.ids || []).map(id => p.blind && id < 0 && p.hand[-id - 1] ? p.hand[-id - 1].id : id)));
    const cards = ids.map(id => p.hand.find(c => c.id === id));
    if (!cards.length || cards.some(c => !c)) return 'Pick cards from your hand';
    if (p.blind && cards.length > 1) return 'You are blindfolded, play one card at a time';
    let kind, t;
    if (cards.length === 1) {
      t = cards[0].t;
      if (ACTIONS.indexOf(t) < 0) {
        if (p.blind) { // Bịt Mắt: you find out what it was, and your hand gets mixed again
          shuffle(p.hand);
          return '🙈 That was ' + LABEL[t] + ', it can’t be played alone. Back in your hand, shuffled.';
        }
        if (t === 'nope') return 'Đéo! is played when someone else acts';
        if (t === 'defuse') return 'The Xô Nước is used automatically when you draw a Pháo';
        if (t === 'bomb') return 'You’re holding a Pháo with your Bùa Hộ Mệnh, it can’t be played';
        if (t === 'charm') return 'Bùa Hộ Mệnh works by itself: keep it, and a Pháo you draw stays safe in your hand';
        return LABEL[t] + ' has no power alone, play 2 or 3 matching';
      }
      kind = t;
    } else if (cards.length <= 3) {
      const ct = comboType(cards);
      if (typeof ct === 'string') return ct;
      t = ct.t;
      kind = cards.length === 2 ? 'pair' : 'triple';
    } else if (cards.length === 5) {
      // 5 different cards (any 5 with different names) -> take any card from the discard pile
      if (new Set(cards.map(c => c.t)).size !== 5) return 'The 5 cards must all be different';
      if (cards.some(c => NO_DIG.indexOf(c.t) >= 0)) return 'A Pháo can’t be played';
      if (holdsBomb(p) && cards.some(c => c.t === 'charm')) return 'That card cannot be used in a combo'; // it is holding a live Pháo
      if (!digPool(s).length) return 'The discard pile has nothing to take yet';
      kind = 'five'; t = 'five';
    } else return 'Play 1, 2, 3 or 5 different cards';

    let target = null, named = null;
    if (TARGETED.indexOf(kind) >= 0) {
      const needCards = kind !== 'targeted' && kind !== 'blind';
      let tp = byName(s, msg.target);
      if (p.blind && (!tp || !tp.alive || tp === p)) { // blindfolded: the card picks someone for you
        const pool = s.players.filter(o => o.alive && o !== p && (!needCards || o.hand.length));
        tp = pool.length ? pool[rnd(pool.length)] : null;
      }
      if (!tp || !tp.alive || tp === p) return 'Pick another player';
      if (needCards && !tp.hand.length) return tp.name + ' has no cards';
      target = tp.name;
    }
    if (kind === 'triple') {
      if (ALL.indexOf(msg.named) < 0 || msg.named === 'bomb' || msg.named === 'mega') return 'Name the card you want';
      named = msg.named;
    }
    p.hand = p.hand.filter(c => ids.indexOf(c.id) < 0);
    cards.forEach(moved);
    s.discard.push.apply(s.discard, cards);
    stat(s, p.name, 'played', cards.length);
    s.pending = { by: p.name, kind, card: t, count: cards.length, target, named, nopes: 0, nopers: [], ids, deadline: now + NOPE_MS };
    // Tấn Công has no chosen target, but it lands on the next player: phones use `hits` to tell that player it's on them
    if (kind === 'attack') s.pending.hits = s.players[nextAlive(s, s.turn)].name;
    let line;
    const what = t === WILD ? 'Nước Mắm' : LABEL[t];
    if (kind === 'five') line = p.name + ' plays 5 different cards to take one from the discard pile';
    else if (kind === 'pair') line = p.name + ' plays a pair of ' + what + ' to steal from ' + target;
    else if (kind === 'triple') line = p.name + ' plays three ' + what + ' and secretly names a card to take from ' + target; // named card stays private
    else if (kind === 'favor') line = p.name + ' plays Lì Xì on ' + target + ' 🧧';
    else if (kind === 'targeted') line = p.name + ' plays Úp Sọt on ' + target + ' 👉';
    else if (kind === 'mark') line = p.name + ' plays Chỉ Điểm on ' + target + ' 👁️';
    else if (kind === 'blind') line = p.name + ' plays Bịt Mắt on ' + target + ' 🙈';
    else line = p.name + ' plays ' + LABEL[t];
    log(s, line);
    ev(s, { type: 'play', by: p.name, card: t, count: cards.length, kind, target, cards: cards.map(c => c.t) });
    if (INSTANT.indexOf(kind) >= 0) {
      const pd = s.pending;
      pd.instant = true;
      pd.before = snap(s);          // the table with the card played but not yet working
      s.pending = null;
      effect(s, pd, now);           // it works straight away…
      s.pending = pd;
      pd.after = snap(s);           // …and a Đéo! can flip between these two
    }
    return null;
  }

  function nope(s, p, msg, now) {
    if (!s.pending) return 'Nothing to block right now';
    const err = nopeBlocked(s.pending, p.name); if (err) return err;
    const c = p.hand.find(x => x.id === msg.id && x.t === 'nope') || p.hand.find(x => x.t === 'nope');
    if (!c) return 'You have no Đéo! card';
    // Two Đéo! at almost the same moment: the phone says which count it saw (msg.at). If someone got in first, this one
    // would only block their block — the opposite of what was meant — so it is refused and the card stays in hand.
    // Bots and old phones send no `at`: they always act on the current count.
    if (typeof msg.at === 'number' && msg.at !== s.pending.nopes) return slowNope(s.pending, p.name, msg.at);
    p.hand = p.hand.filter(x => x !== c);
    s.discard.push(c);
    s.pending.nopes++;
    s.pending.nopers.push(p.name);
    s.pending.deadline = now + NOPE_MS;
    stat(s, p.name, 'nopes');
    if (s.pending.nopes >= 2) moment(s, 18 * s.pending.nopes, 'nope', p.name, p.name + ' gets the last word after ' + s.pending.nopes + ' Đéo! in a row', Array.from({ length: Math.min(s.pending.nopes, 4) }, () => 'nope'), s.pending.by, null, shot(p, ['nope'], ['nope']));
    log(s, '✋ ' + p.name + ' plays Đéo!' + (s.pending.nopes > 1 ? ' (blocking the block!)' : ''));
    ev(s, { type: 'nope', by: p.name, nopes: s.pending.nopes });
    const pd = s.pending;
    if (pd.instant) {
      // the Đéo! card is spent in both versions of the table, then flip to the right one
      [pd.before, pd.after].forEach(t => {
        const q = t.players.find(x => x.name === p.name);
        q.hand = q.hand.filter(x => x.id !== c.id);
        t.discard.push(c);
      });
      const blocked = pd.nopes % 2 === 1;
      restore(s, blocked ? pd.before : pd.after);
      if (blocked) {
        log(s, '🚫 ' + pd.by + "'s " + LABEL[pd.card] + ' is undone, back to ' + cur(s).name);
        ev(s, { type: 'blocked', by: pd.by, card: pd.card });
      } else {
        log(s, '↩️ The block was blocked, ' + LABEL[pd.card] + ' works again');
      }
      ev(s, { type: 'turn', who: cur(s).name, turns: s.turnsLeft, again: !!s.again });
    }
    return null;
  }

  /* The refusal for a Đéo! that lost the race names who got in first (the first Đéo! after the count that phone saw).
     Phones match the "Chậm tay!" prefix and shake the card instead of showing an error. */
  function slowNope(pd, name, at) {
    const first = pd.nopers.slice(Math.max(0, at)).filter(n => n !== name)[0] || pd.nopers.filter(n => n !== name).pop();
    return 'Chậm tay!' + (first ? ' ' + first + ' Đéo! trước rồi' : '');
  }

  /* You can't block your own card, and you can't block your own Đéo! (it's already working for you). */
  function nopeBlocked(pd, name) {
    const last = pd.nopers.length ? pd.nopers[pd.nopers.length - 1] : pd.by;
    if (last === name) return pd.nopes ? 'Your Đéo! is already blocking it' : "You can't block your own card";
    return null;
  }

  function draw(s, p, now) {
    const b = busy(s); if (b) return b;
    if (cur(s) !== p) return "It's not your turn";
    if (!s.deck.length) {
      // Only possible when Pháo are being held with a charm: the charm gives out and the Pháo goes off.
      const h = alive(s).find(holdsBomb);
      if (!h) return 'The deck is empty';
      const b = h.hand.find(x => x.t === 'bomb');
      h.hand = h.hand.filter(x => x !== b);
      log(s, '🧿 The deck is empty, ' + h.name + '’s Bùa Hộ Mệnh gives out and the Pháo goes off!');
      defuseOrExplode(s, h, b, now, true);
      return null;
    }
    drawCard(s, p, s.deck.shift(), now, false);
    return null;
  }

  /* Shared by a normal draw (top) and Vét Đáy. */
  function drawCard(s, p, c, now, fromBottom) {
    const where = fromBottom ? ' from the bottom' : '';
    if (c.t === 'mega') {
      if (c.up) { ev(s, { type: 'bomb', by: p.name, saved: false, mega: true }); explode(s, p, c); return; }
      s.prompt = { kind: 'mega', player: p.name, bomb: c, deadline: now + PROMPT_MS };
      log(s, '🎆 ' + p.name + ' drew the Pháo Cụ' + where + '! It goes back in FACE-UP, everyone will see where.');
      ev(s, { type: 'mega', by: p.name });
      return;
    }
    if (c.t === 'bomb' && canHold(p)) {
      // Bùa Hộ Mệnh: the Pháo goes quietly into your hand. Nobody else is told.
      p.hand.push(c);
      stat(s, p.name, 'held');
      moment(s, 40, 'held', p.name, p.name + ' quietly pockets a live Pháo with the Bùa Hộ Mệnh', ['bomb', 'charm'], null, null, shot(p, ['bomb']));
      log(s, p.name + ' draws a card' + where);
      ev(s, { type: 'draw', by: p.name });
      notify(s, p, { kind: 'got', text: 'You drew a Pháo, your Bùa Hộ Mệnh keeps it safe in your hand. Lose the charm and it goes off!', cards: ['bomb'] });
      endTurn(s);
      return;
    }
    if (c.t === 'bomb') {
      log(s, '🧨 ' + p.name + ' drew a Pháo' + where + '…');
      defuseOrExplode(s, p, c, now, false);
      return;
    }
    p.hand.push(c);
    log(s, p.name + ' draws a card' + where);
    ev(s, { type: 'draw', by: p.name });
    notify(s, p, { kind: 'draw', text: p.blind ? 'You drew a card (you can’t see it, blindfolded!)' : 'You drew', cards: [p.blind ? 'hidden' : c.t] });
    endTurn(s);
  }

  const realId = (p, id) => (p.blind && id < 0 && p.hand[-id - 1] ? p.hand[-id - 1].id : id);
  const holdsBomb = p => p.hand.some(x => x.t === 'bomb');
  const canHold = p => p.hand.some(x => x.t === 'charm') && !holdsBomb(p);

  /* A live Pháo lands on p. A Xô Nước saves them (then they hide it); otherwise they're out.
     midTurn: it happened outside their own draw, so hiding it doesn't end anyone's turn. */
  function defuseOrExplode(s, p, c, now, midTurn) {
    const d = p.hand.find(x => x.t === 'defuse');
    if (d) {
      p.hand = p.hand.filter(x => x !== d);
      s.discard.push(moved(d));
      s.prompt = { kind: 'defuse', player: p.name, bomb: c, keep: !!midTurn, deadline: now + PROMPT_MS };
      stat(s, p.name, 'defused');
      const noneLeft = !p.hand.some(x => x.t === 'defuse');
      moment(s, 28 + (s.deck.length <= 5 ? 20 : 0) + (noneLeft ? 8 : 0) + (midTurn ? 15 : 0), 'save', p.name,
        p.name + ' douses a Pháo' + (midTurn ? ' they didn’t even draw' : '') + (noneLeft ? ' with their last Xô Nước' : ''), ['bomb', 'defuse'], null, null, shot(p, ['bomb', 'defuse'], ['bomb', 'defuse']));
      log(s, '💦 ' + p.name + ' douses it with a Xô Nước!');
      ev(s, { type: 'bomb', by: p.name, saved: true });
    } else {
      ev(s, { type: 'bomb', by: p.name, saved: false });
      explode(s, p, c);
    }
  }

  /* Every card that moves between players goes through here, so the charm rules hold everywhere. */
  function handOver(s, from, to, c, now) {
    from.hand = from.hand.filter(x => x !== c);
    moved(c);
    if (c.t === 'charm' && holdsBomb(from)) { // the charm left: the Pháo it was holding goes off
      const b = from.hand.find(x => x.t === 'bomb');
      from.hand = from.hand.filter(x => x !== b);
      log(s, '🧿 ' + from.name + ' lost the Bùa Hộ Mệnh, the Pháo in their hand goes off!');
      to.hand.push(c);
      defuseOrExplode(s, from, b, now, true);
      return;
    }
    if (c.t === 'bomb' && !canHold(to)) {
      log(s, '🧨 ' + to.name + ' got a live Pháo from ' + from.name + '!');
      defuseOrExplode(s, to, c, now, true);
      return;
    }
    to.hand.push(c);
  }

  /* Put a defused Pháo (secretly) or the Pháo Cụ (face-up) back into the deck. */
  function hide(s, p, msg) {
    const pr = s.prompt;
    if (!pr || (pr.kind !== 'defuse' && pr.kind !== 'mega') || pr.player !== p.name) return 'Nothing to put back';
    let pos;
    if (msg.pos === 'random') pos = rnd(s.deck.length + 1);
    else {
      pos = parseInt(msg.pos, 10);
      if (isNaN(pos)) pos = 0;
      if (pos < 0 || pos > s.deck.length) pos = s.deck.length; // -1 = bottom
    }
    s.deck.splice(pos, 0, pr.bomb);
    s.prompt = null;
    if (pr.kind === 'mega') {
      pr.bomb.up = true;
      const at = pos === s.deck.length - 1 ? 'at the bottom' : ord(pos + 1) + ' from the top';
      log(s, '🎆 ' + p.name + ' put the Pháo Cụ back FACE-UP, ' + at + '. Draw it and you’re out!');
      ev(s, { type: 'megaPlaced', by: p.name, pos });
    } else {
      log(s, '🤫 ' + p.name + ' secretly hid the Pháo back in the deck');
      ev(s, { type: 'hide', by: p.name });
    }
    if (!pr.keep) endTurn(s);
    return null;
  }

  function alter(s, p, msg) {
    const pr = s.prompt;
    if (!pr || pr.kind !== 'alter' || pr.player !== p.name) return 'Nothing to rearrange';
    const n = Math.min(pr.n || 3, s.deck.length);
    const top = s.deck.slice(0, n);
    const order = (msg.order || []).map(id => top.find(c => c.id === id));
    if (order.length !== n || order.some(c => !c) || new Set(order).size !== n) return 'Put all ' + n + ' cards in order';
    s.deck.splice(0, n, ...order);
    s.prompt = null;
    log(s, '🔮 ' + p.name + ' changed the future (rearranged the top ' + n + ' cards)');
    ev(s, { type: 'altered', by: p.name });
    return null;
  }

  /* Steal step 1: the victim puts their hand in the order they want, face-down. */
  function present(s, p, msg, now) {
    const pr = s.prompt;
    if (!pr || pr.kind !== 'arrange' || pr.from !== p.name) return 'Nobody is picking from you';
    const ids = (msg.order || []).map(id => realId(p, id));
    const order = ids.map(id => p.hand.find(c => c.id === id));
    if (order.length !== p.hand.length || order.some(c => !c) || new Set(order).size !== order.length) return 'Put all your cards in order';
    p.hand = order;
    s.prompt = { kind: 'pick', from: p.name, to: pr.to, lifted: null, deadline: (now || Date.now()) + PICK_MS };
    log(s, '🃏 ' + p.name + ' holds out ' + order.length + ' cards: ' + pr.to + ', pick one!');
    ev(s, { type: 'present', from: p.name, to: pr.to, n: order.length });
    return null;
  }
  /* Steal step 2: the thief pulls a card up (everyone sees which)… */
  function lift(s, p, msg) {
    const pr = s.prompt;
    if (!pr || pr.kind !== 'pick' || pr.to !== p.name) return 'You are not picking';
    const n = byName(s, pr.from).hand.length, i = msg.i | 0;
    if (i < 0 || i >= n) return 'Pick one of the cards';
    pr.lifted = i;
    return null;
  }
  /* …step 3: and takes it. Only the card already pulled up can be taken. */
  function take(s, p, msg, now) {
    const pr = s.prompt;
    if (!pr || pr.kind !== 'pick' || pr.to !== p.name) return 'You are not picking';
    const i = msg.i | 0;
    const from = byName(s, pr.from);
    if (pr.lifted !== i && from.hand.length > 1 && !msg.force) return 'Pull the card up first'; // one card: just take it
    const c = from.hand[i];
    if (!c) return 'That card is gone';
    s.prompt = null;
    log(s, '🫳 ' + p.name + ' takes the ' + ord(i + 1) + ' card from ' + from.name);
    ev(s, { type: 'steal', by: p.name, from: from.name, hit: true, i });
    notify(s, p, { kind: 'got', text: 'You took from ' + from.name, cards: [c.t] });
    notify(s, from, { kind: 'lost', text: p.name + ' took your', cards: [c.t] });
    stat(s, p.name, 'stole');
    if (c.t === 'defuse' || c.t === 'charm') moment(s, 55, 'steal', p.name, p.name + ' pulls the ' + LABEL[c.t] + ' out of ' + from.name + '’s hand', [], from.name, [c.t], shot(from, [c.t]));
    handOver(s, from, p, c, now);
    return null;
  }

  /* 5 different cards: take one card (by name) from the discard pile. Everyone sees what it was. */
  function dig(s, p, msg) {
    const pr = s.prompt;
    if (!pr || pr.kind !== 'dig' || pr.player !== p.name) return 'Nothing to take';
    const pool = digPool(s, pr.exclude);
    const c = pool.slice().reverse().find(x => x.t === msg.t);
    if (!c) return 'That card isn’t in the discard pile';
    s.discard = s.discard.filter(x => x !== c);
    p.hand.push(moved(c));
    s.prompt = null;
    log(s, '♻️ ' + p.name + ' takes a ' + LABEL[c.t] + ' from the discard pile');
    ev(s, { type: 'dig', by: p.name, card: c.t });
    notify(s, p, { kind: 'got', text: 'From the discard pile:', cards: [c.t] });
    if (c.t === 'defuse') moment(s, 50, 'dig', p.name, p.name + ' digs a Xô Nước out of the discard pile', ['defuse'], null, null, shot(p, ['defuse']));
    return null;
  }

  /* Highlights: notable moments get a score and a frozen picture of the table; the best one is shown when the game ends. */
  // play: cards `who` played (towards `other` if there is one); got: cards that went from `other` to `who`.
  // The highlight is shown as a screenshot of the phone that tells it best: whose hand, plus the card(s) lifted in it.
  function shot(p, lift, add, banner) {
    return { pov: p.name, hand: p.hand.map(c => c.t).concat(add || []), lift: lift || [], banner: banner || null };
  }
  function moment(s, score, kind, who, text, play, other, got, sh) {
    if (!s.moments) s.moments = [];
    s.moments.push({ score, kind, who, other: other || null, text, play: play || [], got: got || [], cards: (play || []).concat(got || []), turnNo: s.turnNo, deck: s.deck.length, shot: sh || null,
      table: s.players.map(p => ({ name: p.name, alive: p.alive, count: p.hand.length })) });
    if (s.moments.length > 40) { s.moments.sort((a, b) => b.score - a.score); s.moments.length = 30; }
  }

  function give(s, p, msg, now) {
    const pr = s.prompt;
    if (!pr || pr.kind !== 'favor' || pr.from !== p.name) return 'Nobody asked you for a card';
    const c = p.hand.find(x => x.id === realId(p, msg.id));
    if (!c) return 'Pick a card from your hand';
    transferFavor(s, p, c, now);
    return null;
  }

  function transferFavor(s, from, c, now) {
    const to = byName(s, s.prompt.to);
    s.prompt = null;
    log(s, '🧧 ' + from.name + ' gives ' + to.name + ' a card');
    ev(s, { type: 'give', from: from.name, to: to.name });
    notify(s, to, { kind: 'got', text: from.name + ' gave you', cards: [c.t] });
    notify(s, from, { kind: 'lost', text: 'You gave ' + to.name, cards: [c.t] });
    handOver(s, from, to, c, now);
  }

  function resolve(s, now) {
    const pd = s.pending;
    s.pending = null;
    if (pd.instant) return; // already in effect (or already undone by a Đéo!)
    if (pd.nopes % 2 === 1) {
      log(s, '🚫 ' + pd.by + "'s " + (pd.count > 1 ? 'combo' : LABEL[pd.card]) + ' was blocked!');
      ev(s, { type: 'blocked', by: pd.by, card: pd.card });
      return;
    }
    if (pd.nopes > 0) log(s, '↩️ The block was blocked, it goes through!');
    effect(s, pd, now);
  }

  function effect(s, pd, now) {
    const p = byName(s, pd.by);
    const tp = pd.target ? byName(s, pd.target) : null;
    switch (pd.kind) {
      case 'attack': {
        const owed = (s.turnsLeft > 1 ? s.turnsLeft : 0) + 2;
        advance(s, owed);
        log(s, '⏩ ' + cur(s).name + ' must take ' + owed + ' turns in a row!');
        if (owed >= 4) moment(s, 12 * owed, 'attack', pd.by, pd.by + ' stacks it up: ' + cur(s).name + ' owes ' + owed + ' turns', ['attack'], cur(s).name, null, shot(cur(s), [], null, 'YOUR TURN ×' + owed));
        break;
      }
      case 'targeted': {
        if (!tp || !tp.alive) break;
        const owed = (s.turnsLeft > 1 ? s.turnsLeft : 0) + 2;
        setTurn(s, s.players.indexOf(tp), owed);
        log(s, '👉 ' + tp.name + ' must take ' + owed + ' turns in a row!');
        break;
      }
      case 'skip':
        log(s, '🎒 ' + pd.by + ' skips class, turn ends without drawing');
        endTurn(s);
        break;
      case 'reverse':
        s.dir = -(s.dir || 1);
        log(s, '🔄 Quay Xe! Turn order is reversed, ' + pd.by + '’s turn ends');
        ev(s, { type: 'reverse', by: pd.by, dir: s.dir });
        endTurn(s);
        break;
      case 'bottom':
        if (s.deck.length) drawCard(s, p, s.deck.pop(), now, true);
        break;
      case 'shuffle':
        shuffle(s.deck);
        log(s, '🔀 The deck has been shuffled');
        ev(s, { type: 'shuffle', by: pd.by });
        break;
      case 'future':
        notify(s, p, { kind: 'peek', text: 'Top 3 cards (top first)', cards: s.deck.slice(0, 3).map(c => c.t) });
        log(s, '🔮 ' + pd.by + ' peeks at the top 3 cards');
        ev(s, { type: 'peek', by: pd.by });
        break;
      case 'alter':
        if (s.deck.length > 1) {
          s.prompt = { kind: 'alter', player: pd.by, deadline: now + PROMPT_MS };
          log(s, '🔮 ' + pd.by + ' is changing the future…');
          ev(s, { type: 'peek', by: pd.by, alter: true });
        }
        break;
      case 'favor':
        if (tp && tp.alive && tp.hand.length) {
          s.prompt = { kind: 'favor', from: tp.name, to: pd.by, deadline: now + PROMPT_MS };
          log(s, '🧧 ' + tp.name + ' chooses a card to give ' + pd.by + '…');
        }
        break;
      case 'pair':
        if (tp && tp.alive && tp.hand.length) {
          // Like at a real table: the victim arranges their hand face-down, then the thief picks one.
          if (tp.hand.length > 1) {
            s.prompt = { kind: 'arrange', from: tp.name, to: pd.by, deadline: now + ARRANGE_MS };
            log(s, '🫳 ' + tp.name + ' arranges their hand face-down, then ' + pd.by + ' picks one');
            ev(s, { type: 'arrange', from: tp.name, to: pd.by });
          } else {
            s.prompt = { kind: 'pick', from: tp.name, to: pd.by, lifted: null, deadline: now + PICK_MS };
            log(s, '🫳 ' + pd.by + ' picks ' + tp.name + '’s last card…');
          }
        }
        break;
      case 'triple':
        if (tp && tp.alive) {
          const c = tp.hand.find(x => x.t === pd.named);
          if (c) {
            log(s, '🎯 ' + tp.name + ' had it, ' + pd.by + ' takes the card!');
            notify(s, p, { kind: 'got', text: 'You took from ' + tp.name, cards: [c.t] });
            notify(s, tp, { kind: 'lost', text: pd.by + ' took your', cards: [c.t] });
            stat(s, p.name, 'sniped');
            moment(s, c.t === 'defuse' ? 70 : 42, 'snipe', p.name, p.name + ' names ' + LABEL[c.t] + ' and ' + tp.name + ' had it', [pd.card, pd.card, pd.card], tp.name, [c.t], shot(tp, [c.t]));
            handOver(s, tp, p, c, now);
          } else {
            log(s, '🙅 ' + tp.name + " didn't have it, " + pd.by + ' gets nothing');
            notify(s, p, { kind: 'miss', text: tp.name + " doesn't have a", cards: [pd.named] });
          }
          ev(s, { type: 'steal', by: pd.by, from: tp.name, hit: !!c, triple: true });
        }
        break;
      case 'five':
        if (digPool(s, pd.ids).length) {
          s.prompt = { kind: 'dig', player: pd.by, exclude: pd.ids || [], deadline: now + PROMPT_MS };
          log(s, '♻️ ' + pd.by + ' looks through the discard pile…');
        } else log(s, '♻️ Nothing in the discard pile to take');
        break;
      /* ---- Gói Bùa Chú ---- */
      case 'superskip':
        log(s, '🏖️ ' + pd.by + ' skips the whole week, every turn they owe is gone');
        s.turnsLeft = 1;
        endTurn(s);
        break;
      case 'future5':
        notify(s, p, { kind: 'peek', text: 'Top 5 cards (top first)', cards: s.deck.slice(0, 5).map(c => c.t) });
        log(s, '🔮 ' + pd.by + ' peeks at the top 5 cards');
        ev(s, { type: 'peek', by: pd.by });
        break;
      case 'alter5':
        if (s.deck.length > 1) {
          s.prompt = { kind: 'alter', player: pd.by, n: 5, deadline: now + PROMPT_MS };
          log(s, '🌀 ' + pd.by + ' is changing the big future (top 5)…');
          ev(s, { type: 'peek', by: pd.by, alter: true });
        }
        break;
      case 'swap':
        if (s.deck.length > 1) { const a = s.deck[0]; s.deck[0] = s.deck[s.deck.length - 1]; s.deck[s.deck.length - 1] = a; }
        log(s, '🔃 Đầu Đuôi! The top and bottom cards swap places');
        ev(s, { type: 'swap', by: pd.by });
        break;
      case 'catomic': {
        const hot = s.deck.filter(c => c.t === 'bomb' || c.t === 'mega');
        const rest = shuffle(s.deck.filter(c => c.t !== 'bomb' && c.t !== 'mega'));
        s.deck = hot.concat(rest);
        log(s, '🏠 Pháo Lên Nóc! All ' + hot.length + ' Pháo are now on TOP of the deck, ' + pd.by + '’s turn ends');
        moment(s, 30 + 10 * hot.length, 'catomic', pd.by, pd.by + ' sends all ' + hot.length + ' Pháo to the top of the deck', ['catomic'], null, null, shot(s.players.find(x => x.name === pd.by), ['catomic'], ['catomic']));
        ev(s, { type: 'catomic', by: pd.by, n: hot.length });
        endTurn(s);
        break;
      }
      case 'mark':
        if (tp && tp.alive && tp.hand.length) {
          const pool = tp.hand.filter(c => c.mk !== tp.name);
          const c = (pool.length ? pool : tp.hand)[rnd((pool.length ? pool : tp.hand).length)];
          c.mk = tp.name;
          log(s, '👁️ ' + pd.by + ' snitches: ' + tp.name + ' is holding a ' + LABEL[c.t] + ', everyone can see it now');
          ev(s, { type: 'mark', by: pd.by, target: tp.name, card: c.t });
        }
        break;
      case 'blind':
        if (tp && tp.alive) {
          tp.blind = true;
          shuffle(tp.hand);
          log(s, '🙈 ' + tp.name + ' is blindfolded, they play their next turn without seeing their cards');
          ev(s, { type: 'blind', by: pd.by, target: tp.name });
        }
        break;
      case 'garbage': {
        const waiting = alive(s).filter(x => x.hand.length).map(x => x.name);
        if (waiting.length) {
          s.prompt = { kind: 'garbage', player: pd.by, waiting, deadline: now + PROMPT_MS };
          log(s, '🗑️ Gom Rác! Everyone throws one card of their choice into the deck…');
          ev(s, { type: 'garbage', by: pd.by });
        }
        break;
      }
    }
  }

  /* Gom Rác: each player picks a card to throw into the deck. When everyone has, the deck is shuffled. */
  function junk(s, p, msg, now) {
    const pr = s.prompt;
    if (!pr || pr.kind !== 'garbage' || pr.waiting.indexOf(p.name) < 0) return 'Nothing to throw in';
    const c = p.hand.find(x => x.id === realId(p, msg.id));
    if (!c) return 'Pick a card from your hand';
    p.hand = p.hand.filter(x => x !== c);
    s.deck.push(moved(c));
    pr.waiting = pr.waiting.filter(n => n !== p.name);
    if (c.t === 'charm' && holdsBomb(p)) (pr.fuse = pr.fuse || []).push(p.name);
    log(s, '🗑️ ' + p.name + ' throws a card in');
    if (!pr.waiting.length) {
      shuffle(s.deck);
      s.prompt = null;
      log(s, '🔀 The deck is shuffled with everyone’s cards in it');
      ev(s, { type: 'shuffle', by: pr.player });
      (pr.fuse || []).forEach(n => { // threw away the charm while holding a Pháo
        const h = byName(s, n), b = h && h.hand.find(x => x.t === 'bomb');
        if (!b || s.prompt) return;
        h.hand = h.hand.filter(x => x !== b);
        log(s, '🧿 ' + n + ' threw away the Bùa Hộ Mệnh, the Pháo in their hand goes off!');
        defuseOrExplode(s, h, b, now, true);
      });
    }
    return null;
  }

  /* 👻 Ghost powers: once out, each player gets four one-time powers for the rest of the game.
     peek / bomb / shuffle are secret (everyone only sees "a ghost used a power");
     lixi (a food card from the discard pile to a living player) is public. One power per turn. */
  function ghost(s, p, msg, now) {
    if (p.alive) return 'Ghost powers are for players who are out';
    const g = p.ghost;
    const power = msg.power;
    if (!g || GHOST_POWERS.indexOf(power) < 0) return 'Unknown power';
    if (power === 'bomb' && g.noBomb) return 'Gài Pháo was claimed by the first ghost' + (s.firstGhost ? ' (' + s.firstGhost + ')' : '');
    if (!g[power]) return 'You already used that power';
    if (g.turn === s.turnNo) return 'One ghost power per turn, wait for the next turn';
    if (s.pending || s.prompt) return 'Wait until the table is calm';
    if (power === 'peek') {
      if (!s.deck.length) return 'The deck is empty';
      notify(s, p, { kind: 'peek', text: 'The top card (only you know)', cards: [s.deck[0].t] });
    } else if (power === 'bomb') {
      const i = s.deck.findIndex(c => c.t === 'bomb');
      if (i < 0) return 'There is no Pháo left in the deck';
      s.deck.unshift(s.deck.splice(i, 1)[0]);
    } else if (power === 'shuffle') {
      shuffle(s.deck);
    } else if (power === 'lixi') {
      const to = byName(s, msg.target);
      if (!to || !to.alive) return 'Pick a living player';
      const foods = s.discard.filter(c => CATS.indexOf(c.t) >= 0 || c.t === WILD);
      if (!foods.length) return 'There are no food cards in the discard pile yet';
      const c = foods[rnd(foods.length)];
      s.discard = s.discard.filter(x => x !== c);
      to.hand.push(moved(c));
      g.lixi = 0; g.used++; g.turn = s.turnNo;
      stat(s, p.name, 'ghost');
      log(s, '👻🧧 ' + p.name + '’s ghost sends ' + to.name + ' a ' + LABEL[c.t] + ' from beyond');
      moment(s, 22, 'ghost', p.name, p.name + '’s ghost sends ' + to.name + ' a gift from beyond', [c.t], to.name, null, shot(to, [c.t]));
      ev(s, { type: 'ghostgift', by: p.name, to: to.name, card: c.t });
      notify(s, to, { kind: 'got', text: p.name + '’s ghost gave you', cards: [c.t] });
      return null;
    }
    g[power] = 0; g.used++; g.turn = s.turnNo;
    stat(s, p.name, 'ghost');
    log(s, '👻 A ghost used one of their secret powers…');
    ev(s, { type: 'ghost' });
    return null;
  }

  /* Called often by the host. Returns true when state changed. */
  function tick(s, now) {
    if (s.phase !== 'play') return false;
    let changed = false;
    if (s.pending && now >= s.pending.deadline) { resolve(s, now); changed = true; }
    if (s.prompt && now >= s.prompt.deadline) {
      const pr = s.prompt;
      if (pr.kind === 'favor') {
        const from = byName(s, pr.from);
        if (from.hand.length) { log(s, '⏰ ' + from.name + ' took too long, a random card is given'); transferFavor(s, from, from.hand[rnd(from.hand.length)], now); }
        else s.prompt = null;
      } else if (pr.kind === 'arrange') {
        log(s, '⏰ ' + pr.from + ' took too long, their hand is held out as it is');
        present(s, byName(s, pr.from), { order: byName(s, pr.from).hand.map(c => c.id) }, now);
      } else if (pr.kind === 'pick') {
        const n = byName(s, pr.from).hand.length;
        if (pr.lifted == null) pr.lifted = rnd(n);
        log(s, '⏰ ' + pr.to + ' took too long, the card they reached for is taken');
        take(s, byName(s, pr.to), { i: pr.lifted }, now);
      } else if (pr.kind === 'garbage') {
        log(s, '⏰ Time is up, a random card is thrown in for whoever didn’t choose');
        pr.waiting.slice().forEach(n => { const q = byName(s, n); if (s.prompt === pr) junk(s, q, { id: q.hand[rnd(q.hand.length)].id }, now); });
      } else if (pr.kind === 'dig') {
        const pool = digPool(s, pr.exclude);
        log(s, '⏰ ' + pr.player + ' took too long, a random card is taken');
        if (pool.length) dig(s, byName(s, pr.player), { t: pool[rnd(pool.length)].t }); else s.prompt = null;
      } else if (pr.kind === 'alter') {
        log(s, '⏰ ' + pr.player + ' took too long, the future stays as it is');
        s.prompt = null;
      } else {
        log(s, '⏰ Time is up, it goes back at random');
        hide(s, byName(s, pr.player), { pos: 'random' });
      }
      changed = true;
    }
    return changed;
  }

  /* Admin removes a player mid-game (e.g. someone had to leave). */
  function kick(s, name) {
    const p = byName(s, name);
    if (s.phase !== 'play' || !p || !p.alive) return 'Cannot remove';
    if (s.pending && s.pending.instant) s.pending = null; // keep the table as it is now
    let bombGone = holdsBomb(p); // a Pháo held with the charm leaves with them
    if (s.prompt && s.prompt.kind === 'garbage' && s.prompt.waiting.indexOf(name) >= 0 && s.prompt.player !== name) {
      s.prompt.waiting = s.prompt.waiting.filter(n => n !== name);
      if (!s.prompt.waiting.length) { shuffle(s.deck); s.prompt = null; }
    }
    if (s.prompt && (s.prompt.from === name || s.prompt.to === name || s.prompt.player === name)) {
      if (s.prompt.bomb) { s.discard.push(s.prompt.bomb); bombGone = true; }
      s.prompt = null;
    }
    if (s.pending && (s.pending.by === name || s.pending.target === name)) s.pending = null;
    if (!bombGone) { // keep "deadly cards = players − 1"
      let i = s.deck.findIndex(c => c.t === 'bomb');
      if (i < 0) i = s.deck.findIndex(c => c.t === 'mega');
      if (i >= 0) s.discard.push(s.deck.splice(i, 1)[0]);
    }
    log(s, '🚪 ' + name + ' left the game');
    ev(s, { type: 'kick', who: name });
    eliminate(s, p);
    p.ghost = null; // gone home — no haunting
    if (s.firstGhost === name) s.firstGhost = null;
    return null;
  }

  /* Who the game is waiting on right now (for the away-bot). Nobody while a Đéo! window runs. */
  function needed(s) {
    if (s.phase !== 'play' || s.pending) return [];
    const pr = s.prompt;
    if (pr) {
      if (pr.kind === 'garbage') return pr.waiting.slice();
      if (pr.kind === 'favor' || pr.kind === 'arrange') return [pr.from];
      if (pr.kind === 'pick') return [pr.to];
      return [pr.player];  // defuse, mega, alter, dig
    }
    return cur(s) && cur(s).alive ? [cur(s).name] : [];
  }

  /* A deliberately simple stand-in for a player who is away: it just draws. If it draws a Pháo it hides it at random;
     anything else the game asks of it gets a random answer. */
  function botMove(s, name) {
    const p = byName(s, name), pr = s.prompt;
    if (!p || !p.alive) return null;
    const any = () => p.hand[rnd(p.hand.length)];
    if (pr) {
      if ((pr.kind === 'defuse' || pr.kind === 'mega') && pr.player === name) return { type: 'defuse', pos: 'random' };
      if (pr.kind === 'favor' && pr.from === name) return p.hand.length ? { type: 'give', id: any().id } : null;
      if (pr.kind === 'arrange' && pr.from === name) return { type: 'present', order: p.hand.map(c => c.id) };
      if (pr.kind === 'pick' && pr.to === name) return { type: 'take', i: pr.lifted == null ? 0 : pr.lifted, force: true };
      if (pr.kind === 'alter' && pr.player === name) return { type: 'alter', order: s.deck.slice(0, Math.min(pr.n || 3, s.deck.length)).map(c => c.id) };
      if (pr.kind === 'garbage' && pr.waiting.indexOf(name) >= 0) return p.hand.length ? { type: 'junk', id: any().id } : null;
      if (pr.kind === 'dig' && pr.player === name) { const pool = digPool(s, pr.exclude); return pool.length ? { type: 'dig', t: pool[rnd(pool.length)].t } : null; }
      return null;
    }
    if (s.pending || cur(s) !== p) return null;
    return { type: 'draw' };
  }

  /* What one person (or the public screen when name is null) is allowed to see. */
  function view(s, name, now) {
    const isWatcher = !!(name && s.watch && s.watch[name]);
    const me = name && !isWatcher ? byName(s, name) : null;
    const pd = s.pending, pr = s.prompt;
    const megaPos = s.deck.findIndex(c => c.t === 'mega' && c.up);
    const megaIn = s.deck.some(c => c.t === 'mega');
    // a Pháo someone is putting back (Xô Nước, Pháo Cụ) still counts as in the deck: it is on its way back, and showing
    // "0 cards / Empty" for those seconds made the end of a game look broken
    const back = pr && pr.bomb && (pr.kind === 'defuse' || pr.kind === 'mega') ? pr.bomb : null;
    const bombs = s.deck.filter(c => c.t === 'bomb').length + (back && back.t === 'bomb' ? 1 : 0);
    const viewName = isWatcher ? null : name;
    return {
      phase: s.phase, game: s.game, me: name || null, host: pickHost(s), expansion: s.expansion !== false,
      claims: Object.keys(s.claims), seats: seatOrder(s),
      watchers: watchers(s), sitNext: (s.sitNext || []).filter(n => s.watch && s.watch[n]), watching: isWatcher,
      packs: { mega: s.expansion !== false, bua: packOn(s, 'bua') },
      players: s.players.map(p => ({ name: p.name, alive: p.alive, count: p.hand.length, place: p.place || null, blind: !!p.blind,
        marked: p.hand.filter(c => c.mk === p.name).map(c => c.t), ghostUsed: p.ghost ? p.ghost.used : 0,
        lastHand: s.phase === 'over' ? p.lastHand || [] : null })),
      turn: s.phase === 'play' && cur(s) ? cur(s).name : null,
      next: s.phase === 'play' && cur(s) ? s.players[nextAlive(s, s.turn)].name : null,
      turnsLeft: s.turnsLeft, again: !!s.again, dir: s.dir || 1,
      deckCount: s.deck.length + (back ? 1 : 0),
      bombs, lethal: bombs + (megaIn || (back && back.t === 'mega') ? 1 : 0),
      megaPos, megaIn,
      discard: s.discard.slice(-40).map(c => c.t), // enough for the big screen to show the pile as it was before this turn's cards
      pending: pd && { by: pd.by, kind: pd.kind, card: pd.card, count: pd.count, target: pd.target, hits: pd.hits || null, named: (viewName === pd.by || viewName === pd.target) ? pd.named : null, nopes: pd.nopes, nopers: pd.nopers, instant: !!pd.instant, ms: Math.max(0, pd.deadline - now) },
      prompt: pr && { kind: pr.kind, from: pr.from, to: pr.to, player: pr.player, lifted: pr.lifted == null ? null : pr.lifted,
        n: pr.kind === 'pick' || pr.kind === 'arrange' ? byName(s, pr.from).hand.length : pr.kind === 'alter' ? Math.min(pr.n || 3, s.deck.length) : null,
        waiting: pr.waiting || null, ms: Math.max(0, pr.deadline - now), total: PROMPT_TOTAL[pr.kind] || PROMPT_MS },
      alterCards: pr && pr.kind === 'alter' && pr.player === viewName ? s.deck.slice(0, pr.n || 3).map(c => ({ id: c.id, t: c.t })) : null,
      digCards: pr && pr.kind === 'dig' && pr.player === viewName ? digPool(s, pr.exclude).reduce((o, c) => (o[c.t] = (o[c.t] || 0) + 1, o), {}) : null,
      discardCount: s.discard.length,
      highlight: s.phase === 'over' ? s.highlight || null : null,
      ghost: me && !me.alive && me.ghost && s.phase === 'play' ? { peek: me.ghost.peek, bomb: me.ghost.bomb, shuffle: me.ghost.shuffle, lixi: me.ghost.lixi, waitTurn: me.ghost.turn === s.turnNo,
        bombBy: me.ghost.noBomb ? (s.firstGhost || 'the first ghost') : null,
        foods: s.discard.filter(c => CATS.indexOf(c.t) >= 0 || c.t === WILD).length } : null,
      blind: !!(me && me.blind),
      awards: s.awards || null,
      log: s.log.slice(-30), events: s.events.slice(), winner: s.winner,
      inGame: !!me,
      hand: me ? (me.blind ? me.hand.map((c, i) => ({ id: -(i + 1), t: 'hidden' })) : me.hand.slice()) : [],
      notices: me ? me.notices.slice() : []
    };
  }

  /* Who gets which role: random, but the room remembers its earlier games, so nobody is stuck with the same one all evening.
     list: one role per name (a longer one: as many as needed, drawn at random). o.same(role): what counts as "the same thing again" (every wolf card is a wolf); o.key: the memory to use.
     Every deal stays possible (else last game's wolf would be known to be innocent), a repeat only gets less likely each time:
     a player's weight for a role falls with how often they had it beyond their fair share, old games counting less (FADE);
     somebody who had it twice in the last three games hardly ever gets it a third time (THIRD).
     The memory is s.dealt: only what earlier games showed at their end; no view hands it out. test/fair-roles.js measures it. */
  const PULL = 1.4, FADE = 0.85, RECALL = 10, THIRD = 4;
  function dealRoles(s, key, names, list, same) {
    same = same || (r => r);
    const n = names.length, rnd = k => Math.floor(Math.random() * k), who = (list.length > n ? list : names).map((x, i) => i), a = [], share = {};
    for (let i = who.length - 1; i > 0; i--) { const j = rnd(i + 1), t = who[i]; who[i] = who[j]; who[j] = t; }
    if (list.length > n) who.slice(0, n).forEach((x, i) => { a[i] = list[x]; }); else who.forEach((x, i) => { a[x] = list[i]; });
    a.forEach(r => { share[same(r)] = (share[same(r)] || 0) + 1 / n; });
    const all = s.dealt || (s.dealt = {}), past = all[key] || (all[key] = {});
    const over = names.map(x => { const o = {}, h = Array.isArray(past[x]) ? past[x] : []; Object.keys(share).forEach(k => { o[k] = h.reduce((sum, r, i) => sum + Math.pow(FADE, i) * ((r === k ? 1 : 0) - share[k]), 0) + (h.slice(0, 3).filter(r => r === k).length > 1 ? THIRD * (1 - share[k]) : 0); }); return o; });
    // swaps between two players, taken by weight (Metropolis): after enough of them every deal comes up as often as its weight says
    if (names.some(x => past[x])) for (let t = 0; t < 80 * n; t++) {
      const i = rnd(n), j = rnd(n), x = same(a[i]), y = same(a[j]), d = over[i][y] + over[j][x] - over[i][x] - over[j][y];
      if (d <= 0 || Math.random() < Math.exp(-PULL * d)) { const q = a[i]; a[i] = a[j]; a[j] = q; }
    }
    const out = {}; names.forEach((x, i) => { out[x] = a[i]; past[x] = [same(a[i])].concat(past[x] || []).slice(0, RECALL); });
    return out;
  }

  const api = { dealRoles, flipSeats, needed, botMove, dig, ARRANGE_MS, PICK_MS, PROMPT_MS, nopeBlocked, comboType, NAMES, CATS, WILD, EXP, BUA, PACKS, TARGETED, GHOST_POWERS, ACTIONS, ALL, LABEL, NOPE_MS, newRoom, nameOf, watchNameOf, whoOf, watchers, isBotId, pickHost, claim, release, watch, sit, flushSitNext, boot, takeHost, setExpansion, setPack, cleanName, seatOrder, seat, shuffleSeats, start, again, act, tick, kick, view };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(this);
