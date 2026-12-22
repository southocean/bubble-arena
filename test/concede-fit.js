// node test/concede-fit.js [games] [names…] — play bot games, fit the win odds (games/odds.js), and check how honest they are.
const L = require('./concede-lab.js'), O = require('../games/odds.js');
const N = +process.argv[2] || 600, only = process.argv.slice(3);
const SEATS = { oanquan: [2], cangua: [2, 4], typhu: [3, 4], khanhoang: [3, 4], xuyenviet: [2, 4], duatrau: [3, 5], lathinh: [2, 4], bayla: [3, 5] };
const slim = (g, v) => ({ s: v.players.map(p => O.M[g].score(p, v)), l: Math.max(0, O.M[g].left(v)) });
const probs = (o, f) => { const t = Math.pow(f.c + o.l, f.p), e = o.s.map(x => f.k * x / t), m = Math.max(...e), w = e.map(x => Math.exp(Math.max(-60, x - m))), z = w.reduce((a, b) => a + b, 0); return w.map(x => x / z); };
const out = {};
for (const g of only.length ? only : Object.keys(SEATS)) {
  const rows = []; let games = 0, steps = 0;
  for (const n of SEATS[g]) for (let i = 0; i < N; i++) {
    const obs = []; let last = null;
    const s = L.play(g, n, null, (s, k) => { if (s.phase !== 'play' || k % 3) return; const v = L.G.view(s, null), t = v.turnNo || v.flipNo || v.round; if (t === last) return; last = t; obs.push(slim(g, v)); }, 60000);
    if (s.phase !== 'over') continue; games++; steps += obs.length;
    const w = s.players.map(p => p.place === 1); if (!w.some(Boolean)) continue;
    obs.forEach((o, k) => { o.w = w; o.at = k / obs.length; o.g = games; rows.push(o); });
  }
  const tr = rows.filter(r => r.g % 2), te = rows.filter(r => r.g % 2 === 0);
  const nll = (f, rs) => { let a = 0; for (const o of rs) { const p = probs(o, f); let q = 0; p.forEach((x, i) => { if (o.w[i]) q += x; }); a -= Math.log(Math.max(1e-6, q)); } return a / rs.length; };
  const sub = tr.length > 12000 ? tr.filter((_, i) => i % Math.ceil(tr.length / 12000) === 0) : tr;
  let best = null;
  for (const c of [0.01, 0.03, 0.08, 0.15, 0.3, 0.6, 1.2]) for (const p of [0, 0.5, 0.75, 1, 1.5]) { let lo = 0.001, hi = 20; // 1-D search on log k
    for (let i = 0; i < 26; i++) { const a = lo * Math.pow(hi / lo, 0.38), b = lo * Math.pow(hi / lo, 0.62); if (nll({ k: a, c, p }, sub) < nll({ k: b, c, p }, sub)) hi = b; else lo = a; }
    const f = { k: +Math.sqrt(lo * hi).toPrecision(3), c, p }, e = nll(f, sub); if (!best || e < best.e) best = { f, e }; }
  out[g] = best.f;
  // honesty on games the fit never saw: of all the players told "≤ 3 %", how many still won?
  const bins = [0.01, 0.03, 0.05, 0.1, 0.25, 0.5, 0.75, 0.9, 1.01].map(h => ({ h, n: 0, w: 0, p: 0 }));
  const all = new Set();
  te.forEach(o => { all.add(o.g); probs(o, best.f).forEach((x, i) => { const b = bins.find(b => x < b.h); b.n++; b.p += x; b.w += o.w[i] ? 1 : 0; }); });
  console.log('\n' + g, 'games', games, 'turns/game', Math.round(steps / games), 'fit', JSON.stringify(best.f), 'test loss', nll(best.f, te).toFixed(3));
  console.log('  said → won: ' + bins.filter(b => b.n).map(b => (100 * b.p / b.n).toFixed(1) + '→' + (100 * b.w / b.n).toFixed(1) + '%').join('  '));
  for (const cut of [0.02, 0.03, 0.05, 0.08]) {
    const offered = {}, comeback = {};
    te.forEach(o => { if (offered[o.g] != null) return; const p = probs(o, best.f), lead = p.indexOf(Math.max(...p)); if (p.every((x, i) => i === lead || x <= cut)) { offered[o.g] = o.at; comeback[o.g] = o.w[lead] ? 0 : 1; } });
    const k = Object.keys(offered), ats = k.map(x => offered[x]).sort((a, b) => a - b);
    console.log('  cut ' + 100 * cut + '%: offered in ' + (100 * k.length / all.size).toFixed(0) + '% of games, median at ' + (ats.length ? (100 * ats[ats.length >> 1]).toFixed(0) : '-') + '% of the game, leader lost anyway ' + (100 * k.reduce((a, x) => a + comeback[x], 0) / Math.max(1, k.length)).toFixed(1) + '%');
  }
}
console.log('\n' + JSON.stringify(out));
