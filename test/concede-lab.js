/* Runs full bot games of any game on simulated time. Used to measure when a game is really decided (docs/CONCEDE.md). */
const E = require('../games/phao/engine.js');
const mk = n => require('../games/' + n + '/engine.js')(E);
const ORDER = ['poker', 'tala', 'sam', 'tienlen', 'uno', 'masoi', 'tranhke', 'baucua', 'spy', 'matma', 'giangho', 'noigian', 'khanhoang', 'xuyenviet', 'lathinh', 'bayla', 'thoikhoi', 'daovang', 'chemgio', 'bangmau', 'nhanhmat', 'cangua', 'dongtam', 'oanquan', 'duatrau', 'chongoc', 'typhu', 'nhama', 'tamquoc', 'nothan', 'cauchot'];
const G = require('../games/index.js')(E, ...ORDER.map(mk));
const NAMES = ['Huy', 'Nam', 'Mít', 'Emma', 'Út', 'Thu', 'Tony', 'Sơn'];
function play(game, n, opts, onStep, maxSteps) {
  const s = E.newRoom(); NAMES.slice(0, n).forEach((x, i) => E.claim(s, 'c' + i, x));
  s.gameId = game; if (opts) G.setOpts(s, opts, game);
  const real = Date.now; let now = real(); Date.now = () => now;
  try {
    const err = G.start(s, NAMES); if (err) throw new Error(game + ': ' + err);
    let i = 0;
    for (; i < (maxSteps || 20000) && s.phase === 'play'; i++) {
      let moved = false;
      for (const x of G.needed(s)) { const m = G.botMove(s, x); if (m && !G.act(s, x, m, now)) { moved = true; break; } }
      if (!moved) { const d = G.due(s).filter(x => x != null); now = d.length ? Math.max(now + 1, Math.min(...d)) : now + 1000; G.tick(s, now); }
      if (onStep) onStep(s, i, now);
    }
    return s;
  } finally { Date.now = real; }
}
module.exports = { E, G, NAMES, ORDER, play };
