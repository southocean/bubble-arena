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
    const DEFAULTS = { wolves: 0, seer: 1, guard: 1, witch: 1, hunter: 1, reveal: 0, guardSelf: 1, witchSelf: 1, deadSee: 0, narrator: '', talk: 180, vote: 'half', stripWait: 1, auto: 0 }; // auto 1 = the game narrates (online play: no narrator, night roles act on their phones) // vote: half = quá bán, most = most votes; stripWait 0 = tests // talk: seconds of daylight before the vote opens by itself (0 = the narrator opens it)
    const ROLES = ['wolf', 'villager', 'seer', 'guard', 'witch', 'hunter'];
    const TEAM = { wolf: 'wolves', villager: 'village', seer: 'village', guard: 'village', witch: 'village', hunter: 'village' };
    const NIGHT = ['guard', 'wolves', 'witch', 'seer'];
    const REPLAY_MS = 3500; // auto replay: one step every 3.5 s // who wakes, in order (wolves = the wolf role)
    const STEP_ROLE = { guard: 'guard', wolves: 'wolf', witch: 'witch', seer: 'seer' };
    const DAY = ['dawn', 'hunter', 'day', 'vote', 'verdict']; // when the village is awake (pins work)
    const rnd = n => Math.floor(Math.random() * n);
    function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    const opts = s => Object.assign({}, DEFAULTS, s.msOpts || {});
    const byName = (s, n) => s.players.find(p => p.name === n);
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 40) s.events.shift(); }
    const stat = (s, n, k, v) => { const st = (s.stats = s.stats || {})[n] || (s.stats[n] = {}); st[k] = (st[k] || 0) + (v == null ? 1 : v); };
    const autoWolves = n => (n <= 5 ? 1 : n <= 8 ? 2 : n <= 11 ? 3 : 4);
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const narratorOf = s => { const o = opts(s), names = E.seatOrder(s); if (o.auto) return null; return names.indexOf(o.narrator) >= 0 ? o.narrator : (hostOf(s) || names[0]); };

    /* The roles for a table of n players (the narrator not counted): wolves, then the special roles that are on, the rest villagers. */
    function roleList(s, n) {
      const o = opts(s), w = Math.max(1, Math.min(o.wolves || autoWolves(n), Math.floor((n - 1) / 2)));
      const special = ['seer', 'guard', 'witch', 'hunter'].filter(r => o[r]);
      while (special.length && w + special.length > n - 1) special.pop(); // keep at least one plain villager
      const list = Array(w).fill('wolf').concat(special);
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
      const roles = shuffle(roleList(s, players.length));
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = players.map(n => ({ name: n, alive: true, place: null }));
      s.ms = { narrator, roles: {}, stage: 'deal', ready: [], night: 0, day: 0, queue: [], n: {}, lastGuard: null, heal: true, poison: true,
        hunter: null, hunterThen: null, votes: {}, verdict: null, deaths: [], log: [], winner: null, hist: [], talkEnd: null, setup: roleCount(roles),
        auto, wp: {}, vready: [], sleepy: [], seen: [], stageAt: auto ? Date.now() : null, stageEnd: auto ? Date.now() + DEAL_MS : null };
      players.forEach((n, i) => { s.ms.roles[n] = roles[i]; });
      ev(s, { type: 'deal' });
      return null;
    }
    const pinCap = s => Math.max(1, (s.ms.setup || {}).wolf || 1); // one pin per wolf in the game
    const roleCount = roles => roles.reduce((o, r) => (o[r] = (o[r] || 0) + 1, o), {});
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.ms = null; return E.again(s); }

    const alive = s => s.players.filter(p => p.alive).map(p => p.name);
    const roleOf = (s, n) => s.ms.roles[n];
    const isWolf = (s, n) => roleOf(s, n) === 'wolf';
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
    const BEAT_MS = { set: 1800, prowl: 1800, twist: 2600, chaos: 2600, quiet: 3200, false: 3200, gone: 3400, more: 3200, many: 3400, after: 2600 };
    const VERDICT_MS = 6000; // the vote result stays up at least this long before night can fall
    const REVEAL = { quiet: 1, false: 1, gone: 1, more: 1, many: 1 };
    const PAUSE = 700; // a breath before a reveal (longer right after the brawl panel)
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
      panels.forEach((p, k) => { if (REVEAL[p.b]) at += PAUSE + ((panels[k - 1] || {}).b === 'chaos' ? 900 : 0); p.at = at; at += BEAT_MS[p.b]; });
      return { arc, path: pick[1], panels, ms: at + 600, seed: rnd(1e9) };
    }

    /* ---------- the night ---------- */
    function startNight(s, now) {
      const t = s.ms, o = opts(s);
      t.night++; t.n = {}; t.votes = {}; t.verdict = null; t.wp = {}; t.wAt = null; t.sleepy = []; t.vready = [];
      if (t.auto) { // the game narrates: the guard, the wolves and the seer act together on their phones, then the witch
        now = now || Date.now(); t.stage = 'act'; t.stageAt = now; t.stageEnd = now + ACT_MS; t.queue = [];
        log(s, { k: 'night', vis: 'pub' }); ev(s, { type: 'night', n: t.night }); return;
      }
      // a role that died is still called when roles stay secret (so nobody can tell), and skipped when they are revealed
      t.queue = NIGHT.filter(k => hasRole(s, STEP_ROLE[k]) && (aliveRole(s, STEP_ROLE[k]).length || !o.reveal));
      t.stage = 'sleep';
      log(s, { k: 'night', vis: 'pub' });
      ev(s, { type: 'night', n: t.night });
    }
    // a step is "fake" when its role is dead: the narrator calls it, waits a little, and moves on
    const fakeStep = (s, k) => !aliveRole(s, STEP_ROLE[k]).length;
    function nextNightStage(s, now) {
      const t = s.ms;
      const i = t.stage === 'sleep' ? 0 : t.queue.indexOf(t.stage) + 1;
      if (i < t.queue.length) { t.stage = t.queue[i]; return; }
      t.stage = 'wake'; // the narrator wakes the village first, so everyone is looking when the comic starts
    }
    function dawn(s, now) {
      const t = s.ms, n = t.n, o = opts(s), dead = [];
      // the wolves' victim dies unless the guard stood at their door or the witch healed them
      if (n.wolf && n.wolf !== n.guard && !n.heal) dead.push({ name: n.wolf, cause: 'wolf' });
      else if (n.wolf) log(s, { k: 'saved', vis: 'god', who: n.wolf, by: n.wolf === n.guard ? 'guard' : 'witch' });
      if (n.poison && dead.every(d => d.name !== n.poison)) dead.push({ name: n.poison, cause: 'poison' });
      t.lastGuard = n.guard || null;
      t.stage = 'dawn'; t.day++;
      t.deaths = dead.map(d => d.name);
      t.strip = story(t.deaths); t.stripAt = now || Date.now(); t.stripEnd = t.stripAt + (opts(s).stripWait ? t.strip.ms : 0);
      log(s, { k: 'dawn', vis: 'pub', dead: dead.map(d => ({ name: d.name, role: o.reveal ? roleOf(s, d.name) : null })) });
      dead.forEach(d => kill(s, d.name, d.cause));
      ev(s, { type: 'dawn', dead: dead.map(d => ({ name: d.name, role: o.reveal ? roleOf(s, d.name) : null })), day: t.day });
    }
    function kill(s, name, cause) {
      const p = byName(s, name); if (!p || !p.alive) return;
      p.alive = false; p.cause = cause; p.diedOn = s.ms.day || 1;
      const pins = s.ms.pins || {}; delete pins[name]; Object.keys(pins).forEach(k => pins[k].forEach(q => { if (q.t === name) q.dead = true; })); // the dead keep no pins; a pin on the dead is spent
      log(s, { k: 'death', vis: 'god', who: name, cause, role: roleOf(s, name) });
      if (roleOf(s, name) === 'hunter') s.ms.hunter = name;
    }
    // after deaths: the hunter shoots first, then the game may be over
    function afterDeaths(s, then, now) {
      const t = s.ms;
      if (t.hunter) { t.hunterThen = then; t.stage = 'hunter'; t.n.shot = t.auto ? undefined : null; if (t.auto) { t.stageAt = now || Date.now(); t.stageEnd = t.stageAt + HUNTER_MS; } return; }
      if (checkWin(s)) return;
      if (then === 'day') startDay(s, now || Date.now());
      else startNight(s, now);
    }
    function checkWin(s) {
      const t = s.ms, a = alive(s), w = a.filter(n => isWolf(s, n)).length, rest = a.length - w;
      const win = !w ? 'village' : w >= rest ? 'wolves' : null;
      if (!win) return false;
      t.winner = win; t.stage = 'end';
      s.players.forEach(p => { p.place = TEAM[roleOf(s, p.name)] === win ? 1 : 2; if (TEAM[roleOf(s, p.name)] === win && roleOf(s, p.name) === 'wolf') stat(s, p.name, 'wolfWins'); stat(s, p.name, 'role-' + roleOf(s, p.name)); if (p.alive) stat(s, p.name, 'survived'); });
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
      Object.keys(t.votes).forEach(v => { const x = t.votes[v]; if (x && x !== '-') tally[x] = (tally[x] || 0) + 1; });
      const top = Math.max(0, ...Object.values(tally)), lead = Object.keys(tally).filter(n => tally[n] === top);
      const need = opts(s).vote === 'most' ? 1 : Math.floor(alive(s).length / 2) + 1; // quá bán: more than half of everyone alive
      const out = top >= need && lead.length === 1 ? lead[0] : null;
      t.verdict = { out, tally, votes: Object.assign({}, t.votes), tie: lead.length > 1 && top > 0 ? lead : null, need, short: !out && lead.length === 1 && top > 0 ? lead[0] : null };
      t.stage = 'verdict';
      log(s, { k: 'vote', vis: 'pub', votes: Object.assign({}, t.votes), out, tie: t.verdict.tie, need, short: t.verdict.short, role: out && opts(s).reveal ? roleOf(s, out) : null });
      ev(s, { type: 'verdict', out, votes: Object.assign({}, t.votes), tie: t.verdict.tie, short: t.verdict.short, role: out && opts(s).reveal ? roleOf(s, out) : null });
      t.verdictAt = now || Date.now(); t.sleepy = [];
      if (t.auto) { t.stageAt = t.verdictAt; t.stageEnd = t.verdictAt + SLEEP_MS; }
      if (out) { kill(s, out, 'vote'); stat(s, out, 'votedOut'); }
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
      if (t.stage === 'witch' && canHeal(s) && n.heal === undefined) return 'Does the witch save ' + n.wolf + '? Yes or no';
      if (t.stage === 'witch' && t.poison && n.poison === undefined) return 'Does the witch use the poison? Pick someone, or No';
      if (t.stage === 'guard') {
        if (!n.guard) return 'Who does the bodyguard protect?';
        if (n.guard === t.lastGuard) return 'Not the same person two nights in a row';
        if (!o.guardSelf && roleOf(s, n.guard) === 'guard') return 'The bodyguard cannot protect themselves';
      }
      if (t.stage === 'wolves' && !n.wolf) return 'Who do the wolves pick?';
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
          if (t.stage !== 'vote') return 'Voting is closed';
          if (!p.alive) return 'The dead do not vote';
          const x = msg.target;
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
        const ok = { guard: ['guard'], wolves: ['wolf'], witch: ['heal', 'poison'], seer: ['seer'], hunter: ['shot'] }[t.stage] || [];
        if (ok.indexOf(k) < 0) return 'Nothing to fill in now';
        if (k === 'heal') { if (!t.heal && v) return 'The heal potion is used up'; if (v && !opts(s).witchSelf && roleOf(s, t.n.wolf) === 'witch') return 'The witch cannot heal herself'; t.n.heal = !!v; return null; }
        if (v !== null && (!byName(s, v) || !byName(s, v).alive)) return 'Pick someone alive';
        if (k === 'poison' && v && !t.poison) return 'The poison is used up';
        if (k === 'wolf' && v && isWolf(s, v)) return 'Wolves do not eat wolves';
        if (k === 'seer' && v && roleOf(s, v) === 'seer') return 'The seer checks someone else';
        if (k === 'shot' && v === t.hunter) return 'Someone else';
        t.n[k] = v; return null;
      }
      if (msg.type === 'kill' || msg.type === 'revive') { // the narrator's override (a mistake at the table, a house rule)
        const q = byName(s, msg.name); if (!q) return 'No such player';
        snapshot(s);
        if (msg.type === 'kill') { kill(s, q.name, 'narrator'); t.hunter = null; log(s, { k: 'override', vis: 'pub', who: q.name, what: 'kill' }); checkWin(s); }
        else { q.alive = true; q.cause = null; log(s, { k: 'override', vis: 'pub', who: q.name, what: 'revive' }); }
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
        if (t.stage !== 'vote') return 'Voting is closed';
        const v = byName(s, msg.voter); if (!v || !v.alive) return 'They cannot vote';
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
        case 'wolves': log(s, { k: 'wolves', vis: 'god', who: t.n.wolf, by: aliveRole(s, 'wolf') }); nextNightStage(s, now); break;
        case 'witch':
          if (!fakeStep(s, 'witch')) {
            if (t.n.heal && t.heal) { t.heal = false; log(s, { k: 'heal', vis: 'god', who: t.n.wolf }); }
            else if (canHeal(s)) log(s, { k: 'noheal', vis: 'god', who: t.n.wolf });
            if (t.n.poison && t.poison) { t.poison = false; log(s, { k: 'poison', vis: 'god', who: t.n.poison }); }
            else if (t.poison) log(s, { k: 'nopoison', vis: 'god' });
          }
          nextNightStage(s, now); break;
        case 'seer': if (!fakeStep(s, 'seer')) log(s, { k: 'seer', vis: 'god', who: t.n.seer, wolf: isWolf(s, t.n.seer) }); nextNightStage(s, now); break;
        case 'dawn': afterDeaths(s, 'day', now); break;
        case 'hunter': shoot(s, now); break;
        case 'day': openVote(s, now); break;
        case 'vote': closeVote(s, now); break;
        case 'verdict': afterDeaths(s, 'night', now); break;
        default: return 'Nothing to do';
      }
      return null;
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
    const aliveWolves = s => aliveRole(s, 'wolf');
    function wolfAgreed(s) { const t = s.ms, w = aliveWolves(s), x = w.length && t.wp[w[0]]; return x && w.every(n => t.wp[n] === x) ? x : null; }
    function actDone(s, now) {
      const t = s.ms, n = t.n;
      if (aliveRole(s, 'guard').length && !n.guard) return false;
      if (aliveRole(s, 'seer').length && !n.seer) return false;
      return !!wolfAgreed(s) && t.wAt != null && now >= t.wAt + WOLF_SETTLE;
    }
    const witchDone = s => { const t = s.ms, n = t.n; return !aliveRole(s, 'witch').length || ((!canHeal(s) || n.heal !== undefined) && (!t.poison || n.poison !== undefined)); };
    function autoAct(s, name, p, msg, now) { // false = not an auto-mode move (fall through to the shared ones)
      const t = s.ms, n = t.n, r = roleOf(s, name), o = opts(s), live = x => byName(s, x) && byName(s, x).alive;
      if (msg.type === 'night') {
        const k = msg.key, v = msg.val == null || msg.val === '' ? null : msg.val;
        if (t.stage === 'hunter') {
          if (k !== 'shot' || name !== t.hunter) return 'Not now';
          if (v && (!live(v) || v === name)) return 'Pick someone alive';
          t.n.shot = v; shoot(s, now); return null;
        }
        if (!p.alive) return 'The dead sleep';
        if (t.stage === 'act') {
          if (k === 'guard' && r === 'guard') {
            if (!live(v)) return 'Pick someone alive';
            if (v === t.lastGuard) return 'Not the same person two nights in a row';
            if (!o.guardSelf && v === name) return 'The bodyguard cannot protect themselves';
            n.guard = v; return null;
          }
          if (k === 'wolf' && r === 'wolf') {
            if (!live(v) || isWolf(s, v)) return 'Pick someone alive who is not a wolf';
            const before = wolfAgreed(s); t.wp[name] = v; const now2 = wolfAgreed(s);
            if (now2 && now2 !== before) { t.wAt = now; ev(s, { type: 'wagree' }); } else if (!now2) t.wAt = null;
            return null;
          }
          if (k === 'seer' && r === 'seer') {
            if (n.seer) return 'You have looked tonight';
            if (!live(v) || v === name) return 'Pick someone else';
            n.seer = v; t.seen.push({ who: v, wolf: isWolf(s, v), night: t.night }); return null;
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
      n.wolf = w || null;
      if (w) log(s, { k: 'wolves', vis: 'god', who: w, by: aliveWolves(s) });
      else log(s, { k: 'wolfsplit', vis: 'god', picks: Object.assign({}, t.wp) });
      if (n.seer) log(s, { k: 'seer', vis: 'god', who: n.seer, wolf: isWolf(s, n.seer) });
      if (!hasRole(s, 'witch') || (opts(s).reveal && !aliveRole(s, 'witch').length)) { dawn(s, now); return; }
      // the witch's turn always takes a while, even when she is dead or has nothing to decide (so nobody can tell)
      t.stage = 'witch'; t.stageAt = now; t.stageEnd = now + WITCH_MS;
      t.witchMin = now + WITCH_MIN + (witchDone(s) ? rnd(7000) : 0);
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
      let changed = false;
      for (let guard = 0; guard < 8 && s.phase === 'play'; guard++) {
        const st = t.stage, end = t.stageEnd && now >= t.stageEnd, a = alive(s);
        if (st === 'deal' && (end || s.players.every(p => t.ready.indexOf(p.name) >= 0))) startNight(s, now);
        else if (st === 'act' && (end || (now >= t.stageAt + ACT_MIN && actDone(s, now)))) resolveAct(s, now);
        else if (st === 'witch' && (end || (now >= t.witchMin && witchDone(s)))) resolveWitch(s, now);
        else if (st === 'dawn' && now >= (t.stripEnd || 0)) { t.stageEnd = null; afterDeaths(s, 'day', now); }
        else if (st === 'hunter' && end) { t.n.shot = null; shoot(s, now); }
        else if (st === 'day' && ((t.talkEnd && now >= t.talkEnd) || a.every(n => t.vready.indexOf(n) >= 0))) openVote(s, now);
        else if (st === 'vote' && (end || (a.every(n => t.votes[n]) && now >= t.lastVoteAt + VOTE_GRACE))) closeVote(s, now);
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
      if (st === 'act') { const ok = (!aliveRole(s, 'guard').length || t.n.guard) && (!aliveRole(s, 'seer').length || t.n.seer) && wolfAgreed(s) && t.wAt != null; if (ok) out.push(Math.max(t.stageAt + ACT_MIN, t.wAt + WOLF_SETTLE)); }
      if (st === 'witch' && witchDone(s)) out.push(t.witchMin);
      if (st === 'dawn' && t.stripEnd) out.push(t.stripEnd);
      if (st === 'vote' && a.every(n => t.votes[n])) out.push(t.lastVoteAt + VOTE_GRACE);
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
      if (s.phase !== 'play' || !t || t.stage !== 'day' || !t.talkEnd || now < t.talkEnd) return false;
      snapshot(s); openVote(s, now); return true;
    }
    const due = s => s.ms && s.ms.auto ? autoDue(s) : (s.ms && s.phase === 'play' && s.ms.stage === 'day' && s.ms.talkEnd ? [s.ms.talkEnd] : s.ms && s.phase === 'over' && s.ms.replay && s.ms.replay.next ? [s.ms.replay.next] : []);
    // who the game is waiting on: the narrator, plus whoever has not seen their card / voted yet
    function needed(s) {
      const t = s.ms; if (s.phase !== 'play' || !t) return [];
      if (t.auto) {
        const a = alive(s), st = t.stage, not = l => a.filter(n => l.indexOf(n) < 0);
        if (st === 'deal') return s.players.filter(p => t.ready.indexOf(p.name) < 0).map(p => p.name);
        if (st === 'act') { const w = wolfAgreed(s) ? [] : aliveWolves(s); return aliveRole(s, 'guard').filter(() => !t.n.guard).concat(aliveRole(s, 'seer').filter(() => !t.n.seer), w); }
        if (st === 'witch') return witchDone(s) ? [] : aliveRole(s, 'witch');
        if (st === 'hunter') return t.hunter ? [t.hunter] : [];
        if (st === 'day') return not(t.vready);
        if (st === 'vote') return a.filter(n => !t.votes[n]);
        if (st === 'verdict') return not(t.sleepy);
        return [];
      }
      if (t.stage === 'deal') return s.players.filter(p => t.ready.indexOf(p.name) < 0).map(p => p.name).concat([t.narrator]);
      if (t.stage === 'vote') return alive(s).filter(n => !t.votes[n]).concat([t.narrator]);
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
        if (!me || !me.alive) return null;
        if (st === 'act') {
          if (r === 'guard' && !t.n.guard) return { type: 'night', key: 'guard', val: pick(a.filter(n => n !== t.lastGuard && (opts(s).guardSelf || n !== name))) };
          if (r === 'seer' && !t.n.seer) return { type: 'night', key: 'seer', val: pick(others) };
          if (r === 'wolf') { const mate = aliveWolves(s).filter(n => n !== name).map(n => t.wp[n]).find(x => x && byName(s, x).alive), want = mate || t.wp[name] || pick(a.filter(n => !isWolf(s, n))); return t.wp[name] === want ? null : { type: 'night', key: 'wolf', val: want }; }
          return null;
        }
        if (st === 'witch' && r === 'witch') {
          if (canHeal(s) && t.n.heal === undefined) return { type: 'night', key: 'heal', val: Math.random() < 0.4 };
          if (t.poison && t.n.poison === undefined) return { type: 'night', key: 'poison', val: Math.random() < 0.2 ? pick(others) : null };
          return null;
        }
        if (st === 'day') return t.vready.indexOf(name) < 0 ? { type: 'vready' } : null;
        if (st === 'vote' && !t.votes[name]) { const pool = isWolf(s, name) ? others.filter(n => !isWolf(s, n)) : others; return { type: 'vote', target: Math.random() < 0.1 ? '-' : (pick(pool) || '-') }; }
        if (st === 'verdict') return t.sleepy.indexOf(name) < 0 ? { type: 'sleep' } : null;
        return null;
      }
      if (name !== t.narrator) {
        if (t.stage === 'deal' && t.ready.indexOf(name) < 0) return { type: 'ready' };
        if (t.stage === 'vote' && byName(s, name) && byName(s, name).alive && !t.votes[name]) {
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
        if (t.stage === 'wolves' && !t.n.wolf) return { type: 'set', key: 'wolf', val: pick(a.filter(n => !isWolf(s, n))) };
        if (t.stage === 'witch' && t.n.heal === undefined && canHeal(s)) return { type: 'set', key: 'heal', val: Math.random() < 0.4 };
        if (t.stage === 'witch' && t.n.poison === undefined && t.poison) return { type: 'set', key: 'poison', val: Math.random() < 0.2 ? pick(a.filter(n => roleOf(s, n) !== 'witch')) : null };
        if (t.stage === 'seer' && !t.n.seer) return { type: 'set', key: 'seer', val: pick(a.filter(n => roleOf(s, n) !== 'seer')) };
        if (t.stage === 'hunter' && t.n.shot == null) return { type: 'set', key: 'shot', val: Math.random() < 0.9 ? pick(a.filter(n => n !== t.hunter)) : null };
        if (t.stage === 'vote' && a.some(n => !t.votes[n])) return null;
      }
      return { type: 'next' };
    }
    function kick(s, name) {
      const t = s.ms, p = byName(s, name);
      if (s.phase !== 'play' || !t || !p) return 'Cannot remove';
      if (name === t.narrator) return 'The narrator runs the game: end it instead';
      if (p.alive) { kill(s, name, 'left'); t.hunter = null; log(s, { k: 'override', vis: 'pub', who: name, what: 'left' }); checkWin(s); }
      return null;
    }

    /* ---------- what one phone (or the big screen, name = null) may see ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const t = s.ms || {}, o = opts(s), me = name ? byName(s, name) : null, narr = !!name && name === t.narrator;
      const over = s.phase === 'over', myRole = me ? t.roles[name] : null;
      const god = narr || over || (me && !me.alive && o.deadSee);
      const wolfMates = myRole === 'wolf' ? Object.keys(t.roles || {}).filter(n => t.roles[n] === 'wolf' && n !== name) : [];
      const roleShown = n => god ? (t.roles || {})[n] : (n === name ? myRole : (wolfMates.indexOf(n) >= 0 ? 'wolf' : (o.reveal && byName(s, n) && !byName(s, n).alive ? (t.roles || {})[n] : null)));
      const pubVotes = t.stage === 'vote' && !god ? null : t.votes;
      const task = t.auto && name ? taskOf(s, name) : null;
      return {
        gameId: 'masoi', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        narrator: t.narrator || narratorOf(s), isNarrator: narr, god: !!god,
        players: s.players.map(p => ({ name: p.name, alive: p.alive, role: roleShown(p.name), cause: god ? p.cause || null : null, place: p.place, ready: (t.ready || []).indexOf(p.name) >= 0, voted: !!(t.votes || {})[p.name] })),
        role: myRole, wolves: wolfMates, alive: me ? me.alive : null,
        stage: t.stage, night: t.night || 0, day: t.day || 0, setup: t.setup || {},
        // the narrator's working state (and everyone's at the end)
        n: narr ? Object.assign({}, t.n) : null, lastGuard: narr ? t.lastGuard : null, potions: narr || over ? { heal: t.heal, poison: t.poison } : null,
        hunter: t.hunter || null, fake: narr && NIGHT.indexOf(t.stage) >= 0 ? fakeStep(s, t.stage) : false,
        stepErr: narr ? stepError(s, now) : null, canUndo: narr && (t.hist || []).length > 0,
        strip: t.stage === 'dawn' || t.stage === 'hunter' && t.hunterThen === 'day' ? t.strip || null : null, stripEl: t.stripAt ? now - t.stripAt : null, stripLeft: t.stripEnd ? Math.max(0, t.stripEnd - now) : 0,
        pins: [].concat.apply([], Object.keys(t.pins || {}).map(by => t.pins[by].map(q => ({ t: q.t, dead: !!q.dead, mine: by === name })))),
        auto: !!t.auto, task, seen: t.auto && myRole === 'seer' ? (t.seen || []).slice() : [], stageLeft: t.auto && t.stageEnd ? Math.max(0, t.stageEnd - now) : null, stageTotal: t.auto && t.stageEnd && t.stageAt ? t.stageEnd - t.stageAt : null,
        vready: (t.vready || []).slice(), sleepy: (t.sleepy || []).slice(), verdictEl: t.verdictAt && (t.stage === 'verdict' || t.stage === 'hunter') ? now - t.verdictAt : null,
        pinCap: me && t.setup ? pinCap(s) - ((t.pins || {})[name] || []).filter(q => q.dead).length : 0, verdictLeft: t.stage === 'verdict' && o.stripWait && t.verdictAt ? Math.max(0, t.verdictAt + VERDICT_MS - now) : 0,
        votes: pubVotes || null, votedN: Object.keys(t.votes || {}).length, voters: alive(s).length, myVote: me ? (t.votes || {})[name] || null : null,
        verdict: t.verdict || null, deaths: t.deaths || [], talkMs: t.talkEnd ? Math.max(0, t.talkEnd - now) : null, talkTotal: t.talkEnd && t.talkAt ? t.talkEnd - t.talkAt : null,
        winner: t.winner || null, log: (t.log || []).filter(e => god || e.vis === 'pub'), replay: over && t.replay ? Object.assign({}, t.replay) : null,
        events: s.events.slice(), awards: s.awards || null, hand: [], notices: [], handNo: t.day || 0
      };
    }

    // what this player has to do right now when the game narrates (only their own phone sees it)
    function taskOf(s, name) {
      const t = s.ms, n = t.n || {}, me = byName(s, name), r = roleOf(s, name), o = opts(s); if (!me) return null;
      if (t.stage === 'hunter' && t.hunter === name) return { kind: 'hunter', pick: n.shot || null };
      if (!me.alive) return null;
      if (t.stage === 'act') {
        if (r === 'guard') return { kind: 'guard', pick: n.guard || null, last: t.lastGuard || null, self: !!o.guardSelf };
        if (r === 'wolf') { const w = aliveWolves(s), picks = {}; w.forEach(x => { if (t.wp[x]) picks[x] = t.wp[x]; }); return { kind: 'wolf', picks, agreed: wolfAgreed(s), pack: w }; }
        if (r === 'seer') return { kind: 'seer', pick: n.seer || null, wolf: n.seer ? isWolf(s, n.seer) : null };
      }
      if (t.stage === 'witch' && r === 'witch') return { kind: 'witch', victim: n.wolf || null, canHeal: canHeal(s), heal: n.heal === undefined ? null : n.heal, poison: n.poison === undefined ? '?' : n.poison, potions: { heal: t.heal, poison: t.poison }, self: !!o.witchSelf };
      return null;
    }

    return { DEFAULTS, ROLES, TEAM, NIGHT, autoWolves, roleList, start, again, act, tick, due, needed, botMove, kick, view, story, POOL };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.MaSoi = make(root.Engine);
})(this);
