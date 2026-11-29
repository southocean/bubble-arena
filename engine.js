/* Pháo Party — game engine (host-authoritative, pure state machine).
   Runs on the TV/observer device. Works in the browser (window.Engine) and in Node (tests). */
(function (root) {
  'use strict';

  const NAMES = ['Huy', 'Nam', 'Mit', 'Dau', 'Ut', 'Thu'];
  const CATS = ['banhmi', 'pho', 'trasua', 'chagio', 'saurieng'];
  const WILD = 'nuocmam';                       // expansion wild combo card
  const EXP = ['mega', 'reverse', 'bottom', 'nuocmam', 'alter', 'targeted'];
  // cards that do something when played alone
  const ACTIONS = ['attack', 'skip', 'favor', 'shuffle', 'future', 'reverse', 'bottom', 'alter', 'targeted'];
  const ALL = ['bomb', 'defuse', 'nope', 'attack', 'skip', 'favor', 'shuffle', 'future'].concat(CATS, EXP);
  const LABEL = {
    bomb: 'Pháo', defuse: 'Xô Nước', nope: 'Đéo!', attack: 'Tấn Công', skip: 'Trốn Tiết',
    favor: 'Lì Xì', shuffle: 'Xào Bài', future: 'Mở Quẻ',
    banhmi: 'Bánh Mì', pho: 'Phở', trasua: 'Trà Sữa', chagio: 'Chả Giò', saurieng: 'Sầu Riêng',
    mega: 'Pháo Cụ', reverse: 'Quay Xe', bottom: 'Vét Đáy', nuocmam: 'Nước Mắm', alter: 'Đổi Vận', targeted: 'Úp Sọt'
  };
  const NOPE_MS = 4000;     // window for anyone to play Đéo!
  const PROMPT_MS = 30000;
  // Cards that take effect straight away. The Đéo! window still runs, and a Đéo! rewinds the table to
  // just before the card. Everything that reveals a card or moves cards between players waits instead.
  const INSTANT = ['skip', 'attack', 'targeted', 'reverse', 'shuffle'];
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
      phase: 'lobby', claims: {}, players: [], deck: [], discard: [], turn: 0, turnsLeft: 1, dir: 1, expansion: false, seats: [],
      pending: null, prompt: null, log: [], events: [], seq: 0, winner: null, nid: 1, game: 0
    };
  }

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

  /* ---------- lobby ---------- */
  function claim(s, clientId, name, force) {
    if (NAMES.indexOf(name) < 0) return 'Unknown name';
    const owner = s.claims[name];
    if (owner && owner !== clientId && !force) return name + ' is already taken';
    const mine = nameOf(s, clientId);
    if (s.phase !== 'lobby') {
      if (!byName(s, name)) return 'A game is running — you can watch until the next round';
      if (mine && mine !== name) return 'You are already playing as ' + mine;
    } else if (mine && mine !== name) {
      delete s.claims[mine];
    }
    s.claims[name] = clientId;
    return null;
  }

  function release(s, clientId) {
    if (s.phase !== 'lobby') return 'Game in progress';
    const n = nameOf(s, clientId);
    if (n) delete s.claims[n];
    return null;
  }

  /* Seating: the order turns go round the table. Everyone claimed is in it; newcomers sit at the end. */
  function seatOrder(s) {
    const claimed = NAMES.filter(n => s.claims[n]);
    const seats = (s.seats || []).filter(n => s.claims[n]);
    claimed.forEach(n => { if (seats.indexOf(n) < 0) seats.push(n); });
    return seats;
  }
  function seat(s, name, d) {
    if (s.phase === 'play') return 'Change seats between games';
    const seats = seatOrder(s), i = seats.indexOf(name), j = i + (d < 0 ? -1 : 1);
    if (i < 0 || j < 0 || j >= seats.length) return null;
    seats[i] = seats[j]; seats[j] = name;
    s.seats = seats;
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

  function start(s) {
    if (s.phase === 'play') return 'Game already running';
    const names = seatOrder(s); // turns follow the seating order set in the lobby
    const n = names.length;
    if (n < 2) return 'Need at least 2 players';
    const big = n >= 5, exp = s.expansion !== false;
    const deck = [];
    const add = (t, c) => { for (let i = 0; i < c; i++) deck.push({ id: s.nid++, t }); };
    add('attack', big ? 6 : 4); add('skip', big ? 6 : 4); add('favor', big ? 5 : 4);
    add('shuffle', big ? 5 : 4); add('future', big ? 7 : 5); add('nope', big ? 7 : 5);
    CATS.forEach(c => add(c, big ? 5 : 4));
    if (exp) {
      add('reverse', big ? 5 : 4); add('bottom', big ? 5 : 4); add('nuocmam', big ? 5 : 4);
      add('alter', big ? 5 : 4); add('targeted', big ? 4 : 3);
    }
    shuffle(deck);
    const handSize = big ? 6 : 7;
    s.players = names.map(name => {
      const hand = deck.splice(0, handSize);
      hand.push({ id: s.nid++, t: 'defuse' });
      return { name, alive: true, hand, notices: [] };
    });
    // Always (players − 1) deadly cards; with the expansion one of them is the Pháo Cụ.
    add('bomb', exp ? Math.max(1, n - 2) : n - 1); // 2 players + expansion: 1 Pháo + Mega
    if (exp) add('mega', 1);
    add('defuse', n <= 4 ? 2 : 1);
    shuffle(deck);
    s.deck = deck; s.discard = []; s.turn = rnd(n); s.turnsLeft = 1; s.again = false; s.dir = 1;
    s.pending = null; s.prompt = null; s.winner = null; s.phase = 'play'; s.log = []; s.game++;
    log(s, '🧨 New game! ' + n + ' players, ' + (exp ? Math.max(1, n - 2) + ' Pháo + 1 Pháo Cụ' : (n - 1) + ' Pháo') + ' hidden in the deck.');
    log(s, cur(s).name + ' goes first.');
    ev(s, { type: 'start' });
    ev(s, { type: 'turn', who: cur(s).name, turns: 1 });
    return null;
  }

  function again(s) {
    if (s.phase === 'play') return 'Game still running';
    s.phase = 'lobby'; s.players = []; s.deck = []; s.discard = []; s.pending = null; s.prompt = null; s.winner = null;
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
    s.turn = i; s.turnsLeft = turns; s.again = false;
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
    s.discard.unshift.apply(s.discard, p.hand); // bottom of the pile, so the top stays meaningful
    p.hand = [];
    if (!checkWin(s) && wasTurn) advance(s, 1);
  }

  function explode(s, p, bomb) {
    s.discard.push(bomb);
    if (bomb.t === 'mega') log(s, '🎆 MEGA BOOM! ' + p.name + ' drew the face-up Pháo Cụ — no Xô Nước can help. Out!');
    else log(s, '💥 ' + p.name + ' EXPLODED and is out!');
    ev(s, { type: 'explode', by: p.name, mega: bomb.t === 'mega' });
    eliminate(s, p);
  }

  /* ---------- player actions ---------- */
  function act(s, name, msg, now) {
    if (s.phase !== 'play') return 'The game is not running';
    const p = byName(s, name);
    if (!p) return 'You are not in this game';
    if (!p.alive) return 'You have exploded 💥 — enjoy the show';
    switch (msg.type) {
      case 'play': return play(s, p, msg, now);
      case 'nope': return nope(s, p, msg, now);
      case 'draw': return draw(s, p, now);
      case 'give': return give(s, p, msg);
      case 'defuse': return hide(s, p, msg);
      case 'alter': return alter(s, p, msg);
      case 'present': return present(s, p, msg);
      case 'lift': return lift(s, p, msg);
      case 'take': return take(s, p, msg);
      default: return 'Unknown action';
    }
  }

  function busy(s) {
    if (s.pending) return s.pending.instant ? 'Wait a moment — players can still Đéo! that' : 'Wait — an action is resolving';
    const pr = s.prompt;
    if (pr) {
      if (pr.kind === 'favor') return 'Waiting for ' + pr.from + ' to choose a card to give';
      if (pr.kind === 'arrange') return 'Waiting for ' + pr.from + ' to arrange their hand';
      if (pr.kind === 'pick') return 'Waiting for ' + pr.to + ' to pick a card';
      if (pr.kind === 'alter') return 'Waiting for ' + pr.player + ' to change the future';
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
    if (t === 'nope' || t === 'defuse' || t === 'bomb' || t === 'mega') return 'That card cannot be used in a combo';
    if (wilds && CATS.indexOf(t) < 0) return 'Nước Mắm only matches food cards';
    return { t };
  }

  function play(s, p, msg, now) {
    const b = busy(s); if (b) return b;
    if (cur(s) !== p) return "It's not your turn";
    const ids = Array.from(new Set(msg.ids || []));
    const cards = ids.map(id => p.hand.find(c => c.id === id));
    if (!cards.length || cards.some(c => !c)) return 'Pick cards from your hand';
    let kind, t;
    if (cards.length === 1) {
      t = cards[0].t;
      if (ACTIONS.indexOf(t) < 0) {
        if (t === 'nope') return 'Đéo! is played when someone else acts';
        if (t === 'defuse') return 'The Xô Nước is used automatically when you draw a Pháo';
        return LABEL[t] + ' has no power alone — play 2 or 3 matching';
      }
      kind = t;
    } else if (cards.length <= 3) {
      const ct = comboType(cards);
      if (typeof ct === 'string') return ct;
      t = ct.t;
      kind = cards.length === 2 ? 'pair' : 'triple';
    } else return 'Play 1, 2 or 3 cards';

    let target = null, named = null;
    if (kind === 'favor' || kind === 'pair' || kind === 'triple' || kind === 'targeted') {
      const tp = byName(s, msg.target);
      if (!tp || !tp.alive || tp === p) return 'Pick another player';
      if (kind !== 'targeted' && !tp.hand.length) return tp.name + ' has no cards';
      target = tp.name;
    }
    if (kind === 'triple') {
      if (ALL.indexOf(msg.named) < 0 || msg.named === 'bomb' || msg.named === 'mega') return 'Name the card you want';
      named = msg.named;
    }
    p.hand = p.hand.filter(c => ids.indexOf(c.id) < 0);
    s.discard.push.apply(s.discard, cards);
    s.pending = { by: p.name, kind, card: t, count: cards.length, target, named, nopes: 0, nopers: [], deadline: now + NOPE_MS };
    let line;
    const what = t === WILD ? 'Nước Mắm' : LABEL[t];
    if (kind === 'pair') line = p.name + ' plays a pair of ' + what + ' to steal from ' + target;
    else if (kind === 'triple') line = p.name + ' plays three ' + what + ' and secretly names a card to take from ' + target; // named card stays private
    else if (kind === 'favor') line = p.name + ' plays Lì Xì on ' + target + ' 🧧';
    else if (kind === 'targeted') line = p.name + ' plays Úp Sọt on ' + target + ' 👉';
    else line = p.name + ' plays ' + LABEL[t];
    log(s, line);
    ev(s, { type: 'play', by: p.name, card: t, count: cards.length, kind, target });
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
    p.hand = p.hand.filter(x => x !== c);
    s.discard.push(c);
    s.pending.nopes++;
    s.pending.nopers.push(p.name);
    s.pending.deadline = now + NOPE_MS;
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
        log(s, '🚫 ' + pd.by + "'s " + LABEL[pd.card] + ' is undone — back to ' + cur(s).name);
        ev(s, { type: 'blocked', by: pd.by, card: pd.card });
      } else {
        log(s, '↩️ The block was blocked — ' + LABEL[pd.card] + ' works again');
      }
      ev(s, { type: 'turn', who: cur(s).name, turns: s.turnsLeft, again: !!s.again });
    }
    return null;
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
    if (!s.deck.length) return 'The deck is empty';
    drawCard(s, p, s.deck.shift(), now, false);
    return null;
  }

  /* Shared by a normal draw (top) and Vét Đáy. */
  function drawCard(s, p, c, now, fromBottom) {
    const where = fromBottom ? ' from the bottom' : '';
    if (c.t === 'mega') {
      if (c.up) { ev(s, { type: 'bomb', by: p.name, saved: false, mega: true }); explode(s, p, c); return; }
      s.prompt = { kind: 'mega', player: p.name, bomb: c, deadline: now + PROMPT_MS };
      log(s, '🎆 ' + p.name + ' drew the Pháo Cụ' + where + '! It goes back in FACE-UP — everyone will see where.');
      ev(s, { type: 'mega', by: p.name });
      return;
    }
    if (c.t === 'bomb') {
      const d = p.hand.find(x => x.t === 'defuse');
      if (d) {
        p.hand = p.hand.filter(x => x !== d);
        s.discard.push(d);
        s.prompt = { kind: 'defuse', player: p.name, bomb: c, deadline: now + PROMPT_MS };
        log(s, '🧨 ' + p.name + ' drew a Pháo' + where + '… but douses it with a Xô Nước! 💦');
        ev(s, { type: 'bomb', by: p.name, saved: true });
      } else {
        ev(s, { type: 'bomb', by: p.name, saved: false });
        explode(s, p, c);
      }
      return;
    }
    p.hand.push(c);
    log(s, p.name + ' draws a card' + where);
    ev(s, { type: 'draw', by: p.name });
    notify(s, p, { kind: 'draw', text: 'You drew', cards: [c.t] });
    endTurn(s);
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
      log(s, '🎆 ' + p.name + ' put the Pháo Cụ back FACE-UP — ' + at + '. Draw it and you’re out!');
      ev(s, { type: 'megaPlaced', by: p.name, pos });
    } else {
      log(s, '🤫 ' + p.name + ' secretly hid the Pháo back in the deck');
      ev(s, { type: 'hide', by: p.name });
    }
    endTurn(s);
    return null;
  }

  function alter(s, p, msg) {
    const pr = s.prompt;
    if (!pr || pr.kind !== 'alter' || pr.player !== p.name) return 'Nothing to rearrange';
    const n = Math.min(3, s.deck.length);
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
  function present(s, p, msg) {
    const pr = s.prompt;
    if (!pr || pr.kind !== 'arrange' || pr.from !== p.name) return 'Nobody is picking from you';
    const ids = msg.order || [];
    const order = ids.map(id => p.hand.find(c => c.id === id));
    if (order.length !== p.hand.length || order.some(c => !c) || new Set(order).size !== order.length) return 'Put all your cards in order';
    p.hand = order;
    s.prompt = { kind: 'pick', from: p.name, to: pr.to, lifted: null, deadline: pr.deadline };
    log(s, '🃏 ' + p.name + ' holds out ' + order.length + ' cards — ' + pr.to + ', pick one!');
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
  function take(s, p, msg) {
    const pr = s.prompt;
    if (!pr || pr.kind !== 'pick' || pr.to !== p.name) return 'You are not picking';
    const i = msg.i | 0;
    if (pr.lifted !== i) return 'Pull the card up first';
    const from = byName(s, pr.from);
    const c = from.hand.splice(i, 1)[0];
    if (!c) return 'That card is gone';
    p.hand.push(c);
    s.prompt = null;
    log(s, '🫳 ' + p.name + ' takes the ' + ord(i + 1) + ' card from ' + from.name);
    ev(s, { type: 'steal', by: p.name, from: from.name, hit: true, i });
    notify(s, p, { kind: 'got', text: 'You took from ' + from.name, cards: [c.t] });
    notify(s, from, { kind: 'lost', text: p.name + ' took your', cards: [c.t] });
    return null;
  }

  function give(s, p, msg) {
    const pr = s.prompt;
    if (!pr || pr.kind !== 'favor' || pr.from !== p.name) return 'Nobody asked you for a card';
    const c = p.hand.find(x => x.id === msg.id);
    if (!c) return 'Pick a card from your hand';
    transferFavor(s, p, c);
    return null;
  }

  function transferFavor(s, from, c) {
    const to = byName(s, s.prompt.to);
    from.hand = from.hand.filter(x => x !== c);
    to.hand.push(c);
    s.prompt = null;
    log(s, '🧧 ' + from.name + ' gives ' + to.name + ' a card');
    ev(s, { type: 'give', from: from.name, to: to.name });
    notify(s, to, { kind: 'got', text: from.name + ' gave you', cards: [c.t] });
    notify(s, from, { kind: 'lost', text: 'You gave ' + to.name, cards: [c.t] });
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
    if (pd.nopes > 0) log(s, '↩️ The block was blocked — it goes through!');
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
        log(s, '🎒 ' + pd.by + ' skips class — turn ends without drawing');
        endTurn(s);
        break;
      case 'reverse':
        s.dir = -(s.dir || 1);
        log(s, '🔄 Quay Xe! Turn order is reversed — ' + pd.by + '’s turn ends');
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
            s.prompt = { kind: 'arrange', from: tp.name, to: pd.by, deadline: now + PROMPT_MS };
            log(s, '🫳 ' + tp.name + ' arranges their hand face-down — then ' + pd.by + ' picks one');
            ev(s, { type: 'arrange', from: tp.name, to: pd.by });
          } else {
            s.prompt = { kind: 'pick', from: tp.name, to: pd.by, lifted: null, deadline: now + PROMPT_MS };
            log(s, '🫳 ' + pd.by + ' picks ' + tp.name + '’s last card…');
          }
        }
        break;
      case 'triple':
        if (tp && tp.alive) {
          const c = tp.hand.find(x => x.t === pd.named);
          if (c) {
            tp.hand = tp.hand.filter(x => x !== c);
            p.hand.push(c);
            log(s, '🎯 ' + tp.name + ' had it — ' + pd.by + ' takes the card!');
            notify(s, p, { kind: 'got', text: 'You took from ' + tp.name, cards: [c.t] });
            notify(s, tp, { kind: 'lost', text: pd.by + ' took your', cards: [c.t] });
          } else {
            log(s, '🙅 ' + tp.name + " didn't have it — " + pd.by + ' gets nothing');
            notify(s, p, { kind: 'miss', text: tp.name + " doesn't have a", cards: [pd.named] });
          }
          ev(s, { type: 'steal', by: pd.by, from: tp.name, hit: !!c, triple: true });
        }
        break;
    }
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
        if (from.hand.length) { log(s, '⏰ ' + from.name + ' took too long — a random card is given'); transferFavor(s, from, from.hand[rnd(from.hand.length)]); }
        else s.prompt = null;
      } else if (pr.kind === 'arrange') {
        log(s, '⏰ ' + pr.from + ' took too long — their hand is held out as it is');
        present(s, byName(s, pr.from), { order: byName(s, pr.from).hand.map(c => c.id) });
      } else if (pr.kind === 'pick') {
        const n = byName(s, pr.from).hand.length;
        if (pr.lifted == null) pr.lifted = rnd(n);
        log(s, '⏰ ' + pr.to + ' took too long — the card they reached for is taken');
        take(s, byName(s, pr.to), { i: pr.lifted });
      } else if (pr.kind === 'alter') {
        log(s, '⏰ ' + pr.player + ' took too long — the future stays as it is');
        s.prompt = null;
      } else {
        log(s, '⏰ Time is up — it goes back at random');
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
    let bombGone = false;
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
    return null;
  }

  /* What one person (or the public screen when name is null) is allowed to see. */
  function view(s, name, now) {
    const me = name ? byName(s, name) : null;
    const pd = s.pending, pr = s.prompt;
    const megaPos = s.deck.findIndex(c => c.t === 'mega' && c.up);
    const megaIn = s.deck.some(c => c.t === 'mega');
    const bombs = s.deck.filter(c => c.t === 'bomb').length;
    return {
      phase: s.phase, game: s.game, me: name || null, expansion: s.expansion !== false,
      claims: Object.keys(s.claims), seats: seatOrder(s),
      players: s.players.map(p => ({ name: p.name, alive: p.alive, count: p.hand.length, place: p.place || null })),
      turn: s.phase === 'play' && cur(s) ? cur(s).name : null,
      next: s.phase === 'play' && cur(s) ? s.players[nextAlive(s, s.turn)].name : null,
      turnsLeft: s.turnsLeft, again: !!s.again, dir: s.dir || 1,
      deckCount: s.deck.length,
      bombs, lethal: bombs + (megaIn ? 1 : 0),
      megaPos, megaIn,
      discard: s.discard.slice(-5).map(c => c.t),
      pending: pd && { by: pd.by, kind: pd.kind, card: pd.card, count: pd.count, target: pd.target, named: (name === pd.by || name === pd.target) ? pd.named : null, nopes: pd.nopes, nopers: pd.nopers, instant: !!pd.instant, ms: Math.max(0, pd.deadline - now) },
      prompt: pr && { kind: pr.kind, from: pr.from, to: pr.to, player: pr.player, lifted: pr.lifted == null ? null : pr.lifted,
        n: pr.kind === 'pick' || pr.kind === 'arrange' ? byName(s, pr.from).hand.length : null, ms: Math.max(0, pr.deadline - now) },
      alterCards: pr && pr.kind === 'alter' && pr.player === name ? s.deck.slice(0, 3).map(c => ({ id: c.id, t: c.t })) : null,
      log: s.log.slice(-30), events: s.events.slice(), winner: s.winner,
      inGame: !!me,
      hand: me ? me.hand.slice() : [],
      notices: me ? me.notices.slice() : []
    };
  }

  const api = { nopeBlocked, comboType, NAMES, CATS, WILD, EXP, ACTIONS, ALL, LABEL, NOPE_MS, newRoom, nameOf, claim, release, setExpansion, seatOrder, seat, shuffleSeats, start, again, act, tick, kick, view };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(this);
