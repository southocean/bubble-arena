/* Unô — colour-matching shedding game on our own deck. Pure state machine on the shared room object.
   108 cards: four colours (r y g b), each with one 0, two of 1–9, two Skip (S), two Reverse (R), two Draw Two (D);
   four Wild (W) and four Wild Draw Four (F). Card ids carry a copy letter so every card is unique: 'r7a', 'gSb', 'Wc', 'Fd'.
   Play a card that matches the top card's colour or symbol, or a wild (pick a colour). Can't or won't play: draw one;
   if it fits you may play it, otherwise your turn ends. Cards you are made to take (+2, +4, caught, a false Unô) you
   draw yourself, one at a time, and they come first: nobody moves until they are drawn (a clock draws them if you don't).
   Unô! is one button for everyone, any time: with one card in hand it is your call; when somebody else sits on one card
   without having called it, it catches them (they draw 2, until the next player moves); otherwise it is a false call
   and you draw 2. First out wins the hand and every other player pays the points left in their hand (number = face value,
   action = 20, wild = 50). No fixed number of hands: the host ends the game between hands.
   Browser: window.Uno = make(window.Engine). Node / server: require(...)(E). */
(function (root) {
  'use strict';

  function make(E) {
    const COLORS = 'rygb';
    const DEFAULTS = { hands: 0, turnSec: 20, stack: 0 };
    const NEXT_MS = 60000;
    const CATCH = 2, FALSE_UNO = 2;
    const OWE_MS = 9000;
    const RACE_MS = 2500; // Unô! presses this soon after a call or catch were racing for it: too late, but not a false call // owed cards left undrawn after this long are drawn for you
    const rnd = n => Math.floor(Math.random() * n);
    function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function newDeck() {
      const d = [];
      for (const c of COLORS) {
        d.push(c + '0a');
        for (const v of '123456789SRD') { d.push(c + v + 'a'); d.push(c + v + 'b'); }
      }
      for (const x of 'abcd') { d.push('W' + x); d.push('F' + x); }
      return shuffle(d);
    }
    const colorOf = c => (COLORS.indexOf(c[0]) >= 0 ? c[0] : null);
    const valOf = c => (colorOf(c) ? c[1] : c[0]); // '0'-'9', 'S', 'R', 'D', 'W', 'F'
    const isWild = c => !colorOf(c);
    const points = c => { const v = valOf(c); return /\d/.test(v) ? +v : (v === 'W' || v === 'F' ? 50 : 20); };
    const ORDER = 'rygb', VORDER = '0123456789SRDWF';
    const sortHand = h => h.slice().sort((a, b) => {
      const ca = colorOf(a) ? ORDER.indexOf(colorOf(a)) : 4, cb = colorOf(b) ? ORDER.indexOf(colorOf(b)) : 4;
      return ca - cb || VORDER.indexOf(valOf(a)) - VORDER.indexOf(valOf(b)) || (a < b ? -1 : 1);
    });
    const byName = (s, n) => s.players.find(p => p.name === n);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.unOpts || {});
    const stat = (s, n, k, v) => { const st = (s.stats = s.stats || {})[n] || (s.stats[n] = {}); st[k] = (st[k] || 0) + (v == null ? 1 : v); };
    const CNAME = { r: 'Đỏ', y: 'Vàng', g: 'Xanh lá', b: 'Xanh dương' };
    const VNAME = { S: 'Skip', R: 'Reverse', D: '+2', W: 'Wild', F: '+4' };
    const lab = c => (colorOf(c) ? CNAME[colorOf(c)] + ' ' : '') + (VNAME[valOf(c)] || valOf(c));

    function snapshot(s, t) { (t.history = t.history || []).push({ hand: t.handNo, chips: Object.fromEntries(s.players.map(p => [p.name, p.chips])) }); }
    function whoPaysWhom(players) {
      const pos = players.filter(p => p.chips > 0).map(p => ({ name: p.name, left: p.chips })).sort((a, b) => b.left - a.left);
      const neg = players.filter(p => p.chips < 0).map(p => ({ name: p.name, left: -p.chips })).sort((a, b) => b.left - a.left);
      const out = [];
      for (const d of neg) for (const c of pos) { if (!d.left) break; if (!c.left) continue; const a = Math.min(d.left, c.left); d.left -= a; c.left -= a; out.push({ from: d.name, to: c.name, amount: a }); }
      return out;
    }
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));

    /* ---------- a game = several hands ---------- */
    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 2) return 'Need at least 2 players';
      if (names.length > 5) return 'Unô is for 2–5 players';
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(n => ({ name: n, chips: 0, alive: true, place: null, hand: [], net: 0 }));
      s.un = { history: [{ hand: 0, chips: Object.fromEntries(names.map(n => [n, 0])) }], handNo: 0, dealer: -1, turn: -1, dir: 1, color: null, pile: [], deck: [],
        drew: null, pending: 0, unoOpen: null, said: [], owe: {}, oweAt: null, deadline: null, nextAt: null, result: null, ready: [] };
      log(s, '🌈 Unô! ' + names.length + ' players');
      deal(s, Date.now());
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.un = null; return E.again(s); }

    function draw(s, n) { // take n from the deck, reshuffling the pile under the top card when it runs out
      const t = s.un, out = [];
      for (let i = 0; i < n; i++) {
        if (!t.deck.length) {
          if (t.pile.length <= 1) break;
          const top = t.pile.pop(); t.deck = shuffle(t.pile); t.pile = [top];
          ev(s, { type: 'reshuffle' });
        }
        out.push(t.deck.pop());
      }
      return out;
    }
    function deal(s, now) {
      const t = s.un, n = s.players.length;
      t.handNo++; t.nextAt = null; t.result = null; t.ready = []; t.drew = null; t.pending = 0; t.unoOpen = null; t.said = []; t.dir = 1; t.owe = {}; t.oweAt = null; t.race = null;
      t.deck = newDeck(); t.pile = [];
      t.dealer = (t.dealer + 1) % n;
      s.players.forEach(p => { p.hand = []; p.net = 0; });
      for (let r = 0; r < 7; r++) for (let k = 1; k <= n; k++) s.players[(t.dealer + k) % n].hand.push(t.deck.pop());
      s.players.forEach(p => { p.hand = sortHand(p.hand); });
      // the first card turns face up; a wild goes back into the deck
      let top = t.deck.pop();
      while (isWild(top)) { t.deck.unshift(top); top = t.deck.pop(); }
      t.pile.push(top); t.color = colorOf(top); t.topBy = null;
      log(s, '🂠 Hand ' + t.handNo + ' — ' + lab(top));
      ev(s, { type: 'deal', hand: t.handNo, top, dealer: s.players[t.dealer].name });
      let first = (t.dealer + 1) % n;
      const v = valOf(top);
      if (v === 'R') { t.dir = -1; first = n === 2 ? (t.dealer + 1) % n : t.dealer; }
      if (v === 'S') first = (first + 1) % n;
      const vic = v === 'D' ? s.players[first] : null;
      if (vic) first = (first + 1) % n;
      setTurn(s, first, now);
      if (vic) owe(s, vic.name, 2, 'plus', null, now);
    }
    function setTurn(s, i, now) {
      const t = s.un;
      t.turn = i; t.drew = null; t.deadline = i >= 0 ? now + opts(s).turnSec * 1000 : null;
      if (i >= 0) ev(s, { type: 'turn', who: s.players[i].name });
    }
    // cards someone has to take: drawn by them, one tap per card, before anybody else moves
    const owing = s => Object.keys(s.un.owe || {}).filter(n => s.un.owe[n] > 0);
    function owe(s, name, n, why, by, now) {
      const t = s.un; t.owe = t.owe || {};
      t.owe[name] = (t.owe[name] || 0) + n; t.said = t.said.filter(x => x !== name);
      t.oweAt = now + OWE_MS; t.deadline = null;
      ev(s, { type: 'owe', who: name, n, total: t.owe[name], why, by: by || null });
    }
    function drawOwed(s, p, now) {
      const t = s.un, got = draw(s, 1);
      t.owe[p.name]--;
      if (got.length) { p.hand = sortHand(p.hand.concat(got)); ev(s, { type: 'draw', who: p.name, n: 1, forced: true, cards: got, left: t.owe[p.name] }); }
      else t.owe[p.name] = 0; // nothing left to draw anywhere
      if (t.owe[p.name] <= 0) delete t.owe[p.name];
      if (!owing(s).length) { t.oweAt = null; if (t.turn >= 0 && !t.nextAt) t.deadline = now + (t.drew ? Math.min(opts(s).turnSec, 10) : opts(s).turnSec) * 1000; }
    }
    const step = (s, from, k) => { const n = s.players.length; return (((from + s.un.dir * k) % n) + n) % n; };
    const top = s => s.un.pile[s.un.pile.length - 1];
    function canPlay(s, c) {
      const t = s.un, tp = top(s);
      if (t.pending) return opts(s).stack ? valOf(c) === valOf(tp) && (valOf(c) === 'D' || valOf(c) === 'F') : false;
      return isWild(c) || colorOf(c) === t.color || valOf(c) === valOf(tp);
    }

    function act(s, name, msg, now) {
      now = now || Date.now();
      if (s.phase !== 'play' || !s.un) return 'No game running';
      const t = s.un, p = byName(s, name);
      if (!p) return 'You are watching this game';
      if (msg.type === 'endgame') return endGame(s, p, t);
      if (msg.type === 'ready') { if (!t.nextAt) return null; if (t.ready.indexOf(name) < 0) t.ready.push(name); if (t.ready.length >= s.players.length) deal(s, now); return null; }
      if (t.nextAt) return 'Hand over, wait for the next one';
      // Unô calls and catches work out of turn
      if (msg.type === 'uno') { // one button, any time: your call, a catch, or a false call
        // a race: somebody already won this Unô! (the call, or the catch) a moment ago. Everyone else who pressed for it
        // was right too, just slower: no penalty, and they get their own little moment ("Unô!" over their seat)
        const rc = t.race;
        if (rc && now - rc.at < RACE_MS && name !== rc.winner && (name === rc.target || p.hand.length !== 1 || (t.owe[name] || 0) > 0)) {
          if ((rc.late || []).indexOf(name) >= 0) return null;
          (rc.late = rc.late || []).push(name);
          ev(s, { type: 'uno', by: name, late: true, target: rc.target, winner: rc.winner, kind: rc.kind });
          return null;
        }
        if ((t.owe[name] || 0) > 0 && p.hand.length === 1) return null; // caught already: the cards are on their way
        if (p.hand.length === 1 && t.said.indexOf(name) >= 0 && t.unoOpen && t.unoOpen !== name) msg = { type: 'catch' }; // already called: it can only be a catch
        else if (p.hand.length !== 1 && t.unoOpen && t.unoOpen !== name) msg = { type: 'catch' };
      }
      if (msg.type === 'uno') {
        if (p.hand.length === 1) {
          if (t.said.indexOf(name) >= 0) return null;
          t.said.push(name); if (t.unoOpen === name) t.unoOpen = null;
          t.race = { target: name, winner: name, kind: 'call', at: now };
          stat(s, name, 'uno'); log(s, '📣 ' + name + ': Unô!'); ev(s, { type: 'uno', by: name, ok: true });
          return null;
        }
        log(s, '🙊 ' + name + ' called Unô with ' + p.hand.length + ' cards (+' + FALSE_UNO + ')'); ev(s, { type: 'uno', by: name, ok: false, cards: p.hand.length });
        owe(s, name, FALSE_UNO, 'false', null, now);
        return null;
      }
      if (msg.type === 'catch') {
        if (!t.unoOpen || t.unoOpen === name) return 'Nobody to catch';
        const v = byName(s, t.unoOpen); t.unoOpen = null;
        t.race = { target: v.name, winner: name, kind: 'catch', at: now };
        stat(s, name, 'caught');
        log(s, '🫵 ' + name + ' caught ' + v.name + ' (+' + CATCH + ')'); ev(s, { type: 'catch', by: name, who: v.name, n: CATCH });
        owe(s, v.name, CATCH, 'catch', name, now);
        return null;
      }
      const owers = owing(s);
      if (owers.length) { // owed cards come first
        if (msg.type !== 'draw' || owers.indexOf(name) < 0) return owers.indexOf(name) >= 0 ? 'Draw your ' + t.owe[name] + ' first' : 'Wait: ' + owers.join(', ') + ' must draw first';
        drawOwed(s, p, now); return null;
      }
      if (s.players[t.turn] !== p) return 'Not your turn';
      if (msg.type === 'draw') {
        if (t.drew) return 'You already drew';
        t.unoOpen = null;
        if (t.pending) { // a +2 / +4 waiting (stacking on): you take them all, one by one, and your turn is over
          const k = t.pending; t.pending = 0;
          log(s, name + ' takes ' + k);
          setTurn(s, step(s, t.turn, 1), now); owe(s, name, k, 'plus', t.topBy, now);
          return null;
        }
        const got = draw(s, 1);
        if (!got.length) return setTurn(s, step(s, t.turn, 1), now);
        p.hand = sortHand(p.hand.concat(got)); t.said = t.said.filter(x => x !== name);
        ev(s, { type: 'draw', who: name, n: 1, cards: got });
        if (canPlay(s, got[0])) { t.drew = got[0]; t.deadline = now + Math.min(opts(s).turnSec, 10) * 1000; return null; }
        log(s, name + ' draws'); return setTurn(s, step(s, t.turn, 1), now);
      }
      if (msg.type === 'keep') {
        if (!t.drew) return 'Draw first';
        log(s, name + ' draws and keeps'); ev(s, { type: 'keep', who: name });
        return setTurn(s, step(s, t.turn, 1), now);
      }
      if (msg.type !== 'play') return 'Not a move';
      const c = msg.card;
      if (p.hand.indexOf(c) < 0) return 'Not in your hand';
      if (t.drew && c !== t.drew) return 'Only the card you drew';
      if (!canPlay(s, c)) return t.pending ? 'Draw ' + t.pending + ' or stack' : 'Does not match';
      if (isWild(c) && COLORS.indexOf(msg.color) < 0) return 'Pick a colour';
      t.unoOpen = null;
      p.hand = p.hand.filter(x => x !== c);
      t.pile.push(c);
      t.color = isWild(c) ? msg.color : colorOf(c); t.topBy = name;
      const v = valOf(c);
      log(s, name + ' plays ' + lab(c) + (isWild(c) ? ' → ' + CNAME[t.color] : ''));
      ev(s, { type: 'play', by: name, card: c, color: t.color, left: p.hand.length });
      if (p.hand.length === 1) {
        if (msg.uno) { t.said.push(name); t.race = { target: name, winner: name, kind: 'call', at: now }; log(s, '📣 ' + name + ': Unô!'); ev(s, { type: 'uno', by: name, ok: true }); stat(s, name, 'uno'); } // bots call as they play
        else t.unoOpen = name;
      }
      t.said = t.said.filter(x => x !== name || p.hand.length === 1);
      let victim = null;
      const n = s.players.length;
      let nxt = step(s, t.turn, 1);
      if (v === 'R') { t.dir = -t.dir; nxt = n === 2 ? t.turn : step(s, t.turn, 1); ev(s, { type: 'reverse', by: name, dir: t.dir }); }
      if (v === 'S') { ev(s, { type: 'skip', who: s.players[nxt].name }); nxt = step(s, nxt, 1); }
      if (v === 'D' || v === 'F') {
        const k = v === 'D' ? 2 : 4;
        if (opts(s).stack && p.hand.length) { t.pending += k; ev(s, { type: 'stack', by: name, n: t.pending }); }
        else {
          const vic = s.players[nxt], take = t.pending + k; t.pending = 0;
          if (v === 'F') stat(s, name, 'plus4');
          log(s, vic.name + ' takes ' + take); victim = { name: vic.name, n: take };
          nxt = step(s, nxt, 1);
        }
      }
      if (!p.hand.length) { // out on a +2 / +4: the cards still land on the next player before the points are counted
        if (victim) { const vp = byName(s, victim.name), got = draw(s, victim.n); vp.hand = sortHand(vp.hand.concat(got)); ev(s, { type: 'draw', who: vp.name, n: got.length, forced: true, by: name, cards: got }); }
        return endHand(s, p, now);
      }
      setTurn(s, nxt, now);
      if (victim) owe(s, victim.name, victim.n, 'plus', name, now);
      return null;
    }

    /* ---------- end of a hand ---------- */
    function endHand(s, win, now) {
      const t = s.un;
      const rows = s.players.map(p => ({ name: p.name, left: sortHand(p.hand), pts: p.hand.reduce((a, c) => a + points(c), 0) }));
      rows.forEach(r => { if (r.name !== win.name) { const p = byName(s, r.name); p.chips -= r.pts; p.net -= r.pts; win.chips += r.pts; win.net += r.pts; } });
      rows.sort((a, b) => (a.name === win.name ? -1 : b.name === win.name ? 1 : a.pts - b.pts));
      rows.forEach((r, i) => { const p = byName(s, r.name); r.place = i + 1; r.net = p.net; r.total = p.chips; });
      t.result = { winner: win.name, rows, last: top(s) };
      s.players.forEach(p => stat(s, p.name, 'hands')); stat(s, win.name, 'handWins');
      log(s, '🏁 ' + win.name + ' wins the hand (+' + win.net + ')'); ev(s, { type: 'win', who: win.name, gain: win.net });
      t.turn = -1; t.deadline = null; t.unoOpen = null; t.owe = {}; t.oweAt = null; t.nextAt = now + NEXT_MS;
      snapshot(s, t);
      if (opts(s).hands && t.handNo >= opts(s).hands) finish(s);
      return null;
    }
    function endGame(s, p, t) {
      if (!t.nextAt) return 'You can end the game between hands';
      if (p.name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Only the host (' + hostOf(s) + ') can end the game';
      finish(s); return null;
    }
    function finish(s) {
      const ranked = s.players.slice().sort((a, b) => b.chips - a.chips);
      ranked.forEach((p, i) => { p.place = i + 1; });
      s.phase = 'over'; s.winner = ranked[0].name; s.un.nextAt = null; s.un.settle = whoPaysWhom(s.players);
      log(s, '👑 ' + s.winner + ' wins'); ev(s, { type: 'gameover', winner: s.winner });
    }

    /* ---------- clocks + bots ---------- */
    function tick(s, now) {
      if (s.phase !== 'play' || !s.un) return false;
      const t = s.un;
      if (t.nextAt && now >= t.nextAt) { deal(s, now); return true; }
      if (t.oweAt && now >= t.oweAt) { // owed cards nobody drew: the clock draws them
        owing(s).forEach(n => { const p = byName(s, n); while ((s.un.owe[n] || 0) > 0) drawOwed(s, p, now); });
        t.oweAt = null; return true;
      }
      if (owing(s).length) return false;
      if (!t.nextAt && t.deadline && now >= t.deadline) {
        const p = s.players[t.turn];
        log(s, '⏰ ' + p.name + ' ran out of time');
        if (t.drew) act(s, p.name, { type: 'keep' }, now); else act(s, p.name, { type: 'draw' }, now);
        if (s.un.drew && s.players[s.un.turn] === p) act(s, p.name, { type: 'keep' }, now);
        return true;
      }
      return false;
    }
    const due = s => s.un && s.phase === 'play' ? [s.un.deadline, s.un.nextAt, s.un.oweAt].filter(Boolean) : [];
    const needed = s => {
      if (s.phase !== 'play' || !s.un) return [];
      if (s.un.nextAt) return s.players.map(p => p.name).filter(n => s.un.ready.indexOf(n) < 0);
      if (owing(s).length) return owing(s);
      return s.un.turn >= 0 ? [s.players[s.un.turn].name] : [];
    };
    function botMove(s, name) {
      const t = s.un, p = byName(s, name);
      if (t && p && t.nextAt) return t.ready.indexOf(name) < 0 ? { type: 'ready' } : null;
      if (t && p && owing(s).length) return (t.owe[name] || 0) > 0 ? { type: 'draw' } : null;
      if (!t || !p || s.players[t.turn] !== p) return null;
      if (t.unoOpen && t.unoOpen !== name && Math.random() < 0.6) return { type: 'catch' };
      return choose(s, p);
    }
    // keep wilds for last, dump high cards and actions first, pick the colour you hold most of
    function choose(s, p) {
      const t = s.un;
      const best = () => { const cnt = { r: 0, y: 0, g: 0, b: 0 }; p.hand.forEach(c => { if (colorOf(c)) cnt[colorOf(c)]++; }); return 'rygb'.split('').sort((a, b) => cnt[b] - cnt[a])[0]; };
      const calls = p.hand.length === 2 && Math.random() < 0.8; // bots sometimes forget to call Unô
      if (t.drew) return { type: 'play', card: t.drew, color: best(), uno: calls };
      const ok = p.hand.filter(c => canPlay(s, c));
      if (!ok.length) return { type: 'draw' };
      const score = c => (isWild(c) ? -100 + (valOf(c) === 'F' ? -10 : 0) : points(c) + (colorOf(c) === t.color ? 1 : 0));
      const c = ok.sort((a, b) => score(b) - score(a))[0];
      return { type: 'play', card: c, color: isWild(c) ? best() : undefined, uno: calls };
    }
    function kick(s, name) {
      const p = byName(s, name);
      if (s.phase !== 'play' || !p) return 'Cannot remove';
      log(s, '🚪 ' + name + ' left');
      const i = s.players.indexOf(p), t = s.un;
      t.deck = t.deck.concat(p.hand); if (t.owe) delete t.owe[name];
      if (t.unoOpen === name) t.unoOpen = null; // nobody left to catch
      s.players = s.players.filter(q => q !== p);
      if (s.players.length < 2) { finish(s); return null; }
      if (t.nextAt) return null;
      if (t.turn > i) t.turn--;
      if (t.turn >= s.players.length || t.turn === i) setTurn(s, t.turn % s.players.length, Date.now());
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const t = s.un || {}, me = name ? byName(s, name) : null, o = opts(s);
      const turnP = t.turn >= 0 ? s.players[t.turn] : null;
      let options = null;
      const owers = s.un ? owing(s) : [];
      if (me && turnP === me && !t.nextAt && !owers.length) {
        const playable = t.drew ? [t.drew] : me.hand.filter(c => canPlay(s, c));
        options = { playable, drew: t.drew || null, pending: t.pending || 0 };
      }
      return {
        gameId: 'uno', phase: s.phase, game: s.game, me: name || null, host: hostOf(s),
        claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, chips: p.chips, net: p.net, cards: p.hand.length, place: p.place, alive: true,
          uno: p.hand.length === 1 && (t.said || []).indexOf(p.name) >= 0, open: t.unoOpen === p.name, dealer: i === t.dealer })),
        handNo: t.handNo || 0, hands: o.hands, dir: t.dir || 1, color: t.color || null,
        top: t.pile && t.pile.length ? t.pile[t.pile.length - 1] : null, under: (t.pile || []).slice(-14, -1),
        owe: Object.assign({}, t.owe || {}), oweMs: t.oweAt ? Math.max(0, t.oweAt - now) : null, oweTotal: OWE_MS, topBy: t.topBy || null, deck: (t.deck || []).length, pending: t.pending || 0,
        turn: turnP ? turnP.name : null, ms: t.deadline ? Math.max(0, t.deadline - now) : null, total: (t.drew ? Math.min(o.turnSec, 10) : o.turnSec) * 1000,
        nextMs: t.nextAt ? Math.max(0, t.nextAt - now) : null, result: t.result || null, ready: t.ready || [],
        hand: me ? sortHand(me.hand) : [], options, inGame: !!me, unoOpen: t.unoOpen || null, said: me ? (t.said || []).indexOf(me.name) >= 0 : false,
        history: t.history || [], settle: t.settle || null, canEnd: !!(me && t.nextAt && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))), handsMax: o.hands,
        log: s.log.slice(-30), events: s.events.map(e => e.type === 'draw' && (!me || e.who !== me.name) ? Object.assign({}, e, { cards: [] }) : e), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, start, again, act, tick, due, needed, botMove, kick, view, newDeck, colorOf, valOf, isWild, points, sortHand, canPlay, CNAME, VNAME };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.Uno = make(root.Engine);
})(this);
