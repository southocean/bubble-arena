/* Nhà Ma: the haunted-house exploration game (genre: Betrayal at House on the Hill), a lean party version. Pure state
   machine on the room (s.nh). 3–6 players, each a hero (doctor, grandma, kid, monk, photographer, student) with two
   stats on an 8-slot track: Sức (body: duels with the ghost) and Tâm (mind: events and the prayer).
   The house is a fixed 10-cell plan (4×3 minus the two top corners); only the Sảnh (hall) is open at the start. The
   other nine rooms are shuffled face down and land where somebody first steps.
     explore   seat order. On your turn: tap a lit room within reach (2 rooms; the kid 3; the key +1). Stepping into the
               dark places a new room and draws its card (an item, an omen or an event), and ends your turn.
               An omen rolls the haunt dice (6 dice, each 0/1/2): at most 2 + 2 × omens found is the haunt; the third
               omen always is. Before the haunt nothing can hurt you below 1.
     haunt     whoever found the omen that woke it is possessed: their hero vanishes and they play the ghost, alone
               against everyone else. Race: the heroes light nhang (incense) at the Bàn thờ (altar) by praying (roll
               Tâm; 4+ lights one, 8+ two); the ghost catches hồn (souls): it flies up to 2 rooms and, landing on heroes
               (or staying with them: Vồ), duels each of them (ghost dice vs Sức; the loser of a hero duel loses the
               gap in Sức, at most 3; a beaten ghost is stunned and skips its next turn). A hero at 0 Sức is caught: a
               soul for the ghost, and the hero wakes in the Sảnh with half their Sức. A hero can also duel the ghost
               in its room (Đánh) to stun it.
               Heroes win at NEED_I nhang (or at dawn, DAWN rounds into the haunt); the ghost wins at NEED_S hồn.
   Every moment (a room, a card, the haunt dice, the haunt, a duel, a prayer) is an engine beat: needed() is empty, moves
   are refused, due() holds its end, and the view carries the moment with how long ago it began (NAM-NGU §5b).
   The turn clock (lobby option, 30 s by default): at zero the turn plays itself (botMove).
   Browser: window.NhaMa = make(window.Engine). Node / server: require(...)(E). */
(function (root) {
  'use strict';

  function make(E) {
    const DEFAULTS = { turnSec: 30 };
    const OPTS_OK = { turnSec: [30, 60, 0] };
    // the plan: [col, row]; the Sảnh is cell 7
    const CELLS = [[1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [3, 1], [0, 2], [1, 2], [2, 2], [3, 2]];
    const HALL = 7;
    const ADJ = CELLS.map(([c, r]) => CELLS.map(([c2, r2], j) => (Math.abs(c - c2) + Math.abs(r - r2) === 1 ? j : -1)).filter(j => j >= 0));
    const ROOMS = {
      hall: { name: 'Sảnh', card: null }, altar: { name: 'Bàn thờ', card: 'omen' }, bedroom: { name: 'Phòng ngủ', card: 'omen' },
      bathroom: { name: 'Phòng tắm', card: 'omen' }, kitchen: { name: 'Bếp', card: 'item' }, library: { name: 'Thư phòng', card: 'item' },
      attic: { name: 'Gác xép', card: 'item' }, garden: { name: 'Sân vườn', card: 'event' }, well: { name: 'Giếng', card: 'event' },
      stairs: { name: 'Cầu thang', card: 'event' }
    };
    const HEROES = {
      doctor: { name: 'Bác sĩ', str: 4, tam: 4 },       // at the start of his turn: +1 Sức to everyone in his room (up to their start)
      grandma: { name: 'Bà nội', str: 2, tam: 6 },      // +1 die when praying
      kid: { name: 'Nhóc', str: 4, tam: 3 },            // moves 3 rooms
      monk: { name: 'Sư thầy', str: 3, tam: 6 },        // duels with Tâm (losses still come off Sức)
      photographer: { name: 'Thợ ảnh', str: 3, tam: 4 }, // +1 die in a duel (the flash)
      student: { name: 'Học sinh', str: 4, tam: 4 }     // loses at most 1 Sức per duel
    };
    const HERO_IDS = Object.keys(HEROES);
    // kept cards: items (from item rooms) and omens (from omen rooms)
    const CARDS = {
      flashlight: { kind: 'item', name: 'Đèn pin' },  // +1 die in a duel
      talisman: { kind: 'item', name: 'Lá bùa' },     // +1 die when praying
      key: { kind: 'item', name: 'Chìa khoá' },       // +1 room of reach
      bell: { kind: 'omen', name: 'Chuông đồng' },    // +1 die when praying
      doll: { kind: 'omen', name: 'Búp bê' },         // once: when you would be caught, the doll is caught instead (Sức stays 1)
      mirror: { kind: 'omen', name: 'Gương vỡ' }      // once: the ghost's duel against you is turned back (you win, it is stunned)
    };
    // events: a test (roll the stat's dice, need N) or a gift; the whole group for the wind
    const EVENTS = [
      { id: 'steps', name: 'Tiếng bước chân', stat: 'tam', need: 3, ok: 1, bad: -1 },
      { id: 'hand', name: 'Bàn tay lạnh', stat: 'tam', need: 4, ok: 0, bad: -1 },
      { id: 'door', name: 'Cửa đóng sập', stat: 'str', need: 3, ok: 1, bad: -1 },
      { id: 'floor', name: 'Sàn mục', stat: 'str', need: 4, ok: 0, bad: -1 },
      { id: 'cry', name: 'Tiếng khóc', stat: 'tam', need: 4, ok: 1, bad: -1 },
      { id: 'candle', name: 'Nến tự thắp', gift: 'tam' },
      { id: 'che', name: 'Chén chè cúng', gift: 'str' },
      { id: 'wind', name: 'Gió lạnh', all: 'tam' }
    ];
    const MAXV = 8;
    const GHOST_DICE = 4, GHOST_MOVE = 2, MOVE = 2;
    const PRAY_NEED = 4, PRAY_BIG = 8;
    const ROOM_MS = 3200, ROLL_MS = 3200, HAUNT_MS = 6000, DUEL_MS = 3000, ATTACK_MS = 2100, ATTACK_PER = 1400, PRAY_MS = 3000, STUN_MS = 1800, DAWN_MS = 3000;
    const DAWN = 10;      // rounds into the haunt: the rooster crows and the ghost must go (the heroes win)
    const LOSS_CAP = 2;   // a lost duel costs at most 2 Sức
    // heroes → [nhang to win, hồn to win] (tuned by test/nhama-sim.js to about even with bots at every table)
    const NEED = { 1: [2, 2], 2: [5, 4], 3: [6, 6], 4: [6, 7], 5: [6, 8] };
    const needI = h => NEED[Math.max(1, Math.min(5, h))][0];
    const needS = h => NEED[Math.max(1, Math.min(5, h))][1];
    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const roll = n => Array.from({ length: Math.max(0, n) }, () => rnd(3)); // a die is 0, 1 or 2 (faces 0 0 1 1 2 2)
    const sum = a => a.reduce((x, y) => x + y, 0);
    const byName = (s, n) => s.players.find(p => p.name === n);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.nhOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const heroOf = (g, n) => g.heroes[n];
    const heroNames = g => g.order.filter(n => n !== g.traitor && g.heroes[n]);
    const has = (h, c) => h.items.indexOf(c) >= 0;
    const story = (g, e) => { g.story.push(e); if (g.story.length > 80) g.story.shift(); };
    const stat = (g, n) => (g.stats[n] = g.stats[n] || { rooms: 0, prays: 0, lit: 0, duels: 0, won: 0, caught: 0, hits: 0 });

    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const ns = E.seatOrder(s);
      if (ns.length < 3) return 'Cần ít nhất 3 người';
      if (ns.length > 6) return 'Nhà Ma dành cho 3–6 người';
      const o = opts(s), heroes = shuffle(HERO_IDS.slice());
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = ns.map(nm => ({ name: nm, chips: 0, alive: true, place: null, hand: [] }));
      const g = s.nh = { n: ns.length, order: ns.slice(), turnMs: (+o.turnSec || 0) * 1000, heroes: {}, tiles: CELLS.map(() => null),
        deck: shuffle(Object.keys(ROOMS).filter(k => k !== 'hall')), items: shuffle(['flashlight', 'talisman', 'key']), omenDeck: shuffle(['bell', 'doll', 'mirror']),
        events: shuffle(EVENTS.map(e => e.id)), omens: [], haunt: false, traitor: null, ghost: null, incense: 0, souls: 0, needI: 0, needS: 0,
        turn: 0, round: 1, hauntRound: 0, stage: 'turn', moved: false, mo: null, moN: 0, queue: [], after: null, stageAt: null, deadline: null,
        story: [], stats: {}, finder: {}, win: null, why: null, winners: [] };
      g.tiles[HALL] = 'hall';
      ns.forEach((nm, i) => { const id = heroes[i], H = HEROES[id]; g.heroes[nm] = { id, pos: HALL, str: H.str, tam: H.tam, maxStr: H.str, items: [], used: [] }; stat(g, nm); });
      log(s, '🏚️ Nhà Ma · ' + ns.length + ' người');
      ev(s, { type: 'begin' });
      startTurn(s, Date.now(), true);
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.nh = null; return E.again(s); }

    /* ---------- reach ---------- */
    const reachOf = (g, n) => { const h = heroOf(g, n); return MOVE + (h.id === 'kid' ? 1 : 0) + (has(h, 'key') ? 1 : 0); };
    // the rooms a hero can step to (open rooms within reach), and the dark cells they can open (next to an open room
    // they can reach with a step to spare); the ghost flies over open rooms only
    function targets(g, from, reach, ghost) {
      const dist = { [from]: 0 }, q = [from];
      while (q.length) {
        const c = q.shift(); if (dist[c] >= reach) continue;
        ADJ[c].forEach(j => { if (dist[j] != null) return; if (!g.tiles[j]) { if (!ghost) dist[j] = dist[c] + 1; return; } dist[j] = dist[c] + 1; q.push(j); });
      }
      return Object.keys(dist).map(Number).filter(c => c !== from).sort((a, b) => a - b).map(c => ({ c, d: dist[c], dark: !g.tiles[c] }));
    }
    const curName = g => g.order[g.turn];
    const isGhostTurn = g => g.haunt && curName(g) === g.traitor;
    const heroesIn = (g, c) => heroNames(g).filter(n => g.heroes[n].pos === c);
    const altarCell = g => g.tiles.indexOf('altar');
    function can(s, n) {
      const g = s.nh, out = { go: [], stay: false, pray: false, fight: false, pounce: false };
      if (!g || s.phase !== 'play' || curName(g) !== n || (g.stage !== 'turn' && g.stage !== 'act')) return out;
      out.stay = true;
      if (isGhostTurn(g)) {
        out.go = targets(g, g.ghost.pos, GHOST_MOVE, true);
        out.pounce = heroesIn(g, g.ghost.pos).length > 0;
        return out;
      }
      const h = heroOf(g, n);
      if (g.stage === 'turn') out.go = targets(g, h.pos, reachOf(g, n), false);
      if (g.haunt) { out.fight = g.ghost.pos === h.pos; out.pray = h.pos === altarCell(g) && !(out.fight && !g.ghost.stun); } // no prayer under the ghost's eyes (unless it is stunned)
      return out;
    }

    /* ---------- turns ---------- */
    function startTurn(s, now, first) {
      const g = s.nh;
      if (!first) {
        if (!g.haunt) { g.turn = (g.turn + 1) % g.order.length; if (g.turn === 0) g.round++; }
        else if (curName(g) !== g.traitor) { g.lastHero = curName(g); g.turn = g.order.indexOf(g.traitor); } // the ghost moves after every hero
        else { // then the next hero in seat order
          const L = g.order.length, from = Math.max(0, g.order.indexOf(g.lastHero));
          let i = from; do { i = (i + 1) % L; } while (g.order[i] === g.traitor && i !== from);
          if (i <= from) g.round++;
          const t = g.order.indexOf(g.traitor), rel = x => (x - t + L) % L; // a haunt round is whole: it starts after the ghost's seat
          if (from !== t && rel(i) <= rel(from)) g.hauntRound++;
          g.turn = i;
        }
      }
      g.moved = false; g.mo = null;
      // dawn: the rooster crows, the ghost must go
      if (g.haunt && g.hauntRound >= DAWN) { beat(s, now, [{ type: 'dawn', ms: DAWN_MS }], 'dawn'); return; }
      const n = curName(g);
      if (isGhostTurn(g) && g.ghost.stun > 0) { beat(s, now, [{ type: 'stun', ms: STUN_MS }], 'next'); return; }
      g.stage = 'turn'; g.stageAt = now; g.deadline = g.turnMs ? now + g.turnMs : null;
      ev(s, { type: 'turn', who: n, ghost: isGhostTurn(g) });
      // the doctor: +1 Sức to everyone in his room (up to their start)
      const h = heroOf(g, n);
      if (h && h.id === 'doctor' && n !== g.traitor) {
        const healed = g.order.filter(m => m !== g.traitor && g.heroes[m] && g.heroes[m].pos === h.pos && g.heroes[m].str < g.heroes[m].maxStr);
        healed.forEach(m => { g.heroes[m].str++; });
        if (healed.length) ev(s, { type: 'heal', who: n, list: healed.slice() });
      }
    }
    function endTurn(s, now) { startTurn(s, now, false); }

    /* ---------- moments ---------- */
    function beat(s, now, list, after) { const g = s.nh; g.queue = list; g.after = after; nextMo(s, now); }
    function nextMo(s, now) {
      const g = s.nh;
      if (!g.queue.length) { g.mo = null; afterBeat(s, now); return; }
      const mo = g.queue.shift();
      // a moment about someone who has left the room is skipped, but the ghost still comes: it takes the one whose turn it is
      if (mo.type === 'haunt' && !g.heroes[mo.who]) mo.who = curName(g);
      if (mo.duels) mo.duels = mo.duels.filter(d => g.heroes[d.who]);
      if ((mo.who && !g.heroes[mo.who]) || (mo.duels && !mo.duels.length)) { nextMo(s, now); return; }
      mo.id = ++g.moN; g.mo = mo; g.stage = 'beat'; g.stageAt = now; g.deadline = now + mo.ms;
      // what the table looked like before the moment: screens show it until the dice land
      if (mo.type === 'room' || mo.type === 'pray' || mo.type === 'attack' || mo.type === 'duel') {
        const hs = {}; heroNames(g).forEach(n => { const h = g.heroes[n]; hs[n] = { str: h.str, tam: h.tam, pos: h.pos, items: h.items.slice() }; });
        mo.before = { incense: g.incense || 0, souls: g.souls || 0, omens: g.omens.slice(), ghost: g.ghost ? { pos: g.ghost.pos, stun: g.ghost.stun } : null, heroes: hs };
      }
      apply(s, mo, now);
    }
    function afterBeat(s, now) {
      const g = s.nh, a = g.after; g.after = null;
      if (g.haunt && g.incense >= g.needI) { finish(s, 'heroes', 'incense', now); return; }
      if (g.haunt && g.souls >= g.needS) { finish(s, 'ghost', 'souls', now); return; }
      if (a === 'dawn') { finish(s, 'heroes', 'dawn', now); return; }
      endTurn(s, now);
    }
    const clampV = v => Math.max(0, Math.min(MAXV, v));
    // put a stat change on a hero (outside a duel never below 1); returns the real change
    function bump(g, n, k, d) {
      const h = g.heroes[n], was = h[k];
      h[k] = Math.max(Math.min(was, 1), clampV(h[k] + d));
      return h[k] - was;
    }
    function apply(s, mo, now) {
      const g = s.nh;
      if (mo.type === 'room') {
        g.tiles[mo.c] = mo.room; g.heroes[mo.who].pos = mo.c; stat(g, mo.who).rooms++; g.finder[mo.c] = mo.who;
        if (mo.card === 'item' || mo.card === 'omen') { g.heroes[mo.who].items.push(mo.got); if (mo.card === 'omen') g.omens.push(mo.got); }
        if (mo.card === 'event') {
          const e = EVENTS.find(x => x.id === mo.got);
          if (e.all) { mo.deltas = {}; heroNames(g).forEach(n => { mo.deltas[n] = bump(g, n, e.all, -1); }); }
          else if (e.gift) mo.delta = bump(g, mo.who, e.gift, 1);
          else mo.delta = bump(g, mo.who, e.stat, mo.ok ? e.ok : e.bad);
        }
        story(g, { k: 'room', who: mo.who, room: mo.room, card: mo.card, got: mo.got, ok: mo.ok, haunt: g.haunt });
        log(s, '🚪 ' + mo.who + ' mở ' + ROOMS[mo.room].name);
        ev(s, { type: 'room', who: mo.who, c: mo.c, room: mo.room, card: mo.card, got: mo.got, ok: mo.ok, delta: mo.delta, deltas: mo.deltas, mo: mo.id });
      } else if (mo.type === 'roll') {
        log(s, '🎲 Xúc xắc ma ám: ' + sum(mo.dice) + (mo.hit ? ' · MA ÁM!' : ''));
        ev(s, { type: 'roll', who: mo.who, total: sum(mo.dice), max: mo.max, hit: mo.hit, mo: mo.id });
      } else if (mo.type === 'haunt') {
        const t = mo.who, h = g.heroes[t], H = heroNames(g).length - 1;
        g.haunt = true; g.traitor = t; g.lastHero = t; g.hauntRound = 0; g.ghost = { pos: h.pos, stun: 0 }; mo.lost = h.items.slice(); h.items = [];
        g.needI = needI(H); g.needS = needS(H);
        story(g, { k: 'haunt', who: t, room: g.tiles[h.pos] });
        log(s, '👻 Ma ám! ' + t + ' bị nhập');
        ev(s, { type: 'haunt', who: t, c: h.pos, mo: mo.id });
      } else if (mo.type === 'attack' || mo.type === 'duel') {
        mo.duels.forEach(d => { resolveDuel(s, d); stat(g, d.who).duels++; if (d.heroWin) stat(g, d.who).won++; });
        ev(s, { type: mo.type, who: mo.type === 'duel' ? mo.duels[0].who : g.traitor, c: g.ghost.pos, duels: mo.duels.map(d => ({ who: d.who, caught: !!d.caught, heroWin: !!d.heroWin, tie: !!d.tie, loss: d.loss || 0, mirror: !!d.mirror, doll: !!d.doll })), mo: mo.id });
      } else if (mo.type === 'pray') {
        const st = stat(g, mo.who); st.prays++;
        const t = sum(mo.dice), lit = t >= PRAY_BIG ? 2 : t >= PRAY_NEED ? 1 : 0;
        mo.total = t; mo.lit = Math.min(lit, Math.max(0, g.needI - g.incense)); mo.big = lit === 2; g.incense += mo.lit; st.lit += mo.lit;
        if (mo.lit) story(g, { k: 'pray', who: mo.who, lit: mo.lit, total: t, incense: g.incense });
        log(s, '🙏 ' + mo.who + ' cúng: ' + t + (mo.lit ? ' · +' + mo.lit + ' nhang' : ''));
        ev(s, { type: 'pray', who: mo.who, total: t, lit: mo.lit, incense: g.incense, mo: mo.id });
      } else if (mo.type === 'stun') {
        g.ghost.stun = Math.max(0, g.ghost.stun - 1);
        ev(s, { type: 'stun', mo: mo.id });
      } else if (mo.type === 'dawn') {
        story(g, { k: 'dawn' });
        ev(s, { type: 'dawn', mo: mo.id });
      }
    }
    // a duel between the ghost and one hero (the dice were rolled when the moment was made)
    function resolveDuel(s, d) {
      const g = s.nh, h = g.heroes[d.who];
      if (d.mirror) { h.used.push('mirror'); h.items = h.items.filter(x => x !== 'mirror'); d.heroWin = true; }
      else d.heroWin = d.hero > d.ghost;
      d.tie = !d.mirror && d.hero === d.ghost;
      if (d.heroWin) { g.ghost.stun = 1; story(g, { k: 'stun', who: d.who, mirror: !!d.mirror }); return; }
      if (d.tie) return;
      let loss = Math.min(LOSS_CAP, d.ghost - d.hero); if (h.id === 'student') loss = Math.min(1, loss);
      d.loss = loss; h.str = Math.max(0, h.str - loss); stat(g, d.who).hits++;
      if (h.str <= 0) {
        if (has(h, 'doll')) { h.str = 1; h.items = h.items.filter(x => x !== 'doll'); h.used.push('doll'); d.doll = true; story(g, { k: 'doll', who: d.who }); return; }
        d.caught = true; g.souls = Math.min(g.needS, g.souls + 1); stat(g, d.who).caught++;
        h.pos = HALL; h.str = Math.max(1, Math.ceil(h.maxStr / 2));
        story(g, { k: 'caught', who: d.who, souls: g.souls });
        log(s, '💀 ' + d.who + ' bị ma bắt');
      }
    }
    // dice for a duel: the hero rolls Sức (the monk Tâm) + the flashlight + the flash; the ghost rolls its dice
    const fightDice = h => (h.id === 'monk' ? h.tam : h.str) + (has(h, 'flashlight') ? 1 : 0) + (h.id === 'photographer' ? 1 : 0);
    function duelDice(g, n, byGhost) {
      const h = g.heroes[n], mirror = byGhost && has(h, 'mirror');
      const hero = roll(Math.min(MAXV, fightDice(h))), ghost = roll(GHOST_DICE);
      return { who: n, heroDice: hero, ghostDice: ghost, hero: sum(hero), ghost: sum(ghost), mirror };
    }
    const prayN = h => Math.min(MAXV + 2, h.tam + (has(h, 'talisman') ? 1 : 0) + (has(h, 'bell') ? 1 : 0) + (h.id === 'grandma' ? 1 : 0));

    /* ---------- moves ---------- */
    function goHero(s, n, c, now) {
      const g = s.nh, h = g.heroes[n];
      if (g.tiles[c]) { // an open room: walk there; at the haunt an action may follow
        h.pos = c; g.moved = true;
        ev(s, { type: 'walk', who: n, c });
        if (g.haunt && (h.pos === altarCell(g) || g.ghost.pos === h.pos)) { g.stage = 'act'; g.stageAt = now; if (g.deadline && g.deadline < now + 8000) g.deadline = now + 8000; return; }
        endTurn(s, now); return;
      }
      // the dark: a new room and its card, then (an omen before the haunt) the haunt dice, then maybe the haunt
      const room = g.deck.shift(), card = ROOMS[room].card, list = [];
      const mo = { type: 'room', ms: ROOM_MS, who: n, c, room, card };
      if (card === 'item') mo.got = g.items.shift();
      else if (card === 'omen') mo.got = g.omenDeck.shift();
      else if (card === 'event') {
        mo.got = g.events.shift(); const e = EVENTS.find(x => x.id === mo.got);
        if (e.stat) { mo.dice = roll(Math.min(MAXV, h[e.stat])); mo.ok = sum(mo.dice) >= e.need; mo.need = e.need; }
      }
      list.push(mo);
      if (card === 'omen' && !g.haunt) {
        const found = g.omens.length + 1, max = found >= 3 ? null : 2 + 2 * found, dice = roll(6), hit = max == null || sum(dice) <= max;
        list.push({ type: 'roll', ms: ROLL_MS, who: n, dice, max, hit, found });
        if (hit) list.push({ type: 'haunt', ms: HAUNT_MS, who: n });
      }
      beat(s, now, list, 'next');
    }
    function attack(s, now) {
      const g = s.nh, hs = heroesIn(g, g.ghost.pos);
      const duels = hs.map(n => duelDice(g, n, true));
      beat(s, now, [{ type: 'attack', ms: ATTACK_MS + ATTACK_PER * duels.length, duels }], 'next');
    }

    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.nh, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'Không có ván nào';
      if (!p) return 'Bạn không ở trong ván';
      msg = msg || {};
      if (msg.type === 'endgame') {
        if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Chỉ chủ phòng (' + hostOf(s) + ') mới kết thúc được';
        finish(s, null, 'host', now); return null;
      }
      if (g.stage === 'beat') return 'Chờ chút';
      if (curName(g) !== name) return 'Chưa tới lượt bạn';
      const k = can(s, name);
      if (msg.type === 'go') {
        const c = +msg.to, t = k.go.find(x => x.c === c);
        if (!t) return g.stage === 'act' ? 'Bạn đã đi rồi' : 'Không tới được phòng đó';
        if (isGhostTurn(g)) {
          g.ghost.pos = c; ev(s, { type: 'fly', who: name, c });
          if (heroesIn(g, c).length) attack(s, now); else endTurn(s, now);
        } else goHero(s, name, c, now);
        return null;
      }
      if (msg.type === 'stay') { ev(s, { type: 'stay', who: name, ghost: isGhostTurn(g) }); endTurn(s, now); return null; }
      if (msg.type === 'pray') {
        if (!k.pray) return k.fight ? 'Ma đang canh Bàn thờ' : 'Phải đứng ở Bàn thờ';
        beat(s, now, [{ type: 'pray', ms: PRAY_MS, who: name, dice: roll(prayN(heroOf(g, name))) }], 'next'); return null;
      }
      if (msg.type === 'fight') {
        if (!k.fight) return 'Ma không ở đây';
        beat(s, now, [{ type: 'duel', ms: DUEL_MS, duels: [duelDice(g, name, false)] }], 'next'); return null;
      }
      if (msg.type === 'pounce') {
        if (!k.pounce) return 'Không có ai ở đây';
        ev(s, { type: 'fly', who: name, c: g.ghost.pos, stay: true });
        attack(s, now); return null;
      }
      return 'Not a move';
    }

    function finish(s, win, why, now) {
      const g = s.nh;
      g.stage = 'end'; g.deadline = null; g.mo = null; g.queue = []; g.win = win; g.why = why || null;
      s.phase = 'over';
      g.winners = win === 'heroes' ? heroNames(g) : win === 'ghost' ? [g.traitor] : [];
      s.players.forEach(p => { p.place = g.winners.indexOf(p.name) >= 0 ? 1 : 2; });
      s.winner = g.winners[0] || null;
      log(s, win === 'heroes' ? (why === 'dawn' ? '🐓 Gà gáy, ma tan' : '🕯️ Trấn yểm thành công') : win === 'ghost' ? '👻 Ma thắng' : '🛑 Ván dừng');
      ev(s, { type: 'gameover', win, why, winners: g.winners.slice() });
    }

    /* ---------- clocks + bots ---------- */
    function tick(s, now) {
      const g = s.nh; if (s.phase !== 'play' || !g) return false;
      let changed = false;
      for (let guard = 0; guard < 30 && s.phase === 'play' && g.deadline && now >= g.deadline; guard++) {
        const t = g.deadline;
        if (g.stage === 'beat') nextMo(s, t);
        else { // the turn clock ran out: the turn plays itself
          const n = curName(g), m = botMove(s, n);
          if (!m || act(s, n, m, t)) { ev(s, { type: 'stay', who: n, auto: true }); endTurn(s, t); }
        }
        changed = true;
      }
      return changed;
    }
    const due = s => { const g = s.nh; return g && s.phase === 'play' && g.deadline ? [g.deadline] : []; };
    function needed(s) {
      const g = s.nh; if (!g || s.phase !== 'play' || (g.stage !== 'turn' && g.stage !== 'act')) return [];
      return [curName(g)];
    }
    // open-room distances from a cell
    function distFrom(g, from) {
      const d = { [from]: 0 }, q = [from];
      while (q.length) { const c = q.shift(); ADJ[c].forEach(j => { if (d[j] != null || !g.tiles[j]) return; d[j] = d[c] + 1; q.push(j); }); }
      return d;
    }
    function botMove(s, name) {
      const g = s.nh; if (!g || s.phase !== 'play' || curName(g) !== name || (g.stage !== 'turn' && g.stage !== 'act')) return null;
      const k = can(s, name);
      if (isGhostTurn(g)) {
        // the ghost: land where the most (and weakest) heroes are, the altar first; otherwise close in on them
        const score = c => { const hs = heroesIn(g, c); if (!hs.length) return 0; return hs.length * 10 + hs.reduce((a, n) => a + Math.max(0, 6 - g.heroes[n].str), 0) + (c === altarCell(g) ? 4 : 0); };
        let best = null, bs = 0;
        k.go.concat([{ c: g.ghost.pos, here: true }]).forEach(t => { const sc = score(t.c) - (t.here ? 0.5 : 0); if (sc > bs) { bs = sc; best = t; } });
        if (best) return best.here ? { type: 'pounce' } : { type: 'go', to: best.c };
        const hs = heroNames(g), aim = hs.map(n => g.heroes[n].pos).concat(altarCell(g) >= 0 ? [altarCell(g)] : []);
        let pick = null, pd = 99;
        k.go.forEach(t => { const d = distFrom(g, t.c); aim.forEach(a => { if (d[a] != null && d[a] < pd) { pd = d[a]; pick = t; } }); });
        return pick ? { type: 'go', to: pick.c } : { type: 'stay' };
      }
      const h = heroOf(g, name), alt = altarCell(g);
      if (!g.haunt) {
        if (g.stage === 'act') return { type: 'stay' };
        // explore: open a dark cell in reach; otherwise walk toward the nearest one
        const dark = k.go.filter(t => t.dark);
        if (dark.length) return { type: 'go', to: dark[rnd(dark.length)].c };
        const toDark = c => { const dd = distFrom(g, c); let m = 99; g.tiles.forEach((t, i) => { if (t) return; ADJ[i].forEach(j => { if (dd[j] != null) m = Math.min(m, dd[j] + 1); }); }); return m; };
        let pick = null, pd = 99; k.go.forEach(t => { const x = toDark(t.c); if (x < pd) { pd = x; pick = t; } });
        return pick ? { type: 'go', to: pick.c } : { type: 'stay' };
      }
      // the haunt: pray at the altar; duel the ghost when strong; otherwise head for the altar (or find it)
      const fk = fightDice(h);
      if (k.pray) return k.fight && fk >= GHOST_DICE + 2 && Math.random() < 0.5 ? { type: 'fight' } : { type: 'pray' };
      if (k.fight && fk >= GHOST_DICE + 1) return { type: 'fight' };
      if (g.stage === 'act') return { type: 'stay' };
      if (alt >= 0) {
        if (k.go.find(x => x.c === alt)) return { type: 'go', to: alt };
        const da = distFrom(g, alt); let pick = null, pd = 99;
        k.go.forEach(x => { if (!x.dark && da[x.c] != null && da[x.c] < pd) { pd = da[x.c]; pick = x; } });
        if (pick) return { type: 'go', to: pick.c };
      }
      const dark = k.go.filter(t => t.dark);
      if (dark.length) return { type: 'go', to: dark[rnd(dark.length)].c };
      const safe = k.go.filter(t => !t.dark && t.c !== g.ghost.pos);
      return safe.length ? { type: 'go', to: safe[rnd(safe.length)].c } : { type: 'stay' };
    }
    function kick(s, name) {
      const g = s.nh, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g) return 'Cannot remove';
      const now = Date.now(), wasTurn = curName(g) === name, idx = g.order.indexOf(name);
      s.players = s.players.filter(q => q !== p);
      log(s, '🚪 ' + name + ' rời ván');
      if (name === g.traitor) { finish(s, 'heroes', 'left', now); return null; }
      delete g.heroes[name]; g.order.splice(idx, 1);
      if (heroNames(g).length < (g.haunt ? 1 : 2)) { finish(s, null, 'empty', now); return null; }
      if (g.haunt) { const H = heroNames(g).length; g.needI = Math.max(g.incense + 1, needI(H)); g.needS = Math.max(g.souls + 1, needS(H)); }
      if (idx < g.turn) g.turn--;
      if (g.turn >= g.order.length) g.turn = 0;
      if (wasTurn && g.stage !== 'beat') { g.turn = (g.turn - 1 + g.order.length) % g.order.length; endTurn(s, now); }
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.nh || { heroes: {}, tiles: CELLS.map(() => null), order: [], omens: [], story: [], stats: {}, finder: {} };
      const me = name ? byName(s, name) : null, o = opts(s), over = s.phase === 'over', cur = g.order.length ? curName(g) : null;
      const mine = me && cur === me.name && !over ? can(s, me.name) : null;
      const mo = g.mo ? JSON.parse(JSON.stringify(g.mo)) : null;
      return {
        gameId: 'nhama', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => { const h = g.heroes[p.name] || {}; return { name: p.name, alive: true, chips: 0, seat: i, place: p.place,
          hero: h.id || null, str: h.str || 0, tam: h.tam || 0, maxStr: h.maxStr || 0, items: (h.items || []).slice(), used: (h.used || []).slice(), pos: h.pos != null ? h.pos : null,
          traitor: g.traitor === p.name, stats: Object.assign({}, g.stats[p.name] || {}) }; }),
        cells: CELLS, hall: HALL, tiles: g.tiles.slice(), stage: g.stage || null, turn: cur, round: g.round || 1,
        haunt: !!g.haunt, traitor: g.traitor || null, ghost: g.ghost ? Object.assign({}, g.ghost) : null, incense: g.incense || 0, souls: g.souls || 0,
        needI: g.needI || 0, needS: g.needS || 0, omens: (g.omens || []).slice(), hauntRound: g.hauntRound || 0, dawn: DAWN, left: (g.deck || []).length,
        mo, moAgo: g.mo && g.stageAt ? now - g.stageAt : 0,
        ms: g.deadline ? Math.max(0, g.deadline - now) : null, msTotal: g.stage === 'beat' && g.mo ? g.mo.ms : g.turnMs || 0,
        can: mine, reach: me && g.heroes[me.name] ? reachOf(g, me.name) : 0,
        finder: Object.assign({}, g.finder), story: (g.story || []).slice(), win: over ? g.win : null, why: g.why || null, winners: (g.winners || []).slice(),
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, CELLS, HALL, ADJ, ROOMS, HEROES, CARDS, EVENTS, GHOST_DICE, PRAY_NEED, PRAY_BIG, DAWN, MAXV, needI, needS,
      ROOM_MS, ROLL_MS, HAUNT_MS, DUEL_MS, ATTACK_MS, ATTACK_PER, PRAY_MS, STUN_MS, DAWN_MS,
      start, again, act, tick, due, needed, botMove, kick, view, can, targets };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.NhaMa = make(root.Engine);
})(this);
