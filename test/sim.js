// Random-bot simulation: checks card conservation, the deadly-card invariant, and that games finish.
// Runs both the base game and the expansion.
const E = require('../engine.js');

function deadly(s) {
  return s.deck.filter(c => c.t === 'bomb' || c.t === 'mega').length + (s.prompt && s.prompt.bomb ? 1 : 0);
}

let games = 0, maxSteps = 0;
for (let g = 0; g < 4000; g++) {
  const s = E.newRoom();
  E.setExpansion(s, g % 2 === 0);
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
        const pr = s.prompt;
        if (pr.kind === 'defuse' || pr.kind === 'mega') E.act(s, pr.player, { type: 'defuse', pos: Math.floor(Math.random() * 5) - 1 }, now);
        else if (pr.kind === 'alter') {
          const v = E.view(s, pr.player, now);
          E.act(s, pr.player, { type: 'alter', order: v.alterCards.map(c => c.id).reverse() }, now);
        } else { const f = s.players.find(p => p.name === pr.from); E.act(s, f.name, { type: 'give', id: f.hand[0].id }, now); }
      }
      now += 1000; E.tick(s, now);
    } else {
      const p = s.players[s.turn];
      const r = Math.random();
      const act = p.hand.find(c => E.ACTIONS.includes(c.t));
      const others = s.players.filter(o => o.alive && o !== p && o.hand.length);
      const anyOther = s.players.filter(o => o.alive && o !== p);
      if (r < 0.4 && act) {
        E.act(s, p.name, { type: 'play', ids: [act.id], target: (others[0] || anyOther[0]).name }, now);
      } else if (r < 0.55 && others.length) {
        const by = {}; p.hand.forEach(c => (by[c.t] = by[c.t] || []).push(c));
        const wild = by[E.WILD] || [];
        const k = Object.keys(by).find(t => E.CATS.includes(t) && by[t].length + wild.length >= 2);
        if (k) {
          const pool = by[k].concat(wild);
          const cnt = 2 + (Math.random() < .3 && pool.length > 2);
          const err = E.act(s, p.name, { type: 'play', ids: pool.slice(0, cnt).map(c => c.id), target: others[0].name, named: 'defuse' }, now);
          if (err) throw 'combo rejected: ' + err;
        } else E.act(s, p.name, { type: 'draw' }, now);
      } else E.act(s, p.name, { type: 'draw' }, now);
    }
    const t2 = s.deck.length + s.discard.length + s.players.reduce((a, p) => a + p.hand.length, 0) + (s.prompt && s.prompt.bomb ? 1 : 0);
    if (t2 !== total) throw 'card count ' + t2 + ' vs ' + total;
    const al = s.players.filter(p => p.alive).length;
    if (s.phase === 'play' && deadly(s) < al - 1) throw 'deadly invariant ' + deadly(s) + ' alive ' + al;
    if (s.phase === 'play' && !s.players[s.turn].alive) throw 'dead turn';
  }
  if (!s.winner) throw 'no winner';
  games++; maxSteps = Math.max(maxSteps, steps);
}
console.log('OK', games, 'games (half with expansion), max steps', maxSteps);

// Regression: the first card drawn must not be deadly more often than chance.
for (const exp of [false, true]) for (let n = 2; n <= 6; n++) {
  let boom = 0, size = 0; const N = 4000;
  for (let g = 0; g < N; g++) {
    const s = E.newRoom(); E.setExpansion(s, exp);
    E.NAMES.slice(0, n).forEach((nm, i) => E.claim(s, 'c' + i, nm));
    E.start(s); size = s.deck.length;
    E.act(s, s.players[s.turn].name, { type: 'draw' }, 0);
    if (s.events.some(e => e.type === 'bomb' || e.type === 'mega')) boom++;
  }
  const fair = (exp && n === 2 ? 2 : n - 1) / size, got = boom / N;
  if (Math.abs(got - fair) > 0.03) throw 'first-draw bias with ' + n + ' players: ' + got + ' vs ' + fair;
}
console.log('OK first draw is fair for 2–6 players, base and expansion');

// Targeted rules.
(function () {
  const mk = () => { const s = E.newRoom(); E.setExpansion(s, true); ['Huy', 'Nam', 'Mit'].forEach((n, i) => E.claim(s, 'c' + i, n)); E.start(s); return s; };
  // Mega Pháo: first draw → face-up prompt (no bucket used); second draw → out even with a bucket.
  let s = mk(); let p = s.players[s.turn];
  const mi = s.deck.findIndex(c => c.t === 'mega'); s.deck.unshift(s.deck.splice(mi, 1)[0]);
  const buckets = p.hand.filter(c => c.t === 'defuse').length;
  E.act(s, p.name, { type: 'draw' }, 0);
  if (s.prompt.kind !== 'mega' || p.hand.filter(c => c.t === 'defuse').length !== buckets) throw 'mega first draw';
  E.act(s, p.name, { type: 'defuse', pos: 0 }, 0);
  if (E.view(s, null, 0).megaPos !== 0) throw 'mega not public face-up';
  const q = s.players[s.turn]; q.hand.push({ id: 999, t: 'defuse' });
  E.act(s, q.name, { type: 'draw' }, 0);
  if (q.alive) throw 'face-up mega should be lethal';
  // Reverse flips direction.
  s = mk(); p = s.players[s.turn]; p.hand.push({ id: 990, t: 'reverse' });
  const before = E.view(s, null, 0).next;
  E.act(s, p.name, { type: 'play', ids: [990] }, 0); E.tick(s, 99999);
  if (s.dir !== -1 || s.players[s.turn].name === before) throw 'reverse';
  // Point Finger hands 2 turns to the chosen player.
  s = mk(); p = s.players[s.turn]; p.hand.push({ id: 991, t: 'targeted' });
  const tgt = s.players.find(x => x !== p && x.name !== E.view(s, null, 0).next);
  E.act(s, p.name, { type: 'play', ids: [991], target: tgt.name }, 0); E.tick(s, 99999);
  if (s.players[s.turn] !== tgt || s.turnsLeft !== 2) throw 'targeted';
  // Nước Mắm works as a wild in a food pair; not with action cards.
  s = mk(); p = s.players[s.turn]; p.hand.push({ id: 992, t: 'pho' }, { id: 993, t: 'nuocmam' }, { id: 994, t: 'skip' }, { id: 995, t: 'nuocmam' });
  if (E.act(s, p.name, { type: 'play', ids: [994, 995], target: s.players.find(x => x !== p).name }, 0) === null) throw 'wild + action allowed';
  if (E.act(s, p.name, { type: 'play', ids: [992, 993], target: s.players.find(x => x !== p).name }, 0) !== null) throw 'wild pair rejected';
  console.log('OK expansion rules: Pháo Cụ, Quay Xe, Úp Sọt, Nước Mắm');
})();

// Seating: start follows the lobby order; expansion is opt-in.
(function () {
  const s = E.newRoom();
  if (s.expansion) throw 'expansion should be off by default';
  ['Huy', 'Nam', 'Mit', 'Thu'].forEach((n, i) => E.claim(s, 'c' + i, n));
  E.seat(s, 'Thu', -1); E.seat(s, 'Thu', -1); // Huy, Thu, Nam, Mit
  if (E.seatOrder(s).join() !== 'Huy,Thu,Nam,Mit') throw 'seat move ' + E.seatOrder(s).join();
  E.claim(s, 'c9', 'Ut');
  if (E.seatOrder(s).join() !== 'Huy,Thu,Nam,Mit,Ut') throw 'newcomer sits last';
  E.release(s, 'c2');
  if (E.seatOrder(s).join() !== 'Huy,Thu,Nam,Ut') throw 'leaver removed ' + E.seatOrder(s).join();
  E.start(s);
  if (s.players.map(p => p.name).join() !== 'Huy,Thu,Nam,Ut') throw 'game uses seating';
  if (E.seat(s, 'Huy', 1) === null) throw 'no seat changes mid-game';
  console.log('OK seating order and opt-in expansion');
})();
