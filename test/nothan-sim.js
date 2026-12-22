// node test/nothan-sim.js — Nỏ Thần engine: roles and what each one sees, team sizes, Lạc Tướng rotation, votes,
// 5 rejects, Xây/Phá, the 2-Phá ring, the last chance (Trọng Thủy tìm Rùa Vàng), clocks, leaving, and 1200 bot games
// that all end, with the win rates the design asks for and seat fairness
const E = require('../games/phao/engine.js');
const G = require('../games/nothan/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J', 'K', 'L', 'M'];
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'nothan'; s.ntOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(G.start(s));
  return s;
}
const act = (s, n, m) => assert.ifError(G.act(s, n, m, Date.now()));
const lead = s => s.players[s.nt.lead].name;
const names = s => s.players.map(p => p.name);
function ready(s) { names(s).forEach(n => act(s, n, { type: 'ready' })); }
function pickTeam(s, team) { const L = lead(s); team = team || names(s).slice(0, s.nt.sizes[s.nt.mission]); team.forEach(n => act(s, L, { type: 'pick', who: n })); act(s, L, { type: 'propose' }); }
function voteAll(s, yes) { names(s).forEach((n, i) => act(s, n, { type: 'vote', yes: typeof yes === 'function' ? yes(n, i) : yes })); }
const fin = s => G.tick(s, s.nt.deadline); // let a timed moment (reveal, flip, strike) run out
const spies = s => names(s).filter(n => s.nt.side[n] === 'tr');
const loyal = s => names(s).filter(n => s.nt.side[n] === 'al');
const withRole = (s, r) => names(s).filter(n => s.nt.role[n] === r);
function mission(s, team, phas) { pickTeam(s, team); voteAll(s, true); fin(s); team.forEach(n => act(s, n, { type: 'play', card: phas && phas.indexOf(n) >= 0 ? 'p' : 'x' })); }
// three clean rings with loyal teams: the game goes to the hunt
function toHunt(s) { const l = loyal(s); for (let k = 0; k < 3; k++) { mission(s, l.slice(0, s.nt.sizes[s.nt.mission])); fin(s); } }

// setup: player counts, spies, sizes, roles
{ for (let n = 5; n <= 10; n++) { const s = room(n); assert.strictEqual(spies(s).length, G.SPIES[n]); assert.deepStrictEqual(s.nt.sizes, G.SIZES[n]); assert.strictEqual(s.nt.need2[3], n >= 7); assert.strictEqual(s.nt.need2.filter(Boolean).length, n >= 7 ? 1 : 0);
    assert.strictEqual(withRole(s, 'rua').length, 1); assert.strictEqual(withRole(s, 'tt').length, 1);
    assert.strictEqual(withRole(s, 'my').length, n >= 7 ? 1 : 0); assert.strictEqual(withRole(s, 'gia').length, n >= 7 ? 1 : 0);
    assert.strictEqual(withRole(s, 'gd').length + withRole(s, 'tt').length + withRole(s, 'gia').length, G.SPIES[n]); }
  const s4 = E.newRoom(); s4.gameId = 'nothan'; NAMES.slice(0, 4).forEach((n, i) => E.claim(s4, 'c' + i, n)); assert(G.start(s4));
  assert.strictEqual(withRole(room(5, { roles2: 1 }), 'my').length, 1); assert.strictEqual(withRole(room(5, { roles2: 1 }), 'gia').length, 1);
  assert.strictEqual(withRole(room(9, { roles2: 0 }), 'my').length, 0); assert.strictEqual(withRole(room(10, { roles2: 0 }), 'gia').length, 0); }
ok('5–10 players; Triệu 2/2/3/3/3/4; team sizes per count; ring 4 needs 2 Phá at 7+; Rùa Vàng + Trọng Thủy always; Mỵ Châu + Rùa Giả from 7 (or bật / tắt)');

// what each role sees
{ for (let t = 0; t < 20; t++) { const s = room(8); const sp = spies(s);
    const rua = withRole(s, 'rua')[0], my = withRole(s, 'my')[0], tt = withRole(s, 'tt')[0], q = withRole(s, 'quan')[0];
    const vr = G.view(s, rua), vm = G.view(s, my), vt = G.view(s, tt), vq = G.view(s, q), v0 = G.view(s, null);
    assert.deepStrictEqual(vr.knows.map(k => k.name).sort(), sp.slice().sort()); assert(vr.knows.every(k => k.mark === 'tr'));
    assert.deepStrictEqual(vm.knows.map(k => k.name).sort(), [rua, withRole(s, 'gia')[0]].sort()); assert(vm.knows.every(k => k.mark === 'glow'));
    assert.deepStrictEqual(vt.knows.map(k => k.name).sort(), sp.filter(n => n !== tt).sort()); assert(vt.knows.every(k => k.mark === s.nt.role[k.name]));
    assert.deepStrictEqual(vq.knows, []); assert.deepStrictEqual(v0.knows, []);
    assert(vq.players.every(p => p.role === null && p.side === null) && v0.myRole === null); } }
ok('Rùa Vàng sees every Triệu; Mỵ Châu sees two glows (Rùa Vàng + Rùa Giả); the Triệu see each other with roles; Quân and the TV see nobody');

// deal → team after everyone is ready (or the clock)
{ const s = room(5); assert.strictEqual(s.nt.stage, 'deal'); names(s).slice(0, 4).forEach(n => act(s, n, { type: 'ready' })); assert.strictEqual(s.nt.stage, 'deal'); act(s, names(s)[4], { type: 'ready' }); assert.strictEqual(s.nt.stage, 'team'); }
{ const s = room(5); G.tick(s, s.nt.deadline); assert.strictEqual(s.nt.stage, 'team'); assert.strictEqual(s.nt.deadline, null); }
ok('Đã xem from everyone (or the clock) starts the first team pick; no team clock by default');

// team pick: only the Lạc Tướng, exact size; toggling
{ const s = room(6); ready(s); const L = lead(s), other = names(s).find(n => n !== L);
  assert(G.act(s, other, { type: 'pick', who: L })); act(s, L, { type: 'pick', who: other }); act(s, L, { type: 'pick', who: other }); assert.deepStrictEqual(s.nt.team, []);
  assert(G.act(s, L, { type: 'propose' })); act(s, L, { type: 'pick', who: L }); act(s, L, { type: 'pick', who: other }); assert(G.act(s, L, { type: 'pick', who: names(s).find(n => n !== L && n !== other) }));
  act(s, L, { type: 'propose' }); assert.strictEqual(s.nt.stage, 'vote'); }
ok('only the Lạc Tướng picks; tap again to drop; exactly the size, no more; Chốt only when full');

// votes: hidden until all in; strict majority Theo; ties reject; the token moves one seat after every proposal
{ const s = room(6); ready(s); const L0 = s.nt.lead; pickTeam(s);
  act(s, names(s)[0], { type: 'vote', yes: false }); const v = G.view(s, names(s)[1]); assert(v.players.every(p => p.vote === null)); assert.strictEqual(v.nVoted, 1); assert(G.act(s, names(s)[0], { type: 'vote', yes: true }));
  names(s).slice(1).forEach((n, i) => act(s, n, { type: 'vote', yes: i < 3 }));
  assert.strictEqual(s.nt.stage, 'reveal'); assert.strictEqual(G.view(s, null).players.filter(p => p.vote === true).length, 3); assert.strictEqual(s.nt.rejects, 1);
  fin(s); assert.strictEqual(s.nt.stage, 'team'); assert.strictEqual(s.nt.lead, (L0 + 1) % 6);
  pickTeam(s); voteAll(s, (n, i) => i < 4); assert.strictEqual(s.nt.props[1].ok, true); assert.strictEqual(s.nt.rejects, 0); fin(s); assert.strictEqual(s.nt.stage, 'mission'); }
ok('votes hidden until all are in; a tie is a reject; Lạc Tướng moves one seat each proposal; a pass resets the reject count');

// five rejected teams in a row → Triệu
{ const s = room(5); ready(s); for (let k = 0; k < 5; k++) { pickTeam(s); voteAll(s, false); fin(s); }
  assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, 'tr'); assert.strictEqual(s.nt.why, 'reject'); }
ok('5 rejects in a row: Triệu win');

// mission: Âu Lạc can only Xây; one Phá collapses a ring; ring 4 at 7+ needs two; 3 collapsed = Triệu at once
{ const s = room(7); ready(s); const m = spies(s), l = loyal(s);
  pickTeam(s, [l[0], m[0]]); voteAll(s, true); fin(s);
  assert(G.act(s, l[0], { type: 'play', card: 'p' })); assert(G.act(s, l[2], { type: 'play', card: 'x' })); act(s, l[0], { type: 'play', card: 'x' }); assert(G.act(s, l[0], { type: 'play', card: 'x' }));
  act(s, m[0], { type: 'play', card: 'p' }); assert.strictEqual(s.nt.stage, 'flip'); assert.deepStrictEqual(s.nt.cards.slice().sort(), ['p', 'x']); assert.strictEqual(s.nt.done[0].ok, false);
  assert(G.view(s, null).done[0].plays === null); fin(s); assert.strictEqual(s.nt.mission, 1);
  mission(s, [l[0], l[1], l[2]]); fin(s); mission(s, [l[0], l[1], l[2]]); fin(s);
  mission(s, [l[0], m[0], m[1], l[1]], [m[0]]); assert.strictEqual(s.nt.done[3].ok, true); assert.strictEqual(s.nt.done[3].fails, 1); fin(s);
  assert.strictEqual(s.phase, 'play'); assert.strictEqual(s.nt.stage, 'hunt'); }
{ const s = room(8); ready(s); const m = spies(s), l = loyal(s);
  mission(s, [m[0], l[0], l[1]], [m[0]]); fin(s); mission(s, [m[0], l[0], l[1], l[2]], [m[0]]); fin(s); mission(s, [l[0], l[1], l[2], l[3]]); fin(s);
  mission(s, [m[0], m[1], l[0], l[1], l[2]], [m[0], m[1]]); assert.strictEqual(s.nt.done[3].ok, false); fin(s); assert.strictEqual(s.winner, 'tr'); assert.strictEqual(s.nt.why, 'fail'); }
// suspense: Phá never turns first while a Xây is left to turn
{ for (let t = 0; t < 60; t++) { const s = room(8); ready(s); const m = spies(s), l = loyal(s); mission(s, [m[0], l[0], l[1]], [m[0]]); assert.notStrictEqual(s.nt.cards[0], 'p'); } }
ok('Âu Lạc can only Xây; Phá turns last (or second to last); one Phá collapses a ring, ring 4 at 7+ needs two; 3 collapsed = Triệu; 3 standing = the hunt');

// the last chance
{ const s = room(8); ready(s); toHunt(s); const g = s.nt, tt = withRole(s, 'tt')[0], rua = withRole(s, 'rua')[0], q = withRole(s, 'quan')[0], gd = withRole(s, 'gd')[0];
  assert.strictEqual(g.stage, 'hunt'); assert.strictEqual(g.hunter, tt); assert.deepStrictEqual(G.needed(s), [tt]);
  // every Triệu role is open to everyone; the Âu Lạc stay hidden
  const vq = G.view(s, q); assert(vq.players.filter(p => g.side[p.name] === 'tr').every(p => p.role === g.role[p.name])); assert(vq.players.filter(p => g.side[p.name] === 'al').every(p => p.role === null));
  assert.deepStrictEqual(G.view(s, tt).huntTargets.sort(), loyal(s).sort()); assert.deepStrictEqual(vq.huntTargets, []);
  assert(G.act(s, gd, { type: 'aim', who: rua })); assert(G.act(s, tt, { type: 'aim', who: gd })); assert(G.act(s, tt, { type: 'stab' }));
  act(s, tt, { type: 'aim', who: q }); assert.strictEqual(G.view(s, null).aim, q); act(s, tt, { type: 'aim', who: q }); assert.strictEqual(s.nt.aim, null);
  act(s, tt, { type: 'aim', who: rua }); act(s, tt, { type: 'stab' }); assert.strictEqual(s.nt.stage, 'strike'); assert.strictEqual(s.nt.hit, true);
  assert.strictEqual(G.view(s, null).shotRole, 'rua'); assert.strictEqual(s.phase, 'play'); fin(s); assert.strictEqual(s.winner, 'tr'); assert.strictEqual(s.nt.why, 'hunt'); }
{ const s = room(6); ready(s); toHunt(s); const tt = withRole(s, 'tt')[0], q = withRole(s, 'quan')[0];
  act(s, tt, { type: 'aim', who: q }); act(s, tt, { type: 'stab' }); assert.strictEqual(s.nt.hit, false); fin(s); assert.strictEqual(s.winner, 'al'); assert.strictEqual(s.nt.why, 'miss');
  const v = G.view(s, null); assert(v.players.every(p => p.role)); assert.strictEqual(v.shot, q); }
// the clock: the face he aims at, else a random Âu Lạc face
{ const s = room(7); ready(s); toHunt(s); const tt = withRole(s, 'tt')[0], my = withRole(s, 'my')[0]; act(s, tt, { type: 'aim', who: my }); G.tick(s, s.nt.deadline); assert.strictEqual(s.nt.shot, my); }
{ for (let t = 0; t < 20; t++) { const s = room(7); ready(s); toHunt(s); G.tick(s, s.nt.deadline); assert.strictEqual(s.nt.stage, 'strike'); assert.strictEqual(s.nt.side[s.nt.shot], 'al'); } }
// Trọng Thủy leaves during the hunt: the next Triệu takes over
{ const s = room(8); ready(s); toHunt(s); const tt = withRole(s, 'tt')[0]; G.kick(s, tt); assert.strictEqual(s.nt.stage, 'hunt'); assert(s.nt.hunter && s.nt.hunter !== tt && s.nt.side[s.nt.hunter] === 'tr'); }
ok('3 standing: Triệu roles open to all, Trọng Thủy aims (tap again to drop) then Chỉ mặt; hit = Triệu, miss = Âu Lạc; clock takes the aim or a random Âu Lạc; another Triệu takes over if he leaves');

// clocks: team (random team), vote (missing = Theo), mission (missing = Xây)
{ const s = room(6, { talkSec: 60, voteSec: 30 }); ready(s); assert(s.nt.deadline); const L = lead(s); G.tick(s, s.nt.deadline);
  assert.strictEqual(s.nt.stage, 'vote'); assert.strictEqual(s.nt.team.length, s.nt.sizes[0]); assert(s.nt.team.indexOf(L) >= 0);
  act(s, names(s)[0], { type: 'vote', yes: false }); G.tick(s, s.nt.deadline); assert.strictEqual(s.nt.stage, 'reveal'); assert.strictEqual(s.nt.props[0].ok, true);
  fin(s); assert.strictEqual(s.nt.stage, 'mission'); assert(s.nt.deadline); G.tick(s, s.nt.deadline); assert.strictEqual(s.nt.stage, 'flip'); assert(s.nt.cards.every(c => c === 'x')); }
ok('team clock fills the team at random (Lạc Tướng in); vote clock counts the missing as Theo; mission clock plays Xây');

// leaving
{ const s = room(6); ready(s); const L = lead(s); assert.ifError(G.kick(s, L)); assert.notStrictEqual(lead(s), L); pickTeam(s, names(s).filter(n => n !== L).slice(0, 2));
  names(s).filter(n => n !== L).forEach(n => act(s, n, { type: 'vote', yes: true })); assert.strictEqual(s.nt.stage, 'reveal'); }
{ const s = room(5); ready(s); spies(s).forEach(n => G.kick(s, n)); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, 'al'); }
ok('a player who leaves: the token passes on, they vote Theo by themselves; no Triệu left → Âu Lạc win');

// too few players left to fill a team: the seats of those who left fill it, the rest is picked as usual
{ const s = room(5); ready(s); s.nt.mission = 1; const L = lead(s), mate = names(s).find(n => n !== L && s.nt.side[n] !== s.nt.side[L]);
  names(s).filter(n => n !== L && n !== mate).forEach(n => assert.ifError(G.kick(s, n)));
  assert.strictEqual(s.nt.sizes[1], 3); assert.strictEqual(s.nt.team.length, 1);
  act(s, L, { type: 'pick', who: L }); act(s, L, { type: 'pick', who: mate }); act(s, L, { type: 'propose' }); assert.strictEqual(s.nt.stage, 'vote'); assert.strictEqual(s.nt.team.length, 3); }
// Rùa Vàng leaves: the seat can still be aimed at
{ const s = room(8); ready(s); const rua = withRole(s, 'rua')[0]; toHunt(s); G.kick(s, rua); assert(G.view(s, s.nt.hunter).huntTargets.indexOf(rua) >= 0); }
ok('players gone: the team still fills; a gone Rùa Vàng is still a target');

// reserved message types are never moves
{ const s = room(5); for (const t of ['claim', 'release', 'start', 'again', 'back', 'more', 'bot', 'admin', 'react', 'hold', 'ping']) assert(G.act(s, names(s)[0], { type: t })); }
ok('reserved message types are refused');

// bots: 600 games, 5–10 players, with and without clocks and the extra roles
{ const res = { al: 0, tr: 0 }, why = {}, byN = {}; let props = 0, hunts = 0, hits = 0, threeAl = 0;
  const seatWin = Array(10).fill(0), seatN = Array(10).fill(0), roleWin = {}, roleN = {};
  const GAMES = 1200;
  for (let gm = 0; gm < GAMES; gm++) {
    const n = 5 + (gm % 6), s = room(n, { roles2: gm % 5 === 4 ? 0 : gm % 5 === 3 ? 1 : 2, talkSec: gm % 2 ? 60 : 0, voteSec: gm % 4 === 1 ? 30 : 0 });
    let guard = 0, hunted = false;
    while (s.phase === 'play' && guard++ < 3000) {
      // invariants: one Lạc Tướng, team never over size, rings decided ≤ 5, standing/collapsed never past 3
      const g = s.nt; assert(g.team.length <= g.sizes[g.mission]); assert(g.done.filter(d => d && d.ok).length <= 3 && g.done.filter(d => d && !d.ok).length <= 3); assert(g.rejects <= 5);
      if (g.stage === 'hunt' || g.stage === 'strike') hunted = true;
      const who = G.needed(s);
      if (!who.length || Math.random() < 0.02) { if (s.nt.deadline) G.tick(s, s.nt.deadline); continue; }
      const nm = who[Math.floor(Math.random() * who.length)], m = G.botMove(s, nm);
      assert(m, 'bot has no move: ' + s.nt.stage + ' ' + nm);
      assert.ifError(G.act(s, nm, m, Date.now()));
    }
    assert.strictEqual(s.phase, 'over', 'game ' + gm + ' did not end');
    res[s.winner]++; why[s.nt.why] = (why[s.nt.why] || 0) + 1; props += s.nt.props.length;
    if (s.nt.done.filter(d => d && d.ok).length >= 3) { threeAl++; assert(hunted, 'three rings standing always go to the hunt'); hunts++; if (s.nt.hit) hits++; }
    byN[n] = byN[n] || { al: 0, tr: 0, three: 0 }; byN[n][s.winner]++; if (s.nt.done.filter(d => d && d.ok).length >= 3) byN[n].three++;
    s.players.forEach((p, i) => { seatN[i]++; if (p.place === 1) seatWin[i]++; const r = s.nt.role[p.name]; roleN[r] = (roleN[r] || 0) + 1; if (p.place === 1) roleWin[r] = (roleWin[r] || 0) + 1; });
    const v = G.view(s, s.players[0].name); assert(v.players.every(p => p.role)); assert(v.done.filter(Boolean).length >= 3 || s.nt.why === 'reject');
  }
  const pct = (a, b) => (100 * a / Math.max(1, b)).toFixed(0) + '%';
  ok(GAMES + ' bot games end · Âu Lạc ' + res.al + ' / Triệu ' + res.tr + ' · ' + JSON.stringify(why) + ' · ' + (props / GAMES).toFixed(1) + ' teams/game');
  console.log('   Âu Lạc build 3 rings (before the last chance): ' + pct(threeAl, GAMES) + '   (target 45–55%)');
  console.log('   last chance hits Rùa Vàng: ' + hits + '/' + hunts + ' = ' + pct(hits, hunts) + '   (target 25–40%)');
  console.log('   Âu Lạc final win rate: ' + pct(res.al, GAMES));
  console.log('   by table size (3 rings · final Âu Lạc): ' + Object.keys(byN).map(k => k + ': ' + pct(byN[k].three, byN[k].al + byN[k].tr) + ' · ' + pct(byN[k].al, byN[k].al + byN[k].tr)).join('  '));
  console.log('   seat fairness (win rate by seat): ' + seatWin.map((w, i) => (i + 1) + ':' + pct(w, seatN[i])).join(' '));
  console.log('   by role (win rate): ' + Object.keys(G.ROLE).map(r => G.ROLE[r] + ' ' + pct(roleWin[r] || 0, roleN[r])).join(' · '));
  const pre = threeAl / GAMES, hr = hits / Math.max(1, hunts);
  assert(pre > 0.3 && pre < 0.7, 'pre-hunt Âu Lạc rate out of range: ' + pre);
  assert(hr > 0.15 && hr < 0.5, 'hunt hit rate out of range: ' + hr);
}
