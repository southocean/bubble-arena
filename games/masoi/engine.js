/* Ma Sói (Werewolf) — the narrated version. A real person is the narrator (người dẫn truyện): the game hands them the
   script line by line and does the bookkeeping (who the wolves picked, who the guard protected, the witch's potions,
   what the seer saw, the votes), so they can run the table without paper. Everyone else gets a secret role card on
   their phone with everything they need to know, votes on their phone, and watches the village on the big screen.
   Pure state machine on the shared room object (state in s.ms).

   Roles (basic set): Ma Sói (wolf), Dân Làng (villager), Tiên Tri (seer), Bảo Vệ (bodyguard), Phù Thủy (witch),
   Thợ Săn (hunter). Night order: Bảo Vệ → Ma Sói → Phù Thủy → Tiên Tri, then dawn. Day: talk, vote on the phones,
   the narrator closes the vote; out only with quá bán (more than half of the living), a tie is nobody (house rule: most
   votes). The hunter shoots when he dies. The village wins when every wolf is dead; the wolves win when they are as many
   as everyone else. Every morning the big screen plays a comic strip of the night (story(): see below); the narrator
   moves on only once it has played, so the deaths are always seen.
   Browser: window.MaSoi = make(window.Engine). Node / server: require(...)(E). */
(function (root) {
  'use strict';

  function make(E) {
    const DEFAULTS = { wolves: 0, seer: 1, guard: 1, witch: 1, hunter: 1, reveal: 0, guardSelf: 1, witchSelf: 1, cupid: 0, mayor: 0, elder: 0, cursed: 0, idiot: 0, girl: 0, cub: 0, wild: 0, white: 0, piper: 0, fox: 0, scapegoat: 0, thief: 0, wseer: 0, lycan: 0, knight: 0, twins: 0, tanner: 0, deadSee: 0, narrator: '', talk: 180, vote: 'half', stripWait: 1, auto: 0 }; // auto 1 = the game narrates (online play: no narrator, night roles act on their phones) // vote: half = quá bán, most = most votes; stripWait 0 = tests // talk: seconds of daylight before the vote opens by itself (0 = the narrator opens it)
    const ROLES = ['wolf', 'villager', 'seer', 'guard', 'witch', 'hunter', 'cupid', 'elder', 'cursed', 'idiot', 'girl', 'cub', 'wild', 'white', 'piper', 'fox', 'scapegoat', 'thief', 'wseer', 'lycan', 'knight', 'twins', 'tanner'];
    /* round 9: the expansion (Vai mở rộng). Trưởng Làng (mayor) is not a card: a title the village elects on the first morning.
       Sói Con / Sói Trắng take a wolf's seat; the others take a villager's. Sói Nguyền and Đứa Trẻ Hoang can turn into wolves. */
    const EXTRA = ['cupid', 'elder', 'cursed', 'idiot', 'girl', 'wild', 'piper', 'fox', 'scapegoat', 'thief', 'lycan', 'knight', 'twins', 'tanner'];
    /* round 10: Ăn Trộm (thief: two spare cards go to the middle, night 1 he may swap), Sói Tiên Tri (wseer: a pack wolf who
       also sees one exact role a night), Bán Sói (lycan: a villager the seer and the fox read as a wolf), Hiệp Sĩ (knight:
       eaten, his rusty sword kills the first wolf on his left the next night), Anh Em (twins: two cards that know each other),
       Chán Đời (tanner: wins alone if the village votes him out). */
    const TEAM = { wolf: 'wolves', villager: 'village', seer: 'village', guard: 'village', witch: 'village', hunter: 'village', cupid: 'village', elder: 'village', cursed: 'village',
      idiot: 'village', girl: 'village', cub: 'wolves', wild: 'village', white: 'white', piper: 'piper', fox: 'village', scapegoat: 'village',
      thief: 'village', wseer: 'wolves', lycan: 'village', knight: 'village', twins: 'village', tanner: 'tanner' };
    const PACK = { wolf: 1, cub: 1, white: 1, wseer: 1 }; // the cards that wake with the pack
    const NIGHT = ['thief', 'cupid', 'wild', 'guard', 'fox', 'wolves', 'wseer', 'white', 'witch', 'seer', 'piper'];
    const POWER = { seer: 1, guard: 1, witch: 1, fox: 1, girl: 1 }; // what the village loses when it kills its Già Làng
    const REPLAY_MS = 3500; // auto replay: one step every 3.5 s // who wakes, in order (wolves = the wolf role)
    const STEP_ROLE = { guard: 'guard', wolves: 'wolf', witch: 'witch', seer: 'seer', cupid: 'cupid', wild: 'wild', fox: 'fox', white: 'white', piper: 'piper', thief: 'thief', wseer: 'wseer' };
    const DAY = ['dawn', 'hunter', 'day', 'vote', 'verdict', 'goat']; // when the village is awake (pins work)
    const rnd = n => Math.floor(Math.random() * n);
    function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    const opts = s => Object.assign({}, DEFAULTS, s.msOpts || {}, { guardSelf: 1 }); // round 8: the bodyguard may always protect themselves (house rule, no option)
    const byName = (s, n) => s.players.find(p => p.name === n);
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 40) s.events.shift(); }
    const stat = (s, n, k, v) => { const st = (s.stats = s.stats || {})[n] || (s.stats[n] = {}); st[k] = (st[k] || 0) + (v == null ? 1 : v); };
    const autoWolves = n => (n <= 5 ? 1 : n <= 8 ? 2 : n <= 11 ? 3 : 4);
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const narratorOf = s => { const o = opts(s), names = E.seatOrder(s); if (o.auto) return null; return names.indexOf(o.narrator) >= 0 ? o.narrator : (hostOf(s) || names[0]); };

    /* The roles for a table of n players (the narrator not counted): wolves, then the special roles that are on, the rest villagers. */
    function roleList(s, n) {
      const o = opts(s), w = Math.max(1, Math.min(o.wolves || autoWolves(n), Math.floor((n - 1) / 2)));
      const special = ['seer', 'guard', 'witch'].concat(EXTRA, ['hunter']).filter(r => o[r] && !(r === 'piper' && n < 8)); // the Piper needs a crowd (alone against 6, he wins half the games) // a small table drops from the end: the hunter first, then the expansion the host picked last
      const cards = () => special.reduce((a, r) => a + (r === 'twins' ? 2 : 1), 0); // Anh Em are two cards
      while (special.length && w + cards() > n - 1) special.pop(); // keep at least one plain villager
      const pack = Array(w).fill('wolf');
      if (o.cub) pack[0] = 'cub';
      if (o.white && w >= 2) pack[w - 1] = 'white'; // the White Wolf needs a pack to betray
      if (o.wseer) { const i = pack.indexOf('wolf'); if (i >= 0) pack[i] = 'wseer'; } // Sói Tiên Tri takes a plain wolf's seat
      const list = pack.concat([].concat.apply([], special.map(r => r === 'twins' ? ['twins', 'twins'] : [r])));
      while (list.length < n) list.push('villager');
      return list;
    }

    /* ---------- a game ---------- */
    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s), narrator = narratorOf(s), auto = !!opts(s).auto;
      const players = names.filter(n => n !== narrator);
      if (players.length < 4) return auto ? 'Ma Sói needs at least 4 players' : 'Ma Sói needs a narrator and at least 4 players';
      if (players.length > 18) return 'Up to 18 players';
      let roles = shuffle(roleList(s, players.length)), spares = null;
      if (roles.indexOf('thief') >= 0) { // Ăn Trộm: two more cards are dealt face down into the middle
        const n = players.length; roles = shuffle(roles.concat(['villager', 'villager']));
        const ti = roles.indexOf('thief'); if (ti >= n) { const j = rnd(n); roles[ti] = roles[j]; roles[j] = 'thief'; }
        for (let k = n; k < n + 2; k++) if (PACK[roles[k]] && !roles.slice(0, n).some(r => PACK[r])) { const j = roles.findIndex((r, i) => i < n && r === 'villager'); if (j >= 0) { roles[j] = roles[k]; roles[k] = 'villager'; } } // never a game without wolves
        spares = roles.slice(n); roles = roles.slice(0, n);
      }
      const dealt = E.dealRoles(s, 'masoi', players, roles, r => (PACK[r] ? 'wolf' : r)); roles = players.map(n => dealt[n]); // fair over the evening; the thief's two cards stay in the middle
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = players.map(n => ({ name: n, alive: true, place: null }));
      s.ms = { narrator, roles: {}, stage: 'deal', ready: [], night: 0, day: 0, queue: [], n: {}, lastGuard: null, heal: true, poison: true,
        hunter: null, hunterThen: null, votes: {}, turned: {}, lovers: null, model: null, charmed: [], mayor: null, heir: null, elderHit: false, powerless: false, idiotOut: null, goatBy: null, goatBan: null, foxOff: false, rage: false, need: 1, bites: [], spares, thiefOf: null, thiefDone: !spares, wseen: [], rust: null, tannerWin: null, verdict: null, deaths: [], log: [], winner: null, hist: [], talkEnd: null, setup: roleCount(roles),
        auto, deck: roles.concat(spares || []), feed: [], wp: {}, vready: [], sleepy: [], seen: [], stageAt: auto ? Date.now() : null, stageEnd: auto ? Date.now() + DEAL_MS : null };
      players.forEach((n, i) => { s.ms.roles[n] = roles[i]; if (roles[i] === 'thief') s.ms.thiefOf = n; });
      ev(s, { type: 'deal' });
      return null;
    }
    const pinCap = s => Math.max(1, (s.ms.setup || {}).wolf || 1); // one pin per wolf in the game
    const roleCount = roles => roles.reduce((o, r) => (o[r] = (o[r] || 0) + 1, o), {});
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.ms = null; return E.again(s); }

    const alive = s => s.players.filter(p => p.alive).map(p => p.name);
    const roleOf = (s, n) => s.ms.roles[n];
    const isWolf = (s, n) => !!PACK[roleOf(s, n)] || !!(s.ms.turned || {})[n]; // a turned Sói Nguyền / Đứa Trẻ Hoang hunts with the pack
    const looksWolf = (s, n) => isWolf(s, n) || roleOf(s, n) === 'lycan'; // what the seer and the fox read (Bán Sói reads as a wolf)
    const mustSteal = s => !!(s.ms.spares && s.ms.spares.every(r => PACK[r])); // two wolves in the middle: the thief must take one
    const hasPower = (s, n) => !(s.ms.powerless && POWER[roleOf(s, n)]);
    // who sits out today's vote: the unmasked Thằng Ngốc, and whoever the dying Kẻ Thế Mạng left out
    const noVote = (s, n) => n === s.ms.idiotOut || !!(s.ms.goatBan && s.ms.goatBan.indexOf(n) >= 0);
    // Cô Bé: how long she has held her eyes open tonight, and which wolves she has made out so far (one more every 1.2 s)
    const peekMs = (p, now) => p ? p.ms + (p.on != null ? Math.max(0, now - p.on) : 0) : 0;
    const peekSeen = (s, p, now) => p ? p.order.filter(x => byName(s, x) && byName(s, x).alive).slice(0, Math.floor((peekMs(p, now) + 400) / 1200)) : [];
    const PEEK_RISK = .12; // chance per second held that the pack catches her (capped at 85%)
    const lover = (s, n) => { const l = s.ms.lovers; return l && l.indexOf(n) >= 0 ? l[1 - l.indexOf(n)] : null; };
    const neighbours = (s, n) => { const a = s.players.filter(p => p.alive || p.name === n).map(p => p.name), i = a.indexOf(n), k = a.length; return k < 3 ? a.filter(x => x !== n) : [a[(i - 1 + k) % k], a[(i + 1) % k]]; };
    const hasRole = (s, r) => Object.keys(s.ms.roles).some(n => s.ms.roles[n] === r);
    const aliveRole = (s, r) => alive(s).filter(n => roleOf(s, n) === r);
    // the game log: pub = everyone sees it now, god = the narrator now, everyone at the end
    function log(s, e) { e.night = s.ms.night; e.day = s.ms.day; s.ms.log.push(e); }

    /* ---------- the morning comic ----------
       One of three arcs, set by what really happened: peace (nobody died), blood (one), massacre (two or more). Each is
       told honestly or masked, so nobody can tell the ending before the last panels:
         peace   honest: night → prowl → a twist foils the wolves → quiet morning   masked: … → chaos (dark panel, action bubbles) → false alarm
         blood   honest: … → chaos → gone                                         masked: … → a twist (looks like the wolves failed) → gone
         massacre honest: … → chaos → gone → gone again                           masked: … → twist → gone → gone again (or all at once)
       Sometimes the reveal comes second to last, so the last panel may be another death… or only the aftermath.
       The death panels never show who did it (the witch's poison or a wolf look the same). Pictures: art/masoi/strip/<img>. */
    const POOL = {
      set: ['open-1', 'open-3', 'set-1', 'set-2', 'set-3', 'set-4'], prowl: ['open-2', 'open-4', 'open-5', 'open-6'],
      twist: ['tw-geese', 'tw-banana', 'tw-rooster', 'tw-ghost', 'tw-broom', 'tw-scarecrow', 'tw-wine', 'tw-net', 'tw-durian', 'tw-karaoke', 'tw-buffalo', 'tw-dog'],
      chaos: ['chaos-1', 'chaos-2', 'chaos-3', 'chaos-4'], quiet: ['end-nobody', 'quiet-1', 'quiet-2', 'quiet-3', 'quiet-4', 'quiet-5', 'quiet-6'],
      false: ['fa-1', 'fa-2', 'fa-3', 'fa-4'], gone: ['gone-1', 'gone-2', 'gone-3', 'gone-4', 'gone-5', 'gone-6', 'end-wolf-3', 'end-wolf-6'],
      many: ['many-1', 'many-2', 'end-two'], after: ['after-1', 'after-2', 'after-3', 'after-4']
    };
    const ARCS = {
      peace: [[3, 'honest', 'set prowl twist quiet'], [1, 'honest', 'set prowl prowl twist quiet'], [2, 'masked', 'set prowl chaos false'], [1, 'masked', 'set prowl twist chaos false']],
      blood: [[3, 'honest', 'set prowl chaos gone'], [2, 'honest', 'set prowl chaos gone after'], [2, 'masked', 'set prowl twist gone'], [1, 'masked', 'set prowl twist gone after'], [1, 'masked', 'set prowl twist chaos gone']],
      massacre: [[2, 'honest', 'set prowl chaos gone more'], [1, 'honest', 'set prowl chaos many'], [2, 'masked', 'set prowl twist gone more'], [1, 'masked', 'set prowl twist chaos many']]
    };
    const BEAT_MS = { set: 1800, prowl: 1800, twist: 2400, chaos: 1800, quiet: 2300, false: 2300, gone: 2400, more: 2400, many: 2800, after: 1300 }; // the reveal follows straight on, and the page never lingers after it (Nam, 23 Dec)
    const VERDICT_MS = 6000; // the vote result stays up at least this long before night can fall
    const STRIP_TAIL = 200;
    function story(names) {
      const arc = !names.length ? 'peace' : names.length === 1 ? 'blood' : 'massacre', opts = ARCS[arc];
      let r = rnd(opts.reduce((a, o) => a + o[0], 0)), pick = opts[0];
      for (const o of opts) { if (r < o[0]) { pick = o; break; } r -= o[0]; }
      const order = shuffle(names.slice()), used = {};
      const img = k => { const l = POOL[k].filter(x => !used[x]); const x = l.length ? l[rnd(l.length)] : POOL[k][0]; used[x] = 1; return x; };
      const panels = pick[2].split(' ').map(b => {
        const p = { b, c: rnd(1000) };
        if (b === 'gone') { p.img = img('gone'); p.names = [order[0]]; }
        else if (b === 'more') { p.names = order.slice(1); p.img = img(p.names.length > 1 ? 'many' : 'gone'); }
        else if (b === 'many') { p.img = img('many'); p.names = order.slice(); }
        else p.img = img(b);
        return p;
      });
      let at = 0;
      panels.forEach(p => { p.at = at; at += BEAT_MS[p.b]; });
      return { arc, path: pick[1], panels, ms: at + STRIP_TAIL, seed: rnd(1e9) };
    }

    /* ---------- the night ---------- */
    function startNight(s, now) {
      const t = s.ms, o = opts(s);
      t.night++; t.n = {}; t.votes = {}; t.verdict = null; t.wp = {}; t.wAt = null; t.bites = []; t.need = t.rage ? 2 : 1; t.rage = false; t.sleepy = []; t.vready = [];
      if (t.auto) { // the game narrates: the guard, the wolves and the seer act together on their phones, then the witch
        now = now || Date.now(); t.stage = 'act'; t.stageAt = now; t.stageEnd = now + ACT_MS; t.queue = []; startFeed(s, now);
        log(s, { k: 'night', vis: 'pub' }); ev(s, { type: 'night', n: t.night }); return;
      }
      // a role that died is still called when roles stay secret (so nobody can tell), and skipped when they are revealed
      t.queue = NIGHT.filter(k => stepOn(s, k) && (!fakeStep(s, k) || !o.reveal));
      t.stage = 'sleep';
      log(s, { k: 'night', vis: 'pub' });
      ev(s, { type: 'night', n: t.night });
    }
    // a step is "fake" when its role is dead: the narrator calls it, waits a little, and moves on
    function stepOn(s, k) { // is this step in tonight's script at all (its card is in the game, and it is its night)
      const t = s.ms;
      if (k === 'wolves') return true;
      if (k === 'thief') return t.night === 1 && !!t.thiefOf;
      if (k === 'cupid' || k === 'wild') return t.night === 1 && hasRole(s, k);
      if (k === 'white') return t.night % 2 === 0 && hasRole(s, 'white');
      return hasRole(s, STEP_ROLE[k]);
    }
    const stepPeople = (s, k) => k === 'wolves' ? aliveWolves(s) : k === 'thief' ? (s.ms.thiefDone ? [] : aliveRole(s, 'thief')) : aliveRole(s, STEP_ROLE[k]).filter(n => hasPower(s, n) && !(k === 'fox' && s.ms.foxOff));
    const fakeStep = (s, k) => !stepPeople(s, k).length;
    function nextNightStage(s, now) {
      const t = s.ms;
      const i = t.stage === 'sleep' ? 0 : t.queue.indexOf(t.stage) + 1;
      if (i < t.queue.length) { t.stage = t.queue[i]; return; }
      t.stage = 'wake'; // the narrator wakes the village first, so everyone is looking when the comic starts
    }
    function dawn(s, now) {
      const t = s.ms, n = t.n, o = opts(s), dead = [], add = (name, cause) => { if (name && dead.every(d => d.name !== name) && byName(s, name) && byName(s, name).alive) dead.push({ name, cause }); };
      if (t.rust) { add(t.rust, 'rust'); log(s, { k: 'rust', vis: 'god', who: t.rust }); t.rust = null; } // the Hiệp Sĩ's rusty sword: the wolf dies the night after
      // the wolves' victims die unless the guard stood at their door or the witch healed them (she can only heal the first)
      [n.wolf, n.wolf2].forEach((v, k) => {
        if (!v) return;
        if (v === n.guard || (k === 0 && n.heal)) { log(s, { k: 'saved', vis: 'god', who: v, by: v === n.guard ? 'guard' : 'witch' }); return; }
        if (roleOf(s, v) === 'elder' && !t.elderHit) { t.elderHit = true; log(s, { k: 'elder', vis: 'god', who: v }); return; } // the Già Làng survives the first bite
        if (roleOf(s, v) === 'cursed' && !t.turned[v]) { t.turned[v] = true; log(s, { k: 'turned', vis: 'god', who: v, why: 'cursed' }); return; } // bitten: no death, a wolf from tomorrow night
        add(v, 'wolf');
        if (roleOf(s, v) === 'knight') { const seats = s.players.map(p => p.name), i = seats.indexOf(v); for (let k = 1; k < seats.length; k++) { const x = seats[(i + k) % seats.length]; if (byName(s, x).alive && isWolf(s, x)) { t.rust = x; log(s, { k: 'rusty', vis: 'god', who: v, wolf: x }); break; } } }
      });
      if (n.girl) add(n.girl, 'wolf'); // the Cô Bé was caught peeking: nothing saves her
      if (n.white) add(n.white, 'wolf');
      if (n.poison) add(n.poison, 'poison');
      (n.charm || []).forEach(c => { if (t.charmed.indexOf(c) < 0) t.charmed.push(c); });
      if ((n.charm || []).length) log(s, { k: 'charm', vis: 'god', who: n.charm.slice() });
      t.lastGuard = n.guard || null;
      t.stage = 'dawn'; t.day++;
      t.deaths = dead.map(d => d.name);
      dead.forEach(d => kill(s, d.name, d.cause));
      t.deaths = s.players.filter(p => !p.alive && p.diedOn === t.day && t.deaths.concat(Object.keys(t.chainNow || {})).indexOf(p.name) >= 0).map(p => p.name); // lovers follow into the comic
      t.chainNow = null;
      t.strip = story(t.deaths); t.stripAt = now || Date.now(); t.stripEnd = t.stripAt + (opts(s).stripWait ? t.strip.ms : 0);
      const pub = t.deaths.map(d => ({ name: d, role: o.reveal ? roleOf(s, d) : null }));
      log(s, { k: 'dawn', vis: 'pub', dead: pub });
      ev(s, { type: 'dawn', dead: pub, day: t.day });
    }
    function kill(s, name, cause, when) {
      const p = byName(s, name), t = s.ms; if (!p || !p.alive) return;
      p.alive = false; p.cause = cause; p.diedOn = t.day || 1;
      p.when = when || (cause === 'wolf' || cause === 'poison' || cause === 'rust' ? 'night' : cause === 'vote' || cause === 'hunter' ? 'day' : null); // public: the claw or the X on the big screen
      const pins = t.pins || {}; delete pins[name]; Object.keys(pins).forEach(k => pins[k].forEach(q => { if (q.t === name) q.dead = true; })); // the dead keep no pins; a pin on the dead is spent
      log(s, { k: 'death', vis: 'god', who: name, cause, role: roleOf(s, name) });
      const r = roleOf(s, name);
      if (r === 'hunter') t.hunter = name; // the hunter shoots even when the village has lost its powers (house rule to confirm)
      if (r === 'cub') { t.rage = true; log(s, { k: 'rage', vis: 'god' }); } // the pack eats two next night
      if (r === 'elder' && (cause === 'vote' || cause === 'poison' || cause === 'hunter') && !t.powerless) { t.powerless = true; log(s, { k: 'powerless', vis: 'pub', who: name, cause }); ev(s, { type: 'powerless', who: name }); }
      if (t.mayor === name) { t.heir = name; t.mayor = null; }
      if (t.model === name) { const w = s.players.find(q => q.alive && roleOf(s, q.name) === 'wild'); if (w && !t.turned[w.name]) { t.turned[w.name] = true; log(s, { k: 'turned', vis: 'god', who: w.name, why: 'wild' }); } }
      const l = lover(s, name); // the lover dies of grief
      if (l && byName(s, l).alive) { (t.chainNow = t.chainNow || {})[l] = 1; log(s, { k: 'grief', vis: 'pub', who: l, for: name }); kill(s, l, 'love', p.when); }
    }
    // after deaths: the hunter shoots first, then the game may be over
    function afterDeaths(s, then, now) {
      const t = s.ms; now = now || Date.now();
      if (t.hunter) { t.hunterThen = then; t.stage = 'hunter'; t.n.shot = t.auto ? undefined : null; if (t.auto) { t.stageAt = now; t.stageEnd = now + HUNTER_MS; } return; }
      if (checkWin(s)) return;
      if (t.goatBy) { t.goatThen = then; t.stage = 'goat'; t.n.goat = []; if (t.auto) { t.stageAt = now; t.stageEnd = now + HUNTER_MS; } return; } // the dying scapegoat names who may vote tomorrow
      if (t.heir) { t.heirThen = then; t.stage = 'heir'; t.n.heir = undefined; if (t.auto) { t.stageAt = now; t.stageEnd = now + HUNTER_MS; } return; } // the dying mayor names who wears the sash
      if (then === 'day' && opts(s).mayor && !t.mayor && !t.elected && t.day === 1) { openElect(s, now); return; }
      if (then === 'day') startDay(s, now);
      else startNight(s, now);
    }
    function openElect(s, now) { const t = s.ms; t.stage = 'elect'; t.votes = {}; t.elected = true; if (t.auto) { t.stageAt = now; t.stageEnd = now + VOTE_MS; t.lastVoteAt = 0; } ev(s, { type: 'elect' }); }
    function closeElect(s, now) {
      const t = s.ms, tally = {};
      Object.keys(t.votes).forEach(v => { const x = t.votes[v]; if (x && x !== '-' && byName(s, x) && byName(s, x).alive) tally[x] = (tally[x] || 0) + 1; });
      const top = Math.max(0, ...Object.values(tally)), lead = Object.keys(tally).filter(n => tally[n] === top);
      const pool = lead.length ? lead : alive(s), m = pool[rnd(pool.length)]; // a tie (or nobody voting): the lot decides
      t.mayor = m; t.votes = {};
      log(s, { k: 'mayor', vis: 'pub', who: m, tally, lot: lead.length !== 1 });
      ev(s, { type: 'mayor', who: m, lot: lead.length !== 1 });
      startDay(s, now || Date.now());
    }
    function passGoat(s, now) {
      const t = s.ms, by = t.goatBy, ok = (t.n.goat || []).filter(x => byName(s, x) && byName(s, x).alive);
      t.goatBy = null; t.goatBan = ok.length ? alive(s).filter(x => ok.indexOf(x) < 0) : null; // nobody named (out of time): everyone votes
      log(s, { k: 'goat', vis: 'pub', by, who: ok, ban: (t.goatBan || []).slice() }); ev(s, { type: 'goat', by, who: ok });
      afterDeaths(s, t.goatThen, now);
    }
    function passSash(s, now) {
      const t = s.ms, x = t.n.heir && byName(s, t.n.heir) && byName(s, t.n.heir).alive ? t.n.heir : null, by = t.heir;
      t.heir = null; t.mayor = x; log(s, { k: 'heir', vis: 'pub', by, who: x }); ev(s, { type: 'heir', by, who: x });
      afterDeaths(s, t.heirThen, now);
    }
    /* who wins: the Kẻ Thổi Sáo when every living player is charmed; lovers from both sides when they are the last two;
       the Sói Trắng alone; the pack when it is as many as everyone else (never while the Sói Trắng lives); the village when
       no wolf and no lone player (Sói Trắng, Kẻ Thổi Sáo) is left. */
    function checkWin(s) {
      const t = s.ms, a = alive(s), mixed = t.lovers && isWolf(s, t.lovers[0]) !== isWolf(s, t.lovers[1]);
      const piper = a.find(n => roleOf(s, n) === 'piper'), white = a.find(n => roleOf(s, n) === 'white');
      const pack = a.filter(n => isWolf(s, n) && roleOf(s, n) !== 'white'), rest = a.length - pack.length;
      let win = null;
      if (t.tannerWin) win = 'tanner'; // Chán Đời: voted out, he got what he wanted
      else if (!a.length) win = 'nobody';
      else if (piper && a.every(n => n === piper || t.charmed.indexOf(n) >= 0)) win = 'piper';
      else if (mixed && a.length === 2 && t.lovers.every(n => a.indexOf(n) >= 0)) win = 'lovers';
      else if (white && (a.length === 1 || (a.length === 2 && pack.length === 1 && !t.lovers))) win = 'white'; // the last pack wolf cannot touch him, a 1–1 vote never ends: he has won
      else if (!pack.length && !white && !piper) win = 'village';
      else if (!white && pack.length && pack.length >= rest) win = 'wolves';
      if (!win) return false;
      const team = n => { const r = roleOf(s, n); if (mixed && t.lovers.indexOf(n) >= 0) return 'lovers'; if (r === 'white' || r === 'piper' || r === 'tanner') return r; return isWolf(s, n) ? 'wolves' : 'village'; };
      const won = n => team(n) === win || (win === 'lovers' && roleOf(s, n) === 'cupid') || roleOf(s, n) === win; // a solo role that is also a lover still wins alone
      t.winner = win; t.stage = 'end';
      s.players.forEach(p => { p.place = won(p.name) ? 1 : 2; if (won(p.name) && isWolf(s, p.name)) stat(s, p.name, 'wolfWins'); stat(s, p.name, 'role-' + roleOf(s, p.name)); if (p.alive) stat(s, p.name, 'survived'); });
      s.phase = 'over';
      s.winner = (s.players.find(p => p.place === 1) || {}).name || null;
      log(s, { k: 'end', vis: 'pub', winner: win });
      ev(s, { type: 'end', winner: win });
      return true;
    }

    /* ---------- the day ---------- */
    // daybreak: the sun rises and the talk clock starts; when the sun sets the vote opens by itself
    function startDay(s, now) {
      const t = s.ms, sec = +opts(s).talk || (t.auto ? 180 : 0); // the game narrates: the sun always sets by itself
      t.stage = 'day'; t.talkAt = now; t.talkEnd = sec ? now + sec * 1000 : null; t.vready = []; t.stageAt = now; t.stageEnd = t.auto ? t.talkEnd : null;
      ev(s, { type: 'day', ms: sec * 1000 });
    }
    function openVote(s, now) { const t = s.ms; t.stage = 'vote'; t.votes = {}; t.talkEnd = null; if (t.auto) { t.stageAt = now || Date.now(); t.stageEnd = t.stageAt + VOTE_MS; t.lastVoteAt = 0; } ev(s, { type: 'vote' }); }
    function closeVote(s, now) {
      const t = s.ms, tally = {};
      Object.keys(t.votes).forEach(v => { const x = t.votes[v]; if (x && x !== '-') tally[x] = (tally[x] || 0) + (v === t.mayor ? 2 : 1); });
      const top = Math.max(0, ...Object.values(tally));
      let lead = Object.keys(tally).filter(n => tally[n] === top);
      const mv = t.mayor && t.votes[t.mayor];
      if (lead.length > 1 && mv && lead.indexOf(mv) >= 0) lead = [mv]; // the mayor breaks the tie
      const need = opts(s).vote === 'most' ? 1 : Math.floor(alive(s).filter(n => !noVote(s, n)).length / 2) + 1; // quá bán: more than half of everyone who still votes
      let out = top >= need && lead.length === 1 ? lead[0] : null, goat = false, idiot = false;
      const tie = lead.length > 1 && top > 0 ? lead : null;
      if (!out && tie) { const g = aliveRole(s, 'scapegoat')[0]; if (g) { out = g; goat = true; } } // Kẻ Thế Mạng dies for the tie
      t.goatBan = null; // Kẻ Thế Mạng's ban lasts one vote
      if (out && roleOf(s, out) === 'idiot' && t.idiotOut !== out) { idiot = true; } // Thằng Ngốc: shown, spared, loses his vote
      t.verdict = { out, tally, votes: Object.assign({}, t.votes), tie, need, short: !out && lead.length === 1 && top > 0 ? lead[0] : null, goat, idiot, mayor: t.mayor || null };
      t.stage = 'verdict';
      log(s, { k: 'vote', vis: 'pub', votes: Object.assign({}, t.votes), out, tie, need, short: t.verdict.short, goat, idiot, role: out && (opts(s).reveal || idiot) ? roleOf(s, out) : null });
      ev(s, { type: 'verdict', out, votes: Object.assign({}, t.votes), tie, short: t.verdict.short, goat, idiot, role: out && (opts(s).reveal || idiot) ? roleOf(s, out) : null });
      t.verdictAt = now || Date.now(); t.sleepy = [];
      if (t.auto) { t.stageAt = t.verdictAt; t.stageEnd = t.verdictAt + SLEEP_MS; }
      if (idiot) { t.idiotOut = out; return; }
      if (out) { kill(s, out, 'vote'); stat(s, out, 'votedOut'); if (roleOf(s, out) === 'tanner') t.tannerWin = out; if (goat) t.goatBy = out; }
    }

    /* ---------- moves ---------- */
    // what the narrator must have filled in before Next works on each step
    const canHeal = s => { const t = s.ms; return !!(t.heal && t.n.wolf && (opts(s).witchSelf || roleOf(s, t.n.wolf) !== 'witch')); };
    function stepError(s, now) {
      const t = s.ms, n = t.n, o = opts(s), a = alive(s);
      if (t.stage === 'dawn' && t.stripEnd && (now || Date.now()) < t.stripEnd) return 'The comic strip is still playing';
      if (t.stage === 'verdict' && o.stripWait && t.verdictAt && (now || Date.now()) < t.verdictAt + VERDICT_MS) return 'The village is still reading the result';
      const fake = NIGHT.indexOf(t.stage) >= 0 && fakeStep(s, t.stage);
      if (fake) return null;
      if (t.stage === 'witch' && t.powerless) return null;
      if (t.stage === 'witch' && canHeal(s) && n.heal === undefined) return 'Does the witch save ' + n.wolf + '? Yes or no';
      if (t.stage === 'witch' && t.poison && n.poison === undefined) return 'Does the witch use the poison? Pick someone, or No';
      if (t.stage === 'guard') {
        if (!n.guard) return 'Who does the bodyguard protect?';
        if (n.guard === t.lastGuard) return 'Not the same person two nights in a row';
        if (!o.guardSelf && roleOf(s, n.guard) === 'guard') return 'The bodyguard cannot protect themselves';
      }
      const prey = alive(s).filter(x => !isWolf(s, x));
      if (t.stage === 'wolves' && !n.wolf && prey.length) return 'Who do the wolves pick?';
      if (t.stage === 'wolves' && t.need > 1 && !n.wolf2 && prey.length > 1) return 'Who is the second one?';
      if (t.stage === 'thief' && n.steal === undefined) return mustSteal(s) ? 'Both spare cards are wolves: the thief must take one' : 'Does the thief take a card, or keep his own?';
      if (t.stage === 'thief' && n.steal === null && mustSteal(s)) return 'Both spare cards are wolves: the thief must take one';
      if (t.stage === 'wseer' && !n.wsee) return 'Whose card does the Wolf Seer look at?';
      if (t.stage === 'cupid' && (n.love || []).length < 2) return 'Cupid picks two lovers';
      if (t.stage === 'wild' && !n.model) return 'Who is the wild child’s model?';
      if (t.stage === 'fox' && !n.fox) return 'Who does the fox sniff?';
      if (t.stage === 'white' && n.white === undefined) return 'Does the White Wolf kill a wolf?';
      if (t.stage === 'piper' && (n.charm || []).length < Math.min(2, charmable(s).length)) return 'The piper charms two people';
      if (t.stage === 'heir' && n.heir === undefined) return 'Who gets the mayor’s sash?';
      if (t.stage === 'goat' && !(n.goat || []).length) return 'Who may vote tomorrow? Pick at least one';
      if (t.stage === 'seer' && !n.seer) return 'Who does the seer check?';
      if (t.stage === 'hunter' && n.shot === undefined) return 'Who does the hunter shoot?';
      if (t.stage === 'guard' && a.indexOf(n.guard) < 0) return 'They are dead';
      return null;
    }
    function snapshot(s) {
      const t = s.ms, copy = JSON.parse(JSON.stringify(Object.assign({}, t, { hist: [] })));
      t.hist.push({ ms: copy, players: JSON.parse(JSON.stringify(s.players)), phase: s.phase, winner: s.winner });
      if (t.hist.length > 60) t.hist.shift();
    }
    function act(s, name, msg, now) {
      now = now || Date.now();
      if (s.phase !== 'play' && !(s.phase === 'over' && (msg.type === 'back' || msg.type === 'replay') && s.ms)) return 'No game running';
      const t = s.ms;
      if (!t) return 'No game running';
      const narr = name === t.narrator, p = byName(s, name);
      // ---- the players ----
      if (!narr) {
        if (!p) return 'You are watching this game';
        if (msg.type === 'ready') { if (t.stage === 'deal' && t.ready.indexOf(name) < 0) { t.ready.push(name); ev(s, { type: 'ready', who: name }); if (t.auto) autoStep(s, now); } return null; }
        if (t.auto) { const r = autoAct(s, name, p, msg, now); if (r !== false) { if (!r) autoStep(s, now); return r; } }
        if (msg.type === 'vote') {
          if (t.stage !== 'vote' && t.stage !== 'elect') return 'Voting is closed';
          if (!p.alive) return 'The dead do not vote';
          if (t.idiotOut === name && t.stage === 'vote') return 'The village idiot has lost his vote';
          if (t.stage === 'vote' && noVote(s, name)) return 'The scapegoat did not let you vote today';
          if (t.stage === 'elect' && msg.target === name) { t.votes[name] = name; t.lastVoteAt = now; ev(s, { type: 'voted', n: Object.keys(t.votes).length }); if (t.auto) autoStep(s, now); return null; } // you may stand for mayor yourself
          const x = msg.target;
          if (t.votes[name] !== undefined) return 'Your vote is locked in';
          if (x !== '-' && (!byName(s, x) || !byName(s, x).alive || x === name)) return 'Pick someone alive';
          t.votes[name] = x; t.lastVoteAt = now; ev(s, { type: 'voted', n: Object.keys(t.votes).length }); if (t.auto) autoStep(s, now); return null;
        }
        if (msg.type === 'pin' || msg.type === 'unpin') { // ghim: who you think the wolves are (everyone sees the pins, nobody sees whose)
          if (DAY.indexOf(t.stage) < 0) return 'Only by day';
          if (!p.alive) return 'The dead do not talk';
          const x = byName(s, msg.target); if (!x || !x.alive || x.name === name) return 'Pick someone alive';
          const l = (t.pins = t.pins || {})[name] || (t.pins[name] = []), here = l.find(q => q.t === x.name && !q.dead);
          if (msg.type === 'unpin') { if (here) l.splice(l.indexOf(here), 1); ev(s, { type: 'pin', who: x.name, on: false }); return null; }
          if (here) return null; // already pinned by you (tap again to take it back: unpin)
          else {
            const cap = pinCap(s) - l.filter(q => q.dead).length, live = l.filter(q => !q.dead);
            if (cap <= 0) return 'No pins left';
            if (live.length >= cap) l.splice(l.indexOf(live[0]), 1); // out of pins: the oldest one moves here
            l.push({ t: x.name });
          }
          ev(s, { type: 'pin', who: x.name, on: true }); return null;
        }
        return 'Only the narrator runs the game';
      }
      // ---- the narrator ----
      if (msg.type === 'replay') { // the narrator walks everyone through the game: step by step, or on its own, pausing to tell the story
        if (s.phase !== 'over') return 'After the game';
        const r = t.replay || (t.replay = { i: 0, auto: false, next: null, open: false }), max = Math.max(0, t.log.length - 1);
        if (msg.op === 'open') { r.open = true; r.i = 0; r.auto = false; r.next = null; r.openAt = now; }
        else if (msg.op === 'close') { r.open = false; r.auto = false; r.next = null; }
        else if (msg.op === 'next') { r.i = Math.min(max, r.i + 1); r.auto = false; r.next = null; }
        else if (msg.op === 'prev') { r.i = Math.max(0, r.i - 1); r.auto = false; r.next = null; }
        else if (msg.op === 'auto') { r.auto = !r.auto; r.next = r.auto ? now + REPLAY_MS : null; if (r.auto && r.i >= max) r.i = 0; }
        else if (msg.op === 'all') { r.i = max; r.auto = false; r.next = null; }
        return null;
      }
      if (msg.type === 'back') { // undo the last thing the narrator did
        const h = t.hist.pop(); if (!h) return 'Nothing to undo';
        const keepHist = t.hist;
        s.ms = Object.assign(h.ms, { hist: keepHist }); s.players = h.players; s.phase = h.phase; s.winner = h.winner;
        ev(s, { type: 'undo' }); return null;
      }
      if (msg.type === 'reseat') { // match the real seating: move a player one place left/right
        const i = s.players.findIndex(q => q.name === msg.name), j = i + (msg.d < 0 ? -1 : 1);
        if (i < 0 || j < 0 || j >= s.players.length) return null;
        const tmp = s.players[i]; s.players[i] = s.players[j]; s.players[j] = tmp;
        s.seats = s.players.map(q => q.name).concat([t.narrator]);
        return null;
      }
      if (msg.type === 'set') { // fill in a pick for this step (a player, or a yes/no)
        const k = msg.key, v = msg.val;
        const ok = { thief: ['steal'], wseer: ['wsee'], guard: ['guard'], wolves: ['wolf', 'wolf2'], witch: ['heal', 'poison'], seer: ['seer'], hunter: ['shot'], cupid: ['love'], wild: ['model'], fox: ['fox'], white: ['white'], piper: ['charm'], heir: ['heir'] }[t.stage] || [];
        if (k === 'goat') { // the scapegoat names any number of people who may vote tomorrow: a tap adds, a second tap takes back
          if (t.stage !== 'goat') return 'Nothing to fill in now';
          const l = t.n.goat = (t.n.goat || []).slice(), i = l.indexOf(v);
          if (i >= 0) { l.splice(i, 1); return null; } if (!byName(s, v) || !byName(s, v).alive) return 'Pick someone alive'; l.push(v); return null;
        }
        if (k === 'love' || k === 'charm') { // two picks: a tap adds, a second tap takes it back
          const l = t.n[k] = (t.n[k] || []).slice(), i = l.indexOf(v);
          if (i >= 0) { l.splice(i, 1); return null; }
          if (!byName(s, v) || !byName(s, v).alive) return 'Pick someone alive';
          if (k === 'charm' && (roleOf(s, v) === 'piper' || t.charmed.indexOf(v) >= 0)) return 'Someone not charmed yet';
          if (l.length >= 2) l.shift(); l.push(v); return null;
        }
        if (ok.indexOf(k) < 0) return 'Nothing to fill in now';
        if (k === 'steal') { if (v !== null && v !== 0 && v !== 1) return 'Card 1, card 2 or keep'; if (v === null && mustSteal(s)) return 'Both are wolves: take one'; t.n.steal = v; return null; }
        if (k === 'wsee' && v && roleOf(s, v) === 'wseer') return 'Someone else';
        if (k === 'heal') { if (!t.heal && v) return 'The heal potion is used up'; if (v && !opts(s).witchSelf && roleOf(s, t.n.wolf) === 'witch') return 'The witch cannot heal herself'; t.n.heal = !!v; return null; }
        if (v !== null && (!byName(s, v) || !byName(s, v).alive)) return 'Pick someone alive';
        if (k === 'poison' && v && !t.poison) return 'The poison is used up';
        if ((k === 'wolf' || k === 'wolf2') && v && isWolf(s, v)) return 'Wolves do not eat wolves';
        if (k === 'wolf2' && v && v === t.n.wolf) return 'Someone else';
        if (k === 'model' && v && roleOf(s, v) === 'wild') return 'Someone else';
        if (k === 'white' && v && (!isWolf(s, v) || roleOf(s, v) === 'white')) return 'Only another wolf';
        if (k === 'heir' && v === t.heir) return 'Someone alive';
        if (k === 'fox') { if (!v || roleOf(s, v) === 'fox') return 'Someone else'; t.n.fox = v; t.n.foxRes = [v].concat(neighbours(s, v)).some(x => looksWolf(s, x)); return null; }
        if (k === 'seer' && v && roleOf(s, v) === 'seer') return 'The seer checks someone else';
        if (k === 'shot' && v === t.hunter) return 'Someone else';
        t.n[k] = v; return null;
      }
      if (msg.type === 'kill' || msg.type === 'revive') { // the narrator's override (a mistake at the table, a house rule)
        const q = byName(s, msg.name); if (!q) return 'No such player';
        snapshot(s);
        if (msg.type === 'kill') { kill(s, q.name, 'narrator'); t.hunter = null; log(s, { k: 'override', vis: 'pub', who: q.name, what: 'kill' }); checkWin(s); }
        else { q.alive = true; q.cause = null; q.when = null; log(s, { k: 'override', vis: 'pub', who: q.name, what: 'revive' }); }
        ev(s, { type: 'override', who: q.name, what: msg.type }); return null;
      }
      if (msg.type === 'talk') { // +1 minute of daylight, or stop the clock (the narrator opens the vote by hand)
        if (t.stage !== 'day') return null;
        if (msg.add) { t.talkEnd = Math.max(t.talkEnd || now, now) + msg.add * 1000; }
        else { t.talkEnd = msg.sec ? now + msg.sec * 1000 : null; t.talkAt = now; }
        return null;
      }
      if (msg.type === 'ff') { // the narrator skips the comic to its next panel (or its end) for everyone
        if (t.stage !== 'dawn' || !t.strip || !t.stripAt) return 'No comic playing';
        const el = now - t.stripAt, nx = t.strip.panels.find(q => q.at > el + 60), shift = nx ? nx.at - el : Math.max(0, t.strip.ms - el);
        t.stripAt -= shift; if (t.stripEnd) t.stripEnd = Math.max(now, t.stripEnd - shift);
        ev(s, { type: 'ff' }); return null;
      }
      if (msg.type === 'vote') { // the narrator can enter a vote for someone (a raised hand at the table)
        if (t.stage !== 'vote' && t.stage !== 'elect') return 'Voting is closed';
        const v = byName(s, msg.voter); if (!v || !v.alive) return 'They cannot vote';
        if (t.stage === 'vote' && noVote(s, v.name)) return 'They sit out this vote';
        if (msg.target !== '-' && (!byName(s, msg.target) || !byName(s, msg.target).alive)) return 'Pick someone alive';
        t.votes[v.name] = msg.target; ev(s, { type: 'voted', n: Object.keys(t.votes).length }); return null;
      }
      if (msg.type !== 'next') return 'Not a move';
      const err = stepError(s, now); if (err) return err;
      snapshot(s);
      switch (t.stage) {
        case 'deal': startNight(s, now); break;
        case 'wake': dawn(s, now); break;
        case 'sleep': nextNightStage(s, now); break;
        case 'guard': if (!fakeStep(s, 'guard')) { log(s, { k: 'guard', vis: 'god', who: t.n.guard }); stat(s, aliveRole(s, 'guard')[0], 'guarded'); } nextNightStage(s, now); break;
        case 'wolves': log(s, { k: 'wolves', vis: 'god', who: t.n.wolf, who2: t.n.wolf2 || null, by: aliveWolves(s) }); nextNightStage(s, now); break;
        case 'thief': if (!fakeStep(s, 'thief')) { steal(s, t.n.steal); t.queue = NIGHT.filter(k => stepOn(s, k) && (!fakeStep(s, k) || !opts(s).reveal || k === 'thief')); } nextNightStage(s, now); break; // the card he took may wake tonight
        case 'wseer': if (!fakeStep(s, 'wseer') && t.n.wsee) { t.wseen.push({ who: t.n.wsee, role: roleOf(s, t.n.wsee), night: t.night }); log(s, { k: 'wsee', vis: 'god', who: t.n.wsee, role: roleOf(s, t.n.wsee) }); } nextNightStage(s, now); break;
        case 'cupid': if (!fakeStep(s, 'cupid')) { t.lovers = t.n.love.slice(0, 2); log(s, { k: 'lovers', vis: 'god', who: t.lovers.slice() }); } nextNightStage(s, now); break;
        case 'wild': if (!fakeStep(s, 'wild')) { t.model = t.n.model; log(s, { k: 'model', vis: 'god', who: t.model }); } nextNightStage(s, now); break;
        case 'fox': if (!fakeStep(s, 'fox')) { log(s, { k: 'fox', vis: 'god', who: t.n.fox, wolf: t.n.foxRes }); if (!t.n.foxRes) t.foxOff = true; } nextNightStage(s, now); break;
        case 'white': if (!fakeStep(s, 'white') && t.n.white) log(s, { k: 'white', vis: 'god', who: t.n.white }); nextNightStage(s, now); break;
        case 'piper': nextNightStage(s, now); break;
        case 'elect': closeElect(s, now); break;
        case 'heir': passSash(s, now); break;
        case 'goat': passGoat(s, now); break;
        case 'witch':
          if (!fakeStep(s, 'witch')) {
            if (t.n.heal && t.heal) { t.heal = false; log(s, { k: 'heal', vis: 'god', who: t.n.wolf }); }
            else if (canHeal(s)) log(s, { k: 'noheal', vis: 'god', who: t.n.wolf });
            if (t.n.poison && t.poison) { t.poison = false; log(s, { k: 'poison', vis: 'god', who: t.n.poison }); }
            else if (t.poison) log(s, { k: 'nopoison', vis: 'god' });
          }
          nextNightStage(s, now); break;
        case 'seer': if (!fakeStep(s, 'seer')) log(s, { k: 'seer', vis: 'god', who: t.n.seer, wolf: looksWolf(s, t.n.seer) }); nextNightStage(s, now); break;
        case 'dawn': afterDeaths(s, 'day', now); break;
        case 'hunter': shoot(s, now); break;
        case 'day': openVote(s, now); break;
        case 'vote': closeVote(s, now); break;
        case 'verdict': afterDeaths(s, 'night', now); break;
        default: return 'Nothing to do';
      }
      return null;
    }

    // Ăn Trộm swaps his card for a spare one (0 or 1), or keeps it (null)
    function steal(s, i) {
      const t = s.ms, th = t.thiefOf; if (t.thiefDone || !th) return;
      t.thiefDone = true;
      if (i === 0 || i === 1) { const took = t.spares[i]; t.spares[i] = 'thief'; t.roles[th] = took; log(s, { k: 'steal', vis: 'god', who: th, took }); }
      else log(s, { k: 'steal', vis: 'god', who: th, took: null });
    }
    function shoot(s, now) {
      const t = s.ms, h = t.hunter, x = t.n.shot || null; t.hunter = null;
      log(s, { k: 'shot', vis: 'pub', by: h, who: x, role: x && opts(s).reveal ? roleOf(s, x) : null });
      ev(s, { type: 'shot', by: h, who: x, role: x && opts(s).reveal ? roleOf(s, x) : null });
      if (x) kill(s, x, 'hunter');
      afterDeaths(s, t.hunterThen, now);
    }

    /* ---------- the game narrates (online: everyone on their own phone, talking on a call) ----------
       Night: the guard, the wolves and the seer act at the same time (the wolves see each other's picks and must agree on
       one person, or nobody is eaten); then the witch. Each step has a clock and a minimum length, so the time it takes
       never tells who is alive. By day the transitions that need everyone's attention are checkpoints: everyone taps
       (Đã xem, Bỏ phiếu ngay, Đi ngủ), with a clock that taps for whoever is away. The comic plays at each phone's pace. */
    const DEAL_MS = 90000, ACT_MS = 45000, ACT_MIN = 12000, WITCH_MS = 30000, WITCH_MIN = 7000, HUNTER_MS = 30000, VOTE_MS = 75000, VOTE_GRACE = 2500, SLEEP_MS = 45000, WOLF_SETTLE = 3000;
    const aliveWolves = s => alive(s).filter(n => isWolf(s, n));
    const charmable = s => alive(s).filter(n => roleOf(s, n) !== 'piper' && s.ms.charmed.indexOf(n) < 0);
    function wolfAgreed(s) { const t = s.ms, w = aliveWolves(s), x = w.length && t.wp[w[0]]; return x && w.every(n => t.wp[n] === x) ? x : null; }
    // who still has to act tonight (online), step by step (the same steps the night board shows)
    const ACT_STEPS = ['guard', 'seer', 'fox', 'thief', 'wseer', 'cupid', 'wild', 'piper', 'white', 'wolves'];
    function stepWaiting(s, k) {
      const t = s.ms, n = t.n, first = t.night === 1, one = r => alive(s).filter(x => roleOf(s, x) === r && hasPower(s, x));
      if (k === 'guard') return n.guard ? [] : one('guard');
      if (k === 'seer') return n.seer ? [] : one('seer');
      if (k === 'fox') return t.foxOff || n.fox ? [] : one('fox');
      if (k === 'thief') return first && !t.thiefDone ? one('thief') : [];
      if (k === 'wseer') return n.wsee ? [] : one('wseer');
      if (k === 'cupid') return first && !t.loveLocked ? one('cupid') : [];
      if (k === 'wild') return first && !n.model ? one('wild') : [];
      if (k === 'piper') return !n.charmLocked && charmable(s).length ? one('piper') : [];
      if (k === 'white') return t.night % 2 === 0 && aliveWolves(s).length > 1 && n.white === undefined ? one('white') : [];
      return t.bites.length < t.need ? aliveWolves(s) : [];
    }
    const actWaiting = s => [].concat.apply([], ACT_STEPS.map(k => stepWaiting(s, k)));
    /* The night board (23 Dec): everybody without a job follows the night on their phone: which role is up, what it is choosing,
       who is done. Never a name, a pick, or whether the role is still alive: a dead role (roles hidden) "chooses" for a random
       while like a real one, and the night waits for the whole board; a real one shows as done a moment after the tap, never before
       its own random earliest time, so neither a hand nor a fast ✓ tells anything. s: 0 choosing, 1 done; at: when it turns to done (never sent to the phones). */
    // every row, real or not, gets the same earliest time to turn (a fast tap proves nothing); one in four of the empty ones is slow, like a person thinking
    const FEED_MIN = [4000, 12000], FEED_SLOW = [12000, 24000], FEED_LAG = [500, 2500], span = r => r[0] + rnd(r[1] - r[0]);
    function startFeed(s, now) {
      const t = s.ms, deck = t.deck || Object.keys(t.roles).map(n => t.roles[n]), inDeck = k => k === 'wolves' || deck.indexOf(STEP_ROLE[k]) >= 0;
      t.feed = NIGHT.filter(k => inDeck(k) && !(t.night > 1 && (k === 'thief' || k === 'cupid' || k === 'wild')) && !(k === 'white' && t.night % 2) &&
        !(t.powerless && POWER[STEP_ROLE[k]]) && !(opts(s).reveal && k !== 'wolves' && !t.spares && !aliveRole(s, STEP_ROLE[k]).length)).sort((a, b) => (a === 'witch') - (b === 'witch'))
        .map(k => k === 'witch' ? { k, s: 0, at: null } : stepWaiting(s, k).length ? { k, s: 0, at: null, min: now + span(FEED_MIN) } : { k, s: 0, at: now + span(rnd(4) ? FEED_MIN : FEED_SLOW) });
    }
    // a step that has just been done gets its moment on the board; then the board turns over when that moment comes
    function feedTick(s, now) {
      const t = s.ms; let ch = false; if (t.stage !== 'act') return false;
      (t.feed || []).forEach(f => {
        if (f.k === 'witch' || f.s) return;
        if (!f.at && !stepWaiting(s, f.k).length) f.at = Math.max(now + span(FEED_LAG), f.min || 0);
        if (f.at && now >= f.at) { f.s = 1; ch = true; ev(s, { type: 'nstep', k: f.k }); }
      });
      return ch;
    }
    const boardDone = s => (s.ms.feed || []).every(f => f.k === 'witch' || f.s);
    function actDone(s, now) { return !actWaiting(s).length; } // the pack presses Cắn (or the clock bites for them if they agree)
    const witchDone = s => { const t = s.ms, n = t.n; return !aliveRole(s, 'witch').length || t.powerless || ((!canHeal(s) || n.heal !== undefined) && (!t.poison || n.poison !== undefined)); };
    function autoAct(s, name, p, msg, now) { // false = not an auto-mode move (fall through to the shared ones)
      const t = s.ms, n = t.n, r = roleOf(s, name), o = opts(s), live = x => byName(s, x) && byName(s, x).alive;
      if (msg.type === 'night') {
        const k = msg.key, v = msg.val == null || msg.val === '' ? null : msg.val;
        if (t.stage === 'goat') {
          if (name !== t.goatBy || (k !== 'goat' && k !== 'goatlock')) return 'Not now';
          const l = t.n.goat = (t.n.goat || []).slice();
          if (k === 'goatlock') { if (!l.length) return 'Pick at least one'; passGoat(s, now); return null; }
          const i = l.indexOf(v); if (i >= 0) { l.splice(i, 1); return null; } if (!live(v)) return 'Pick someone alive'; l.push(v); return null;
        }
        if (t.stage === 'heir') {
          if (k !== 'heir' || name !== t.heir) return 'Not now';
          if (v && (!live(v) || v === name)) return 'Pick someone alive';
          t.n.heir = v; passSash(s, now); return null;
        }
        if (t.stage === 'hunter') {
          if (k !== 'shot' || name !== t.hunter) return 'Not now';
          if (v && (!live(v) || v === name)) return 'Pick someone alive';
          t.n.shot = v; shoot(s, now); return null;
        }
        if (!p.alive) return 'The dead sleep';
        if (t.stage === 'act') {
          if ((k === 'guard' || k === 'seer') && !hasPower(s, name)) return 'The village has lost its powers';
          if (k === 'guard' && r === 'guard') {
            if (!live(v)) return 'Pick someone alive';
            if (v === t.lastGuard) return 'Not the same person two nights in a row';
            if (!o.guardSelf && v === name) return 'The bodyguard cannot protect themselves';
            n.guard = v; return null;
          }
          if (k === 'wolf' && isWolf(s, name)) {
            if (!live(v) || isWolf(s, v)) return 'Pick someone alive who is not a wolf';
            if (t.bites.length >= t.need) return 'The pack has bitten';
            if (t.bites.indexOf(v) >= 0) return 'Already bitten tonight';
            const before = wolfAgreed(s); t.wp[name] = v; const now2 = wolfAgreed(s);
            if (now2 && now2 !== before) { t.wAt = now; ev(s, { type: 'wagree' }); } else if (!now2) t.wAt = null;
            return null;
          }
          if (k === 'steal' && r === 'thief' && t.night === 1) { if (t.thiefDone) return 'Already chosen'; const i = v === null ? null : +v; if (i !== null && i !== 0 && i !== 1) return 'Card 1, card 2 or keep'; if (i === null && mustSteal(s)) return 'Both are wolves: take one'; steal(s, i); return null; }
          if (k === 'wsee' && r === 'wseer') { if (n.wsee) return 'You have looked tonight'; if (!live(v) || v === name) return 'Pick someone else'; n.wsee = v; t.wseen.push({ who: v, role: roleOf(s, v), night: t.night }); log(s, { k: 'wsee', vis: 'god', who: v, role: roleOf(s, v) }); return null; }
          if (k === 'bite' && isWolf(s, name)) {
            const w = wolfAgreed(s); if (!w) return 'The whole pack must pick the same person';
            if (t.bites.length >= t.need) return null;
            t.bites.push(w); t.biteAt = now; t.wp = {}; ev(s, { type: 'wbite', n: t.bites.length }); return null; // Sói Con's revenge: a second round
          }
          if (!hasPower(s, name) && POWER[r]) return 'The village has lost its powers';
          if (k === 'love' && r === 'cupid' && t.night === 1) {
            const l = n.love = (n.love || []).slice(), i = l.indexOf(v); if (l.length >= 2 && t.loveLocked) return 'Already linked';
            if (i >= 0) { l.splice(i, 1); return null; } if (!live(v)) return 'Pick someone alive';
            if (l.length >= 2) l.shift(); l.push(v); if (l.length === 2 && msg.lock) { t.lovers = l.slice(); t.loveLocked = true; log(s, { k: 'lovers', vis: 'god', who: l.slice() }); } return null;
          }
          if (k === 'lovelock' && r === 'cupid' && t.night === 1) { const l = n.love || []; if (t.loveLocked) return 'Already linked'; if (l.length !== 2) return 'Pick two people'; t.lovers = l.slice(); t.loveLocked = true; log(s, { k: 'lovers', vis: 'god', who: l.slice() }); return null; }
          if (k === 'charmlock' && r === 'piper') { const l = n.charm || []; if (n.charmLocked) return 'Already charmed tonight'; if (!l.length || l.length < Math.min(2, charmable(s).length)) return 'Pick two people'; n.charmLocked = true; return null; }
          if (k === 'model' && r === 'wild' && t.night === 1) { if (n.model) return 'Already chosen'; if (!live(v) || v === name) return 'Pick someone else'; n.model = t.model = v; log(s, { k: 'model', vis: 'god', who: v }); return null; }
          if (k === 'fox' && r === 'fox') {
            if (t.foxOff) return 'Your nose has gone'; if (n.fox) return 'You have sniffed tonight'; if (!live(v) || v === name) return 'Pick someone else';
            n.fox = v; n.foxNb = neighbours(s, v); n.foxRes = [v].concat(n.foxNb).some(x => looksWolf(s, x)); log(s, { k: 'fox', vis: 'god', who: v, wolf: n.foxRes }); return null;
          }
          if (k === 'charm' && r === 'piper') {
            const l = n.charm = (n.charm || []).slice(), i = l.indexOf(v); if (n.charmLocked) return 'Already charmed tonight';
            if (i >= 0) { l.splice(i, 1); return null; } if (charmable(s).indexOf(v) < 0) return 'Someone not charmed yet';
            if (l.length >= 2) l.shift(); l.push(v); if (msg.lock && l.length >= Math.min(2, charmable(s).length)) n.charmLocked = true; return null;
          }
          if (k === 'peek' && r === 'girl') { // Cô Bé hé mắt: while she holds, she watches the pack choose; every second held is a risk
            const w = aliveWolves(s); if (!w.length) return 'Nobody to see';
            const pk = n.peek = n.peek || { ms: 0, on: null, order: shuffle(w.slice()) };
            if (msg.val === false || msg.val === 0) { if (pk.on != null) { pk.ms += Math.max(0, now - pk.on); pk.on = null; } return null; } // eyes shut again
            if (pk.on == null) pk.on = now; return null;
          }
          if (k === 'white' && r === 'white') {
            if (t.night % 2) return 'Only every second night'; if (n.white !== undefined) return 'Already decided';
            if (v && (!live(v) || !isWolf(s, v) || v === name)) return 'Only another wolf'; n.white = v || null; if (v) log(s, { k: 'white', vis: 'god', who: v }); return null;
          }
          if (k === 'seer' && r === 'seer') {
            if (n.seer) return 'You have looked tonight';
            if (!live(v) || v === name) return 'Pick someone else';
            n.seer = v; t.seen.push({ who: v, wolf: looksWolf(s, v), night: t.night }); return null;
          }
          if (k === 'fox' || k === 'charm' || k === 'love' || k === 'model' || k === 'peek' || k === 'white') {
            return 'Not your turn';
          }
          return 'Not your turn';
        }
        if (t.stage === 'witch' && r === 'witch') {
          if (k === 'heal') { if (!canHeal(s)) return 'Nothing to heal'; n.heal = !!msg.val; return null; }
          if (k === 'poison') { if (!t.poison) return 'The poison is used up'; if (v && (!live(v) || v === name)) return 'Pick someone else'; n.poison = v; return null; }
        }
        return 'Not your turn';
      }
      if (msg.type === 'vready') { if (t.stage !== 'day' || !p.alive) return 'Not now'; if (t.vready.indexOf(name) < 0) { t.vready.push(name); ev(s, { type: 'cp', who: name }); } return null; }
      if (msg.type === 'sleep') { if (t.stage !== 'verdict' || !p.alive) return 'Not now'; if (t.sleepy.indexOf(name) < 0) { t.sleepy.push(name); ev(s, { type: 'cp', who: name }); } return null; }
      return false;
    }
    function resolveAct(s, now) {
      const t = s.ms, n = t.n, w = wolfAgreed(s);
      if (n.guard && !aliveRole(s, 'guard').length) n.guard = null;
      if (n.guard) { log(s, { k: 'guard', vis: 'god', who: n.guard }); stat(s, aliveRole(s, 'guard')[0], 'guarded'); }
      if (w && t.bites.length < t.need) t.bites.push(w); // the clock bites for a pack that agreed but never pressed Cắn
      n.wolf = t.bites[0] || null; n.wolf2 = t.bites[1] || null;
      if (n.peek) { // her eyes close with the night; the longer she watched, the likelier they saw her
        const pk = n.peek, ms = peekMs(pk, now); pk.seen = peekSeen(s, pk, now); pk.ms = ms; pk.on = null; pk.who = pk.seen[0] || null;
        pk.caught = ms > 0 && Math.random() < Math.min(.85, ms / 1000 * PEEK_RISK);
        log(s, { k: 'peek', vis: 'god', who: pk.who, seen: pk.seen.slice(), ms: Math.round(ms), caught: pk.caught });
      }
      if (n.peek && n.peek.caught) { const g = aliveRole(s, 'girl')[0]; if (g) { n.girl = g; if (n.wolf2 === g) n.wolf2 = null; if (n.wolf === g) n.wolf = n.wolf2 || null; else if (!n.wolf2) n.wolf = null; else n.wolf2 = null; } } // caught: she dies in place of one victim
      if (t.night === 1 && !t.thiefDone) { const sp = t.spares || []; steal(s, mustSteal(s) ? rnd(2) : null); } // the thief out of time keeps his card (or takes a wolf when he must)
      if (t.night === 1 && (n.love || []).length === 2 && !t.lovers) { t.lovers = n.love.slice(); log(s, { k: 'lovers', vis: 'god', who: t.lovers.slice() }); }
      if (t.night === 1 && !t.lovers && aliveRole(s, 'cupid').length) { const a = alive(s), x = shuffle(a.slice()).slice(0, 2); if (x.length === 2) { t.lovers = x; log(s, { k: 'lovers', vis: 'god', who: x, lot: true }); } } // Cupid out of time: the arrows fly anyway
      if (t.night === 1 && !t.model && aliveRole(s, 'wild').length) { const c = alive(s).filter(x => roleOf(s, x) !== 'wild'); t.model = n.model = c[rnd(c.length)]; log(s, { k: 'model', vis: 'god', who: t.model, lot: true }); }
      if (n.fox && !n.foxRes) t.foxOff = true;
      if (n.wolf) log(s, { k: 'wolves', vis: 'god', who: n.wolf, who2: n.wolf2, by: aliveWolves(s) });
      else log(s, { k: 'wolfsplit', vis: 'god', picks: Object.assign({}, t.wp) });
      if (n.seer) log(s, { k: 'seer', vis: 'god', who: n.seer, wolf: looksWolf(s, n.seer) });
      if (!hasRole(s, 'witch') || (opts(s).reveal && !aliveRole(s, 'witch').length) || t.powerless) { dawn(s, now); return; }
      // the witch's turn always takes a while, even when she is dead or has nothing to decide (so nobody can tell)
      t.stage = 'witch'; t.stageAt = now; t.stageEnd = now + WITCH_MS;
      t.witchMin = now + WITCH_MIN + rnd(7000) + (witchDone(s) && !rnd(4) ? rnd(9000) : 0); // a witch who answers fast, one with nothing left and a dead one take the same time
    }
    function resolveWitch(s, now) {
      const t = s.ms;
      if (aliveRole(s, 'witch').length) {
        if (t.n.heal && t.heal && canHeal(s)) { t.heal = false; log(s, { k: 'heal', vis: 'god', who: t.n.wolf }); }
        else { t.n.heal = false; if (canHeal(s)) log(s, { k: 'noheal', vis: 'god', who: t.n.wolf }); }
        if (t.n.poison && t.poison) { t.poison = false; log(s, { k: 'poison', vis: 'god', who: t.n.poison }); }
        else { t.n.poison = null; if (t.poison) log(s, { k: 'nopoison', vis: 'god' }); }
      } else { t.n.heal = false; t.n.poison = null; }
      dawn(s, now);
    }
    function autoStep(s, now) {
      const t = s.ms; if (!t || !t.auto || s.phase !== 'play') return false;
      let changed = feedTick(s, now);
      for (let guard = 0; guard < 8 && s.phase === 'play'; guard++) {
        const st = t.stage, end = t.stageEnd && now >= t.stageEnd, a = alive(s);
        if (st === 'deal' && (end || s.players.every(p => t.ready.indexOf(p.name) >= 0))) startNight(s, now);
        else if (st === 'act' && (end || (now >= t.stageAt + ACT_MIN && actDone(s, now) && boardDone(s)))) resolveAct(s, now);
        else if (st === 'witch' && (end || (now >= t.witchMin && witchDone(s)))) resolveWitch(s, now);
        else if (st === 'dawn' && now >= (t.stripEnd || 0)) { t.stageEnd = null; afterDeaths(s, 'day', now); }
        else if (st === 'hunter' && end) { t.n.shot = null; shoot(s, now); }
        else if (st === 'goat' && end) passGoat(s, now);
        else if (st === 'heir' && end) { const c = alive(s); t.n.heir = c[rnd(c.length)] || null; passSash(s, now); }
        else if (st === 'elect' && (end || (a.every(n => t.votes[n]) && now >= t.lastVoteAt + VOTE_GRACE))) closeElect(s, now);
        else if (st === 'day' && ((t.talkEnd && now >= t.talkEnd) || a.every(n => t.vready.indexOf(n) >= 0))) openVote(s, now);
        else if (st === 'vote' && (end || (a.every(n => t.votes[n] || noVote(s, n)) && now >= t.lastVoteAt + VOTE_GRACE))) closeVote(s, now);
        else if (st === 'verdict' && (end || (a.every(n => t.sleepy.indexOf(n) >= 0) && now >= t.verdictAt + VERDICT_MS))) afterDeaths(s, 'night', now);
        else break;
        changed = true;
      }
      return changed;
    }
    function autoDue(s) {
      const t = s.ms; if (!t || !t.auto || s.phase !== 'play') return [];
      const out = [], a = alive(s), st = t.stage;
      if (t.stageEnd) out.push(t.stageEnd);
      if (st === 'act') (t.feed || []).forEach(f => { if (f.k === 'witch' || f.s) return; if (f.at) out.push(f.at); else if (!stepWaiting(s, f.k).length) out.push(f.min || t.stageAt); });
      if (st === 'act' && actDone(s) && boardDone(s)) out.push(Math.max(t.stageAt + ACT_MIN, (t.biteAt || 0) + WOLF_SETTLE));
      if (st === 'witch' && witchDone(s)) out.push(t.witchMin);
      if (st === 'dawn' && t.stripEnd) out.push(t.stripEnd);
      if ((st === 'vote' || st === 'elect') && a.every(n => t.votes[n] || (st === 'vote' && noVote(s, n)))) out.push(t.lastVoteAt + VOTE_GRACE);
      if (st === 'verdict' && a.every(n => t.sleepy.indexOf(n) >= 0)) out.push(t.verdictAt + VERDICT_MS);
      return out;
    }

    function tick(s, now) { // sunset: the vote opens; after the game, the auto replay steps on
      const t = s.ms;
      if (t && t.auto && s.phase === 'play') return autoStep(s, now);
      if (t && s.phase === 'over' && t.replay && t.replay.auto && t.replay.next && now >= t.replay.next) {
        t.replay.i++; if (t.replay.i >= t.log.length - 1) { t.replay.i = t.log.length - 1; t.replay.auto = false; t.replay.next = null; } else t.replay.next = now + REPLAY_MS;
        return true;
      }
      if (s.phase === 'play' && t && t.stage === 'dawn' && t.stripEnd && opts(s).stripWait && now >= t.stripEnd) { afterDeaths(s, 'day', now); return true; } // the comic has played: straight on to the day (no undo step: undo goes back to before the comic)
      if (s.phase !== 'play' || !t || t.stage !== 'day' || !t.talkEnd || now < t.talkEnd) return false;
      snapshot(s); openVote(s, now); return true;
    }
    const due = s => s.ms && s.ms.auto ? autoDue(s) : (s.ms && s.phase === 'play' && s.ms.stage === 'dawn' && s.ms.stripEnd && opts(s).stripWait ? [s.ms.stripEnd] : s.ms && s.phase === 'play' && s.ms.stage === 'day' && s.ms.talkEnd ? [s.ms.talkEnd] : s.ms && s.phase === 'over' && s.ms.replay && s.ms.replay.next ? [s.ms.replay.next] : []);
    // who the game is waiting on: the narrator, plus whoever has not seen their card / voted yet
    function needed(s) {
      const t = s.ms; if (s.phase !== 'play' || !t) return [];
      if (t.auto) {
        const a = alive(s), st = t.stage, not = l => a.filter(n => l.indexOf(n) < 0);
        if (st === 'deal') return s.players.filter(p => t.ready.indexOf(p.name) < 0).map(p => p.name);
        if (st === 'act') return actWaiting(s).filter((x, i, l) => l.indexOf(x) === i);
        if (st === 'heir') return t.heir ? [t.heir] : [];
        if (st === 'goat') return t.goatBy ? [t.goatBy] : [];
        if (st === 'elect') return a.filter(n => !t.votes[n]);
        if (st === 'witch') return witchDone(s) ? [] : aliveRole(s, 'witch');
        if (st === 'hunter') return t.hunter ? [t.hunter] : [];
        if (st === 'day') return not(t.vready);
        if (st === 'vote') return a.filter(n => !t.votes[n] && !noVote(s, n));
        if (st === 'goat') return t.goatBy ? [t.goatBy] : [];
        if (st === 'verdict') return not(t.sleepy);
        return [];
      }
      if (t.stage === 'deal') return s.players.filter(p => t.ready.indexOf(p.name) < 0).map(p => p.name).concat([t.narrator]);
      if (t.stage === 'vote' || t.stage === 'elect') return alive(s).filter(n => !t.votes[n] && !(t.stage === 'vote' && noVote(s, n))).concat([t.narrator]);
      return [t.narrator];
    }
    /* Bots (the DEMO room's, and simulations): players read their card and vote; a bot narrator runs the whole script. */
    function botMove(s, name) {
      const t = s.ms; if (!t || s.phase !== 'play') return null;
      const a = alive(s), others = a.filter(n => n !== name), pick = l => l.length ? l[rnd(l.length)] : null;
      if (t.auto) {
        const me = byName(s, name), r = roleOf(s, name), st = t.stage;
        if (st === 'deal') return t.ready.indexOf(name) < 0 ? { type: 'ready' } : null;
        if (st === 'hunter') return t.hunter === name ? { type: 'night', key: 'shot', val: Math.random() < 0.9 ? pick(others) : null } : null;
        if (st === 'heir') return t.heir === name ? { type: 'night', key: 'heir', val: pick(a) } : null;
        if (st === 'goat') { if (t.goatBy !== name) return null; const l = t.n.goat || [], c = a.filter(n => l.indexOf(n) < 0); return l.length >= Math.min(2, a.length) || !c.length ? { type: 'night', key: 'goatlock' } : { type: 'night', key: 'goat', val: pick(c) }; }
        if (st === 'elect' && me && me.alive && !t.votes[name]) return { type: 'vote', target: Math.random() < .2 ? name : pick(a) };
        if (!me || !me.alive) return null;
        if (st === 'act') {
          if (r === 'guard' && !t.n.guard) return { type: 'night', key: 'guard', val: pick(a.filter(n => n !== t.lastGuard && (opts(s).guardSelf || n !== name))) };
          if (r === 'seer' && !t.n.seer) return { type: 'night', key: 'seer', val: pick(others) };
          if (isWolf(s, name) && t.bites.length < t.need) { const mate = aliveWolves(s).filter(n => n !== name).map(n => t.wp[n]).find(x => x && byName(s, x).alive && t.bites.indexOf(x) < 0), want = mate || (t.wp[name] && t.bites.indexOf(t.wp[name]) < 0 ? t.wp[name] : null) || pick(a.filter(n => !isWolf(s, n) && t.bites.indexOf(n) < 0)); if (want && t.wp[name] !== want) return { type: 'night', key: 'wolf', val: want }; if (wolfAgreed(s) && Math.random() < .5) return { type: 'night', key: 'bite' }; }
          if (r === 'thief' && t.night === 1 && !t.thiefDone) return { type: 'night', key: 'steal', val: mustSteal(s) ? rnd(2) : [0, 1, null][rnd(3)] };
          if (r === 'wseer' && !t.n.wsee) return { type: 'night', key: 'wsee', val: pick(others.filter(n => !isWolf(s, n))) || pick(others) };
          if (!hasPower(s, name)) return null;
          if (r === 'cupid' && t.night === 1 && !t.loveLocked) { const l = t.n.love || []; return l.length === 2 ? { type: 'night', key: 'lovelock' } : { type: 'night', key: 'love', val: pick(a.filter(n => l.indexOf(n) < 0)) }; }
          if (r === 'wild' && t.night === 1 && !t.n.model) return { type: 'night', key: 'model', val: pick(others) };
          if (r === 'fox' && !t.foxOff && !t.n.fox) return { type: 'night', key: 'fox', val: pick(others) };
          if (r === 'piper' && !t.n.charmLocked && charmable(s).length) { const l = t.n.charm || [], c = charmable(s).filter(n => l.indexOf(n) < 0); return l.length >= Math.min(2, charmable(s).length) ? { type: 'night', key: 'charmlock' } : c.length ? { type: 'night', key: 'charm', val: pick(c) } : null; }
          if (r === 'girl') { const pk = t.n.peek; if (!pk && Math.random() < .5) return { type: 'night', key: 'peek', val: true }; if (pk && pk.on != null && Math.random() < .3) return { type: 'night', key: 'peek', val: false }; }
          if (r === 'white' && t.night % 2 === 0 && t.n.white === undefined && aliveWolves(s).length > 1) return { type: 'night', key: 'white', val: Math.random() < .5 ? pick(aliveWolves(s).filter(n => n !== name)) : null };
          return null;
        }
        if (st === 'witch' && r === 'witch') {
          if (canHeal(s) && t.n.heal === undefined) return { type: 'night', key: 'heal', val: Math.random() < 0.4 };
          if (t.poison && t.n.poison === undefined) return { type: 'night', key: 'poison', val: Math.random() < 0.2 ? pick(others) : null };
          return null;
        }
        if (st === 'day') return t.vready.indexOf(name) < 0 ? { type: 'vready' } : null;
        if (st === 'vote' && !t.votes[name] && !noVote(s, name)) { const pool = isWolf(s, name) ? others.filter(n => !isWolf(s, n)) : others; return { type: 'vote', target: Math.random() < 0.1 ? '-' : (pick(pool) || '-') }; }
        if (st === 'verdict') return t.sleepy.indexOf(name) < 0 ? { type: 'sleep' } : null;
        return null;
      }
      if (name !== t.narrator) {
        if (t.stage === 'deal' && t.ready.indexOf(name) < 0) return { type: 'ready' };
        if ((t.stage === 'vote' || t.stage === 'elect') && byName(s, name) && byName(s, name).alive && !t.votes[name] && !(t.stage === 'vote' && noVote(s, name))) {
          if (t.stage === 'elect') return { type: 'vote', target: pick(a) };
          const pool = isWolf(s, name) ? others.filter(n => !isWolf(s, n)) : others;
          return { type: 'vote', target: Math.random() < 0.1 ? '-' : (pick(pool) || '-') };
        }
        return null;
      }
      const fake = NIGHT.indexOf(t.stage) >= 0 && fakeStep(s, t.stage);
      if (t.stage === 'dawn' && stepError(s, Date.now())) return null; // let the comic play
      if (!fake) {
        if (t.stage === 'deal' && t.ready.length < s.players.length) return null;
        if (t.stage === 'guard' && !t.n.guard) return { type: 'set', key: 'guard', val: pick(a.filter(n => n !== t.lastGuard && (opts(s).guardSelf || roleOf(s, n) !== 'guard'))) };
        if (t.stage === 'wolves' && !t.n.wolf && a.some(n => !isWolf(s, n))) return { type: 'set', key: 'wolf', val: pick(a.filter(n => !isWolf(s, n))) };
        if (t.stage === 'wolves' && t.need > 1 && !t.n.wolf2) { const c = a.filter(n => !isWolf(s, n) && n !== t.n.wolf); if (c.length) return { type: 'set', key: 'wolf2', val: pick(c) }; }
        if (t.stage === 'thief' && t.n.steal === undefined) return { type: 'set', key: 'steal', val: mustSteal(s) ? rnd(2) : [0, 1, null][rnd(3)] };
        if (t.stage === 'wseer' && !t.n.wsee) return { type: 'set', key: 'wsee', val: pick(a.filter(n => !isWolf(s, n))) || pick(a.filter(n => roleOf(s, n) !== 'wseer')) };
        if (t.stage === 'cupid' && (t.n.love || []).length < 2) return { type: 'set', key: 'love', val: pick(a.filter(n => (t.n.love || []).indexOf(n) < 0)) };
        if (t.stage === 'wild' && !t.n.model) return { type: 'set', key: 'model', val: pick(a.filter(n => roleOf(s, n) !== 'wild')) };
        if (t.stage === 'fox' && !t.n.fox) return { type: 'set', key: 'fox', val: pick(a.filter(n => roleOf(s, n) !== 'fox')) };
        if (t.stage === 'white' && t.n.white === undefined) { const c = aliveWolves(s).filter(n => roleOf(s, n) !== 'white'); return { type: 'set', key: 'white', val: Math.random() < .5 && c.length ? pick(c) : null }; }
        if (t.stage === 'piper' && (t.n.charm || []).length < Math.min(2, charmable(s).length)) return { type: 'set', key: 'charm', val: pick(charmable(s).filter(n => (t.n.charm || []).indexOf(n) < 0)) };
        if (t.stage === 'heir' && t.n.heir === undefined) return { type: 'set', key: 'heir', val: pick(a) };
        if (t.stage === 'witch' && t.n.heal === undefined && canHeal(s)) return { type: 'set', key: 'heal', val: Math.random() < 0.4 };
        if (t.stage === 'witch' && t.n.poison === undefined && t.poison) return { type: 'set', key: 'poison', val: Math.random() < 0.2 ? pick(a.filter(n => roleOf(s, n) !== 'witch')) : null };
        if (t.stage === 'seer' && !t.n.seer) return { type: 'set', key: 'seer', val: pick(a.filter(n => roleOf(s, n) !== 'seer')) };
        if (t.stage === 'hunter' && t.n.shot == null) return { type: 'set', key: 'shot', val: Math.random() < 0.9 ? pick(a.filter(n => n !== t.hunter)) : null };
        if ((t.stage === 'vote' || t.stage === 'elect') && a.some(n => !t.votes[n] && !(t.stage === 'vote' && noVote(s, n)))) return null;
        if (t.stage === 'goat' && !(t.n.goat || []).length) return { type: 'set', key: 'goat', val: pick(a) };
      }
      return { type: 'next' };
    }
    function kick(s, name) {
      const t = s.ms, p = byName(s, name);
      if (s.phase !== 'play' || !t || !p) return 'Cannot remove';
      if (name === t.narrator) return 'The narrator runs the game: end it instead';
      if (p.alive) { kill(s, name, 'left'); t.hunter = null; if (t.n && t.n[t.stage] === name) delete t.n[t.stage]; log(s, { k: 'override', vis: 'pub', who: name, what: 'left' }); checkWin(s); }
      return null;
    }

    /* ---------- what one phone (or the big screen, name = null) may see ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const t = s.ms || {}, o = opts(s), me = name ? byName(s, name) : null, narr = !!name && name === t.narrator;
      const over = s.phase === 'over', myRole = me ? t.roles[name] : null;
      const god = narr || over || (me && !me.alive && o.deadSee);
      const wolfMates = name && t.roles && t.roles[name] && isWolf(s, name) ? Object.keys(t.roles).filter(n => isWolf(s, n) && n !== name) : [];
      const roleShown = n => god ? (t.roles || {})[n] : (n === name ? myRole : (wolfMates.indexOf(n) >= 0 ? 'wolf' : n === t.idiotOut ? 'idiot' : (o.reveal && byName(s, n) && !byName(s, n).alive ? (t.roles || {})[n] : null)));
      const pubVotes = t.stage === 'vote' && !god ? null : t.votes;
      const task = t.auto && name ? taskOf(s, name, now) : null;
      return {
        gameId: 'masoi', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        narrator: t.narrator || narratorOf(s), isNarrator: narr, god: !!god,
        players: s.players.map(p => ({ name: p.name, alive: p.alive, when: p.alive ? null : p.when || null, role: roleShown(p.name), cause: god ? p.cause || null : null, place: p.place, ready: (t.ready || []).indexOf(p.name) >= 0, voted: !!(t.votes || {})[p.name] })),
        role: myRole, wolves: wolfMates, alive: me ? me.alive : null, turned: !!(name && (t.turned || {})[name]),
        lover: name && t.lovers ? lover(s, name) : null, lovers: god || (name && t.lovers && t.lovers.indexOf(name) >= 0) || (myRole === 'cupid' && t.lovers) ? t.lovers || null : null,
        model: god || myRole === 'wild' ? t.model || null : null, charmed: god || myRole === 'piper' || (name && (t.charmed || []).indexOf(name) >= 0) ? (t.charmed || []).slice() : null,
        twins: myRole === 'twins' ? Object.keys(t.roles || {}).filter(n => t.roles[n] === 'twins' && n !== name) : null, spares: (myRole === 'thief' && !t.thiefDone) || god ? t.spares || null : null, thiefDone: !!t.thiefDone,
        wseen: myRole === 'wseer' || god ? (t.wseen || []).slice() : [], rust: god ? t.rust || null : null, tannerWin: t.tannerWin || null,
        mayor: t.mayor || null, heir: t.heir || null, idiotOut: t.idiotOut || null, goatBy: t.goatBy || null, goatBan: t.goatBan ? t.goatBan.slice() : null, goatPicks: t.stage === 'goat' && god ? (t.n.goat || []).slice() : null, powerless: !!t.powerless, foxOff: myRole === 'fox' || god ? !!t.foxOff : null, need: t.need || 1,
        stage: t.stage, night: t.night || 0, day: t.day || 0, setup: t.setup || {},
        // the narrator's working state (and everyone's at the end)
        n: narr ? Object.assign({}, t.n) : null, lastGuard: narr ? t.lastGuard : null, potions: narr || over ? { heal: t.heal, poison: t.poison } : null,
        hunter: t.hunter || null, fake: narr && NIGHT.indexOf(t.stage) >= 0 ? fakeStep(s, t.stage) : false, rage: narr ? (t.need || 1) > 1 : false, turnedList: god ? Object.keys(t.turned || {}) : null, elderHit: god ? !!t.elderHit : null,
        stepErr: narr ? stepError(s, now) : null, canUndo: narr && (t.hist || []).length > 0,
        strip: t.stage === 'dawn' || t.stage === 'hunter' && t.hunterThen === 'day' ? t.strip || null : null, stripEl: t.stripAt ? now - t.stripAt : null, stripLeft: t.stripEnd ? Math.max(0, t.stripEnd - now) : 0,
        pins: [].concat.apply([], Object.keys(t.pins || {}).map(by => t.pins[by].map(q => ({ t: q.t, dead: !!q.dead, mine: by === name })))),
        auto: !!t.auto, board: t.auto && (t.stage === 'act' || t.stage === 'witch') ? (t.feed || []).map(f => ({ k: f.k, s: f.k === 'witch' ? (t.stage === 'witch' ? 0 : -1) : t.stage === 'witch' ? 1 : f.s })) : null, boardAgo: t.stageAt ? now - t.stageAt : 0, task, seen: t.auto && myRole === 'seer' ? (t.seen || []).slice() : [], stageLeft: t.auto && t.stageEnd ? Math.max(0, t.stageEnd - now) : null, stageTotal: t.auto && t.stageEnd && t.stageAt ? t.stageEnd - t.stageAt : null,
        vready: (t.vready || []).slice(), sleepy: (t.sleepy || []).slice(), verdictEl: t.verdictAt && (t.stage === 'verdict' || t.stage === 'hunter') ? now - t.verdictAt : null,
        pinCap: me && t.setup ? pinCap(s) - ((t.pins || {})[name] || []).filter(q => q.dead).length : 0, verdictLeft: t.stage === 'verdict' && o.stripWait && t.verdictAt ? Math.max(0, t.verdictAt + VERDICT_MS - now) : 0,
        votes: pubVotes || null, votedN: Object.keys(t.votes || {}).length, voters: alive(s).filter(n => !(t.stage === 'vote' && noVote(s, n))).length, myVote: me ? (t.votes || {})[name] || null : null,
        verdict: t.verdict || null, deaths: t.deaths || [], talkMs: t.talkEnd ? Math.max(0, t.talkEnd - now) : null, talkTotal: t.talkEnd && t.talkAt ? t.talkEnd - t.talkAt : null,
        winner: t.winner || null, log: (t.log || []).filter(e => god || e.vis === 'pub'), replay: over && t.replay ? Object.assign({}, t.replay) : null,
        events: s.events.slice(), awards: s.awards || null, hand: [], notices: [], handNo: t.day || 0
      };
    }

    // what this player has to do right now when the game narrates (only their own phone sees it)
    function taskOf(s, name, now) {
      now = now || Date.now();
      const t = s.ms, n = t.n || {}, me = byName(s, name), r = roleOf(s, name), o = opts(s); if (!me) return null;
      if (t.stage === 'hunter' && t.hunter === name) return { kind: 'hunter', pick: n.shot || null };
      if (t.stage === 'heir' && t.heir === name) return { kind: 'heir', pick: n.heir || null };
      if (t.stage === 'goat' && t.goatBy === name) return { kind: 'goat', picks: (n.goat || []).slice() };
      if (!me.alive) return null;
      if (t.stage === 'act') {
        const pw = hasPower(s, name), list = [];
        if (isWolf(s, name)) { const w = aliveWolves(s), picks = {}; w.forEach(x => { if (t.wp[x]) picks[x] = t.wp[x]; }); list.push({ kind: 'wolf', peeking: !!(n.peek && n.peek.on != null), picks, agreed: wolfAgreed(s), pack: w, bites: t.bites.slice(), need: t.need, bitten: t.bites[t.bites.length - 1] || null, done: t.bites.length >= t.need }); }
        if (!pw && POWER[r]) return { kind: 'powerless' };
        if (r === 'guard') list.unshift({ kind: 'guard', pick: n.guard || null, last: t.lastGuard || null, self: !!o.guardSelf });
        if (r === 'seer') list.unshift({ kind: 'seer', pick: n.seer || null, wolf: n.seer ? looksWolf(s, n.seer) : null });
        if (r === 'fox') list.unshift({ kind: 'fox', off: !!t.foxOff, pick: n.fox || null, nb: n.foxNb || null, wolf: n.fox ? !!n.foxRes : null });
        if (r === 'thief' && t.night === 1 && !t.thiefDone) list.unshift({ kind: 'thief', spares: (t.spares || []).slice(), must: mustSteal(s) });
        if (r === 'wseer') list.push({ kind: 'wseer', pick: n.wsee || null, role: n.wsee ? roleOf(s, n.wsee) : null });
        if (r === 'cupid' && t.night === 1) list.unshift({ kind: 'cupid', picks: (n.love || []).slice(), done: !!t.loveLocked });
        if (r === 'wild' && t.night === 1) list.unshift({ kind: 'wild', pick: n.model || null });
        if (r === 'piper') list.unshift({ kind: 'piper', picks: (n.charm || []).slice(), done: !!n.charmLocked, charmed: t.charmed.slice(), left: charmable(s).length });
        if (r === 'girl') { const pk = n.peek, on = !!(pk && pk.on != null), ms = peekMs(pk, now), w = aliveWolves(s), picks = {};
          if (on) w.forEach(x => { if (t.wp[x]) picks[x] = t.wp[x]; }); // only while her eyes are open: who points at whom
          list.unshift({ kind: 'girl', on, ms: Math.round(ms), seen: peekSeen(s, pk, now), pack: w.length, risk: Math.min(.85, ms / 1000 * PEEK_RISK), picks: on ? picks : null, agreed: on ? wolfAgreed(s) : null }); }
        if (r === 'white' && t.night % 2 === 0 && aliveWolves(s).length > 1) list.push({ kind: 'white', pick: n.white === undefined ? '?' : n.white });
        return list.length > 1 ? Object.assign(list[0], { also: list.slice(1) }) : list[0] || null;
      }
      if (t.stage === 'witch' && r === 'witch' && hasPower(s, name)) return { kind: 'witch', victim: t.heal ? n.wolf || null : null, canHeal: canHeal(s), heal: n.heal === undefined ? null : n.heal, poison: n.poison === undefined ? '?' : n.poison, potions: { heal: t.heal, poison: t.poison }, self: !!o.witchSelf };
      return null;
    }

    return { DEFAULTS, ROLES, EXTRA, TEAM, PACK, NIGHT, autoWolves, roleList, start, again, act, tick, due, needed, botMove, kick, view, story, POOL };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.MaSoi = make(root.Engine);
})(this);
