// node test/spectator-sim.js — spectators, seat switching, over-cap start refusal, mid-game away-bot fallback,
// sitNext queuing, host spectate/boot, reconnect seat restoration, and spectator reactions (chat stays seated-only).
const assert = require('assert');
const E = require('../games/phao/engine.js');
const Poker = require('../games/poker/engine.js')(E);
const Tala = require('../games/tala/engine.js')(E);
const MaSoi = require('../games/masoi/engine.js')(E);
const OAnQuan = require('../games/oanquan/engine.js')(E);
const Games = require('../games/index.js');

// Wire Games with the engines exercised here (positional slots match games/index.js).
const args = new Array(31).fill(null);
args[0] = E; args[1] = Poker; args[2] = Tala; args[6] = MaSoi; args[24] = OAnQuan;
const G = Games.apply(null, args);

const ok = m => console.log('OK ' + m);
const mkOnline = s => Object.keys(s.claims).concat(Object.keys(s.watch || {}));

// 1. Lobby over-cap: humans can all sit; Start refuses until enough watch; bots cannot watch.
{
  const s = E.newRoom();
  s.gameId = 'tala'; // cap 4
  ['Nam', 'Mít', 'Erik', 'Linh', 'Huy'].forEach((n, i) => assert.ifError(E.claim(s, 'c' + i, n, mkOnline(s))));
  assert.strictEqual(Object.keys(s.claims).length, 5, 'all 5 humans sit in the lobby');
  const err = G.start(s, mkOnline(s));
  assert(typeof err === 'string' && /Max 4/.test(err), 'Start refuses > cap (got: ' + err + ')');

  // Switch game with extra players seated: allowed in lobby; Start enforces cap.
  s.gameId = 'phao';
  assert.ifError(G.setGame(s, 'tala'), 'setGame allows switching even when seated > cap');
  assert(typeof G.start(s, mkOnline(s)) === 'string', 'Start still refuses > cap after setGame');

  // One player watches → 4 seated → Start succeeds.
  assert.ifError(G.watch(s, 'Huy', mkOnline(s)));
  assert(!s.claims.Huy && s.watch.Huy === 'c4', 'Huy moved to s.watch (disjoint from s.claims)');
  assert.strictEqual(E.seatOrder(s).indexOf('Huy'), -1, 'Huy dropped from seats');
  assert.ifError(G.start(s, mkOnline(s)), 'Start succeeds once seated <= cap');
  assert.strictEqual(s.phase, 'play');

  const vh = G.view(s, 'Huy');
  assert.strictEqual(vh.watching, true);
  assert.strictEqual(vh.me, 'Huy');
  assert.strictEqual(vh.inGame, false);
  assert.deepStrictEqual(vh.hand, [], 'spectator sees no private hand');
  assert.strictEqual(vh.options, null, 'spectator gets no turn options');
  assert.deepStrictEqual(vh.watchers, ['Huy']);

  // Bots never watch.
  const sb = E.newRoom();
  assert.ifError(E.claim(sb, 'c0', 'Nam'));
  assert.ifError(E.claim(sb, 'bot:1', 'Bot1'));
  assert.strictEqual(G.watch(sb, 'Bot1'), 'Bots cannot watch');
}
ok('lobby over-cap seats all humans, refuses Start until seated <= cap, and bots cannot watch');

// 2. Mid-game join → spectator (no error, public view, name collision checked across claims + watch).
{
  const s = E.newRoom();
  ['Nam', 'Mít', 'Erik'].forEach((n, i) => assert.ifError(E.claim(s, 'c' + i, n, mkOnline(s))));
  assert.ifError(G.start(s, mkOnline(s)));

  assert.ifError(E.claim(s, 'c9', 'Huy', mkOnline(s)), 'newcomer mid-game joins without error');
  assert(!s.claims.Huy && s.watch.Huy === 'c9', 'newcomer placed in s.watch');
  const vh = G.view(s, 'Huy');
  assert.strictEqual(vh.watching, true);
  assert.strictEqual(vh.me, 'Huy');
  assert.strictEqual(vh.inGame, false);
  assert.deepStrictEqual(vh.hand, [], 'Pháo spectator sees no cards');
  assert.deepStrictEqual(vh.watchers, ['Huy']);

  // Online collision for both seated players and spectators.
  assert.strictEqual(E.claim(s, 'cX', 'Huy', false), 'Huy is already taken');
  assert.strictEqual(E.claim(s, 'cX', 'Nam', false), 'Nam is already taken');

  // Reconnect by name restores seat & hand (and restores spectator watch slot).
  const offlineNam = mkOnline(s).filter(n => n !== 'Nam');
  assert.ifError(E.claim(s, 'c0-new', 'Nam', true), 'seated player reconnects by name');
  assert.strictEqual(s.claims.Nam, 'c0-new');
  assert(!s.watch.Nam);
  const vn = G.view(s, 'Nam');
  assert.strictEqual(vn.watching, false);
  assert(vn.hand.length > 0, 'reconnected player sees their hand again');

  const offlineHuy = mkOnline(s).filter(n => n !== 'Huy');
  assert.ifError(E.claim(s, 'c9-new', 'Huy', true), 'spectator reconnects by name');
  assert.strictEqual(s.watch.Huy, 'c9-new');
  assert(!s.claims.Huy);
}
ok('mid-game join becomes spectator with public view; online collision blocks duplicates; reconnect restores seat');

// 3. Mid-game watch in Pháo Nổ (kick works) → removed from game, moved to watch, host passes to next online seated player.
{
  const s = E.newRoom();
  ['Nam', 'Mít', 'Erik'].forEach((n, i) => assert.ifError(E.claim(s, 'c' + i, n, mkOnline(s))));
  assert.strictEqual(s.host, 'Nam');
  assert.ifError(G.start(s, mkOnline(s)));

  // Mít is offline; Erik is online → host should pass to Erik (online seated player).
  const online = ['Nam', 'Erik'];
  assert.ifError(G.watch(s, 'Nam', online));
  assert(!s.claims.Nam && s.watch.Nam === 'c0');
  assert(!s.away || !s.away.Nam, 'kick succeeded, so no away-bot needed');
  assert.strictEqual(s.players.find(p => p.name === 'Nam').alive, false, 'Nam dropped from Pháo game');
  assert.strictEqual(s.host, 'Erik', 'host passed to online seated player');
  assert.strictEqual(E.takeHost(s, 'c0'), 'Sit down first', 'spectators cannot take host');
  const vn = G.view(s, 'Nam');
  assert.strictEqual(vn.watching, true);
  assert.deepStrictEqual(vn.hand, []);
}
ok('mid-game watch in Pháo Nổ kicks cleanly, switches to spectator view, and passes host to online seated player');

// 4a. Mid-game watch where kick returns an error (real engine: Ma Sói human narrator) → away-bot + instant spectator view.
{
  const s = E.newRoom();
  s.gameId = 'masoi';
  s.msOpts = { auto: 0, narrator: 'Nam' };
  ['Nam', 'Mít', 'Erik', 'Linh', 'Huy', 'Thu'].forEach((n, i) => assert.ifError(E.claim(s, 'c' + i, n, mkOnline(s))));
  assert.ifError(G.start(s, mkOnline(s)));
  assert.strictEqual(s.ms.narrator, 'Nam');
  assert.strictEqual(typeof G.kick(s, 'Nam'), 'string', 'Ma Sói narrator cannot be kicked');

  assert.strictEqual(typeof G.watch(s, 'Nam', mkOnline(s)), 'string', 'the narrator cannot leave a running Ma Sói (no bot narrates)');
  assert.strictEqual(s.claims.Nam, 'c0', 'narrator keeps the seat');
  assert.strictEqual(typeof G.boot(s, 'Nam', mkOnline(s)).err, 'string', 'nor can the host boot the narrator mid-game');
}
ok('Ma Sói: the human narrator cannot watch or be booted mid-game');

// 4b. Mid-game watch where kick errors on a 2-player game (Ô Ăn Quan) → away-bot plays seat to game end, stays spectator.
{
  const s = E.newRoom();
  s.gameId = 'oanquan';
  ['Nam', 'Mít'].forEach((n, i) => assert.ifError(E.claim(s, 'c' + i, n, mkOnline(s))));
  assert.ifError(G.start(s, mkOnline(s)));
  assert.strictEqual(s.phase, 'play');

  // Simulate a 2-player game whose kick returns an error: away-bot finishes Nam's seat while Nam watches now.
  assert.ifError(E.watch(s, 'Nam', () => 'Cannot drop a player from a 2-player board', mkOnline(s)));
  assert(!s.claims.Nam && s.watch.Nam === 'c0');
  assert.strictEqual(s.away.Nam, true, 'away-bot flag set for Nam');
  assert.strictEqual(s.host, 'Mít', 'host passed to Mít');
  const vMid = G.view(s, 'Nam');
  assert.strictEqual(vMid.watching, true);
  assert.strictEqual(vMid.myTurn, false);
  assert.strictEqual(vMid.inGame, false);

  // Bot finishes Nam's away seat alongside Mít until game ends.
  let now = Date.now(), steps = 0;
  while (s.phase === 'play' && steps < 2000) {
    steps++;
    if (s.oq.beat) { now = s.oq.beat.at; G.tick(s, now); continue; }
    const who = G.needed(s)[0];
    assert(who, 'someone has a move');
    if (who === 'Nam') assert.strictEqual(s.away.Nam, true, 'away-bot drives Nam');
    const mv = G.botMove(s, who);
    assert(mv, 'bot finds move for ' + who);
    assert.ifError(G.act(s, who, mv, now));
    now += 100;
  }
  assert.strictEqual(s.phase, 'over', '2-player game finished cleanly via away-bot');
  assert(s.watch.Nam === 'c0' && !s.claims.Nam, 'Nam remains a spectator at game end');
}
ok('mid-game watch with kick-error fallback runs away-bot to game end and keeps player as spectator');

// 5. sit during lobby (immediate) and during play/over (toggle sitNext → seated before Start cap check).
{
  const s = E.newRoom();
  s.gameId = 'tala'; // cap 4
  ['Nam', 'Mít', 'Erik'].forEach((n, i) => assert.ifError(E.claim(s, 'c' + i, n, mkOnline(s))));
  assert.ifError(E.claim(s, 'c3', 'Linh', mkOnline(s)));
  assert.ifError(G.watch(s, 'Linh', mkOnline(s)));
  assert.ifError(G.sit(s, 'Linh', mkOnline(s)), 'lobby sit moves watch → claims immediately');
  assert(s.claims.Linh === 'c3' && !s.watch.Linh);

  // Start 4-player Tá Lả, Huy joins mid-game as spectator and toggles sitNext.
  assert.ifError(G.start(s, mkOnline(s)));
  assert.ifError(E.claim(s, 'c4', 'Huy', mkOnline(s)));
  assert.ifError(G.sit(s, 'Huy'));
  assert.deepStrictEqual(s.sitNext, ['Huy'], 'sitNext toggled on');
  assert.deepStrictEqual(G.view(s, 'Huy').sitNext, ['Huy']);
  assert.ifError(G.sit(s, 'Huy'));
  assert.deepStrictEqual(s.sitNext, [], 'sitNext toggled off');
  assert.ifError(G.sit(s, 'Huy'));
  assert.deepStrictEqual(s.sitNext, ['Huy'], 'sitNext toggled back on');

  // Force over → Start directly: sitNext flushes BEFORE cap check, so 5 seated fails cap 4 and clears s.more (no deadlock).
  s.phase = 'over';
  s.more = ['Nam', 'Mít', 'Erik', 'Linh'];
  const capErr = G.start(s, mkOnline(s));
  assert(typeof capErr === 'string' && /Max 4/.test(capErr), 'sitNext seated Huy before cap check');
  assert(s.claims.Huy === 'c4' && !s.watch.Huy && s.sitNext.length === 0, 'Huy is now seated');
  assert.strictEqual(s.phase, 'over', 'stays on over screen after cap refusal');
  assert.deepStrictEqual(s.more, [], 's.more cleared on over-cap failure so rematch does not deadlock');

  // Watch and host spectate/boot work in phase === 'over' to resolve over-cap without deadlock, and again() still works.
  assert.ifError(G.watch(s, 'Nam', mkOnline(s)), 'player can watch from over screen');
  assert(!s.claims.Nam && s.watch.Nam === 'c0', 'Nam moved to watch during over');
  assert.strictEqual(E.seatOrder(s).length, 4, 'back within cap after Watch in over');
  assert.ifError(G.start(s, mkOnline(s)), 'rematch Start succeeds once seated <= cap');
  assert.strictEqual(s.phase, 'play');

  // Also verify over-cap in over does not block G.again (auto return to waiting room) or host boot in over.
  s.phase = 'over';
  assert.ifError(G.sit(s, 'Nam', mkOnline(s)));
  const capErr2 = G.start(s, mkOnline(s));
  assert(typeof capErr2 === 'string' && /Max 4/.test(capErr2), 'over-cap again after Nam queued sitNext');
  assert.ifError(G.again(s, mkOnline(s)), 'again() still returns cleanly to waiting room when over cap');
  assert.strictEqual(s.phase, 'lobby');
  assert(s.claims.Nam === 'c0' && !s.watch.Nam && s.sitNext.length === 0, 'Nam remains seated in lobby');
}
ok('sit works immediately in lobby and queues sitNext during play/over, flushing before Start cap check without over-screen deadlock');

// 6. Host spectate & boot (lobby, spectator, mid-game), no ban on rejoin.
{
  const s = E.newRoom();
  ['Nam', 'Mít', 'Erik', 'Linh'].forEach((n, i) => assert.ifError(E.claim(s, 'c' + i, n, mkOnline(s))));
  assert.ifError(G.watch(s, 'Linh', mkOnline(s))); // host spectate in lobby
  assert(s.watch.Linh === 'c3' && !s.claims.Linh);

  // Boot spectator
  const b1 = G.boot(s, 'Linh', mkOnline(s));
  assert.ifError(b1.err);
  assert.strictEqual(b1.cid, 'c3');
  assert(!s.watch.Linh && !s.claims.Linh);

  // Boot seated player in lobby (no ban → may rejoin)
  const b2 = G.boot(s, 'Erik', mkOnline(s));
  assert.ifError(b2.err);
  assert.strictEqual(b2.cid, 'c2');
  assert(!s.claims.Erik && s.seats.indexOf('Erik') < 0);
  assert.ifError(E.claim(s, 'c2-rejoin', 'Erik', mkOnline(s)), 'booted player may rejoin freely');

  // Boot seated player mid-game
  assert.ifError(G.start(s, mkOnline(s)));
  const b3 = G.boot(s, 'Erik', mkOnline(s));
  assert.ifError(b3.err);
  assert.strictEqual(b3.cid, 'c2-rejoin');
  assert(!s.claims.Erik && !s.watch.Erik);
  assert.strictEqual(s.players.find(p => p.name === 'Erik').alive, false, 'booted mid-game player removed from game');
}
ok('host spectate & boot remove players/spectators cleanly, return kicked cid, and allow rejoining');

// 7. Reactions allowed for spectators; chat stays seated-only.
{
  const s = E.newRoom();
  assert.ifError(E.claim(s, 'c0', 'Nam'));
  assert.ifError(E.claim(s, 'c1', 'Mít'));
  assert.ifError(G.watch(s, 'Mít'));

  assert.strictEqual(G.canReact(s, 'c0'), 'Nam', 'seated player can react');
  assert.strictEqual(G.canReact(s, 'c1'), 'Mít', 'spectator can react');
  assert.strictEqual(G.canReact(s, 'c999'), null, 'unnamed viewer cannot react');

  assert.strictEqual(E.nameOf(s, 'c0'), 'Nam', 'seated player can chat');
  assert.strictEqual(E.nameOf(s, 'c1'), null, 'spectator stays excluded from seated-only chat');
}
ok('spectators can react via G.canReact while E.nameOf keeps chat seated-only');

// 8. Host never passes to a bot; when last human watches with bots seated, host stays with that human until a human sits.
{
  const s = E.newRoom();
  assert.ifError(E.claim(s, 'c0', 'Nam'));
  assert.ifError(E.claim(s, 'bot:1', 'Bot1'));
  assert.ifError(E.claim(s, 'bot2', 'Bot2'));
  assert.strictEqual(s.host, 'Nam');

  // Last seated human watches → host must NOT go to Bot1/Bot2; stays with Nam while watching.
  assert.ifError(G.watch(s, 'Nam', ['Nam']));
  assert(!s.claims.Nam && s.watch.Nam === 'c0');
  assert.strictEqual(s.host, 'Nam', 'host stays with last human who watched instead of a bot');
  assert.strictEqual(G.view(s, 'Nam').host, 'Nam', 'view reports human spectator-host, never a bot');

  // Adding another bot while human is spectator-host must not steal host.
  assert.ifError(E.claim(s, 'bot:3', 'Bot3'));
  assert.strictEqual(s.host, 'Nam', 'claiming a bot never steals host from spectator-host');

  // Sitting back down keeps Nam as seated host.
  assert.ifError(G.sit(s, 'Nam', ['Nam']));
  assert.strictEqual(s.claims.Nam, 'c0');
  assert.strictEqual(s.host, 'Nam', 'Nam remains host after sitting back down');

  // When Nam watches again and another human (Mít) sits, host moves to the seated human.
  assert.ifError(G.watch(s, 'Nam', ['Nam']));
  assert.strictEqual(s.host, 'Nam');
  assert.ifError(E.claim(s, 'c1', 'Mít'));
  assert.strictEqual(s.host, 'Mít', 'seated human takes host when no longer empty of seated humans');

  // Removing the only seated human leaves host with watching human (never a bot); removing all humans gives null (never a bot).
  assert.ifError(G.boot(s, 'Mít', ['Nam']).err);
  assert.strictEqual(s.host, 'Nam', 'falls back to watching human, never a bot');
  assert.ifError(G.boot(s, 'Nam', []).err);
  assert.strictEqual(s.host, null, 'with only bots left, host is null (never a bot)');
  assert.strictEqual(G.view(s, null).host, null, 'view never reports a bot as host');
}
ok('host never passes to a bot; stays with last human watching when no human is seated');

console.log('ALL SPECTATOR SIM CHECKS PASSED');
