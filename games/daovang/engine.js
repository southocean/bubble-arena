/* Đào Vàng: a push-your-luck cave crawl for 3–8 players (the Diamant / Incan Gold genre). Pure state machine on the room (s.dv).
   Five caves (hang). Each cave the deck is shuffled: 15 treasure cards (1,2,3,4,5,5,7,7,9,11,11,13,14,15,17 ngọc), 3 copies of
   each of 5 hazards (rắn hổ mang, nhện độc, sập hầm, nước ngập, ma trơi) minus the copies already removed, and the cổ vật
   (one more is shuffled in at the start of every cave; one not taken by the end of its cave is lost).
   A turn: the next card is turned onto the path.
     treasure  the ngọc split evenly among the explorers in the cave; the remainder stays on the card;
     cổ vật    lies on the path;
     hazard    the first copy is a warning; a second copy of the same hazard ends the cave: everyone still inside drops the
               ngọc they carry this cave, and that hazard card leaves the game.
   Then everyone in the cave chooses at once and in secret: ở lại (torch) or về trại (tent). The choices turn over together.
   Those going home split the leftovers on every path card evenly (the remainder stays), a lone leaver also takes every
   cổ vật on the path (the first three out of the caves are worth 5, the later ones 10), and they bank it all in their tent
   (lều): safe for the rest of the game. Everyone home, or the second hazard → the cave ends. After five caves the
   fullest tent wins (ngọc + cổ vật; a tie goes to more cổ vật, then it is shared).
   The tents are secret (as at the real table): you see your own; the others open one by one at the end.
   Stages (engine beats per NAM-NGU §5b: needed() is empty, moves refused, due() = the beat's end):
     enter   beat: the explorers walk into cave N
     flip    beat: the next card turns, the treasure is split
     choose  everyone inside picks ở lại / về trại (optional clock chooseSec; at zero: ở lại)
     reveal  beat: every pick ticked (DONE_MS), a drum roll, then all picks turn over at once
     leave   beat: the leavers split the leftovers, walk home and bank
     boom    beat: the second copy of a hazard, the collapse, everyone inside drops their ngọc
     camp    beat: what each explorer brought home from this cave; then the next cave, or the end
   Browser: window.DaoVang = make(window.Engine). Node / server: require(...)(E). */
(function (root) {
  'use strict';

  function make(E) {
    const DEFAULTS = { chooseSec: 15 };
    const OPTS_OK = { chooseSec: [0, 10, 15, 20] };
    const CAVES = 5;
    const TREASURE = [1, 2, 3, 4, 5, 5, 7, 7, 9, 11, 11, 13, 14, 15, 17];
    const HZ = ['ran', 'nhen', 'sapham', 'nuoc', 'matroi'];
    const HZ_NAMES = { ran: 'Rắn hổ mang', nhen: 'Nhện độc', sapham: 'Sập hầm', nuoc: 'Nước ngập', matroi: 'Ma trơi' };
    const ENTER_MS = 2200;   // into the cave
    const FLIP_MS = 1700;    // a card turns, the ngọc fly to the explorers
    const HZ1_MS = 2100;     // a first hazard: a moment longer to feel it
    const DONE_MS = 900;     // every pick ticked before the reveal (NAM-NGU §5b)
    const DRUM_MS = 800;     // the drum roll, then the picks turn over together
    const REVEAL_MS = DONE_MS + DRUM_MS + 1300;
    const LEAVE_MS = 2300;   // the leavers split the leftovers and walk home
    const BOOM_MS = 4300;    // the collapse
    const CAMP_MS = 4400;    // the cave's result
    const relicValue = out => (out < 3 ? 5 : 10);
    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.dvOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const live = s => s.players.filter(p => !p.gone);
    const inside = s => s.players.filter(p => p.inCave);
    const relicSum = p => p.relics.reduce((a, x) => a + x, 0);
    const score = p => p.tent + relicSum(p);
    const hashN = t => String(t).split('').reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0, 7);

    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 3) return 'Cần ít nhất 3 người';
      if (names.length > 8) return 'Đào Vàng dành cho 3–8 người';
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(n => ({ name: n, chips: 0, alive: true, place: null, hand: [], tent: 0, relics: [], carry: 0, inCave: false, gone: false, lost: 0, best: 0, booms: 0 }));
      s.dv = { cave: 0, stage: 'enter', deck: [], path: [], seen: {}, removed: {}, relicPool: 0, relicsOut: 0, picks: {}, shown: {}, deadline: null, stageAt: 0,
        leave: null, boom: null, caves: [], caveOuts: [], turn: 0, winners: [], why: null, salt: rnd(1e6) };
      log(s, '💎 Đào Vàng · ' + names.length + ' người');
      newCave(s, Date.now());
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.dv = null; return E.again(s); }

    function newCave(s, now) {
      const g = s.dv;
      g.cave++; g.relicPool++; g.path = []; g.seen = {}; g.picks = {}; g.shown = {}; g.leave = null; g.boom = null; g.turn = 0; g.caveOuts = [];
      const deck = TREASURE.map((v, i) => ({ id: 't' + i, k: 't', v }));
      HZ.forEach(h => { for (let c = 0; c < 3 - (g.removed[h] || 0); c++) deck.push({ id: 'h' + h + c, k: 'h', hz: h }); });
      for (let r = 0; r < g.relicPool; r++) deck.push({ id: 'r' + g.cave + '-' + r, k: 'r' });
      g.deck = shuffle(deck);
      s.players.forEach(p => { p.carry = 0; p.inCave = !p.gone; });
      g.stage = 'enter'; g.stageAt = now; g.deadline = now + ENTER_MS;
      log(s, '⛏️ Hang ' + g.cave);
      ev(s, { type: 'enter', cave: g.cave });
    }

    // the next card onto the path
    function flip(s, now) {
      const g = s.dv;
      if (!g.deck.length) { endCave(s, now); return; } // cannot happen with these counts; a guard
      const c = g.deck.shift(), n = inside(s).length, card = { id: c.id, k: c.k, v: c.v || 0, hz: c.hz || null, left: 0, share: 0 };
      g.turn++;
      if (c.k === 't') {
        const each = Math.floor(c.v / n); card.share = each; card.left = c.v - each * n;
        inside(s).forEach(p => { p.carry += each; });
      }
      g.path.push(card);
      if (c.k === 'h') {
        g.seen[c.hz] = (g.seen[c.hz] || 0) + 1;
        if (g.seen[c.hz] >= 2) { boom(s, now, card); return; }
      }
      if (c.k === 'r') g.relicPool--;
      g.stage = 'flip'; g.stageAt = now; g.deadline = now + (c.k === 'h' ? HZ1_MS : FLIP_MS);
      ev(s, { type: 'flip', card: Object.assign({}, card), i: g.path.length - 1, n, cave: g.cave });
    }
    function toChoose(s, now) {
      const g = s.dv, o = opts(s);
      g.stage = 'choose'; g.picks = {}; g.stageAt = now; g.deadline = o.chooseSec ? now + o.chooseSec * 1000 : null;
      inside(s).forEach(p => { if (p.gone) g.picks[p.name] = 'go'; }); // a player who left the room walks home
      ev(s, { type: 'choose', turn: g.turn });
      if (allPicked(s)) reveal(s, now);
    }
    const allPicked = s => inside(s).every(p => s.dv.picks[p.name]);
    function reveal(s, now) {
      const g = s.dv;
      g.stage = 'reveal'; g.stageAt = now; g.deadline = now + REVEAL_MS;
      g.shown = Object.assign({}, g.picks);
      const go = Object.keys(g.picks).filter(n => g.picks[n] === 'go');
      ev(s, { type: 'reveal', picks: Object.assign({}, g.picks), go, turn: g.turn });
    }
    // after the reveal: the leavers split the leftovers card by card, a lone leaver takes the cổ vật, all bank
    function afterReveal(s, now) {
      const g = s.dv, go = inside(s).filter(p => g.picks[p.name] === 'go');
      if (!go.length) { flip(s, now); return; }
      const L = go.length, got = {}, cards = [], relics = [];
      go.forEach(p => { got[p.name] = 0; });
      g.path.forEach((c, i) => {
        if (c.k === 't' && c.left >= L) { const each = Math.floor(c.left / L); c.left -= each * L; go.forEach(p => { got[p.name] += each; }); cards.push({ i, each }); }
        if (c.k === 'r' && !c.taken && L === 1) { c.taken = go[0].name; c.rv = relicValue(g.relicsOut); g.relicsOut++; go[0].relics.push(c.rv); relics.push({ i, v: c.rv }); }
      });
      const leavers = go.map(p => {
        const banked = p.carry + got[p.name], rel = L === 1 ? relics.map(x => x.v) : [];
        p.tent += banked; p.inCave = false; p.best = Math.max(p.best, banked + rel.reduce((a, x) => a + x, 0));
        const r = { name: p.name, carry: p.carry, got: got[p.name], banked, relics: rel };
        p.carry = 0; return r;
      });
      g.leave = { leavers, cards, relics, turn: g.turn };
      g.stage = 'leave'; g.stageAt = now; g.deadline = now + LEAVE_MS;
      g.caveOuts = g.caveOuts.concat(leavers.map(l => ({ name: l.name, banked: l.banked, relics: l.relics.slice(), turn: g.turn })));
      log(s, '⛺ ' + leavers.map(l => l.name + ' +' + l.banked).join(', '));
      ev(s, { type: 'leave', leavers: leavers.map(l => Object.assign({}, l)), cards: cards.slice(), relics: relics.slice(), turn: g.turn });
    }
    function afterLeave(s, now) { if (!inside(s).length) endCave(s, now); else flip(s, now); }
    function boom(s, now, card) {
      const g = s.dv, victims = inside(s).map(p => ({ name: p.name, lost: p.carry }));
      inside(s).forEach(p => { p.lost += p.carry; p.booms++; p.carry = 0; p.inCave = false; });
      g.removed[card.hz] = (g.removed[card.hz] || 0) + 1;
      g.boom = { hz: card.hz, i: g.path.length - 1, victims };
      g.stage = 'boom'; g.stageAt = now; g.deadline = now + BOOM_MS;
      log(s, '💥 ' + HZ_NAMES[card.hz] + ' lần hai · ' + victims.map(v => v.name + ' −' + v.lost).join(', '));
      ev(s, { type: 'boom', hz: card.hz, i: g.path.length - 1, victims: victims.map(v => Object.assign({}, v)), card: Object.assign({}, card) });
    }
    function endCave(s, now) {
      const g = s.dv;
      g.caves.push({ cave: g.cave, hz: g.boom ? g.boom.hz : null, outs: g.caveOuts.slice(), lost: g.boom ? g.boom.victims.slice() : [], cards: g.path.length,
        relicsLost: g.path.filter(c => c.k === 'r' && !c.taken).length });
      g.stage = 'camp'; g.stageAt = now; g.deadline = now + CAMP_MS;
      ev(s, { type: 'camp', cave: g.cave, last: g.cave >= CAVES });
    }
    function finish(s, why) {
      const g = s.dv;
      const ranked = s.players.slice().sort((a, b) => score(b) - score(a) || b.relics.length - a.relics.length);
      let place = 0, prev = null;
      ranked.forEach((p, i) => { const k = score(p) + ':' + p.relics.length; if (k !== prev) { place = i + 1; prev = k; } p.place = place; p.chips = score(p); });
      g.stage = 'end'; g.deadline = null; g.why = why || null; g.endAt = Date.now();
      s.phase = 'over'; g.winners = ranked.filter(p => p.place === 1).map(p => p.name); s.winner = g.winners[0] || null;
      log(s, '🏆 ' + g.winners.join(', ') + ' thắng');
      ev(s, { type: 'gameover', winners: g.winners.slice(), why: why || null });
    }

    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.dv, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'Không có ván nào';
      if (!p || p.gone) return 'Bạn không ở trong ván';
      msg = msg || {};
      if (msg.type === 'endgame') {
        if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Chỉ chủ phòng (' + hostOf(s) + ') mới kết thúc được';
        finish(s, 'host'); return null;
      }
      if (msg.type === 'pick') {
        if (g.stage !== 'choose') return 'Chưa tới lúc chọn';
        if (!p.inCave) return 'Bạn đã về trại';
        const c = msg.c === 'go' ? 'go' : 'stay', had = g.picks[name];
        g.picks[name] = c;
        if (!had) ev(s, { type: 'picked', who: name });
        if (allPicked(s)) reveal(s, now);
        return null;
      }
      return 'Not a move';
    }

    /* ---------- clocks + bots ---------- */
    function tick(s, now) {
      const g = s.dv;
      if (s.phase !== 'play' || !g || !g.deadline || now < g.deadline) return false;
      if (g.stage === 'enter') { flip(s, now); return true; }
      if (g.stage === 'flip') { toChoose(s, now); return true; }
      if (g.stage === 'choose') { inside(s).forEach(p => { if (!g.picks[p.name]) g.picks[p.name] = 'stay'; }); reveal(s, now); return true; }
      if (g.stage === 'reveal') { afterReveal(s, now); return true; }
      if (g.stage === 'leave') { afterLeave(s, now); return true; }
      if (g.stage === 'boom') { endCave(s, now); return true; }
      if (g.stage === 'camp') { if (g.cave >= CAVES) finish(s, null); else newCave(s, now); return true; }
      return false;
    }
    const due = s => (s.phase === 'play' && s.dv && s.dv.deadline ? [s.dv.deadline] : []);
    const needed = s => (s.phase !== 'play' || !s.dv || s.dv.stage !== 'choose' ? [] : inside(s).filter(p => !p.gone && !s.dv.picks[p.name]).map(p => p.name));
    // what a careful explorer weighs (all of it public: the deck's make-up follows from the path and the removed cards)
    function odds(s) {
      const g = s.dv, d = g.deck, n = d.length || 1;
      const killers = d.filter(c => c.k === 'h' && g.seen[c.hz] >= 1).length;
      const tsum = d.filter(c => c.k === 't').reduce((a, c) => a + c.v, 0), relics = d.filter(c => c.k === 'r').length;
      return { die: killers / n, tAvg: tsum / n, relic: relics / n, left: g.path.reduce((a, c) => a + (c.k === 't' ? c.left : 0), 0), relicOnPath: g.path.filter(c => c.k === 'r' && !c.taken).length };
    }
    function botMove(s, name) {
      const g = s.dv, p = byName(s, name);
      if (!g || !p || s.phase !== 'play' || g.stage !== 'choose' || !p.inCave || g.picks[name]) return null;
      const o = odds(s), n = inside(s).length;
      const brave = 0.9 + (hashN(name + ':' + g.salt) % 8) / 10;   // 0.9 … 1.6: each bot its own nerve, new every game
      if (o.die === 0) return { type: 'pick', c: 'stay' };
      if (p.carry === 0 && o.left < 2 && !o.relicOnPath) return { type: 'pick', c: 'stay' };
      // staying one more card: my share of the next treasure (and a little for a relic), weighed by my nerve
      const gain = (1 - o.die) * (o.tAvg / n + o.relic * 3) * brave;
      // what I would drop, plus what walking out now adds (my cut of the leftovers, the relic if I may go alone)
      const atRisk = p.carry + o.left / Math.max(1, Math.ceil(n / 2)) + (n <= 3 ? o.relicOnPath * 5 : 0);
      const risk = o.die * atRisk;
      const noise = (Math.random() - 0.5) * 1.6;
      return { type: 'pick', c: risk + noise > gain ? 'go' : 'stay' };
    }
    // a player who leaves the room walks home at the next choice (their tent keeps what it has)
    function kick(s, name) {
      const g = s.dv, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g || p.gone) return 'Cannot remove';
      p.gone = true; log(s, '🚪 ' + name + ' rời ván');
      if (!live(s).length) { finish(s, 'empty'); return null; }
      if (g.stage === 'choose' && p.inCave) { g.picks[name] = 'go'; if (allPicked(s)) reveal(s, Date.now()); }
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.dv || { path: [], seen: {}, removed: {}, picks: {}, shown: {}, caves: [], winners: [] }, me = name ? byName(s, name) : null, o = opts(s), st = g.stage, over = s.phase === 'over';
      const showPicks = st === 'reveal' || st === 'leave', picks = showPicks ? g.shown || {} : {};
      const left = {}; HZ.forEach(h => { left[h] = 3 - (g.removed[h] || 0); });
      const lastK = g.path.length ? g.path[g.path.length - 1].k : null;
      return {
        gameId: 'daovang', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, seat: i, inCave: !!p.inCave, carry: p.carry, gone: !!p.gone, alive: !p.gone, place: p.place,
          picked: st === 'choose' ? !!g.picks[p.name] : st === 'reveal' ? p.name in picks : false,
          pick: showPicks ? picks[p.name] || null : null,
          relics: p.relics.length, relicVals: p.relics.slice(),
          tent: over || (me && me.name === p.name) ? p.tent : null, score: over ? score(p) : null, chips: over ? score(p) : 0,
          lost: over ? p.lost : null, best: over ? p.best : null, booms: over ? p.booms : null })),
        stage: st || null, cave: g.cave || 0, caves: CAVES, turn: g.turn || 0,
        path: g.path.map(c => ({ id: c.id, k: c.k, v: c.v, hz: c.hz, left: c.left, share: c.share, taken: c.taken || null, rv: c.rv || null })),
        deckN: (g.deck || []).length, seen: Object.assign({}, g.seen), hzLeft: left, hz: HZ, hzNames: HZ_NAMES, relicsOut: g.relicsOut || 0, nextRelic: relicValue(g.relicsOut || 0),
        myPick: me && st === 'choose' ? g.picks[me.name] || null : me && showPicks ? picks[me.name] || null : null,
        inCave: me ? !!me.inCave : false, myTent: me ? me.tent : null, myCarry: me ? me.carry : 0, myRelics: me ? me.relics.slice() : [],
        nInside: s.players.filter(p => p.inCave).length,
        leave: st === 'leave' && g.leave ? JSON.parse(JSON.stringify(g.leave)) : null,
        boom: (st === 'boom' || st === 'camp') && g.boom ? JSON.parse(JSON.stringify(g.boom)) : null,
        caveLog: (g.caves || []).map(c => JSON.parse(JSON.stringify(c))),
        ms: g.deadline ? Math.max(0, g.deadline - now) : null,
        msTotal: st === 'enter' ? ENTER_MS : st === 'flip' ? (lastK === 'h' ? HZ1_MS : FLIP_MS) : st === 'choose' ? o.chooseSec * 1000 : st === 'reveal' ? REVEAL_MS : st === 'leave' ? LEAVE_MS : st === 'boom' ? BOOM_MS : st === 'camp' ? CAMP_MS : 0,
        beatMs: st && st !== 'choose' && st !== 'end' && g.deadline ? Math.max(0, g.deadline - now) : null,
        stageAgo: g.stageAt ? now - g.stageAt : 0, endAgo: g.endAt ? now - g.endAt : 0,
        winners: (g.winners || []).slice(), why: g.why || null,
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, CAVES, TREASURE, HZ, HZ_NAMES, ENTER_MS, FLIP_MS, HZ1_MS, DONE_MS, DRUM_MS, REVEAL_MS, LEAVE_MS, BOOM_MS, CAMP_MS, relicValue, score,
      start, again, act, tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.DaoVang = make(root.Engine);
})(this);
