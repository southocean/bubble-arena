/* Nhà Ma harness rigs. 4 players by default: Nam Mít Erik Linh (seat order); 6 adds Huy and Thu. Every state is the real
   engine: a seeded start, then the house, heroes and places are laid out by hand and the moment is played with real
   moves (dice forced where a scene needs a given result). Stage clocks are pushed far out so nothing ticks (no ?live).
   window.__nhGo() restarts the moment's entrance from zero, window.__nhAt(ms) freezes every animation at ms.
   nhrec is the recording (record.mjs GEN_AUTO). */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const NH = () => window.NhaMa;
  const N4 = ['Nam', 'Mít', 'Erik', 'Linh'], N6 = ['Nam', 'Mít', 'Erik', 'Linh', 'Huy', 'Thu'];
  const g = () => S.nh;
  const A = (n, m) => { const e = Gm.act(S, n, m, Date.now()); if (e) console.warn('nh scene:', n, JSON.stringify(m), e); };
  const ALL = ['hall', 'altar', 'bedroom', 'bathroom', 'kitchen', 'library', 'attic', 'garden', 'well', 'stairs'];
  function start(o) {
    o = o || {}; Math.random = seeded(o.seed || 7); S.gameId = 'nhama'; claimAll(o.names || N4);
    S.nhOpts = { turnSec: 30 }; Gm.start(S);
  }
  // heroes: { Nam: 'grandma', … } (start stats), then optional overrides
  function heroes(map, st) {
    Object.keys(map).forEach(n => { const H = NH().HEROES[map[n]], h = g().heroes[n]; h.id = map[n]; h.str = H.str; h.tam = H.tam; h.maxStr = H.str; });
    Object.keys(st || {}).forEach(n => Object.assign(g().heroes[n], st[n]));
  }
  // the house: cell → room (null = dark); the rest of the rooms go to the deck
  function house(tiles) { const G = g(); G.tiles = tiles.slice(); G.deck = ALL.filter(r => tiles.indexOf(r) < 0); }
  const place = m => Object.keys(m).forEach(n => { g().heroes[n].pos = m[n]; });
  const give = m => Object.keys(m).forEach(n => { g().heroes[n].items = m[n].slice(); });
  function turn(n, ago) { const G = g(); G.turn = G.order.indexOf(n); G.stage = 'turn'; G.mo = null; G.queue = []; G.stageAt = Date.now() - (ago || 4000); G.deadline = G.stageAt + G.turnMs; }
  function haunt(t, gc, inc, souls) {
    const G = g(), H = G.order.length - 1;
    G.haunt = true; G.traitor = t; G.lastHero = t; G.ghost = { pos: gc, stun: 0 }; G.heroes[t].items = []; G.needI = NH().needI(H); G.needS = NH().needS(H);
    G.incense = inc || 0; G.souls = souls || 0; G.omens = ['bell', 'doll', 'mirror']; G.hauntRound = 2;
    G.story = [{ k: 'haunt', who: t, room: G.tiles[gc] || 'bathroom' }];
  }
  // forced dice: each value 0/1/2 in the order the engine rolls them
  const forced = vals => { let i = 0; const r = seeded(99); Math.random = () => (i < vals.length ? (vals[i++] + 0.5) / 3 : r()); };
  // the moment begins now (ago ms in) and holds still
  function hold(ago) { const G = g(); G.stageAt = Date.now() - (ago || 0); G.deadline = later(600000); }
  const done = () => { S.events = []; };
  window.__nhGo = () => { if (g()) g().stageAt = Date.now(); if (window.NhaMaUI && window.NhaMaUI._forget) window.NhaMaUI._forget(); document.querySelectorAll('.nh-mo').forEach(e => e.remove()); F.broadcast(); };
  window.__nhAt = ms => { document.getAnimations().forEach(a => { try { a.pause(); a.currentTime = ms; } catch (e) {} }); };
  // a house mid-exploration: five rooms open
  const MID = ['stairs', null, 'kitchen', 'library', null, null, 'garden', 'hall', 'bedroom', null];
  // the whole house open (the altar at cell 4)
  const FULL = ['attic', 'stairs', 'kitchen', 'library', 'altar', 'well', 'garden', 'hall', 'bedroom', 'bathroom'];
  function mid() { start(); heroes({ Nam: 'grandma', 'Mít': 'kid', Erik: 'doctor', Linh: 'photographer' }, { 'Mít': { tam: 2 } }); house(MID); place({ Nam: 7, 'Mít': 2, Erik: 8, Linh: 0 });
    give({ Nam: [], 'Mít': ['key'], Erik: ['doll'], Linh: ['flashlight'] }); g().omens = ['doll']; g().omenDeck = ['bell', 'mirror']; g().items = ['talisman']; }
  function hunt(o) {
    o = o || {}; start({ names: o.names, seed: o.seed });
    const map = { Nam: 'grandma', 'Mít': 'kid', Erik: 'doctor', Linh: 'photographer', Huy: 'monk', Thu: 'student' };
    heroes(Object.fromEntries((o.names || N4).map(n => [n, map[n]])));
    house(FULL); haunt(o.traitor || 'Linh', o.gc != null ? o.gc : 1, o.inc != null ? o.inc : 2, o.souls != null ? o.souls : 1);
    place(o.pos || { Nam: 7, 'Mít': 4, Erik: 2, Linh: 1 });
    give(o.items || { Nam: ['talisman'], 'Mít': ['key'], Erik: ['doll'], Linh: [] });
    if (o.names && o.names.length > 4) { g().heroes.Huy.pos = 3; g().heroes.Thu.pos = 9; give({ Huy: ['bell'], Thu: [] }); }
  }
  // play a whole game with bots (every seat, Nam too) until it ends
  function botEnd(o) {
    start(o); let t = Date.now(), guard = 0;
    while (S.phase === 'play' && guard++ < 4000) {
      if (g().stage === 'beat') { t = g().deadline; Gm.tick(S, t); continue; }
      const n = Gm.needed(S)[0], m = NH().botMove(S, n); t += 1000; const e = Gm.act(S, n, m || { type: 'stay' }, t); if (e) Gm.act(S, n, { type: 'stay' }, t);
    }
  }
  const end = (seedFrom, win, o) => { for (let sd = seedFrom; sd < seedFrom + 80; sd++) { botEnd(Object.assign({ seed: sd }, o || {})); if (g().win === win && (!o || !o.traitor || g().traitor === o.traitor) && (!o || !o.hero || g().traitor !== o.hero) && (!o || !o.why || g().why === o.why)) break; } F.lobbyIn = 26000; done(); };
  return {
    nhlobby: () => { S.gameId = 'nhama'; claimAll(N4); S.events = []; },
    nhlobby6: () => { S.gameId = 'nhama'; claimAll(N6); S.nhOpts = { turnSec: 60 }; S.events = []; },
    // the first turn: everyone in the Sảnh, the three dark doors lit
    nhstart: () => { start(); heroes({ Nam: 'grandma', 'Mít': 'kid', Erik: 'doctor', Linh: 'photographer' }); turn('Nam', 2000); done(); },
    // mid-exploration: Nam's turn in the Sảnh, five rooms open, one omen found
    nhexplore: () => { mid(); turn('Nam'); done(); },
    // someone else's turn (Mít, the kid with the key: reach 4)
    nhother: () => { mid(); turn('Mít'); done(); },
    // Nam opens the Bàn thờ… an item room instead: the attic gives the talisman
    nhitem: () => { mid(); turn('Nam'); g().deck = ['attic', 'altar', 'bathroom', 'well']; g().items = ['talisman']; A('Nam', { type: 'go', to: 4 }); hold(0); done(); },
    // an event with a test: Nam opens the well (Tiếng khóc, Tâm 4+)
    nhevent: () => { mid(); turn('Nam'); g().deck = ['well'].concat(g().deck.filter(r => r !== 'well')); g().events = ['cry']; forced([2, 1, 0, 2, 1, 0]); A('Nam', { type: 'go', to: 4 }); hold(0); done(); },
    nheventbad: () => { mid(); turn('Erik'); g().deck = ['well', 'altar', 'bathroom', 'attic']; g().events = ['floor']; forced([0, 1, 0, 0]); A('Erik', { type: 'go', to: 9 }); hold(0); done(); },
    // an omen and the haunt dice: calm (second omen, 9 > 6)
    nhomen: () => { mid(); turn('Nam'); g().deck = ['bathroom'].concat(g().deck.filter(r => r !== 'bathroom')); g().omenDeck = ['mirror', 'bell']; forced([2, 2, 1, 2, 1, 1]); A('Nam', { type: 'go', to: 4 }); hold(0); done(); },
    nhroll: () => { mid(); turn('Nam'); g().deck = ['bathroom'].concat(g().deck.filter(r => r !== 'bathroom')); g().omenDeck = ['mirror', 'bell']; forced([2, 2, 1, 2, 1, 1]); A('Nam', { type: 'go', to: 4 }); Gm.tick(S, g().deadline); hold(0); done(); },
    // the haunt dice wake it: Linh opens the bathroom (second omen, 3 ≤ 6) and is possessed
    nhrollhit: () => { mid(); turn('Linh'); g().deck = ['bathroom'].concat(g().deck.filter(r => r !== 'bathroom')); g().omenDeck = ['mirror', 'bell']; forced([0, 1, 0, 1, 1, 0]); A('Linh', { type: 'go', to: 1 }); Gm.tick(S, g().deadline); hold(0); done(); },
    nhhaunt: () => { mid(); turn('Linh'); g().deck = ['bathroom'].concat(g().deck.filter(r => r !== 'bathroom')); g().omenDeck = ['mirror', 'bell']; forced([0, 1, 0, 1, 1, 0]); A('Linh', { type: 'go', to: 1 }); Gm.tick(S, g().deadline); Gm.tick(S, g().deadline); hold(0); done(); },
    nhhauntme: () => { mid(); turn('Nam'); g().deck = ['bathroom'].concat(g().deck.filter(r => r !== 'bathroom')); g().omenDeck = ['mirror', 'bell']; forced([0, 1, 0, 1, 1, 0]); A('Nam', { type: 'go', to: 4 }); Gm.tick(S, g().deadline); Gm.tick(S, g().deadline); hold(0); done(); },
    // the haunt, Nam's turn (grandma with the talisman, in the Sảnh): the altar is in reach
    nhhunt: () => { hunt(); turn('Nam'); done(); },
    // Nam walked to the altar: Cúng
    nhact: () => { hunt(); turn('Nam'); A('Nam', { type: 'go', to: 4 }); done(); },
    // Nam prays: 7 dice (Tâm 6 + bùa… grandma +1), a big prayer
    nhpray: () => { hunt(); turn('Nam'); A('Nam', { type: 'go', to: 4 }); forced([2, 1, 2, 0, 1, 2, 1, 2]); A('Nam', { type: 'pray' }); hold(0); done(); },
    nhprayno: () => { hunt(); turn('Nam'); A('Nam', { type: 'go', to: 4 }); forced([0, 1, 0, 1, 0, 1, 0, 0]); A('Nam', { type: 'pray' }); hold(0); done(); },
    // the ghost (Linh) flies onto the altar: Mít is hurt, Nam (Sức 1) is caught
    nhattack: () => { hunt({ pos: { Nam: 4, 'Mít': 4, Erik: 2, Linh: 1 } }); g().heroes.Nam.str = 1; turn('Linh'); forced([0, 1, 2, 2, 1, 2, 1, 0, 1, 1, 0, 0, 0, 2, 2, 2, 2]); A('Linh', { type: 'go', to: 4 }); hold(0); done(); },
    // 6 players: the ghost (Linh) swoops onto the altar where three heroes stand: Nam is caught, Mít stuns it, Huy is hurt
    nh6attack: () => { hunt({ names: N6 }); place({ Nam: 4, 'Mít': 4, Huy: 4, Erik: 2, Thu: 9 }); g().heroes.Nam.str = 2; g().heroes.Huy.tam = 6; turn('Linh');
      forced([0, 1, 2, 2, 1, 1, 1, 1, 2, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 0, 2, 2, 1, 1]); A('Linh', { type: 'go', to: 4 }); hold(0); done(); },
    // Nam (the kid, Sức 5 + the flashlight) fights the ghost in the Sảnh and wins
    nhduel: () => { hunt({ gc: 7, items: { Nam: ['flashlight'], 'Mít': ['key'], Erik: ['doll'], Linh: [] } }); heroes({ Nam: 'kid' }, { Nam: { str: 5 } }); turn('Nam'); forced([2, 2, 1, 2, 1, 2, 0, 1, 1, 0, 1]); A('Nam', { type: 'fight' }); hold(0); done(); },
    // Nam is the ghost: his turn, three heroes in reach (red), Vồ where he is
    nhghost: () => { hunt({ traitor: 'Nam', gc: 3, pos: { Nam: 3, 'Mít': 3, Erik: 4, Linh: 9 }, items: { Nam: [], 'Mít': ['key'], Erik: ['doll'], Linh: ['flashlight'] } }); heroes({ Linh: 'grandma' }); turn('Nam'); done(); },
    nhghostwait: () => { hunt({ traitor: 'Nam', gc: 3, pos: { Nam: 3, 'Mít': 0, Erik: 4, Linh: 9 }, items: { Nam: [], 'Mít': ['key'], Erik: ['doll'], Linh: ['talisman'] } }); heroes({ Linh: 'grandma' }); g().ghost.stun = 1; turn('Erik'); done(); },
    // a stunned ghost loses its turn
    nhstun: () => { hunt(); g().ghost.stun = 1; turn('Nam'); A('Nam', { type: 'stay' }); hold(0); done(); },
    // dawn is near: the rooster chip
    nhdawn: () => { hunt({ inc: 4, souls: 3 }); g().hauntRound = 8; turn('Erik'); done(); },
    nhdawnmo: () => { hunt({ inc: 4, souls: 3 }); g().hauntRound = 9; turn('Erik'); A('Erik', { type: 'stay' }); A('Linh', { type: 'stay' }); hold(0); done(); },
    // 6 players at the haunt (Nam's turn), and before it
    nh6: () => { hunt({ names: N6, pos: { Nam: 7, 'Mít': 4, Erik: 2, Linh: 1 } }); turn('Nam'); done(); },
    nh6explore: () => { start({ names: N6 }); heroes({ Nam: 'grandma', 'Mít': 'kid', Erik: 'doctor', Linh: 'photographer', Huy: 'monk', Thu: 'student' }); house(MID);
      place({ Nam: 7, 'Mít': 2, Erik: 8, Linh: 0, Huy: 7, Thu: 3 }); give({ 'Mít': ['key'], Erik: ['doll'], Linh: ['flashlight'], Huy: ['talisman'], Thu: [] }); g().omens = ['doll']; turn('Huy'); done(); },
    nh3: () => { hunt({ names: ['Nam', 'Mít', 'Erik'], traitor: 'Erik', gc: 0, pos: { Nam: 7, 'Mít': 4, Erik: 0 }, items: { Nam: ['talisman'], 'Mít': ['key'], Erik: [] } }); turn('Mít'); done(); },
    nhend: () => end(3, 'heroes', { why: 'incense' }),
    // a ghost win seen by a spectator (c5 'Khách' is in the room, not in the game)
    nhendghost: () => { end(3, 'ghost'); claimAll(['Nam', 'Mít', 'Erik', 'Linh', 'Huy', 'Khách']); done(); },
    nhendmeghost: () => end(3, 'ghost', { traitor: 'Nam' }),
    // a ghost win seen by a hero who lost (Nam is not the ghost)
    nhendghosthero: () => end(3, 'ghost', { hero: 'Nam' }),
    nhend3: () => end(3, 'heroes', { names: ['Nam', 'Mít', 'Erik'] }),
    nhend6: () => end(5, 'heroes', { names: N6 }),
    nhend6ghost: () => end(5, 'ghost', { names: N6 }),
    // the recording: a fresh game, Nam + 3 bots
    nhrec: () => { Math.random = seeded(23); S.gameId = 'nhama'; claimAll(N4); S.nhOpts = { turnSec: 30 }; Gm.start(S); done(); }
  };
});
