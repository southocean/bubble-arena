// node test/bot-pace.js [game ...] — replays the room server's bot loop (server/src/index.js: track, botStep, awayDue,
// schedule) on a virtual clock: one human ("Nam", online, plays the moment the game needs them) plus bot seats.
// Prints how long each game took and the longest stretch where nothing happened, so a bot that only moves when a
// clock runs out shows up as long gaps.
const E = require('../games/phao/engine.js');
const MODS = {};
const make = id => { if (!MODS[id]) MODS[id] = require('../games/' + id + '/engine.js')(E); return MODS[id]; };
const OFFLINE_AWAY_MS = 10000, IDLE_AWAY_MS = 45000, BOT_MS = 1500;
const isBot = (S, n) => /^bot:/.test((S.claims || {})[n] || '');

function run(id, nBots, humanDelay) {
  const G = make(id), S = E.newRoom(); S.gameId = id;
  E.claim(S, 'c0', 'Nam');
  for (let i = 0; i < nBots; i++) E.claim(S, 'bot:B' + i, 'B' + i, false);
  const realNow = Date.now; let now = 1e12; Date.now = () => now;
  const err0 = G.start(S); if (err0) { Date.now = realNow; return { id, err: err0 }; }
  const on = () => ['Nam'];
  const track = () => {
    S.wait = S.wait || {}; S.away = S.away || {}; S.offSince = S.offSince || {};
    if (S.phase !== 'play') { S.wait = {}; S.away = {}; return; }
    const need = G.needed(S);
    Object.keys(S.wait).forEach(n => { if (!need.includes(n)) delete S.wait[n]; });
    need.forEach(n => { if (!S.wait[n]) S.wait[n] = now; });
    S.players.forEach(p => { if (p.alive !== false && isBot(S, p.name) && !S.away[p.name]) S.away[p.name] = true; });
  };
  let fails = 0, moves = 0;
  const botStep = () => {
    for (let guard = 0; guard < 12 && S.phase === 'play'; guard++) {
      track();
      let acted = false;
      for (const n of G.needed(S)) {
        const since = S.wait[n] || now;
        if (!S.away[n]) continue;
        if (now < since + BOT_MS) continue;
        const m = G.botMove(S, n);
        if (!m) fails++;
        else { const e = G.act(S, n, m, now); if (e) fails++; else moves++; }
        S.wait[n] = now; acted = true; break;
      }
      if (!acted) break;
    }
  };
  const awayDue = () => {
    const due = []; if (S.phase !== 'play') return due;
    for (const n in (S.wait || {})) { const since = S.wait[n]; if (S.away[n]) due.push(since + BOT_MS); else if (G.needed(S).length === 1) due.push(since + IDLE_AWAY_MS); }
    return due;
  };
  let human = null, last = now, gap = 0, t0 = now, steps = 0;
  track(); botStep();
  while (S.phase === 'play' && steps++ < 20000 && now - t0 < 3 * 3600e3) {
    // the human plays humanDelay ms after the game starts needing them
    if (G.needed(S).includes('Nam') && human === null) human = now + humanDelay;
    if (!G.needed(S).includes('Nam')) human = null;
    const due = [].concat(G.due ? G.due(S) : [], awayDue(), human !== null ? [human] : []).filter(x => x > now - 1);
    if (!due.length) { Date.now = realNow; return { id, stuck: true, at: (now - t0) / 1000 }; }
    const next = Math.max(now + 1, Math.min(...due) + 20);
    gap = Math.max(gap, next - last); now = next;
    const before = JSON.stringify([S.phase, G.needed(S)]);
    G.tick(S, now);
    if (human !== null && now >= human && G.needed(S).includes('Nam')) {
      const m = G.botMove(S, 'Nam', now); if (m && !G.act(S, 'Nam', m, now)) { S.wait.Nam = now; human = null; moves++; }
    }
    track(); botStep();
    if (JSON.stringify([S.phase, G.needed(S)]) !== before) last = now;
  }
  Date.now = realNow;
  return { id, secs: Math.round((now - t0) / 1000), longestGap: Math.round(gap / 1000), moves, fails, phase: S.phase };
}

const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['dongtam', 'cangua'];
ids.forEach(id => [1, 3].forEach(b => console.log(JSON.stringify(Object.assign({ bots: b }, run(id, b, 1500))))));
