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
  assert.deepStrictEqual(M.needed(s), [], 'only one wolf left, and it picked');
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
console.log('ALL OK');
