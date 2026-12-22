// node test/noigian-sim.js — Nội Gián engine: roles, team sizes, leader rotation, votes, 5 rejects, Thành/Phá, 2-Phá phi vụ,
// Mật Thư, clocks, leaving, and 200 bot games that all end
const E = require('../games/phao/engine.js');
const G = require('../games/noigian/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J', 'K', 'L', 'M'];
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'noigian'; s.ngOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(G.start(s));
  return s;
}
const act = (s, n, m) => assert.ifError(G.act(s, n, m, Date.now()));
const lead = s => s.players[s.ng.lead].name;
const names = s => s.players.map(p => p.name);
function ready(s) { names(s).forEach(n => act(s, n, { type: 'ready' })); }
function pickTeam(s, team) { const L = lead(s); team = team || names(s).slice(0, s.ng.sizes[s.ng.mission]); team.forEach(n => act(s, L, { type: 'pick', who: n })); act(s, L, { type: 'propose' }); }
function voteAll(s, yes) { names(s).forEach((n, i) => act(s, n, { type: 'vote', yes: typeof yes === 'function' ? yes(n, i) : yes })); }
const fin = s => G.tick(s, s.ng.deadline); // let a timed moment (reveal, flip, letter) run out
const moles = s => names(s).filter(n => s.ng.roles[n] === 'ng');
const loyal = s => names(s).filter(n => s.ng.roles[n] === 'nq');
function mission(s, team, phas) { pickTeam(s, team); voteAll(s, true); fin(s); team.forEach(n => act(s, n, { type: 'play', card: phas && phas.indexOf(n) >= 0 ? 'p' : 't' })); }

// setup: player counts, moles, sizes
{ for (let n = 5; n <= 10; n++) { const s = room(n); assert.strictEqual(moles(s).length, G.MOLES[n]); assert.deepStrictEqual(s.ng.sizes, G.SIZES[n]); assert.strictEqual(s.ng.need2[3], n >= 7); assert.strictEqual(s.ng.need2.filter(Boolean).length, n >= 7 ? 1 : 0); }
  const s4 = E.newRoom(); s4.gameId = 'noigian'; NAMES.slice(0, 4).forEach((n, i) => E.claim(s4, 'c' + i, n)); assert(G.start(s4));
  assert.deepStrictEqual(G.MOLES, { 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4 }); }
ok('5–10 players; moles 2/2/3/3/3/4; team sizes per count; phi vụ 4 needs 2 Phá at 7+; fewer than 5 cannot start');

// secrecy: you see your side; moles see each other; nobody sees a stranger's side until the end
{ const s = room(7); const m = moles(s), l = loyal(s);
  const vm = G.view(s, m[0]), vl = G.view(s, l[0]), v0 = G.view(s, null);
  assert.strictEqual(vm.myRole, 'ng'); assert.deepStrictEqual(vm.mates.sort(), m.slice(1).sort()); assert.strictEqual(vl.myRole, 'nq'); assert.deepStrictEqual(vl.mates, []);
  assert(vl.players.every(p => p.role === null) && v0.players.every(p => p.role === null) && v0.myRole === null); }
ok('your side only; the nội gián see each other; the TV sees nobody');

// deal → team after everyone is ready (or the clock)
{ const s = room(5); assert.strictEqual(s.ng.stage, 'deal'); names(s).slice(0, 4).forEach(n => act(s, n, { type: 'ready' })); assert.strictEqual(s.ng.stage, 'deal'); act(s, names(s)[4], { type: 'ready' }); assert.strictEqual(s.ng.stage, 'team'); }
{ const s = room(5); G.tick(s, s.ng.deadline); assert.strictEqual(s.ng.stage, 'team'); assert.strictEqual(s.ng.deadline, null); }
ok('Đã xem from everyone (or the clock) starts the first team pick; no team clock by default');

// team pick: only the leader, exact size; toggling
{ const s = room(6); ready(s); const L = lead(s), other = names(s).find(n => n !== L);
  assert(G.act(s, other, { type: 'pick', who: L })); act(s, L, { type: 'pick', who: other }); act(s, L, { type: 'pick', who: other }); assert.deepStrictEqual(s.ng.team, []);
  assert(G.act(s, L, { type: 'propose' })); act(s, L, { type: 'pick', who: L }); act(s, L, { type: 'pick', who: other }); assert(G.act(s, L, { type: 'pick', who: names(s).find(n => n !== L && n !== other) }));
  act(s, L, { type: 'propose' }); assert.strictEqual(s.ng.stage, 'vote'); }
ok('only the Chỉ Huy picks; tap again to drop; exactly the size, no more; Chốt only when full');

// votes: hidden until all in; majority Theo (strict) → mission; ties reject; leader rotates by seat after each proposal
{ const s = room(6); ready(s); const L0 = s.ng.lead; pickTeam(s);
  act(s, names(s)[0], { type: 'vote', yes: false }); const v = G.view(s, names(s)[1]); assert(v.players.every(p => p.vote === null)); assert.strictEqual(v.nVoted, 1); assert(G.act(s, names(s)[0], { type: 'vote', yes: true }));
  names(s).slice(1).forEach((n, i) => act(s, n, { type: 'vote', yes: i < 3 })); // 3 Theo · 3 Không: a tie
  assert.strictEqual(s.ng.stage, 'reveal'); assert.strictEqual(G.view(s, null).players.filter(p => p.vote === true).length, 3); assert.strictEqual(s.ng.rejects, 1);
  fin(s); assert.strictEqual(s.ng.stage, 'team'); assert.strictEqual(s.ng.lead, (L0 + 1) % 6);
  pickTeam(s); voteAll(s, (n, i) => i < 4); assert.strictEqual(s.ng.props[1].ok, true); assert.strictEqual(s.ng.rejects, 0); fin(s); assert.strictEqual(s.ng.stage, 'mission'); }
ok('votes hidden until all are in, then on every face; a tie is a reject; Chỉ Huy moves one seat each proposal; a pass resets the reject count');

// five rejected teams in a row → Nội Gián
{ const s = room(5); ready(s); for (let k = 0; k < 5; k++) { pickTeam(s); voteAll(s, false); fin(s); }
  assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, 'ng'); assert.strictEqual(s.ng.why, 'reject'); }
ok('5 rejects in a row: the nội gián win');

// mission: Nghĩa Quân can only play Thành; one Phá fails; phi vụ 4 at 7+ needs two
{ const s = room(7, { letter: 0 }); ready(s); const m = moles(s), l = loyal(s);
  pickTeam(s, [l[0], m[0]]); voteAll(s, true); fin(s);
  assert(G.act(s, l[0], { type: 'play', card: 'p' })); assert(G.act(s, l[2], { type: 'play', card: 't' })); act(s, l[0], { type: 'play', card: 't' }); assert(G.act(s, l[0], { type: 'play', card: 't' }));
  act(s, m[0], { type: 'play', card: 'p' }); assert.strictEqual(s.ng.stage, 'flip'); assert.deepStrictEqual(s.ng.cards.slice().sort(), ['p', 't']); assert.strictEqual(s.ng.done[0].ok, false);
  assert(G.view(s, null).done[0].plays === null); fin(s); assert.strictEqual(s.ng.mission, 1);
  mission(s, [l[0], l[1], l[2]]); assert.strictEqual(s.ng.done[1].ok, true); fin(s);
  mission(s, [l[0], l[1], l[2]]); fin(s);
  mission(s, [l[0], m[0], m[1], l[1]], [m[0]]); assert.strictEqual(s.ng.done[3].ok, true); assert.strictEqual(s.ng.done[3].fails, 1); fin(s);
  assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, 'nq'); assert.strictEqual(s.ng.why, 'three'); }
{ const s = room(7, { letter: 0 }); ready(s); const m = moles(s), l = loyal(s);
  for (let k = 0; k < 3; k++) { mission(s, s.ng.sizes[k] === 2 ? [l[0], l[1]] : [l[0], l[1], l[2]].slice(0, s.ng.sizes[k]), []); fin(s); if (s.phase === 'over') break; }
  assert.strictEqual(s.winner, 'nq'); }
{ const s = room(8, { letter: 0 }); ready(s); const m = moles(s), l = loyal(s);
  mission(s, [m[0], l[0], l[1]], [m[0]]); fin(s); mission(s, [m[0], l[0], l[1], l[2]], [m[0]]); fin(s); mission(s, [l[0], l[1], l[2], l[3]]); fin(s);
  mission(s, [m[0], m[1], l[0], l[1], l[2]], [m[0], m[1]]); assert.strictEqual(s.ng.done[3].ok, false); fin(s); assert.strictEqual(s.winner, 'ng'); assert.strictEqual(s.ng.why, 'fail'); }
ok('Nghĩa Quân can only play Thành; cards shuffled; one Phá fails, but phi vụ 4 at 7+ needs two; 3 Thành wins, 3 failed loses');

// Mật Thư: after phi vụ 2 and 3 the next Chỉ Huy reads one other player (only they see it; everyone sees who)
{ const s = room(6); ready(s); const l = loyal(s);
  mission(s, [l[0], l[1]]); fin(s); assert.strictEqual(s.ng.stage, 'team');
  mission(s, [l[0], l[1], l[2]]); fin(s); assert.strictEqual(s.ng.stage, 'letter'); const by = s.ng.letterBy; assert.strictEqual(by, lead(s));
  const other = names(s).find(n => n !== by); assert(G.act(s, other, { type: 'read', who: by })); assert(G.act(s, by, { type: 'read', who: by }));
  const tgt = names(s).find(n => n !== by); act(s, by, { type: 'read', who: tgt });
  assert.strictEqual(G.view(s, by).letterSide, s.ng.roles[tgt]); assert.strictEqual(G.view(s, other).letterSide, null); assert.strictEqual(G.view(s, null).letterRead, tgt);
  assert.strictEqual(G.view(s, by).letters[0].side, s.ng.roles[tgt]); assert.strictEqual(G.view(s, other === tgt ? names(s).find(n => n !== by && n !== tgt) : other).letters[0].side, null);
  fin(s); assert.strictEqual(s.ng.stage, 'team'); assert.strictEqual(lead(s), by);
  mission(s, [l[0], l[1], l[2], l[3]].slice(0, s.ng.sizes[2])); }
{ const s = room(6); ready(s); const l = loyal(s); mission(s, [l[0], l[1]]); fin(s); mission(s, [l[0], l[1], l[2]], []); s.ng.done[1].ok = false; fin(s);
  assert.strictEqual(s.ng.stage, 'letter'); G.tick(s, s.ng.deadline); assert.strictEqual(s.ng.letters.length, 1); fin(s); assert.strictEqual(s.ng.stage, 'team');
  mission(s, s.ng.sizes[2] === 4 ? [l[0], l[1], l[2], l[3]] : [l[0], l[1], l[2]]); fin(s); assert.strictEqual(s.ng.stage, 'letter'); const by = s.ng.letterBy;
  assert(G.view(s, by).letterTargets.indexOf(s.ng.letters[0].who) < 0); }
{ const s = room(6, { letter: 0 }); ready(s); const l = loyal(s); mission(s, [l[0], l[1]]); fin(s); mission(s, [l[0], l[1], l[2]]); fin(s); assert.strictEqual(s.ng.stage, 'team'); }
ok('Mật Thư after phi vụ 2 and 3: only the holder reads, not themselves, nobody twice; the side only on their phone; clock reads at random; off = no letter');

// clocks: team (random team), vote (missing = Theo), mission (missing = Thành)
{ const s = room(6, { talkSec: 60, voteSec: 30 }); ready(s); assert(s.ng.deadline); const L = lead(s); G.tick(s, s.ng.deadline);
  assert.strictEqual(s.ng.stage, 'vote'); assert.strictEqual(s.ng.team.length, s.ng.sizes[0]); assert(s.ng.team.indexOf(L) >= 0);
  act(s, names(s)[0], { type: 'vote', yes: false }); G.tick(s, s.ng.deadline); assert.strictEqual(s.ng.stage, 'reveal'); assert.strictEqual(s.ng.props[0].ok, true);
  fin(s); assert.strictEqual(s.ng.stage, 'mission'); assert(s.ng.deadline); G.tick(s, s.ng.deadline); assert.strictEqual(s.ng.stage, 'flip'); assert(s.ng.cards.every(c => c === 't')); }
ok('team clock fills the team at random (Chỉ Huy in) and sends it; vote clock counts the missing as Theo; mission clock plays Thành');

// leaving: the seat stays, acts by itself; the token skips them; a side emptied loses
{ const s = room(6); ready(s); const L = lead(s); assert.ifError(G.kick(s, L)); assert.notStrictEqual(lead(s), L); pickTeam(s, names(s).filter(n => n !== L).slice(0, 2));
  names(s).filter(n => n !== L).forEach(n => act(s, n, { type: 'vote', yes: true })); assert.strictEqual(s.ng.stage, 'reveal'); }
{ const s = room(5); ready(s); moles(s).forEach(n => G.kick(s, n)); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, 'nq'); }
ok('a player who leaves: Chỉ Huy passes on, they vote Theo by themselves; no nội gián left → Nghĩa Quân win');

// the end: every side shown, who played what
{ const s = room(5); ready(s); for (let k = 0; k < 5; k++) { pickTeam(s); voteAll(s, false); fin(s); } const v = G.view(s, names(s)[0]);
  assert(v.players.every(p => p.role)); assert.strictEqual(v.props.length, 5); assert(v.props.every(p => p.votes)); }
ok('the end shows every side and every vote');

// bots: 200 games, 5–10 players, with and without clocks/letter
{ const res = { nq: 0, ng: 0 }, why = {}; let props = 0, letters = 0;
  for (let gm = 0; gm < 200; gm++) {
    const n = 5 + (gm % 6), s = room(n, { letter: gm % 3 ? 1 : 0, talkSec: gm % 2 ? 60 : 0, voteSec: gm % 4 === 1 ? 30 : 0 });
    let guard = 0;
    while (s.phase === 'play' && guard++ < 3000) {
      const who = G.needed(s);
      if (!who.length || Math.random() < 0.02) { if (s.ng.deadline) G.tick(s, s.ng.deadline); continue; }
      const nm = who[Math.floor(Math.random() * who.length)], m = G.botMove(s, nm);
      assert(m, 'bot has no move: ' + s.ng.stage + ' ' + nm);
      assert.ifError(G.act(s, nm, m, Date.now()));
    }
    assert.strictEqual(s.phase, 'over', 'game ' + gm + ' did not end'); res[s.winner]++; why[s.ng.why] = (why[s.ng.why] || 0) + 1; props += s.ng.props.length; letters += s.ng.letters.length;
    const v = G.view(s, s.players[0].name); assert(v.players.every(p => p.role)); assert(v.done.filter(Boolean).length >= 3 || s.ng.why === 'reject');
  }
  ok('200 bot games end · Nghĩa Quân ' + res.nq + ' / Nội Gián ' + res.ng + ' · ' + JSON.stringify(why) + ' · ' + (props / 200).toFixed(1) + ' teams/game · ' + letters + ' letters'); }

// leaving: a leader who left during the deal is replaced; a team bigger than the people left is filled by those who left
{ const E2 = require('../games/phao/engine.js'), N2 = require('../games/noigian/engine.js')(E2), as = require('assert');
  for (let r = 0; r < 60; r++) {
    const s = E2.newRoom(); s.gameId = 'noigian'; ['A', 'B', 'C', 'D', 'F', 'G'].forEach((n, i) => as.ifError(E2.claim(s, 'c' + i, n))); as.ifError(N2.start(s));
    let now = Date.now(), i = 0; N2.kick(s, s.players[s.ng.lead].name);
    for (; i < 3000 && s.phase === 'play'; i++) {
      if (i === 8 || i === 30 || i === 50) { const l = s.players.filter(p => !p.gone); if (l.length > 2) N2.kick(s, l[0].name); }
      const w = N2.needed(s).find(n => { const m = N2.botMove(s, n); return m && !N2.act(s, n, m, now); });
      if (!w) { const d = N2.due(s); now = d.length ? Math.max(now + 1, d[0]) : now + 1000; N2.tick(s, now); }
    }
    as.strictEqual(s.phase, 'over', 'stalled after people left: ' + JSON.stringify(s.ng.team) + s.ng.stage);
  }
  console.log('OK people leaving never stall the game'); }
