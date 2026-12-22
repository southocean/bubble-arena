// node test/leave-sim.js [game…] — people leave at random moments: nothing throws, and every game that ends by itself still ends
const { G, ORDER, play } = require('./concede-lab.js');
const ENDLESS = ['tala', 'sam', 'tienlen', 'uno']; // hand after hand until the host stops
let bad = 0; const only = process.argv.slice(2);
for (const g of (only.length ? only : ORDER)) {
  let runs = 0, skipped = 0; const errs = {}, stop = Date.now() + 1500;
  while (Date.now() < stop && runs < 60) {
    const n = 2 + (runs + skipped) % 6; let left = 0;
    try {
      const s = play(g, n, null, s => {
        if (s.phase !== 'play' || left >= n - 2 || Math.random() > 0.03) return;
        const x = s.players[Math.floor(Math.random() * s.players.length)]; if (!x.gone) { left++; G.kick(s, x.name); }
      }, ENDLESS.includes(g) ? 800 : 6000);
      runs++; if (s.phase === 'play' && !ENDLESS.includes(g)) errs['no end'] = (errs['no end'] || 0) + 1;
    } catch (e) {
      if (String(e.message).indexOf(g + ': ') === 0) { if (++skipped > 60) break; continue; } // this table size is not allowed
      runs++; const k = e.message + ' ' + String(e.stack).split('\n')[1].trim(); errs[k] = (errs[k] || 0) + 1;
    }
  }
  const e = Object.keys(errs); if (e.length || !runs) bad++;
  console.log((e.length || !runs ? 'BAD ' : 'OK ') + g + ' · ' + runs + ' games' + (e.length ? ' · ' + JSON.stringify(errs) : ''));
}
process.exit(bad ? 1 : 0);
