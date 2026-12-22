/* Win odds from what everyone can see (docs/CONCEDE.md). Each game says how far ahead everybody is (`score`) and how much
   of the game is left (`left`, 1 → 0); the chance of player i is softmax(k · score / (c + left)^p). k, c and p are fitted
   on thousands of bot games by `node test/concede-fit.js`, never by hand. Public numbers only, so nothing leaks.
   Browser: window.Odds. Node / server: require. */
(function (root) {
  'use strict';
  const max = a => Math.max.apply(null, a);
  const live = v => v.players.filter(p => !p.gone && !p.out);
  // GAME: { score(p, v), left(v), k, c, p }
  const M = {
    oanquan: { score: p => p.score, left: v => (v.d.reduce((a, x) => a + x, 0) + 10 * v.q.reduce((a, x) => a + x, 0)) / 70 },
    cangua: { score: p => p.progress, left: v => 1 - max(live(v).map(p => p.progress)) / (54 * (v.horsesN || 4)) },
    typhu: { score: p => p.worth / 100, left: v => (v.rounds ? Math.max(0, v.rounds - v.round) / v.rounds : 1) },
    khanhoang: { score: p => p.pts, left: v => Math.max(0, v.target - max(live(v).map(p => p.pts))) / v.target },
    xuyenviet: { score: p => p.score / 5, left: v => Math.min.apply(null, live(v).map(p => p.cars)) / v.carsStart },
    duatrau: { score: p => p.coins, left: v => Math.max(0, 16 - max(Object.keys(v.pos || {}).map(k => +v.pos[k] || 0).concat(0))) / 16 },
    lathinh: { score: p => p.pairs, left: v => v.left / v.pairsTotal },
    bayla: { score: p => p.total / 10, left: v => Math.max(0, v.goal - max(live(v).map(p => p.total))) / v.goal }
  };
  const FIT = {
    oanquan: { k: 0.0199, c: 0.03, p: 1.5, cut: 0.05 },
    lathinh: { k: 0.461, c: 0.01, p: 0.5, cut: 0.05 },
    typhu: { k: 0.182, c: 0.6, p: 0.5, cut: 0.03 },
    khanhoang: { k: 1.06, c: 1.2, p: 0.5, cut: 0.02 },
    bayla: { k: 0.254, c: 0.3, p: 0.75, cut: 0.02 }
  };
  // cut: once everybody but the leader is at or under this chance, they are offered the way out. Cờ Cá Ngựa, Đua Trâu and Xuyên
  // Việt have no FIT on purpose: the numbers say those are hardly ever decided early (docs/CONCEDE.md).
  function chances(g, v, fit) {
    const m = M[g], f = fit || FIT[g]; if (!m || !f || !v || !v.players) return null;
    const ps = live(v); if (ps.length < 2) return null;
    const t = Math.pow(f.c + Math.max(0, m.left(v)), f.p), e = ps.map(p => f.k * m.score(p, v) / t), top = max(e);
    const w = e.map(x => Math.exp(Math.max(-60, x - top))), sum = w.reduce((a, b) => a + b, 0), out = {};
    ps.forEach((p, i) => { out[p.name] = w[i] / sum; });
    return out;
  }
  // the leader once the game is really decided, else null
  function decided(g, v, odds) {
    const o = odds || chances(g, v), f = FIT[g]; if (!o || !f) return null;
    const names = Object.keys(o), lead = names.reduce((a, b) => (o[b] > o[a] ? b : a));
    return names.every(n => n === lead || o[n] <= f.cut) ? lead : null;
  }
  const api = { M, FIT, chances, decided, has: g => !!(M[g] && FIT[g]) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Odds = api;
})(this);
