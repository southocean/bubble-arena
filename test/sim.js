// Random-bot simulation: checks card conservation, the deadly-card invariant, and that games finish.
// Runs both the base game and the expansion.
const E = require('../games/phao/engine.js');

function deadly(s) {
  return s.deck.filter(c => c.t === 'bomb' || c.t === 'mega').length + (s.prompt && s.prompt.bomb ? 1 : 0) +
    s.players.reduce((a, p) => a + (p.alive ? p.hand.filter(c => c.t === 'bomb').length : 0), 0);
}

let games = 0, maxSteps = 0, ghostUses = 0, held = 0;
const NAMES8 = E.NAMES.concat(['Linh', 'Bảo']);
for (let g = 0; g < 6000; g++) {
  const s = E.newRoom();
  E.setExpansion(s, g % 2 === 0);
  E.setPack(s, 'bua', g % 3 === 0);
  const n = 2 + (g % 7);
  NAMES8.slice(0, n).forEach((nm, i) => E.claim(s, 'c' + i, nm));
  if (E.start(s)) throw 'start';
  const total = s.deck.length + s.players.reduce((a, p) => a + p.hand.length, 0);
  let now = 0, steps = 0;
  if (g % 7 === 0) E.kick(s, s.players[1].name);
  while (s.phase === 'play') {
    if (++steps > 20000) throw 'stuck';
    now += 100;
    if (!s.pending && !s.prompt && Math.random() < 0.2) { // a ghost haunts
      const gh = s.players.filter(p => !p.alive && p.ghost);
      if (gh.length) {
        const pw = E.GHOST_POWERS[Math.floor(Math.random() * 4)], liv = s.players.filter(p => p.alive);
        if (E.act(s, gh[0].name, { type: 'ghost', power: pw, target: liv[0].name }, now) === null) ghostUses++;
      }
    }
    if (s.players.some(p => p.alive && p.hand.some(c => c.t === 'bomb'))) held++;
    if (s.pending || s.prompt) {
      if (s.pending && Math.random() < 0.3) {
        const ps = s.players.filter(p => p.alive && p.hand.some(c => c.t === 'nope'));
        // half the phones send the count they saw (sometimes a stale one, as in a race); the rest are bots / old phones
        if (ps.length) E.act(s, ps[0].name, Math.random() < 0.5 ? { type: 'nope' } : { type: 'nope', at: s.pending.nopes - (Math.random() < 0.3 ? 1 : 0) }, now);
      }
      if (s.prompt && Math.random() < 0.5) {
        const pr = s.prompt;
        if (pr.kind === 'defuse' || pr.kind === 'mega') E.act(s, pr.player, { type: 'defuse', pos: Math.floor(Math.random() * 5) - 1 }, now);
        else if (pr.kind === 'alter') {
          const v = E.view(s, pr.player, now);
          E.act(s, pr.player, { type: 'alter', order: v.alterCards.map(c => c.id).reverse() }, now);
        } else if (pr.kind === 'arrange') {
          const f = s.players.find(p => p.name === pr.from);
          E.act(s, f.name, { type: 'present', order: f.hand.map(c => c.id).reverse() }, now);
        } else if (pr.kind === 'pick') {
          const n = s.players.find(p => p.name === pr.from).hand.length, i = Math.floor(Math.random() * n);
          E.act(s, pr.to, { type: 'lift', i }, now); E.act(s, pr.to, { type: 'take', i }, now);
        } else if (pr.kind === 'garbage') {
          pr.waiting.slice().forEach(nm => { const q = s.players.find(p => p.name === nm); if (s.prompt === pr) E.act(s, nm, { type: 'junk', id: q.hand[q.hand.length - 1].id }, now); });
        } else { const f = s.players.find(p => p.name === pr.from); E.act(s, f.name, { type: 'give', id: f.hand[0].id }, now); }
      }
      now += 1000; E.tick(s, now);
    } else {
      const p = s.players[s.turn];
      const r = Math.random();
      const act = p.blind ? p.hand[Math.floor(Math.random() * p.hand.length)] : p.hand.find(c => E.ACTIONS.includes(c.t));
      const others = s.players.filter(o => o.alive && o !== p && o.hand.length);
      const anyOther = s.players.filter(o => o.alive && o !== p);
      if (r < 0.4 && act && (anyOther.length)) {
        E.act(s, p.name, { type: 'play', ids: [act.id], target: (others[0] || anyOther[0]).name }, now);
      } else if (r < 0.55 && others.length) {
        const by = {}; p.hand.forEach(c => (by[c.t] = by[c.t] || []).push(c));
        const wild = by[E.WILD] || [];
        const k = Object.keys(by).find(t => E.CATS.includes(t) && by[t].length + wild.length >= 2);
        if (k) {
          const pool = by[k].concat(wild);
          const cnt = 2 + (Math.random() < .3 && pool.length > 2);
          const err = E.act(s, p.name, { type: 'play', ids: pool.slice(0, cnt).map(c => c.id), target: others[0].name, named: 'defuse' }, now);
          if (err && !p.blind) throw 'combo rejected: ' + err;
        } else E.act(s, p.name, { type: 'draw' }, now);
      } else E.act(s, p.name, { type: 'draw' }, now);
    }
    const t2 = s.deck.length + s.discard.length + s.players.reduce((a, p) => a + p.hand.length, 0) + (s.prompt && s.prompt.bomb ? 1 : 0);
    if (t2 !== total) throw 'card count ' + t2 + ' vs ' + total;
    const al = s.players.filter(p => p.alive).length;
    if (s.phase === 'play' && deadly(s) < al - 1) throw 'deadly invariant ' + deadly(s) + ' alive ' + al;
    if (s.phase === 'play' && !s.players[s.turn].alive) throw 'dead turn';
    if (s.phase === 'play' && !s.deck.length && !s.prompt) throw 'deck ran dry'; // even with a Pháo held by the Bùa Hộ Mệnh
  }
  if (!s.winner) throw 'no winner';
  games++; maxSteps = Math.max(maxSteps, steps);
}
console.log('OK', games, 'games (Pháo Cụ ½, Bùa Chú ⅓, 2–8 players), max steps', maxSteps, '· ghost powers used', ghostUses, '· steps with a held Pháo', held);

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
  E.seat(s, 'Huy', 0, 2); if (E.seatOrder(s).join() !== 'Thu,Nam,Huy,Mit') throw 'seat drop ' + E.seatOrder(s).join();
  E.seat(s, 'Mit', 0, 0); if (E.seatOrder(s).join() !== 'Mit,Thu,Nam,Huy') throw 'seat drop top ' + E.seatOrder(s).join();
  E.seat(s, 'Mit', 0, 3); E.seat(s, 'Huy', 0, 0); // back to Huy, Thu, Nam, Mit
  E.seat(s, null, 0, null, ['Nam', 'Mit', 'Huy', 'Thu']); if (E.seatOrder(s).join() !== 'Nam,Mit,Huy,Thu') throw 'seat order ' + E.seatOrder(s).join();
  E.seat(s, null, 0, null, ['Nam', 'Mit', 'Huy']); if (E.seatOrder(s).join() !== 'Nam,Mit,Huy,Thu') throw 'stale order ignored';
  E.seat(s, null, 0, null, ['Huy', 'Thu', 'Nam', 'Mit']);
  E.flipSeats(s); if (E.seatOrder(s).join() !== 'Huy,Mit,Nam,Thu' || !s.seatRev) throw 'seat flip ' + E.seatOrder(s).join();
  E.flipSeats(s); if (E.seatOrder(s).join() !== 'Huy,Thu,Nam,Mit' || s.seatRev) throw 'seat flip back';
  E.claim(s, 'c9', 'Ut');
  if (E.seatOrder(s).join() !== 'Huy,Thu,Nam,Mit,Ut') throw 'newcomer sits last';
  E.release(s, 'c2');
  if (E.seatOrder(s).join() !== 'Huy,Thu,Nam,Ut') throw 'leaver removed ' + E.seatOrder(s).join();
  E.start(s);
  if (s.players.map(p => p.name).join() !== 'Huy,Thu,Nam,Ut') throw 'game uses seating';
  if (E.seat(s, 'Huy', 1) === null) throw 'no seat changes mid-game';
  console.log('OK seating order and opt-in expansion');
})();

// Instant cards: Trốn Tiết passes the turn at once; Đéo! rewinds it; a second Đéo! re-applies it.
(function () {
  const s = E.newRoom(); ['Huy', 'Nam', 'Mit'].forEach((n, i) => E.claim(s, 'c' + i, n)); E.start(s);
  s.turn = 0; const huy = s.players[0], nam = s.players[1], mit = s.players[2];
  huy.hand.push({ id: 901, t: 'skip' }); nam.hand.push({ id: 902, t: 'nope' }); mit.hand.push({ id: 903, t: 'nope' });
  const total = () => s.deck.length + s.discard.length + s.players.reduce((a, p) => a + p.hand.length, 0);
  const t0 = total();
  E.act(s, 'Huy', { type: 'play', ids: [901] }, 0);
  if (s.players[s.turn].name !== 'Nam') throw 'skip should pass the turn at once';
  if (E.act(s, 'Nam', { type: 'draw' }, 100) === null) throw 'next player must wait for the Đéo! window';
  E.act(s, 'Nam', { type: 'nope', id: 902 }, 1000);
  if (s.players[s.turn].name !== 'Huy' || nam.hand !== s.players[1].hand && s.players[1].hand.some(c => c.id === 902)) throw 'Đéo! should rewind to Huy and spend the card';
  if (s.players[1].hand.some(c => c.id === 902)) throw 'nope card not spent';
  E.act(s, 'Mit', { type: 'nope', id: 903 }, 2000);
  if (s.players[s.turn].name !== 'Nam') throw 'second Đéo! re-applies the skip';
  if (total() !== t0) throw 'cards lost in rewind ' + total() + ' vs ' + t0;
  E.tick(s, 2000 + E.NOPE_MS + 1);
  if (s.pending) throw 'window should close';
  if (E.act(s, 'Nam', { type: 'draw' }, 9000) !== null) throw 'Nam can play once the window closes';
  console.log('OK instant cards: pass at once, Đéo! rewinds, double Đéo! re-applies');
})();

// Two Đéo! at the same moment: the second one saw the old count (at), so it is refused instead of blocking the block.
(function () {
  const mk = () => {
    const s = E.newRoom(); ['Huy', 'Nam', 'Mit', 'Thu'].forEach((n, i) => E.claim(s, 'c' + i, n)); E.start(s); s.turn = 0;
    s.players.forEach(p => { p.hand = p.hand.filter(c => c.t !== 'nope'); });
    return s;
  };
  const pl = (s, n) => s.players.find(p => p.name === n);
  const nopes = (s, n) => pl(s, n).hand.filter(c => c.t === 'nope').length;
  // a targeted steal: Mit and the target (Nam) both hit Đéo! having seen 0
  let s = mk();
  pl(s, 'Huy').hand.push({ id: 701, t: 'pho' }, { id: 702, t: 'pho' }, { id: 708, t: 'nope' });
  pl(s, 'Nam').hand.push({ id: 703, t: 'nope' }, { id: 704, t: 'nope' }); pl(s, 'Mit').hand.push({ id: 705, t: 'nope' }); pl(s, 'Thu').hand.push({ id: 706, t: 'nope' });
  E.act(s, 'Huy', { type: 'play', ids: [701, 702], target: 'Nam' }, 0);
  if (E.act(s, 'Mit', { type: 'nope', at: 0 }, 1000) !== null) throw 'first Đéo! counts';
  const dl = s.pending.deadline;
  const slow = E.act(s, 'Nam', { type: 'nope', at: 0 }, 1010);
  if (slow !== 'Chậm tay! Mit Đéo! trước rồi') throw 'the slower Đéo! is refused with who was first: ' + slow;
  if (s.pending.nopes !== 1 || nopes(s, 'Nam') !== 2) throw 'refused Đéo! changes nothing and the card stays in hand';
  if (s.pending.deadline !== dl) throw 'a refused Đéo! does not restart the timer';
  if (E.act(s, 'Mit', { type: 'nope', at: 0 }, 1020) !== 'Your Đéo! is already blocking it') throw 'nopeBlocked still comes first';
  if (E.act(s, 'Huy', { type: 'nope', at: 0 }, 1030) === null) throw 'the actor cannot use a stale count either';
  if (s.pending.nopes !== 1) throw 'still one Đéo!';
  // the prompt resets: with the new count the actor can block the block, and a bystander's stale tap is refused
  if (E.act(s, 'Huy', { type: 'nope', at: 1 }, 1500) !== null) throw 'Đéo! lại with the fresh count works';
  if (E.act(s, 'Thu', { type: 'nope', at: 1 }, 1510) !== 'Chậm tay! Huy Đéo! trước rồi') throw 'stale bystander refused';
  if (nopes(s, 'Thu') !== 1) throw 'Thu keeps the card';
  // bots and old phones send no `at`: they act on whatever the count is now
  if (E.act(s, 'Nam', { type: 'nope' }, 1600) !== null || s.pending.nopes !== 3) throw 'no at = current count';
  E.tick(s, 1600 + E.NOPE_MS - 1); if (!s.pending) throw 'timer restarts only on accepted Đéo!';
  E.tick(s, 1600 + E.NOPE_MS + 1);
  if (s.pending) throw 'window closes';
  if (s.prompt && s.prompt.kind === 'arrange') throw 'three Đéo! = blocked: no steal'; // odd → blocked
  console.log('OK simultaneous Đéo!: the slower one is refused (card kept, timer untouched), no-at still works');
})();
(function () {
  // an instant Trốn Tiết: two bystanders undo it at once; the second must not re-apply it
  const s = E.newRoom(); ['Huy', 'Nam', 'Mit'].forEach((n, i) => E.claim(s, 'c' + i, n)); E.start(s); s.turn = 0;
  s.players.forEach(p => { p.hand = p.hand.filter(c => c.t !== 'nope'); });
  s.players[0].hand.push({ id: 721, t: 'skip' }); s.players[1].hand.push({ id: 722, t: 'nope' }); s.players[2].hand.push({ id: 723, t: 'nope' });
  E.act(s, 'Huy', { type: 'play', ids: [721] }, 0);
  E.act(s, 'Nam', { type: 'nope', at: 0 }, 500);
  if (s.players[s.turn].name !== 'Huy') throw 'undone';
  if (E.act(s, 'Mit', { type: 'nope', at: 0 }, 510) !== 'Chậm tay! Nam Đéo! trước rồi') throw 'second undo refused';
  if (s.players[s.turn].name !== 'Huy' || !s.players[2].hand.some(c => c.id === 723)) throw 'skip stays undone, Mit keeps the card';
  console.log('OK simultaneous Đéo! on an instant card: stays undone');
})();
(function () {
  // Tấn Công has no chosen target, but the window says who it hits (the next living player, either direction)
  const s = E.newRoom(); ['Huy', 'Nam', 'Mit', 'Thu'].forEach((n, i) => E.claim(s, 'c' + i, n)); E.start(s); s.turn = 0;
  s.players[1].alive = false; s.players[1].hand = [];
  s.players[0].hand.push({ id: 731, t: 'attack' }, { id: 732, t: 'attack' });
  E.act(s, 'Huy', { type: 'play', ids: [731] }, 0);
  if (E.view(s, 'Mit', 0).pending.hits !== 'Mit') throw 'Tấn Công hits the next living player: ' + E.view(s, 'Mit', 0).pending.hits;
  if (E.view(s, 'Mit', 0).pending.target !== null) throw 'target stays null (no chosen target)';
  E.tick(s, E.NOPE_MS + 1);
  console.log('OK Tấn Công: the window names who it hits');
})();

// Physical steal: the victim arranges, the thief lifts then takes exactly that card.
(function () {
  const s = E.newRoom(); ['Huy', 'Nam'].forEach((n, i) => E.claim(s, 'c' + i, n)); E.start(s);
  s.turn = 0; const huy = s.players[0], nam = s.players[1];
  huy.hand.push({ id: 911, t: 'pho' }, { id: 912, t: 'pho' });
  E.act(s, 'Huy', { type: 'play', ids: [911, 912], target: 'Nam' }, 0);
  E.tick(s, E.NOPE_MS + 1);
  if (!s.prompt || s.prompt.kind !== 'arrange' || s.prompt.from !== 'Nam') throw 'victim should arrange';
  const bucket = nam.hand.find(c => c.t === 'defuse');
  const order = nam.hand.filter(c => c !== bucket).map(c => c.id); order.splice(1, 0, bucket.id);
  if (E.act(s, 'Nam', { type: 'present', order }, 10) !== null) throw 'present';
  if (s.prompt.kind !== 'pick') throw 'thief should pick';
  if (E.act(s, 'Huy', { type: 'take', i: 1 }, 20) === null) throw 'must lift before taking';
  E.act(s, 'Huy', { type: 'lift', i: 0 }, 20); E.act(s, 'Huy', { type: 'lift', i: 1 }, 30);
  if (E.view(s, null, 30).prompt.lifted !== 1) throw 'everyone sees the lifted card';
  E.act(s, 'Huy', { type: 'take', i: 1 }, 40);
  if (!huy.hand.includes(bucket) || nam.hand.includes(bucket)) throw 'thief should get exactly the 2nd card (the bucket)';
  console.log('OK physical steal: arrange → lift → take the exact card');
})();

// Gói Bùa Chú + ghosts.
(function () {
  const mk = () => { const s = E.newRoom(); E.setPack(s, 'bua', true); ['Huy', 'Nam', 'Mit'].forEach((n, i) => E.claim(s, 'c' + i, n)); E.start(s); s.turn = 0; return s; };
  // Bùa Hộ Mệnh: a drawn Pháo stays in hand; losing the charm sets it off.
  let s = mk(); const huy = s.players[0], nam = s.players[1];
  huy.hand = huy.hand.filter(c => c.t !== 'charm' && c.t !== 'defuse'); nam.hand = nam.hand.filter(c => c.t !== 'charm');
  huy.hand.push({ id: 801, t: 'charm' });
  const bi = s.deck.findIndex(c => c.t === 'bomb'); s.deck.unshift(s.deck.splice(bi, 1)[0]);
  E.act(s, 'Huy', { type: 'draw' }, 0);
  if (!huy.alive || !huy.hand.some(c => c.t === 'bomb')) throw 'charm should hold the Pháo';
  if (s.log.some(l => /Pháo/.test(l) && /Huy/.test(l))) throw 'holding a Pháo must stay secret';
  // Nam steals the charm from Huy → Huy has no bucket → out
  s.turn = 1; nam.hand.push({ id: 802, t: 'pho' }, { id: 803, t: 'pho' });
  E.act(s, 'Nam', { type: 'play', ids: [802, 803], target: 'Huy' }, 0); E.tick(s, 99999);
  const order = huy.hand.map(c => c.id), ci = huy.hand.findIndex(c => c.t === 'charm');
  E.act(s, 'Huy', { type: 'present', order }, 99999);
  E.act(s, 'Nam', { type: 'lift', i: ci }, 99999); E.act(s, 'Nam', { type: 'take', i: ci }, 99999);
  if (huy.alive) throw 'losing the charm while holding a Pháo should set it off';
  if (!nam.hand.some(c => c.t === 'charm')) throw 'thief keeps the charm';
  // Ghost: Huy is out → four powers, secret ones leave no trace of which.
  const v = E.view(s, 'Huy', 99999);
  if (!v.ghost || !v.ghost.peek || !v.ghost.bomb || !v.ghost.shuffle) throw 'ghost powers missing';
  const pub = s.events.length;
  if (E.act(s, 'Huy', { type: 'ghost', power: 'bomb' }, 99999) !== null) throw 'ghost bomb';
  if (s.deck[0].t !== 'bomb') throw 'ghost should put a Pháo on top';
  const e = s.events[s.events.length - 1];
  if (e.type !== 'ghost' || e.power || /top|Pháo/.test(s.log[s.log.length - 1])) throw 'ghost power must stay anonymous';
  if (E.act(s, 'Huy', { type: 'ghost', power: 'peek' }, 99999) === null) throw 'one ghost power per turn';
  if (E.act(s, 'Huy', { type: 'ghost', power: 'bomb' }, 99999) === null) throw 'each power once';
  // Pháo Lên Nóc: every Pháo on top.
  s = mk(); const h2 = s.players[0]; h2.hand.push({ id: 810, t: 'catomic' });
  const nb = s.deck.filter(c => c.t === 'bomb').length;
  E.act(s, 'Huy', { type: 'play', ids: [810] }, 0);
  if (!s.deck.slice(0, nb).every(c => c.t === 'bomb')) throw 'catomic';
  // Chỉ Điểm: everyone sees the marked card. Bịt Mắt: the target's own view hides their hand.
  s = mk(); s.players[0].hand.push({ id: 811, t: 'mark' }, { id: 812, t: 'blind' });
  E.act(s, 'Huy', { type: 'play', ids: [811], target: 'Mit' }, 0); E.tick(s, 99999);
  if (E.view(s, null, 99999).players[2].marked.length !== 1) throw 'mark should be public';
  E.act(s, 'Huy', { type: 'play', ids: [812], target: 'Nam' }, 99999); E.tick(s, 999999);
  const nv = E.view(s, 'Nam', 999999);
  if (nv.hand.some(c => c.id > 0)) throw 'blind ids must not leak';
  if (!nv.blind || nv.hand.some(c => c.t !== 'hidden')) throw 'blindfolded hand should be hidden';
  console.log('OK Bùa Chú: charm holds & backfires, Pháo Lên Nóc, Chỉ Điểm, Bịt Mắt; ghost powers are secret and once each');
})();

// Away-bot: games played only by botMove always finish; a 1-card steal needs no lift; picker gets a fresh clock.
{
  const assert = require('assert');
  const E2 = require('../games/phao/engine.js');
  for (let g = 0; g < 400; g++) {
    const s = E2.newRoom(); const n = 2 + (g % 7);
    for (let i = 0; i < n; i++) E2.claim(s, 'c' + i, 'P' + i);
    E2.setPack(s, 'bua', g % 2 === 0); E2.setExpansion(s, g % 3 !== 0);
    E2.start(s);
    let t = 0;
    for (let step = 0; step < 5000 && s.phase === 'play'; step++) {
      t += 500;
      E2.tick(s, t);
      const need = E2.needed(s);
      if (!need.length) { t += 4000; continue; }
      const m = E2.botMove(s, need[0]);
      if (!m) { t += 31000; continue; }
      const err = E2.act(s, need[0], m, t);
      if (err && m.type !== 'draw') E2.act(s, need[0], { type: 'draw' }, t);
    }
    assert.strictEqual(s.phase, 'over', 'bot game ' + g + ' did not finish');
  }
  const s = E2.newRoom(); E2.claim(s, 'a', 'A'); E2.claim(s, 'b', 'B'); E2.start(s);
  assert.strictEqual(s.host, 'A');
  s.pending = null; s.prompt = null; s.turn = 0;
  const A = s.players[0], B = s.players[1];
  B.hand = [{ id: 501, t: 'skip' }];
  s.prompt = { kind: 'pick', from: 'B', to: 'A', lifted: null, deadline: 1e12 };
  assert.strictEqual(E2.act(s, 'A', { type: 'take', i: 0 }, 0), null);
  assert(A.hand.some(c => c.id === 501));
  B.hand = [{ id: 601, t: 'pho' }, { id: 602, t: 'pho' }];
  s.prompt = { kind: 'arrange', from: 'B', to: 'A', deadline: 100 };
  E2.act(s, 'B', { type: 'present', order: [602, 601] }, 90);
  assert.strictEqual(s.prompt.deadline, 90 + E2.PICK_MS);
  console.log('OK away-bot finishes games; host; one-card take; separate pick clock');
}

// 5 different cards → take any card from the discard pile; only the first ghost gets Gài Pháo; a highlight is picked.
{
  const assert = require('assert');
  const E2 = require('../games/phao/engine.js');
  const s = E2.newRoom(); ['A', 'B', 'C'].forEach((n, i) => E2.claim(s, 'c' + i, n)); E2.start(s);
  s.turn = 0; s.pending = null; s.prompt = null;
  const A = s.players[0];
  A.hand = [{ id: 901, t: 'pho' }, { id: 902, t: 'banhmi' }, { id: 903, t: 'skip' }, { id: 904, t: 'trasua' }, { id: 905, t: 'shuffle' }, { id: 906, t: 'pho' }];
  s.discard = [{ id: 950, t: 'defuse' }, { id: 951, t: 'bomb' }];
  assert.match(E2.act(s, 'A', { type: 'play', ids: [901, 906, 902, 903, 904] }, 0), /different/);
  assert.strictEqual(E2.act(s, 'A', { type: 'play', ids: [901, 902, 903, 904, 905] }, 0), null);
  assert.strictEqual(s.pending.kind, 'five');
  E2.tick(s, E2.NOPE_MS + 1);
  assert.strictEqual(s.prompt.kind, 'dig');
  const v = E2.view(s, 'A', E2.NOPE_MS + 2);
  assert.deepStrictEqual(Object.keys(v.digCards).sort(), ['defuse']); // own 5 cards and the Pháo can't be taken
  assert.match(E2.act(s, 'A', { type: 'dig', t: 'bomb' }, 0), /isn/);
  assert.strictEqual(E2.act(s, 'A', { type: 'dig', t: 'defuse' }, 0), null);
  assert(A.hand.some(c => c.id === 950) && !s.prompt);
  // first ghost only
  const g = E2.newRoom(); ['A', 'B', 'C', 'D', 'E'].forEach((n, i) => E2.claim(g, 'c' + i, n)); E2.start(g);
  g.pending = null; g.prompt = null;
  E2.kick(g, 'E'); // leaving doesn't use up the first-ghost power
  const P = g.players, boom = q => { q.hand = q.hand.filter(c => c.t !== 'defuse'); g.turn = g.players.indexOf(q); g.deck.unshift({ id: 990 + g.players.indexOf(q), t: 'bomb' }); E2.act(g, q.name, { type: 'draw' }, 0); };
  boom(P[0]); boom(P[1]);
  assert.strictEqual(g.firstGhost, P[0].name);
  assert.strictEqual(P[0].ghost.bomb, 1);
  assert.strictEqual(P[1].ghost.bomb, 0);
  assert.match(E2.act(g, P[1].name, { type: 'ghost', power: 'bomb' }, 0), /first ghost/);
  assert(E2.view(g, P[1].name, 0).ghost.bombBy === P[0].name);
  boom(P[2]);
  assert.strictEqual(g.phase, 'over');
  assert(g.highlight && g.highlight.text && g.highlight.table.length === 5, 'highlight picked');
  console.log('OK 5 different → dig the discard; first ghost only has Gài Pháo; highlight of the game');
}
