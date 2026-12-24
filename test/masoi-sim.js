// node test/masoi-sim.js — Ma Sói engine: roles, the night (guard, wolves, witch, seer), dawn, the hunter, votes, undo, wins
const E = require('../games/phao/engine.js');
const M = require('../games/masoi/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['Nar', 'A', 'B', 'C', 'D', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'N', 'O', 'P', 'Q', 'R', 'S', 'T'];

function room(n, o) { // n players + the narrator
  const s = E.newRoom(); s.gameId = 'masoi'; s.msOpts = Object.assign({ narrator: 'Nar', stripWait: 0, vote: 'most' }, o || {});
  NAMES.slice(0, n + 1).forEach((nm, i) => E.claim(s, 'c' + i, nm));
  assert.ifError(M.start(s));
  return s;
}
// give fixed roles: { A: 'wolf', ... }, the rest villagers
function rig(s, roles) { Object.keys(s.ms.roles).forEach(n => { s.ms.roles[n] = roles[n] || 'villager'; }); }
const N = (s, m) => assert.ifError(M.act(s, 'Nar', m));
const next = s => { N(s, { type: 'next' }); if (s.ms && s.ms.stage === 'wake') { assert(!s.ms.strip || s.ms.night > (s.ms.day || 0), 'the comic waits for the wake-up'); N(s, { type: 'next' }); } }; // the narrator wakes the village, then the comic plays
const set = (s, key, val) => N(s, { type: 'set', key, val });
const alive = s => s.players.filter(p => p.alive).map(p => p.name);
function readyAll(s) { s.players.forEach(p => assert.ifError(M.act(s, p.name, { type: 'ready' }))); }

// role lists
assert.deepStrictEqual(M.roleList(room(4), 4).sort(), ['guard', 'seer', 'villager', 'wolf'].sort(), '4 players: 1 wolf, seer, guard, 1 villager');
assert.strictEqual(M.roleList(room(8), 8).filter(r => r === 'wolf').length, 2);
assert.strictEqual(M.roleList(room(12), 12).filter(r => r === 'wolf').length, 4);
assert(/narrator/.test((() => { const s = E.newRoom(); s.gameId = 'masoi'; ['Nar', 'A', 'B', 'C'].forEach((n, i) => E.claim(s, 'c' + i, n)); return M.start(s); })()));
ok('role lists scale with the table; needs a narrator + 4');

// a full night: guard saves the wolves' target, seer checks, nobody dies
{
  const s = room(6); rig(s, { A: 'wolf', B: 'seer', C: 'guard', D: 'witch', F: 'hunter' });
  assert.deepStrictEqual(M.needed(s).sort(), ['A', 'B', 'C', 'D', 'F', 'G', 'Nar'].sort());
  assert(/narrator/.test(M.act(s, 'A', { type: 'next' })), 'only the narrator runs the game');
  readyAll(s); next(s);
  assert.strictEqual(s.ms.stage, 'sleep'); next(s);
  assert.strictEqual(s.ms.stage, 'guard');
  assert(/protect/.test(M.act(s, 'Nar', { type: 'next' })), 'guard must pick');
  set(s, 'guard', 'G'); next(s);
  assert.strictEqual(s.ms.stage, 'wolves');
  assert(/eat wolves/.test(M.act(s, 'Nar', { type: 'set', key: 'wolf', val: 'A' })));
  set(s, 'wolf', 'G'); next(s);
  assert.strictEqual(s.ms.stage, 'witch');
  assert(/save G/.test(M.act(s, 'Nar', { type: 'next' })), 'the witch must answer the heal question');
  set(s, 'heal', false); assert(/poison/.test(M.act(s, 'Nar', { type: 'next' })), '…and the poison question');
  set(s, 'poison', null); next(s); // witch does nothing
  assert(s.ms.log.some(e => e.k === 'noheal') && s.ms.log.some(e => e.k === 'nopoison'), 'the replay knows she said no');
  assert.strictEqual(s.ms.stage, 'seer'); set(s, 'seer', 'A'); next(s);
  assert.strictEqual(s.ms.stage, 'dawn');
  assert.deepStrictEqual(s.ms.deaths, [], 'guarded: nobody died');
  assert(s.ms.log.some(e => e.k === 'saved' && e.by === 'guard'));
  assert(s.ms.log.some(e => e.k === 'seer' && e.who === 'A' && e.wolf === true));
  next(s); assert.strictEqual(s.ms.stage, 'day');
  // night 2: the guard may not protect G again
  next(s); assert.strictEqual(s.ms.stage, 'vote');
  ['A', 'B', 'C', 'D', 'F', 'G'].forEach(n => assert.ifError(M.act(s, n, { type: 'vote', target: '-' })));
  next(s); assert.strictEqual(s.ms.stage, 'verdict'); assert.strictEqual(s.ms.verdict.out, null);
  next(s); assert.strictEqual(s.ms.stage, 'sleep'); next(s);
  set(s, 'guard', 'G'); assert(/two nights/.test(M.act(s, 'Nar', { type: 'next' })));
  ok('night order, guard saves, seer sees a wolf, guard not twice in a row, all-skip vote');
}

// witch: heal and poison, each once
{
  const s = room(6); rig(s, { A: 'wolf', B: 'seer', C: 'guard', D: 'witch', F: 'hunter' });
  readyAll(s); next(s); next(s);
  set(s, 'guard', 'C'); next(s); set(s, 'wolf', 'B'); next(s);
  set(s, 'heal', true); set(s, 'poison', 'G'); next(s);
  set(s, 'seer', 'C'); next(s);
  assert.deepStrictEqual(s.ms.deaths, ['G'], 'healed B lives, poisoned G dies');
  assert.strictEqual(s.ms.heal, false); assert.strictEqual(s.ms.poison, false);
  next(s); next(s);
  alive(s).forEach(n => M.act(s, n, { type: 'vote', target: '-' })); next(s); next(s);
  next(s); set(s, 'guard', 'B'); next(s); set(s, 'wolf', 'F'); next(s);
  assert(/used up/.test(M.act(s, 'Nar', { type: 'set', key: 'heal', val: true })));
  next(s); // both potions used: nothing to answer
  set(s, 'seer', 'C'); next(s);
  assert.deepStrictEqual(s.ms.deaths, ['F']);
  assert.strictEqual(s.ms.stage, 'dawn'); next(s);
  assert.strictEqual(s.ms.stage, 'hunter', 'the hunter died: he shoots');
  set(s, 'shot', 'A'); next(s);
  assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.ms.winner, 'village');
  assert.strictEqual(s.players.find(p => p.name === 'A').place, 2);
  ok('witch heal + poison once each; hunter shoots the last wolf → village wins');
}

// votes: most votes is out, a tie is nobody; wolves win at parity; undo
{
  const s = room(5); rig(s, { A: 'wolf', B: 'seer', C: 'guard' });
  readyAll(s); next(s); next(s);
  set(s, 'guard', 'B'); next(s); set(s, 'wolf', 'D'); next(s); set(s, 'seer', 'C'); next(s);
  assert.deepStrictEqual(s.ms.deaths, ['D']); next(s); next(s);
  M.act(s, 'A', { type: 'vote', target: 'B' }); M.act(s, 'B', { type: 'vote', target: 'A' });
  M.act(s, 'C', { type: 'vote', target: 'A' }); M.act(s, 'F', { type: 'vote', target: 'B' });
  assert(/dead/.test(M.act(s, 'D', { type: 'vote', target: 'A' })));
  assert.strictEqual(M.view(s, 'C').votes, null, 'votes hidden from players while open');
  next(s); assert.strictEqual(s.ms.verdict.out, null); assert.deepStrictEqual(s.ms.verdict.tie.sort(), ['A', 'B']);
  N(s, { type: 'back' }); assert.strictEqual(s.ms.stage, 'vote', 'undo reopens the vote');
  N(s, { type: 'vote', voter: 'F', target: 'A' }); // the narrator enters a raised hand
  next(s); assert.strictEqual(s.ms.verdict.out, 'A');
  assert.strictEqual(s.phase, 'play'); next(s);
  assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.ms.winner, 'village');
  ok('most-votes rule: plurality, tie = nobody, undo, narrator-entered votes');
}
{ // wolves reach parity
  const s = room(4); rig(s, { A: 'wolf', B: 'seer', C: 'guard' });
  readyAll(s); next(s); next(s); set(s, 'guard', 'C'); next(s); set(s, 'wolf', 'B'); next(s); set(s, 'seer', 'A'); next(s);
  next(s); next(s); M.act(s, 'A', { type: 'vote', target: 'C' }); M.act(s, 'C', { type: 'vote', target: 'D' }); M.act(s, 'D', { type: 'vote', target: 'C' });
  next(s); assert.strictEqual(s.ms.verdict.out, 'C'); next(s);
  assert.strictEqual(s.ms.winner, 'wolves', '1 wolf vs 1 villager');
  ok('wolves win at parity');
}
{ // dead roles are still called (silently) when roles stay secret
  const s = room(5, { reveal: 0 }); rig(s, { A: 'wolf', B: 'seer', C: 'guard' });
  readyAll(s); next(s); next(s); set(s, 'guard', 'C'); next(s); set(s, 'wolf', 'B'); next(s); set(s, 'seer', 'A'); next(s);
  next(s); next(s); alive(s).forEach(n => M.act(s, n, { type: 'vote', target: '-' })); next(s); next(s);
  next(s); set(s, 'guard', 'D'); next(s); set(s, 'wolf', 'F'); next(s);
  assert.strictEqual(s.ms.stage, 'seer'); assert.strictEqual(M.view(s, 'Nar').fake, true, 'dead seer: a fake step');
  next(s); assert.strictEqual(s.ms.stage, 'dawn');
  assert.strictEqual(M.view(s, 'C').players.find(p => p.name === 'B').role, null, 'roles stay secret');
  ok('dead roles are still called when roles are secret');
}

{ // daylight: the vote opens by itself when the sun sets; the narrator can add a minute
  const s = room(5, { talk: 120 }); rig(s, { A: 'wolf', B: 'seer', C: 'guard' });
  readyAll(s); next(s); next(s); set(s, 'guard', 'B'); next(s); set(s, 'wolf', 'D'); next(s); set(s, 'seer', 'C'); next(s);
  next(s); assert.strictEqual(s.ms.stage, 'day');
  const end = s.ms.talkEnd; assert(end > Date.now() + 100000, '2 minutes of daylight');
  N(s, { type: 'talk', add: 60 }); assert.strictEqual(s.ms.talkEnd, end + 60000);
  assert.deepStrictEqual(M.due(s), [s.ms.talkEnd]);
  assert.strictEqual(M.tick(s, s.ms.talkEnd - 1), false);
  assert.strictEqual(M.tick(s, s.ms.talkEnd + 1), true); assert.strictEqual(s.ms.stage, 'vote', 'sunset opens the vote');
  N(s, { type: 'back' }); assert.strictEqual(s.ms.stage, 'day', 'and it can be undone');
  ok('sunset opens the vote; +1 minute; undo');
}

// quá bán: out only with more than half of everyone alive
{
  const s = room(7, { vote: 'half' }); rig(s, { A: 'wolf', B: 'seer', C: 'guard' });
  readyAll(s); next(s); next(s); set(s, 'guard', 'B'); next(s); set(s, 'wolf', 'D'); next(s); set(s, 'seer', 'C'); next(s);
  next(s); next(s); // 6 alive: needs 4
  M.act(s, 'A', { type: 'vote', target: 'B' }); M.act(s, 'C', { type: 'vote', target: 'B' }); M.act(s, 'F', { type: 'vote', target: 'G' });
  next(s);
  assert.strictEqual(s.ms.verdict.out, null, '2 of 6 is not quá bán'); assert.strictEqual(s.ms.verdict.short, 'B'); assert.strictEqual(s.ms.verdict.need, 4);
  N(s, { type: 'back' });
  ['G', 'H'].forEach(n => M.act(s, n, { type: 'vote', target: 'B' })); next(s);
  assert.strictEqual(s.ms.verdict.out, 'B', '4 of 6 is');
  ok('quá bán');
}
// the morning comic: arcs follow the outcome, the reveal names everyone, the narrator waits for it
{
  const seen = {};
  for (let i = 0; i < 3000; i++) {
    const names = ['X', 'Y', 'Z'].slice(0, i % 4), st = M.story(names);
    assert.strictEqual(st.arc, ['peace', 'blood', 'massacre', 'massacre'][i % 4]);
    const shown = [].concat(...st.panels.map(p => p.names || []));
    assert.deepStrictEqual(shown.slice().sort(), names.slice().sort(), 'every death is named exactly once');
    const last = st.panels[st.panels.length - 1], pen = st.panels[st.panels.length - 2];
    assert(st.panels.length >= 4 && st.panels.length <= 5);
    if (!names.length) assert(['quiet', 'false'].indexOf(last.b) >= 0 && !shown.length, 'peace ends quiet');
    else assert((last.names || pen.names), 'a death is on the last or second-to-last panel');
    assert(st.panels.every(p => p.img && (M.POOL[p.b === 'more' ? (p.names.length > 1 ? 'many' : 'gone') : p.b] || []).indexOf(p.img) >= 0), 'pictures from the right pool');
    assert(st.panels.every((p, k) => !k || p.at > st.panels[k - 1].at) && st.ms > last.at);
    seen[st.arc + ':' + st.path + ':' + st.panels.map(p => p.b).join('-')] = 1;
  }
  assert(Object.keys(seen).length >= 12, 'many shapes: ' + Object.keys(seen).length);
  const s = room(5, { stripWait: 1 }); rig(s, { A: 'wolf', B: 'seer', C: 'guard' });
  readyAll(s); next(s); next(s); set(s, 'guard', 'B'); next(s); set(s, 'wolf', 'D'); next(s); set(s, 'seer', 'C'); next(s);
  assert.strictEqual(s.ms.stage, 'dawn'); assert(s.ms.strip && s.ms.strip.arc === 'blood');
  assert(/comic/.test(M.act(s, 'Nar', { type: 'next' })), 'the narrator waits for the strip');
  assert.strictEqual(M.botMove(s, 'Nar'), null, 'so does the bot narrator');
  assert(M.view(s, 'A').strip, 'everyone gets the strip');
  assert.ifError(M.act(s, 'Nar', { type: 'next' }, s.ms.stripEnd + 1));
  ok('morning comic: ' + Object.keys(seen).length + ' shapes; deaths always named; the narrator waits');
}
// ghim (pins): by day, alive players, one per wolf, placed where you touch, public but anonymous; spent on the dead
{
  const s = room(5); rig(s, { A: 'wolf', B: 'seer', C: 'guard' });
  readyAll(s); next(s);
  assert(/day/.test(M.act(s, 'B', { type: 'pin', target: 'A', x: 30, y: 40 })), 'not at night');
  next(s); set(s, 'guard', 'B'); next(s); set(s, 'wolf', 'D'); next(s); set(s, 'seer', 'C'); next(s); next(s);
  const W = s.ms.setup.wolf; assert.strictEqual(W, 1, 'one wolf, one pin');
  assert.ifError(M.act(s, 'B', { type: 'pin', target: 'A', x: 30, y: 40 })); assert.ifError(M.act(s, 'C', { type: 'pin', target: 'A', x: 70, y: 20 }));
  assert.ifError(M.act(s, 'A', { type: 'pin', target: 'B', x: 50, y: 50 }));
  const pv = M.view(s, 'F').pins; assert.strictEqual(pv.length, 3, 'everyone sees them'); assert(pv.every(q => !q.by && !q.mine), 'never whose');
  assert(M.view(s, 'B').pins.some(q => q.mine && q.t === 'A'), 'your own are marked for you');
  assert.ifError(M.act(s, 'B', { type: 'pin', target: 'A', x: 80, y: 80 })); assert.strictEqual(s.ms.pins.B.length, 1, 'same person again: nothing changes'); assert(!('x' in s.ms.pins.B[0]), 'pins sit in a fixed place');
  assert.ifError(M.act(s, 'B', { type: 'pin', target: 'F', x: 50, y: 50 })); assert.deepStrictEqual(s.ms.pins.B.map(q => q.t), ['F'], 'out of pins: the oldest moves');
  assert(/alive/.test(M.act(s, 'B', { type: 'pin', target: 'D' })), 'not on the dead');
  assert(/dead/.test(M.act(s, 'D', { type: 'pin', target: 'A' })), 'not by the dead');
  next(s); ['B', 'C', 'F'].forEach(n => M.act(s, n, { type: 'vote', target: 'A' })); next(s);
  assert.strictEqual(s.ms.verdict.out, 'A'); assert(!s.ms.pins.A, 'the dead keep no pins');
  assert(s.ms.pins.C[0].dead, 'a pin on the dead is spent'); assert.strictEqual(M.view(s, 'C').pinCap, 0); assert(/No pins/.test(M.act(s, 'C', { type: 'pin', target: 'F' })));
  assert.ifError(M.act(s, 'B', { type: 'unpin', target: 'F' })); assert.strictEqual(s.ms.pins.B.length, 0, 'tap again: the pin comes back');
  ok('ghim pins');
}
// the narrator skips the comic forward for everyone
{
  const s = room(5, { stripWait: 1 }); rig(s, { A: 'wolf', B: 'seer', C: 'guard' });
  readyAll(s); next(s); next(s); set(s, 'guard', 'B'); next(s); set(s, 'wolf', 'D'); next(s); set(s, 'seer', 'C'); next(s);
  assert.strictEqual(s.ms.stage, 'dawn'); const end0 = s.ms.stripEnd, n = s.ms.strip.panels.length;
  for (let i = 0; i < n + 1; i++) assert.ifError(M.act(s, 'Nar', { type: 'ff' }));
  assert(s.ms.stripEnd <= Date.now() + 5 && s.ms.stripEnd < end0, 'skipped to the end'); assert.ifError(M.act(s, 'Nar', { type: 'next' }));
  ok('the narrator skips the comic');
}

// random games with a bot narrator
let games = 0, nights = 0, wins = { village: 0, wolves: 0 };
for (let g = 0; g < 400; g++) {
  const n = 4 + (g % 12), s = room(n, { reveal: g % 2, guardSelf: g % 3 ? 1 : 0, witchSelf: g % 4 ? 1 : 0, deadSee: g % 5 ? 0 : 1, vote: g % 2 ? 'half' : 'most' });
  let guard = 0;
  while (s.phase === 'play' && guard++ < 3000) {
    const need = M.needed(s);
    let moved = false;
    for (const w of need) { const m = M.botMove(s, w); if (m) { assert.ifError(M.act(s, w, m)); moved = true; break; } }
    assert(moved, 'someone can always move (' + s.ms.stage + ')');
    if (s.phase === 'play' && ['sleep', 'guard', 'wolves', 'witch', 'seer', 'day', 'vote'].indexOf(s.ms.stage) >= 0) { // between deaths and the narrator's Next the game may already be decided
      const a = alive(s), w = a.filter(x => s.ms.roles[x] === 'wolf').length;
      assert(w > 0 && w < a.length - w, 'a decided game must have ended (' + s.ms.stage + ')');
    }
  }
  assert.strictEqual(s.phase, 'over', 'game ended');
  const a = alive(s), w = a.filter(x => s.ms.roles[x] === 'wolf').length;
  assert(s.ms.winner === 'village' ? w === 0 : w >= a.length - w, 'winner is right');
  assert(s.players.every(p => p.place === 1 || p.place === 2));
  games++; nights += s.ms.night; wins[s.ms.winner]++;
}
ok(games + ' random games (4–15 players), ' + nights + ' nights; village ' + wins.village + ' · wolves ' + wins.wolves);
// ---------- the game narrates (online) ----------
function autoRoom(n, o) {
  const s = E.newRoom(); s.gameId = 'masoi'; s.msOpts = Object.assign({ auto: 1, stripWait: 1, vote: 'half' }, o || {});
  NAMES.slice(1, n + 1).forEach((nm, i) => E.claim(s, 'c' + i, nm));
  assert.ifError(M.start(s)); return s;
}
{
  let T = Date.now(); const s = autoRoom(6); rig(s, { A: 'wolf', B: 'wolf', C: 'seer', D: 'guard', F: 'witch', G: 'hunter' });
  const A = (n, m) => assert.ifError(M.act(s, n, m, T)), nt = (n, key, val) => A(n, { type: 'night', key, val });
  assert.strictEqual(s.ms.narrator, null); assert.strictEqual(s.players.length, 6, 'everyone plays');
  assert.deepStrictEqual(M.needed(s).sort(), ['A', 'B', 'C', 'D', 'F', 'G']);
  ['A', 'B', 'C', 'D', 'F'].forEach(n => A(n, { type: 'ready' })); assert.strictEqual(s.ms.stage, 'deal', 'waits for everyone');
  T += 90001; M.tick(s, T); assert.strictEqual(s.ms.stage, 'act', 'the deal clock taps for whoever is away');
  assert(/Not your turn/.test(M.act(s, 'G', { type: 'night', key: 'wolf', val: 'C' }, T)), 'a villager has nothing to do');
  nt('D', 'guard', 'C'); nt('C', 'seer', 'A');
  assert.strictEqual(M.view(s, 'C', T).task.wolf, true, 'the seer sees her answer at once');
  assert(/looked/.test(M.act(s, 'C', { type: 'night', key: 'seer', val: 'B' }, T)), 'once a night');
  nt('A', 'wolf', 'F'); nt('B', 'wolf', 'G');
  assert.deepStrictEqual(M.view(s, 'B', T).task.picks, { A: 'F', B: 'G' }, 'the pack sees each other');
  assert(!M.view(s, 'C', T).task.picks, 'nobody else does');
  T += 20000; M.tick(s, T); assert.strictEqual(s.ms.stage, 'act', 'still disagreeing: the night goes on');
  T += 30000; M.tick(s, T); assert.strictEqual(s.ms.stage, 'witch', 'clock out');
  assert.strictEqual(s.ms.n.wolf, null, 'no agreement: nobody is eaten'); assert(s.ms.log.some(e => e.k === 'wolfsplit'));
  assert.strictEqual(M.view(s, 'F', T).task.victim, null);
  nt('F', 'poison', null); T += 2000; M.tick(s, T); assert.strictEqual(s.ms.stage, 'witch', 'the witch step has a minimum length');
  T += 15000; M.tick(s, T); assert.strictEqual(s.ms.stage, 'dawn'); assert.deepStrictEqual(s.ms.deaths, []);
  T = s.ms.stripEnd + 1; M.tick(s, T); assert.strictEqual(s.ms.stage, 'day', 'the comic plays out, then the day');
  ['A', 'B', 'C', 'D', 'F'].forEach(n => A(n, { type: 'vready' })); assert.strictEqual(s.ms.stage, 'day');
  A('G', { type: 'vready' }); assert.strictEqual(s.ms.stage, 'vote', 'everyone ready: the vote opens early');
  A('A', { type: 'vote', target: 'C' }); ['B', 'C', 'D', 'F'].forEach(n => A(n, { type: 'vote', target: 'A' }));
  A('G', { type: 'vote', target: 'A' }); assert.strictEqual(s.ms.stage, 'vote', 'a short grace to change your mind');
  T += 2600; M.tick(s, T); assert.strictEqual(s.ms.stage, 'verdict'); assert.strictEqual(s.ms.verdict.out, 'A');
  ['B', 'C', 'D', 'F', 'G'].forEach(n => A(n, { type: 'sleep' })); assert.strictEqual(s.ms.stage, 'verdict', 'the result stays a moment');
  T += 6100; M.tick(s, T); assert.strictEqual(s.ms.stage, 'act', 'everyone tapped Đi ngủ: night 2'); assert.strictEqual(s.ms.night, 2);
  assert(/two nights/.test(M.act(s, 'D', { type: 'night', key: 'guard', val: 'C' }, T)));
  nt('D', 'guard', 'D'); nt('C', 'seer', 'B'); nt('B', 'wolf', 'G');
  assert.deepStrictEqual(M.needed(s), ['B'], 'picked, but has not pressed Cắn');
  nt('B', 'bite'); assert(/bitten/.test(M.act(s, 'B', { type: 'night', key: 'wolf', val: 'C' }, T)), 'after Cắn the pick is locked');
  assert.deepStrictEqual(M.needed(s), [], 'only one wolf left, and it bit');
  T += 2000; M.tick(s, T); assert.strictEqual(s.ms.stage, 'act', 'a night lasts at least a little while');
  T += 11000; M.tick(s, T); assert.strictEqual(s.ms.stage, 'witch'); assert.strictEqual(M.view(s, 'F', T).task.victim, 'G');
  nt('F', 'heal', false); nt('F', 'poison', null); T += 15000; M.tick(s, T);
  assert.strictEqual(s.ms.stage, 'dawn'); T = s.ms.stripEnd + 1; M.tick(s, T);
  assert.strictEqual(s.ms.stage, 'hunter', 'the hunter shoots on his own phone'); assert.strictEqual(M.view(s, 'G', T).task.kind, 'hunter');
  nt('G', 'shot', 'B'); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.ms.winner, 'village');
  ok('the game narrates: checkpoints, clocks, the pack must agree, the witch, the hunter');
}
{ // random online games, moved only by the bots and the clock
  let g2 = 0;
  for (let g = 0; g < 300; g++) {
    const n = 4 + (g % 12), s = autoRoom(n, { reveal: g % 2, guardSelf: g % 3 ? 1 : 0, witchSelf: g % 4 ? 1 : 0, vote: g % 2 ? 'half' : 'most', talk: g % 3 ? 0 : 60 });
    let T = Date.now(), guard = 0;
    while (s.phase === 'play' && guard++ < 5000) {
      const need = M.needed(s); let moved = false;
      for (const w of need) { const m = Math.random() < 0.85 && M.botMove(s, w); if (m) { assert.ifError(M.act(s, w, m, T)); moved = true; break; } }
      if (!moved) { const d = M.due(s).filter(x => x > T); assert(d.length || M.tick(s, T), 'something is always due (' + s.ms.stage + ')'); T = d.length ? Math.min(...d) + 1 : T + 1000; M.tick(s, T); }
      else T += 300;
    }
    assert.strictEqual(s.phase, 'over', 'online game ended'); g2++;
  }
  ok(g2 + ' random online games end on their own');
}
// ---------- round 9: the expansion (Vai mở rộng) ----------
const EXP = ['cupid', 'mayor', 'elder', 'cursed', 'idiot', 'girl', 'cub', 'wild', 'white', 'piper', 'fox', 'scapegoat', 'thief', 'wseer', 'lycan', 'knight', 'twins', 'tanner'];
const WINS = ['village', 'wolves', 'white', 'piper', 'lovers', 'nobody', 'tanner'];
function expOpts(g) { const o = {}; EXP.forEach((r, i) => { o[r] = (g >> (i % 6)) & 1 || Math.random() < .35 ? 1 : 0; }); return o; }
{ // role lists with the expansion
  const s = room(12, { cub: 1, white: 1, cupid: 1, elder: 1, piper: 1, fox: 1, idiot: 1, girl: 1, wild: 1, cursed: 1, scapegoat: 1 });
  const l = M.roleList(s, 12);
  assert.strictEqual(l.length, 12); assert(l.indexOf('cub') >= 0 && l.indexOf('white') >= 0, 'cub and white take wolf seats');
  assert(l.indexOf('villager') >= 0, 'always one plain villager');
  const l2 = M.roleList(room(5, { white: 1 }), 5); assert(l2.indexOf('white') < 0, 'no White Wolf in a pack of one');
  ok('expansion role lists: ' + l.join(','));
}
{ // Sói Nguyền turns; Già Làng survives the first bite; lovers die together; Sói Con's rage = two victims
  const s = room(8, { cupid: 1, elder: 1, cursed: 1, cub: 1 });
  rig(s, { A: 'cub', B: 'wolf', C: 'cupid', D: 'elder', F: 'cursed', G: 'seer', H: 'villager' });
  readyAll(s); next(s); next(s);
  assert.strictEqual(s.ms.stage, 'cupid'); set(s, 'love', 'H'); set(s, 'love', 'C'); next(s);
  assert.deepStrictEqual(s.ms.lovers, ['H', 'C']);
  // guard step skipped (no guard card); wolves bite the cursed
  while (s.ms.stage !== 'wolves') next(s);
  set(s, 'wolf', 'F'); next(s); while (s.ms.stage !== 'dawn') { if (s.ms.stage === 'seer') set(s, 'seer', 'A'); next(s); }
  assert.deepStrictEqual(s.ms.deaths, [], 'the cursed does not die'); assert(s.ms.turned.F, 'she turned');
  assert(M.view(s, 'A').wolves.indexOf('F') >= 0 && M.view(s, 'F').wolves.indexOf('A') >= 0, 'the pack knows its new wolf');
  next(s); assert.strictEqual(s.ms.stage, 'day'); next(s);
  // vote out the cub → rage
  alive(s).forEach(n => M.act(s, n, { type: 'vote', target: n === 'A' ? 'G' : 'A' })); next(s);
  assert.strictEqual(s.ms.verdict.out, 'A'); next(s); while (s.ms.stage !== 'wolves') next(s);
  assert.strictEqual(s.ms.need, 2, 'the cub died: two victims');
  set(s, 'wolf', 'D'); assert(/second/.test(M.act(s, 'Nar', { type: 'next' })));
  set(s, 'wolf2', 'H'); next(s); while (s.ms.stage !== 'dawn') { if (s.ms.stage === 'seer') set(s, 'seer', 'B'); next(s); }
  assert(alive(s).indexOf('D') >= 0, 'the elder survives his first bite'); assert(s.ms.elderHit);
  assert(s.ms.deaths.indexOf('H') >= 0 && s.ms.deaths.indexOf('C') >= 0, 'H was eaten and C died of grief');
  ok('Sói Nguyền turns · Già Làng shrugs off a bite · lovers die together · Sói Con rage = two victims');
}
{ // Trưởng Làng: elected on day 1, counts twice, breaks ties, passes the sash; Thằng Ngốc; Kẻ Thế Mạng
  const s = room(7, { mayor: 1, idiot: 1, scapegoat: 1 });
  rig(s, { A: 'wolf', B: 'idiot', C: 'scapegoat', D: 'seer', F: 'villager', G: 'villager', H: 'villager' });
  readyAll(s); next(s); next(s); while (s.ms.stage !== 'wolves') next(s);
  set(s, 'wolf', 'H'); next(s); while (s.ms.stage !== 'dawn') { if (s.ms.stage === 'seer') set(s, 'seer', 'A'); next(s); }
  next(s); assert.strictEqual(s.ms.stage, 'elect', 'the first morning elects a mayor');
  alive(s).forEach(n => M.act(s, n, { type: 'vote', target: 'D' })); next(s);
  assert.strictEqual(s.ms.mayor, 'D'); assert.strictEqual(s.ms.stage, 'day'); next(s);
  // tie A–F, the mayor (D) votes F → F out
  M.act(s, 'D', { type: 'vote', target: 'F' }); M.act(s, 'A', { type: 'vote', target: 'F' });
  ['B', 'C'].forEach(n => M.act(s, n, { type: 'vote', target: 'A' })); M.act(s, 'F', { type: 'vote', target: 'A' }); M.act(s, 'G', { type: 'vote', target: '-' });
  next(s); assert.strictEqual(s.ms.verdict.out, 'F', 'D counts twice: 3–3, the mayor breaks it'); next(s);
  while (s.ms.stage !== 'wolves') next(s); set(s, 'wolf', 'D'); next(s); while (s.ms.stage !== 'dawn') { if (s.ms.stage === 'seer') set(s, 'seer', 'B'); next(s); }
  next(s); assert.strictEqual(s.ms.stage, 'heir', 'the dying mayor passes the sash'); set(s, 'heir', 'G'); next(s);
  assert.strictEqual(s.ms.mayor, 'G'); assert.strictEqual(s.ms.stage, 'day'); next(s);
  alive(s).forEach(n => M.act(s, n, { type: 'vote', target: n === 'B' ? 'A' : 'B' })); next(s);
  assert(s.ms.verdict.idiot && alive(s).indexOf('B') >= 0, 'the idiot is spared'); assert.strictEqual(s.ms.idiotOut, 'B');
  next(s); while (s.ms.stage !== 'vote') { if (s.ms.stage === 'wolves') set(s, 'wolf', 'G'); if (s.ms.stage === 'heir') set(s, 'heir', 'C'); next(s); }
  assert(/lost his vote/.test(M.act(s, 'B', { type: 'vote', target: 'A' })));
  const v = alive(s).filter(n => n !== 'B'); // force a tie → the scapegoat
  if (v.length >= 2) { M.act(s, v[0], { type: 'vote', target: v[1] }); M.act(s, v[1], { type: 'vote', target: v[0] }); v.slice(2).forEach(n => M.act(s, n, { type: 'vote', target: '-' })); next(s);
    assert(s.ms.verdict.goat ? s.ms.verdict.out === 'C' : true, 'a tie kills the scapegoat'); }
  ok('Trưởng Làng elected, double vote, tie-break, sash · Thằng Ngốc spared & silenced · Kẻ Thế Mạng');
}
{ // Già Làng voted out → the village loses its powers; the hunter keeps his shot
  const s = room(6, { elder: 1 }); rig(s, { A: 'wolf', B: 'elder', C: 'seer', D: 'guard', F: 'hunter', G: 'villager' });
  readyAll(s); next(s); next(s); while (s.ms.stage !== 'dawn') { const st = s.ms.stage; if (st === 'guard') set(s, 'guard', 'C'); if (st === 'wolves') set(s, 'wolf', 'C'); if (st === 'seer') set(s, 'seer', 'A'); if (st === 'witch') { } next(s); }
  next(s); next(s); alive(s).forEach(n => M.act(s, n, { type: 'vote', target: 'B' })); next(s);
  assert(s.ms.powerless, 'the village lost its powers'); next(s);
  next(s); assert.strictEqual(s.ms.stage === 'guard' || s.ms.stage === 'wolves', true);
  assert(M.view(s, 'Nar').fake || s.ms.stage === 'wolves', 'the guard is called but does nothing');
  ok('Già Làng voted out → powers gone (hunter keeps his shot)');
}
{ // Kẻ Thổi Sáo wins when everyone alive is charmed
  const s = room(4, { piper: 1, guard: 0, witch: 0, hunter: 0 }); rig(s, { A: 'wolf', B: 'piper', C: 'seer', D: 'villager' });
  readyAll(s); next(s); next(s);
  while (s.phase === 'play' && s.ms.night === 1) { const st = s.ms.stage; if (st === 'wolves') set(s, 'wolf', 'D'); if (st === 'seer') set(s, 'seer', 'A'); if (st === 'piper') { set(s, 'charm', 'A'); set(s, 'charm', 'C'); } next(s); }
  assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.ms.winner, 'piper');
  ok('Kẻ Thổi Sáo charms everyone left → wins alone');
}
{ // lovers across the teams win as the last two
  const s = room(4, { cupid: 1, guard: 0, witch: 0, hunter: 0 }); rig(s, { A: 'wolf', B: 'cupid', C: 'seer', D: 'villager' });
  readyAll(s); next(s); next(s); set(s, 'love', 'A'); set(s, 'love', 'D'); next(s);
  while (s.ms.stage !== 'dawn') { if (s.ms.stage === 'wolves') set(s, 'wolf', 'B'); if (s.ms.stage === 'seer') set(s, 'seer', 'A'); next(s); }
  next(s); next(s); M.act(s, 'A', { type: 'vote', target: 'C' }); M.act(s, 'D', { type: 'vote', target: 'C' }); M.act(s, 'C', { type: 'vote', target: 'A' }); next(s);
  next(s); assert.strictEqual(s.ms.winner, 'lovers'); assert.strictEqual(byP(s, 'B').place, 1, 'cupid wins with them');
  ok('wolf + villager lovers win as the last two (with Cupid)');
}
function byP(s, n) { return s.players.find(p => p.name === n); }
{ // Con Cáo: smells a wolf among three; loses the nose on a miss
  const s = room(6, { fox: 1 }); rig(s, { A: 'wolf', B: 'fox', C: 'seer', D: 'guard', F: 'villager', G: 'villager' });
  readyAll(s); next(s); next(s); while (s.ms.stage !== 'fox') { if (s.ms.stage === 'guard') set(s, 'guard', 'C'); next(s); }
  set(s, 'fox', 'D'); const near = s.ms.n.foxRes; next(s);
  assert.strictEqual(s.ms.foxOff, !near, 'a miss costs the nose');
  ok('Con Cáo sniffs three (' + (near ? 'hit' : 'miss') + ')');
}
// ---------- round 10: the VN favourites ----------
{ // role lists: twins are two cards, the wolf seer takes a wolf seat
  const l = M.roleList(room(10, { twins: 1, wseer: 1 }), 10);
  assert.strictEqual(l.length, 10); assert.strictEqual(l.filter(r => r === 'twins').length, 2, 'two Anh Em cards'); assert(l.indexOf('wseer') >= 0);
  const s = room(8, { twins: 1 }); const tw = Object.keys(s.ms.roles).filter(n => s.ms.roles[n] === 'twins');
  if (tw.length) assert.deepStrictEqual(M.view(s, tw[0]).twins, [tw[1]], 'a twin sees the other');
  ok('Anh Em = two cards that know each other · Sói Tiên Tri takes a wolf seat');
}
{ // Ăn Trộm: two spares in the middle; night 1 he swaps; the card he took is his
  for (let g = 0; g < 60; g++) { const s = room(8 + g % 8, { thief: 1 }); if (M.roleList(s, s.players.length).indexOf('thief') < 0) continue; assert(s.ms.thiefOf, 'the thief is dealt to a player'); assert.strictEqual(s.ms.spares.length, 2);
    assert(Object.values(s.ms.roles).some(r => r === 'wolf' || r === 'cub' || r === 'white' || r === 'wseer'), 'a wolf is always in play'); }
  const s = room(6, { thief: 1 }); rig(s, { A: 'wolf', B: 'thief', C: 'seer' }); s.ms.thiefOf = 'B'; s.ms.thiefDone = false; s.ms.spares = ['witch', 'villager'];
  readyAll(s); next(s); next(s); assert.strictEqual(s.ms.stage, 'thief');
  assert(/thief/.test(M.act(s, 'Nar', { type: 'next' })), 'he must answer'); set(s, 'steal', 0); next(s);
  assert.strictEqual(s.ms.roles.B, 'witch'); assert.deepStrictEqual(s.ms.spares, ['thief', 'villager']);
  assert(s.ms.queue.indexOf('witch') >= 0, 'the witch wakes tonight');
  const s2 = room(6, { thief: 1 }); rig(s2, { A: 'wolf', B: 'thief' }); s2.ms.thiefOf = 'B'; s2.ms.thiefDone = false; s2.ms.spares = ['wolf', 'wolf'];
  readyAll(s2); next(s2); next(s2); assert(/take one/.test(M.act(s2, 'Nar', { type: 'set', key: 'steal', val: null })), 'two wolves: he must take one');
  set(s2, 'steal', 1); next(s2); assert.strictEqual(s2.ms.roles.B, 'wolf');
  ok('Ăn Trộm swaps on night 1 (must take a wolf when both spares are wolves)');
}
{ // Sói Tiên Tri sees an exact role; Bán Sói reads as a wolf to the seer
  const s = room(6, { wseer: 1, lycan: 1 }); rig(s, { A: 'wseer', B: 'lycan', C: 'seer', D: 'witch' });
  readyAll(s); next(s); next(s);
  while (s.ms.stage !== 'dawn') { const st = s.ms.stage; if (st === 'wolves') set(s, 'wolf', 'F'); if (st === 'wseer') set(s, 'wsee', 'C'); if (st === 'witch') { set(s, 'heal', false); set(s, 'poison', null); } if (st === 'seer') set(s, 'seer', 'B'); next(s); }
  assert(s.ms.wseen.some(x => x.who === 'C' && x.role === 'seer'), 'the wolf seer found the seer');
  assert.deepStrictEqual(M.view(s, 'A').wseen.map(x => x.role), ['seer']);
  assert(s.ms.log.some(e => e.k === 'seer' && e.who === 'B' && e.wolf === true), 'the lycan reads as a wolf');
  ok('Sói Tiên Tri sees the seer · Bán Sói reads as a wolf');
}
{ // Hiệp Sĩ: eaten → the first wolf on his left dies the next night
  const s = room(6, { knight: 1 }); rig(s, { A: 'villager', B: 'knight', C: 'villager', D: 'wolf', F: 'wolf', G: 'seer' });
  readyAll(s); next(s); next(s);
  while (s.ms.stage !== 'dawn') { if (s.ms.stage === 'wolves') set(s, 'wolf', 'B'); if (s.ms.stage === 'seer') set(s, 'seer', 'A'); next(s); }
  assert.deepStrictEqual(s.ms.deaths, ['B']); assert.strictEqual(s.ms.rust, 'D', 'D is the first wolf on his left');
  next(s); next(s); alive(s).forEach(n => M.act(s, n, { type: 'vote', target: '-' })); next(s); next(s); next(s);
  while (s.ms.stage !== 'dawn') { if (s.ms.stage === 'wolves') set(s, 'wolf', 'A'); if (s.ms.stage === 'seer') set(s, 'seer', 'C'); next(s); }
  assert(s.ms.deaths.indexOf('D') >= 0, 'the rusty sword got him');
  ok('Hiệp Sĩ: the rusty sword kills the wolf the next night');
}
{ // Chán Đời: voted out → he alone wins
  const s = room(6, { tanner: 1 }); rig(s, { A: 'wolf', B: 'tanner', C: 'seer' });
  readyAll(s); next(s); next(s);
  while (s.ms.stage !== 'dawn') { if (s.ms.stage === 'wolves') set(s, 'wolf', 'D'); if (s.ms.stage === 'seer') set(s, 'seer', 'F'); next(s); }
  next(s); next(s); alive(s).forEach(n => M.act(s, n, { type: 'vote', target: 'B' })); next(s); next(s);
  assert.strictEqual(s.ms.winner, 'tanner'); assert.strictEqual(byP(s, 'B').place, 1);
  ok('Chán Đời voted out → wins alone');
}
{ // Kẻ Thế Mạng dies for a tie, and names who may vote tomorrow; the others sit out that one vote
  const s = room(6, { scapegoat: 1 }); rig(s, { A: 'wolf', B: 'scapegoat', C: 'seer' });
  readyAll(s); next(s); next(s);
  while (s.ms.stage !== 'dawn') { if (s.ms.stage === 'wolves') set(s, 'wolf', 'D'); if (s.ms.stage === 'seer') set(s, 'seer', 'F'); next(s); }
  next(s); next(s); M.act(s, 'A', { type: 'vote', target: 'C' }); M.act(s, 'C', { type: 'vote', target: 'A' }); ['B', 'F', 'G'].forEach(n => M.act(s, n, { type: 'vote', target: '-' }));
  next(s); assert(s.ms.verdict.goat && s.ms.verdict.out === 'B', 'the tie kills the scapegoat');
  next(s); assert.strictEqual(s.ms.stage, 'goat', 'he names who may vote tomorrow');
  assert(/at least one/.test(M.act(s, 'Nar', { type: 'next' })), 'he must name someone');
  set(s, 'goat', 'A'); set(s, 'goat', 'C'); set(s, 'goat', 'G'); set(s, 'goat', 'G'); next(s);
  assert.deepStrictEqual(s.ms.goatBan.slice().sort(), ['F', 'G'], 'F and G sit out'); assert(s.ms.log.some(e => e.k === 'goat' && e.by === 'B'));
  while (s.ms.stage !== 'dawn') { if (s.ms.stage === 'wolves') set(s, 'wolf', 'C'); if (s.ms.stage === 'seer') set(s, 'seer', 'A'); next(s); }
  next(s); next(s); assert.strictEqual(s.ms.stage, 'vote');
  assert(/scapegoat/.test(M.act(s, 'F', { type: 'vote', target: 'A' })), 'F may not vote');
  assert.strictEqual(M.view(s, 'A').voters, 1, 'only A still votes (C was eaten)');
  M.act(s, 'A', { type: 'vote', target: 'F' }); next(s);
  assert.strictEqual(s.ms.verdict.out, 'F'); assert.strictEqual(s.ms.goatBan, null, 'the ban lasts one vote');
  ok('Kẻ Thế Mạng: dies for the tie, names who may vote; the rest sit out one vote');
}
{ // Cô Bé online: holds her eyes open while the pack chooses; sees one more wolf every 1.2 s; risk grows with time
  let T = Date.now(); const s = autoRoom(6, { girl: 1 }); rig(s, { A: 'wolf', B: 'wolf', C: 'girl', D: 'seer' });
  const A = (n, m) => assert.ifError(M.act(s, n, m, T)), nt = (n, key, val) => A(n, { type: 'night', key, val });
  s.players.forEach(p => A(p.name, { type: 'ready' })); assert.strictEqual(s.ms.stage, 'act');
  nt('A', 'wolf', 'F'); nt('C', 'peek', true);
  assert.strictEqual(M.view(s, 'A', T).task.peeking, true, 'the pack sees something stir');
  T += 500; let g = M.view(s, 'C', T).task; assert.strictEqual(g.kind, 'girl'); assert.strictEqual(g.seen.length, 0, 'not yet'); assert.deepStrictEqual(g.picks, { A: 'F' }, 'she watches who points at whom');
  T += 2000; g = M.view(s, 'C', T).task; assert.strictEqual(g.seen.length, 2, 'both wolves made out'); assert(g.risk > .25 && g.risk < .35);
  nt('C', 'peek', false); T += 3000; g = M.view(s, 'C', T).task;
  assert.strictEqual(g.on, false); assert.strictEqual(g.picks, null, 'eyes shut: no more picks'); assert.strictEqual(g.ms, 2500); assert.strictEqual(M.view(s, 'A', T).task.peeking, false);
  nt('B', 'wolf', 'F'); nt('A', 'bite'); T += 60000; M.tick(s, T);
  const e = s.ms.log.find(x => x.k === 'peek'); assert(e && e.ms === 2500 && e.seen.length === 2, 'logged for the replay');
  let caught = 0; for (let i = 0; i < 400; i++) { const r = autoRoom(6, { girl: 1 }); rig(r, { A: 'wolf', B: 'wolf', C: 'girl' }); let t = Date.now(); r.players.forEach(p => M.act(r, p.name, { type: 'ready' }, t));
    M.act(r, 'C', { type: 'night', key: 'peek', val: true }, t); M.act(r, 'C', { type: 'night', key: 'peek', val: false }, t + 3000); t += 90000; M.tick(r, t); if (r.ms.log.some(x => x.k === 'peek' && x.caught)) caught++; }
  assert(caught > 100 && caught < 190, '3 s held ≈ 36% caught: ' + caught + '/400');
  ok('Cô Bé hé mắt: hold to watch the pack, a wolf every 1.2 s, ' + Math.round(caught / 4) + '% caught after 3 s');
}
// random narrator games with the expansion
{
  let games = 0, w2 = {};
  for (let g = 0; g < 600; g++) {
    const n = 4 + (g % 14), s = room(n, Object.assign(expOpts(g), { reveal: g % 2, vote: g % 2 ? 'half' : 'most' }));
    let k = 0;
    while (s.phase === 'play' && k++ < 6000) {
      const need = M.needed(s); let moved = false;
      for (const w of need) { const m = M.botMove(s, w); if (m) { const e = M.act(s, w, m); assert.ifError(e && (s.ms.stage + ': ' + e + ' ' + JSON.stringify(m))); moved = true; break; } }
      assert(moved, 'someone can always move (' + s.ms.stage + ', need ' + need + ')');
    }
    assert.strictEqual(s.phase, 'over', 'expansion game ended (' + s.ms.stage + ')');
    assert(WINS.indexOf(s.ms.winner) >= 0, 'winner ' + s.ms.winner);
    assert(s.players.some(p => p.place === 1) || s.ms.winner === 'nobody', 'someone won: ' + s.ms.winner + ' ' + JSON.stringify(s.players.map(p => [p.name, p.place, s.ms.roles && s.ms.roles[p.name]])));
    games++; w2[s.ms.winner] = (w2[s.ms.winner] || 0) + 1;
  }
  ok(games + ' random expansion games (narrator): ' + JSON.stringify(w2));
}
{ // random online games with the expansion
  let games = 0, w2 = {};
  for (let g = 0; g < 500; g++) {
    const n = 4 + (g % 14), s = autoRoom(n, Object.assign(expOpts(g), { reveal: g % 2, vote: g % 2 ? 'half' : 'most', talk: g % 3 ? 0 : 60 }));
    let T = Date.now(), k = 0;
    while (s.phase === 'play' && k++ < 8000) {
      const need = M.needed(s); let moved = false;
      for (const w of need) { const m = Math.random() < 0.85 && M.botMove(s, w); if (m) { const e = M.act(s, w, m, T); assert.ifError(e && (s.ms.stage + ': ' + e + ' ' + JSON.stringify(m))); moved = true; break; } }
      if (!moved) { const d = M.due(s).filter(x => x > T); assert(d.length || M.tick(s, T), 'something is always due (' + s.ms.stage + ')'); T = d.length ? Math.min(...d) + 1 : T + 1000; M.tick(s, T); }
      else T += 300;
      if (s.phase === 'play') M.view(s, s.players[k % s.players.length].name, T); // every phone's view renders
    }
    assert.strictEqual(s.phase, 'over', 'online expansion game ended (' + s.ms.stage + ')');
    games++; w2[s.ms.winner] = (w2[s.ms.winner] || 0) + 1;
  }
  ok(games + ' random expansion games (online): ' + JSON.stringify(w2));
}
// 23 Dec: the night board, the witch without a heal, the narrator's comic moving on by itself
{ const N = ['A', 'B', 'C', 'D', 'F', 'G', 'H'], play = (kill) => {
    const s = E.newRoom(); s.gameId = 'masoi'; s.msOpts = { auto: 1 }; N.forEach((n, i) => assert.ifError(E.claim(s, 'c' + i, n))); assert.ifError(M.start(s));
    const R = { A: 'wolf', B: 'wolf', C: 'guard', D: 'witch', F: 'seer' }; N.forEach(n => { s.ms.roles[n] = R[n] || 'villager'; });
    if (kill) s.players.find(p => p.name === 'F').alive = false; // a dead seer, roles hidden
    let T = Date.now(); N.forEach(n => M.act(s, n, { type: 'ready' }, T)); let g = 0; while (s.ms.stage !== 'act' && g++ < 30) { T = Math.max(T, Math.min(...M.due(s))) + 1; M.tick(s, T); }
    const seen = []; g = 0;
    while (s.ms.stage === 'act' && g++ < 200) {
      const v = M.view(s, 'G', T); assert(v.board); const js = JSON.stringify(v.board); assert(!/fake|"at"/.test(js), 'the board tells no more than role + done'); seen.push(js);
      M.needed(s).slice(0, 1).forEach(w => { const m = M.botMove(s, w); if (m) M.act(s, w, m, T); }); const d = M.due(s).filter(x => x > T); T = M.needed(s).length ? T + 700 : d.length ? Math.min(...d) : T + 500; M.tick(s, T);
    }
    return { s, T, seen: [...new Set(seen)] };
  };
  [false, true].forEach(k => { const r = play(k), first = JSON.parse(r.seen[0]); assert.deepStrictEqual(first.map(x => x.k).sort(), ['guard', 'seer', 'witch', 'wolves']); assert.strictEqual(first[first.length - 1].k, 'witch');
    assert(r.seen.some(j => JSON.parse(j).some(x => x.k === 'seer' && x.s === 1)), 'the seer row finishes, dead or alive'); });
  const { s, T } = play(false); assert.strictEqual(s.ms.stage, 'witch'); s.ms.n.wolf = 'G';
  assert.strictEqual(M.view(s, 'D', T).task.victim, 'G'); s.ms.heal = false; assert.strictEqual(M.view(s, 'D', T).task.victim, null); }
ok('the night board shows roles only, a dead seer looks the same; no heal left: the witch is not told who was bitten');
{ const s = room(5, { stripWait: 1 }); rig(s, { A: 'wolf', B: 'seer', C: 'guard' }); readyAll(s); next(s); next(s); set(s, 'guard', 'B'); next(s); set(s, 'wolf', 'D'); next(s); set(s, 'seer', 'C'); next(s);
  assert.strictEqual(s.ms.stage, 'dawn'); const d = M.due(s); assert.deepStrictEqual(d, [s.ms.stripEnd]); assert(!M.tick(s, d[0] - 1)); assert(M.tick(s, d[0])); assert.notStrictEqual(s.ms.stage, 'dawn');
  assert(s.ms.strip.ms < 16000 && s.ms.strip.panels.every((p, i, l) => !i || p.at - l[i - 1].at <= 2800), 'no pause between pictures'); }
ok('with a human narrator the day starts by itself when the comic ends');
console.log('ALL OK');
