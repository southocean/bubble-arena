// Random-bot simulation: checks card conservation, Pháo invariant, and that games finish.
const E = require('../engine.js');
let games = 0, maxTurns = 0;
for (let g = 0; g < 3000; g++) {
  const s = E.newRoom();
  const n = 2 + (g % 5);
  E.NAMES.slice(0, n).forEach((nm, i) => E.claim(s, 'c' + i, nm));
  if (E.start(s)) throw 'start';
  const total = s.deck.length + s.players.reduce((a, p) => a + p.hand.length, 0);
  let now = 0, steps = 0;
  if (g % 7 === 0) E.kick(s, s.players[1].name);
  while (s.phase === 'play') {
    if (++steps > 20000) throw 'stuck';
    now += 100;
    if (s.pending || s.prompt) {
      if (s.pending && Math.random() < 0.3) {
        const ps = s.players.filter(p => p.alive && p.hand.some(c => c.t === 'nope'));
        if (ps.length) E.act(s, ps[0].name, { type: 'nope' }, now);
      }
      if (s.prompt && Math.random() < 0.5) {
        if (s.prompt.kind === 'defuse') E.act(s, s.prompt.player, { type: 'defuse', pos: Math.floor(Math.random() * 5) - 1 }, now);
        else { const f = s.players.find(p => p.name === s.prompt.from); E.act(s, f.name, { type: 'give', id: f.hand[0].id }, now); }
      }
      now += 1000; E.tick(s, now);
    } else {
      const p = s.players[s.turn];
      const r = Math.random();
      const act = p.hand.find(c => E.ACTIONS.includes(c.t));
      const others = s.players.filter(o => o.alive && o !== p && o.hand.length);
      if (r < 0.4 && act) {
        E.act(s, p.name, { type: 'play', ids: [act.id], target: others[0] && others[0].name }, now);
      } else if (r < 0.55 && others.length) {
        const by = {}; p.hand.forEach(c => (by[c.t] = by[c.t] || []).push(c));
        const k = Object.keys(by).find(t => by[t].length >= 2 && E.CATS.includes(t));
        if (k) E.act(s, p.name, { type: 'play', ids: by[k].slice(0, 2 + (Math.random() < .3 && by[k].length > 2)).map(c => c.id), target: others[0].name, named: 'defuse' }, now);
        else E.act(s, p.name, { type: 'draw' }, now);
      } else E.act(s, p.name, { type: 'draw' }, now);
    }
    const t2 = s.deck.length + s.discard.length + s.players.reduce((a, p) => a + p.hand.length, 0) + (s.prompt && s.prompt.bomb ? 1 : 0);
    if (t2 !== total) throw 'card count ' + t2 + ' vs ' + total;
    const bombs = s.deck.filter(c => c.t === 'bomb').length + (s.prompt && s.prompt.bomb ? 1 : 0);
    const al = s.players.filter(p => p.alive).length;
    if (s.phase === 'play' && bombs !== al - 1) throw 'bomb invariant ' + bombs + ' alive ' + al;
    if (s.phase === 'play' && !s.players[s.turn].alive) throw 'dead turn';
  }
  if (!s.winner) throw 'no winner';
  games++; maxTurns = Math.max(maxTurns, steps);
}
console.log('OK', games, 'games, max steps', maxTurns);

// Regression: the first card drawn must not be a Pháo more often than chance.
for (let n = 2; n <= 6; n++) {
  let boom = 0, size = 0; const N = 4000;
  for (let g = 0; g < N; g++) {
    const s = E.newRoom();
    E.NAMES.slice(0, n).forEach((nm, i) => E.claim(s, 'c' + i, nm));
    E.start(s); size = s.deck.length;
    E.act(s, s.players[s.turn].name, { type: 'draw' }, 0);
    if (s.events.some(e => e.type === 'bomb')) boom++;
  }
  const fair = (n - 1) / size, got = boom / N;
  if (Math.abs(got - fair) > 0.03) throw 'first-draw bias with ' + n + ' players: ' + got + ' vs ' + fair;
}
console.log('OK first draw is fair for 2–6 players');
