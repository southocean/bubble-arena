/* Đồng Tâm: the silent rising-cards game (genre: The Mind). Pure state machine on the room (s.dt). Cooperative: the
   whole table wins or loses together.
   Cards 1–100. In màn n everyone holds n cards. Nobody talks: the table lays every card onto one pile, the lake, in
   rising order, in real time, with no turns. The server orders plays by arrival.
     sync     a new màn is dealt; everyone touches their card (Sẵn sàng), or the clock starts it anyway.
     count    3 · 2 · 1 (an engine beat; every ✓ shows), then play.
     play     anyone lays their LOWEST card whenever it feels right. A card laid while someone still holds a lower one
              cracks the lake: one sen (life) is lost and every lower card still held is thrown out, face up.
     fail     an engine beat showing the crack and the thrown cards; then play resumes (or the game is lost at 0 sen).
     vote     someone strikes the chuông (the calm power): everyone must agree (Đồng ý). One "Thôi" or the clock
              cancels it. Agreed: a short beat with every ✓ (agreed), then each player throws out their lowest card face
              up (calm, a beat), and play resumes.
     clear    the màn is done (a perfect màn if nothing cracked); its reward (a sen or a chuông) is added; next màn.
   Real counts: 2 players 12 màn, 3 → 10, 4 → 8; sen = players; 1 chuông; rewards after màn 2 (chuông), 3 (sen),
   5 (chuông), 6 (sen), 8 (chuông), 9 (sen); at most 5 sen and 3 chuông. Option `run`: 'short' (default: 8 / 6 / 6 màn)
   or 'full'.
   No clock while playing: silence is the game. The AFK net: after IDLE_MS of silence the lowest card on the table plays
   itself (always a correct play, so it never punishes; the phones show its badge only after IDLE_SHOW).
   Bots (bot seats and players a bot stands in for, s.away) lay their lowest card after a delay proportional to its gap
   from the pile (plus noise), so they sometimes crack the lake. tick() plays them at the planned moment (due() reports
   it); botMove() returns the same planned move for every other driver (the sims, the harness).
   Browser: window.DongTam = make(window.Engine). Node / server: require(...)(E). */
(function (root) {
  'use strict';

  function make(E) {
    const DEFAULTS = { run: 'short' };
    const OPTS_OK = { run: ['short', 'full'] };
    const LEVELS = { full: { 2: 12, 3: 10, 4: 8 }, short: { 2: 8, 3: 6, 4: 6 } };
    const REWARD = { 2: 'calm', 3: 'life', 5: 'calm', 6: 'life', 8: 'calm', 9: 'life' };
    const MAX_LIVES = 5, MAX_CALM = 3, TOP = 100;
    const SYNC_MS = 9000;      // touch your card; then the màn starts anyway
    const COUNT_MS = 2400;     // 3 · 2 · 1 (every ✓ on screen first: the count is the beat, NAM-NGU §5b)
    const FAIL_MS = 3000;      // the crack and the thrown cards, then play resumes
    const VOTE_MS = 10000;     // the chuông waits this long for everyone's Đồng ý
    const AGREE_MS = 900;      // everyone agreed: every ✓ on screen, the bell rings (the finished beat, NAM-NGU §5b)
    const CALM_MS = 2800;      // the lowest cards turn face up
    const CLEAR_MS = 3200;     // the màn clears (lanterns), the reward lands
    const LAST_MS = 3600;      // the last màn clears before the end screen
    const IDLE_SHOW = 25000, IDLE_MS = 55000; // the AFK net: badge after 25 s of silence, the lowest card plays itself at 55 s
    const PACE_MIN = 700, PACE = 90, NOISE = 0.2, PACE_MAX = 6500; // bots: 0.7 s + 0.09 s per number of gap, × lognormal noise, at most 6.5 s (slower felt like the bots weren't playing)
    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 2; // ≈ N(0, 1)
    const byName = (s, n) => s.players.find(p => p.name === n);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.dtOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const auto = (s, n) => /^bot:/.test(String((s.claims || {})[n] || '')) || !!(s.away && s.away[n]);
    const names = s => s.players.map(p => p.name);
    const left = g => Object.keys(g.hands).reduce((a, n) => a + g.hands[n].length, 0);
    const lowOf = (g, n) => (g.hands[n] && g.hands[n].length ? g.hands[n][0] : null);
    const levelsFor = (run, n) => LEVELS[run === 'full' ? 'full' : 'short'][Math.max(2, Math.min(4, n))];

    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const ns = E.seatOrder(s);
      if (ns.length < 2) return 'Cần ít nhất 2 người';
      if (ns.length > 4) return 'Đồng Tâm dành cho 2–4 người';
      const o = opts(s), n = ns.length;
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = ns.map(nm => ({ name: nm, chips: 0, alive: true, place: null, hand: [] }));
      s.dt = { n, run: o.run === 'full' ? 'full' : 'short', levels: levelsFor(o.run, n), level: 0, lives: n, calm: 1, startLives: n, peak: n,
        stage: null, hands: {}, pile: [], top: 0, out: [], sync: [], votes: {}, calmBy: null, fail: null, perfect: true, asked: 0,
        stageAt: null, deadline: null, lastAt: null, plan: {}, played: {}, autoN: 0, close: [], blunders: [], track: [], calmUsed: 0,
        reward: null, win: null, why: null, winners: [] };
      ns.forEach(nm => { s.dt.played[nm] = 0; });
      log(s, '🤫 Đồng Tâm · ' + n + ' người · ' + s.dt.levels + ' màn');
      deal(s, Date.now());
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.dt = null; return E.again(s); }

    // a new màn: n cards each from a fresh 1–100, sorted (the phone shows them low to high)
    function deal(s, now) {
      const g = s.dt;
      g.level++; g.pile = []; g.top = 0; g.out = []; g.perfect = true; g.fail = null; g.reward = null; g.votes = {}; g.calmBy = null; g.calmCards = null;
      const deck = shuffle(Array.from({ length: TOP }, (_, i) => i + 1));
      names(s).forEach(n => { g.hands[n] = deck.splice(0, g.level).sort((a, b) => a - b); });
      g.stage = 'sync'; g.sync = []; g.stageAt = now; g.deadline = now + SYNC_MS; g.lastAt = null; g.plan = {};
      names(s).forEach(n => { g.plan[n] = { at: now + 600 + rnd(1400), type: 'ready' }; });
      ev(s, { type: 'deal', level: g.level, levels: g.levels });
    }
    function toCount(s, now) {
      const g = s.dt;
      g.stage = 'count'; g.stageAt = now; g.deadline = now + COUNT_MS; g.plan = {};
      ev(s, { type: 'count', level: g.level });
    }
    // play (re)starts: the silence is counted from now, and every seat plans its next card
    function resume(s, now) {
      const g = s.dt;
      g.stage = 'play'; g.stageAt = now; g.deadline = null; g.lastAt = now; g.votes = {}; g.calmBy = null;
      replan(s, now, true);
    }
    // when each seat (if a bot) lays its lowest card: after a delay that grows with the gap from the pile
    function replan(s, now, fresh) {
      const g = s.dt; g.plan = {};
      const holders = names(s).filter(n => g.hands[n].length);
      holders.forEach(n => {
        const c = g.hands[n][0];
        let d;
        if (holders.length === 1) d = 500 + rnd(500); // alone with cards: no reason to wait
        else d = Math.min(PACE_MAX, PACE_MIN + (c - g.top) * PACE * Math.exp(NOISE * gauss()));
        g.plan[n] = { at: now + Math.round(d), type: 'play', c };
      });
      // the chuông: a bot strikes it at the start of a big màn when sen are short (the first bot seat, once a màn)
      if (fresh && g.calm > 0 && (!g.pile.length || (g.lives === 1 && left(g) >= 4)) && g.asked !== g.level && holders.length > 1) {
        const bot = holders.find(n => auto(s, n)), big = left(g) >= 3 * s.players.length + 2;
        if (bot && (big || g.lives === 1) && (g.lives <= 2 || g.calm >= 2) && Math.random() < 0.6) g.plan[bot] = { at: now + 1200 + rnd(1200), type: 'calm' };
      }
    }

    function lay(s, name, c, now, isAuto) {
      const g = s.dt, prev = g.top, h = g.hands[name];
      h.shift(); g.top = c;
      const lower = [];
      names(s).forEach(n => { if (n === name) return; while (g.hands[n].length && g.hands[n][0] < c) lower.push({ c: g.hands[n].shift(), by: n }); });
      lower.sort((a, b) => a.c - b.c);
      g.played[name] = (g.played[name] || 0) + 1; if (isAuto) g.autoN++;
      const ok = !lower.length;
      g.pile.push({ c, by: name, ok, auto: !!isAuto });
      if (!ok) {
        g.lives--; g.perfect = false;
        lower.forEach(x => g.out.push({ c: x.c, by: x.by, why: 'fail' }));
        g.fail = { by: name, c, lower, lives: g.lives };
        g.blunders.push({ by: name, c, lower: lower.slice(), gap: c - lower[0].c, level: g.level });
        g.stage = 'fail'; g.stageAt = now; g.deadline = now + FAIL_MS; g.plan = {}; g.lastAt = null;
        log(s, '💥 ' + name + ' đặt ' + c + ' · còn ' + lower.map(x => x.c).join(', '));
        ev(s, { type: 'play', who: name, c, prev, ok: false, auto: !!isAuto });
        ev(s, { type: 'fail', who: name, c, lower: lower.slice(), lives: g.lives });
        return;
      }
      // the closest call: how near the next card anybody else held was
      const others = names(s).filter(n => n !== name && g.hands[n].length).map(n => ({ n, c: g.hands[n][0] })).sort((a, b) => a.c - b.c);
      const margin = others.length ? others[0].c - c : null;
      if (others.length) g.close.push({ by: name, c, next: others[0].c, holder: others[0].n, margin, level: g.level });
      log(s, '🪷 ' + name + ' đặt ' + c);
      ev(s, { type: 'play', who: name, c, prev, ok: true, margin, auto: !!isAuto });
      if (!left(g)) { toClear(s, now); return; }
      g.lastAt = now; replan(s, now, false);
    }
    function toClear(s, now) {
      const g = s.dt, last = g.level >= g.levels;
      let reward = null;
      const r = REWARD[g.level];
      if (!last && r === 'life' && g.lives < MAX_LIVES) { g.lives++; g.peak = Math.max(g.peak || 0, g.lives); reward = 'life'; }
      if (!last && r === 'calm' && g.calm < MAX_CALM) { g.calm++; reward = 'calm'; }
      g.reward = reward;
      g.track.push({ level: g.level, perfect: g.perfect, cracks: g.pile.filter(p => !p.ok).length, ok: true });
      g.stage = 'clear'; g.stageAt = now; g.deadline = now + (last ? LAST_MS : CLEAR_MS); g.plan = {}; g.lastAt = null;
      log(s, (g.perfect ? '🏮 Màn ' + g.level + ' hoàn hảo' : '✅ Qua màn ' + g.level) + (reward ? ' · +1 ' + (reward === 'life' ? 'sen' : 'chuông') : ''));
      ev(s, { type: 'clear', level: g.level, perfect: g.perfect, reward, last });
    }
    function finish(s, win, why) {
      const g = s.dt;
      if (!win && why !== 'host' && !g.track.some(t => t.level === g.level)) g.track.push({ level: g.level, perfect: false, cracks: g.pile.filter(p => !p.ok).length, ok: false });
      g.stage = 'end'; g.deadline = null; g.plan = {}; g.win = !!win; g.why = why || null; g.lastAt = null;
      s.phase = 'over';
      s.players.forEach(p => { p.place = win ? 1 : 2; });
      g.winners = win ? names(s) : [];
      s.winner = win ? names(s)[0] : null;
      log(s, win ? '🎉 Đồng Tâm! Qua hết ' + g.levels + ' màn' : why === 'host' ? '🛑 Ván dừng' : '💔 Hết sen ở màn ' + g.level);
      ev(s, { type: 'gameover', win: !!win, why: why || null, level: g.level, winners: g.winners.slice() });
    }
    function startCalm(s, name, now) {
      const g = s.dt;
      g.stage = 'vote'; g.calmBy = name; g.votes = {}; g.votes[name] = true; g.stageAt = now; g.deadline = now + VOTE_MS; g.plan = {}; g.asked = g.level;
      names(s).forEach(n => { if (n !== name) g.plan[n] = { at: now + 900 + rnd(1600), type: 'vote', yes: Math.random() < 0.92 }; });
      log(s, '🔔 ' + name + ' gõ chuông');
      ev(s, { type: 'calmAsk', who: name });
      if (allVoted(s)) toAgreed(s, now);
    }
    const allVoted = s => s.players.every(p => s.dt.votes[p.name] === true);
    // why: 'no' (someone said Thôi), 'back' (the striker took it back), 'clock' (the vote ran out)
    function cancelCalm(s, now, who, why) {
      log(s, '🔕 Chuông chưa gõ' + (who ? ' · ' + who + ' chưa muốn' : why === 'clock' ? ' · hết giờ' : ' · ' + s.dt.calmBy + ' huỷ'));
      ev(s, { type: 'calmNo', who: who || null, by: s.dt.calmBy, why: why || (who ? 'no' : 'back') });
      resume(s, now);
    }
    // everyone agreed: a beat with every ✓ before the cards turn up
    function toAgreed(s, now) {
      const g = s.dt;
      g.stage = 'agreed'; g.stageAt = now; g.deadline = now + AGREE_MS; g.plan = {}; g.lastAt = null;
      ev(s, { type: 'agreed', by: g.calmBy });
    }
    function doCalm(s, now) {
      const g = s.dt, cards = [];
      g.calm--; g.calmUsed++;
      names(s).forEach(n => { if (g.hands[n].length) cards.push({ c: g.hands[n].shift(), by: n }); });
      cards.sort((a, b) => a.c - b.c);
      cards.forEach(x => g.out.push({ c: x.c, by: x.by, why: 'calm' }));
      g.calmCards = cards;
      g.stage = 'calm'; g.stageAt = now; g.deadline = now + CALM_MS; g.plan = {}; g.lastAt = null;
      log(s, '🔔 Chuông vang · ' + cards.map(x => x.c).join(', '));
      ev(s, { type: 'calm', cards: cards.slice(), by: g.calmBy });
    }

    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.dt, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'Không có ván nào';
      if (!p) return 'Bạn không ở trong ván';
      msg = msg || {};
      if (msg.type === 'endgame') {
        if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Chỉ chủ phòng (' + hostOf(s) + ') mới kết thúc được';
        finish(s, false, 'host'); return null;
      }
      if (msg.type === 'ready') {
        if (g.stage !== 'sync') return null; // late: dropped quietly
        if (g.sync.indexOf(name) < 0) { g.sync.push(name); delete g.plan[name]; ev(s, { type: 'ready', who: name }); }
        if (s.players.every(q => g.sync.indexOf(q.name) >= 0)) toCount(s, now);
        return null;
      }
      if (msg.type === 'play') {
        // real time: anything that arrives during a beat, or for a card that is already gone, is dropped quietly
        if (g.stage !== 'play') return null;
        const low = lowOf(g, name); if (low === null) return null;
        if (msg.c != null && +msg.c !== low) return g.hands[name].indexOf(+msg.c) >= 0 ? 'Đặt lá nhỏ nhất trước' : null;
        lay(s, name, low, now, false); return null;
      }
      if (msg.type === 'calm') {
        if (g.stage === 'vote' && g.calmBy === name) { cancelCalm(s, now, null, 'back'); return null; } // strike it again: take it back
        if (g.stage !== 'play') return null;
        if (g.calm < 1) return 'Hết chuông';
        if (!left(g)) return null;
        if (!g.hands[name] || !g.hands[name].length) return 'Bạn hết lá rồi'; // the doc's rule: only a player with cards strikes it
        startCalm(s, name, now); return null;
      }
      if (msg.type === 'vote') {
        if (g.stage !== 'vote') return null;
        if (g.votes[name] === true) return null;
        if (!msg.yes) { cancelCalm(s, now, name, 'no'); return null; }
        g.votes[name] = true; delete g.plan[name]; ev(s, { type: 'vote', who: name });
        if (allVoted(s)) toAgreed(s, now);
        return null;
      }
      return 'Not a move';
    }

    /* ---------- clocks + bots ---------- */
    function afterBeat(s, now) {
      const g = s.dt;
      if (g.stage === 'count') { resume(s, now); return; }
      if (g.stage === 'agreed') { doCalm(s, now); return; }
      if (g.stage === 'fail') { if (g.lives <= 0) { finish(s, false, 'lives'); return; } if (!left(g)) { toClear(s, now); return; } resume(s, now); return; }
      if (g.stage === 'calm') { if (!left(g)) { toClear(s, now); return; } resume(s, now); return; }
      if (g.stage === 'clear') { if (g.level >= g.levels) { finish(s, true, 'all'); return; } deal(s, now); return; }
    }
    function tick(s, now) {
      const g = s.dt; if (s.phase !== 'play' || !g) return false;
      let changed = false;
      for (let guard = 0; guard < 40 && s.phase === 'play'; guard++) {
        // the earliest thing that is due happens first: a stage clock, the AFK net, or an auto seat's planned move
        const cand = [];
        if (g.deadline && now >= g.deadline) cand.push({ t: g.deadline, k: 'clock' });
        if (g.stage === 'play' && g.lastAt && now >= g.lastAt + IDLE_MS) cand.push({ t: g.lastAt + IDLE_MS, k: 'idle' });
        names(s).forEach(n => { if (auto(s, n) && g.plan[n] && g.plan[n].at <= now) cand.push({ t: g.plan[n].at, k: 'bot', n }); });
        if (!cand.length) break;
        cand.sort((a, b) => a.t - b.t);
        const c = cand[0];
        if (c.k === 'clock') {
          if (g.stage === 'sync') toCount(s, c.t);
          else if (g.stage === 'vote') cancelCalm(s, c.t, null, 'clock');
          else afterBeat(s, c.t);
        } else if (c.k === 'idle') { // the AFK net: the lowest card on the table plays itself
          const h = names(s).filter(n => g.hands[n].length).sort((a, b) => g.hands[a][0] - g.hands[b][0])[0];
          if (h) lay(s, h, g.hands[h][0], c.t, true); else g.lastAt = null;
        } else {
          const pl = g.plan[c.n], m = planMove(s, c.n);
          if (m) act(s, c.n, m, c.t);
          if (g.plan[c.n] === pl) delete g.plan[c.n];
        }
        changed = true;
      }
      return changed;
    }
    function planMove(s, n) {
      const g = s.dt, pl = g.plan[n]; if (!pl) return null;
      if (pl.type === 'ready') return g.stage === 'sync' && g.sync.indexOf(n) < 0 ? { type: 'ready' } : null;
      if (pl.type === 'vote') return g.stage === 'vote' && g.votes[n] !== true ? { type: 'vote', yes: pl.yes } : null;
      if (pl.type === 'calm') return g.stage === 'play' && g.calm > 0 ? { type: 'calm' } : null;
      if (pl.type === 'play') return g.stage === 'play' && lowOf(g, n) === pl.c ? { type: 'play', c: pl.c } : null;
      return null;
    }
    const due = s => {
      const g = s.dt; if (!g || s.phase !== 'play') return [];
      const out = [];
      if (g.deadline) out.push(g.deadline);
      if (g.stage === 'play' && g.lastAt) out.push(g.lastAt + IDLE_MS);
      names(s).forEach(n => { if (auto(s, n) && g.plan[n]) out.push(g.plan[n].at); });
      return out;
    };
    function needed(s) {
      const g = s.dt; if (!g || s.phase !== 'play') return [];
      if (g.stage === 'sync') return names(s).filter(n => g.sync.indexOf(n) < 0);
      if (g.stage === 'play') return names(s).filter(n => g.hands[n].length);
      if (g.stage === 'vote') return names(s).filter(n => g.votes[n] !== true);
      return [];
    }
    // the planned move once its moment has come (the same one tick() plays for a bot seat)
    function botMove(s, name, now) {
      now = now || Date.now();
      const g = s.dt; if (!g || s.phase !== 'play' || !byName(s, name)) return null;
      let pl = g.plan[name];
      if (!pl) {
        if (g.stage === 'sync' && g.sync.indexOf(name) < 0) pl = g.plan[name] = { at: g.stageAt + 300 + rnd(500), type: 'ready' };
        else if (g.stage === 'vote' && g.votes[name] !== true) pl = g.plan[name] = { at: g.stageAt + 1200, type: 'vote', yes: true };
        else if (g.stage === 'play' && g.hands[name].length) { const keep = Object.assign({}, g.plan); replan(s, g.lastAt || now, false); pl = g.plan[name]; Object.keys(keep).forEach(k => { g.plan[k] = keep[k]; }); g.plan[name] = pl; }
      }
      if (!pl || now < pl.at) return null;
      return planMove(s, name);
    }
    function kick(s, name) {
      const g = s.dt, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g) return 'Cannot remove';
      s.players = s.players.filter(q => q !== p); delete g.hands[name]; delete g.plan[name]; delete g.votes[name];
      g.sync = g.sync.filter(n => n !== name);
      log(s, '🚪 ' + name + ' rời ván');
      const now = Date.now();
      if (s.players.length < 2) { finish(s, false, 'empty'); return null; }
      if (g.stage === 'sync' && s.players.every(q => g.sync.indexOf(q.name) >= 0)) toCount(s, now);
      else if ((g.stage === 'play' || g.stage === 'vote' || g.stage === 'agreed') && !left(g)) toClear(s, now); // the last cards left with them
      else if (g.stage === 'vote' && allVoted(s)) toAgreed(s, now);
      else if (g.stage === 'play') replan(s, now, false);
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.dt || { hands: {}, pile: [], out: [], sync: [], votes: {}, played: {}, close: [], blunders: [], track: [] };
      const me = name ? byName(s, name) : null, o = opts(s), st = g.stage, over = s.phase === 'over';
      const seenC = {}, closest = g.close.slice().sort((a, b) => a.margin - b.margin || b.level - a.level).filter(c => { const k = c.c + '>' + c.next; if (seenC[k]) return false; seenC[k] = 1; return true; }).slice(0, 6);
      const blunder = g.blunders.slice().sort((a, b) => b.gap - a.gap || b.lower.length - a.lower.length)[0] || null;
      return {
        gameId: 'dongtam', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, alive: true, chips: 0, seat: i, place: p.place,
          count: g.hands[p.name] ? g.hands[p.name].length : 0, ready: g.sync.indexOf(p.name) >= 0, voted: g.votes[p.name] === true,
          played: g.played[p.name] || 0, hand: over && g.hands[p.name] ? g.hands[p.name].slice() : null })),
        stage: st || null, level: g.level || 0, levels: g.levels || levelsFor(o.run, (s.players || []).length || 2), run: g.run || o.run,
        lives: g.lives || 0, calm: g.calm || 0, startLives: g.startLives || 0, peak: g.peak || g.startLives || 0,
        nextReward: g.level && g.level < g.levels && REWARD[g.level] && !(REWARD[g.level] === 'life' ? g.lives >= MAX_LIVES : g.calm >= MAX_CALM) ? REWARD[g.level] : null, maxLives: MAX_LIVES, maxCalm: MAX_CALM,
        myHand: me && g.hands[me.name] ? g.hands[me.name].slice() : [],
        top: g.top || 0, pile: g.pile.slice(-8), pileN: g.pile.length, out: g.out.slice(), left: g.hands ? left(g) : 0,
        fail: st === 'fail' && g.fail ? Object.assign({}, g.fail, { lower: g.fail.lower.slice() }) : null,
        calmCards: st === 'calm' && g.calmCards ? g.calmCards.slice() : null, calmBy: st === 'vote' || st === 'agreed' ? g.calmBy : null,
        perfect: !!g.perfect, reward: st === 'clear' ? g.reward : null, lastLevel: g.level >= g.levels,
        stageAgo: g.stageAt ? now - g.stageAt : 0, ms: g.deadline ? Math.max(0, g.deadline - now) : null,
        msTotal: st === 'sync' ? SYNC_MS : st === 'count' ? COUNT_MS : st === 'fail' ? FAIL_MS : st === 'vote' ? VOTE_MS : st === 'agreed' ? AGREE_MS : st === 'calm' ? CALM_MS : st === 'clear' ? (g.level >= g.levels ? LAST_MS : CLEAR_MS) : 0,
        // the AFK net (play only): how long the table has been silent
        idleAgo: st === 'play' && g.lastAt ? now - g.lastAt : null, idleShow: IDLE_SHOW, idleMs: IDLE_MS,
        countMs: COUNT_MS, failMs: FAIL_MS, calmMs: CALM_MS, clearMs: CLEAR_MS, lastMs: LAST_MS,
        track: g.track.slice(), closest, blunder, lastCrack: over && !g.win && g.why === 'lives' ? (g.blunders[g.blunders.length - 1] || null) : null,
        // the big screen's spirit sweats when any card held is close to the pile (the phones only use their own card)
        hot: !name && st === 'play' ? names(s).some(n => g.hands[n] && g.hands[n].length && g.hands[n][0] - g.top <= 3) : false, autoN: g.autoN || 0, calmUsed: g.calmUsed || 0,
        win: over ? !!g.win : null, why: g.why || null, winners: g.winners || [],
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, LEVELS, REWARD, MAX_LIVES, MAX_CALM, SYNC_MS, COUNT_MS, FAIL_MS, VOTE_MS, AGREE_MS, CALM_MS, CLEAR_MS, LAST_MS, IDLE_SHOW, IDLE_MS,
      PACE_MIN, PACE, levelsFor, start, again, act, tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.DongTam = make(root.Engine);
})(this);
