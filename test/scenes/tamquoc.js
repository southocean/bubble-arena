/* Tam Quốc harness rigs (test/shots.html). Nam is seat 0. Fixed roles and generals, hands set by hand, then real moves. Scene tqrec is the recording. */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded } = rig;
  const N8 = ['Nam', 'Mít', 'Erik', 'Linh', 'Huy', 'Thu', 'Út', 'Bảo'];
  const HERO = { Nam: 'quanvu', 'Mít': 'taothao', Erik: 'giacat', Linh: 'tonthuong', Huy: 'truongphi', Thu: 'huchu', 'Út': 'trieuvan', 'Bảo': 'luubi' };
  // the seat order follows the engine's role lists: 4 = mc pd pd md, 5 adds hp, 6 pd, 7 hp, 8 a second md
  const ROLES = { Nam: 'pd', 'Mít': 'mc', Erik: 'md', Linh: 'pd', Huy: 'hp', Thu: 'pd', 'Út': 'hp', 'Bảo': 'md' };
  const EMPTY = () => ({ w: null, giap: null });
  const A = (n, m) => { const e = Gm.act(S, n, m, Date.now()); if (e) console.warn('tq scene:', n, JSON.stringify(m), e); return e; };
  let nid = 600;
  const C = t => ({ id: nid++, t });
  const TQ = () => window.TamQuoc;
  function setup(n, o) {
    o = o || {};
    Math.random = seeded(o.seed || 7);
    const names = N8.slice(0, n || 5);
    claimAll(names); S.gameId = 'tamquoc'; S.tqOpts = Object.assign({ turnSec: 45 }, o.opts || {});
    Gm.start(S);
    const g = S.tq, roles = Object.assign({}, ROLES, o.roles || {}), heroes = Object.assign({}, HERO, o.heroes || {});
    // unique offers, as the engine deals them: everyone gets their own general; the spare generals go out as second choices
    const used = names.map(x => heroes[x]), spare = Object.keys(TQ().HEROES).filter(h => used.indexOf(h) < 0);
    names.forEach(x => { g.p[x].role = roles[x]; g.p[x].offer = [heroes[x]].concat(spare.length ? [spare.shift()] : []); });
    g.mc = names.find(x => g.p[x].role === 'mc');
    // one offer: handed over at once (as the engine does); everyone handed: the beat before the deal
    names.forEach(x => { g.p[x].hero = g.p[x].offer.length === 1 ? g.p[x].offer[0] : null; });
    g.pickDone = names.every(x => g.p[x].hero); if (g.pickDone) { g.deadline = Date.now() + 3500; g.total = 0; } else { g.deadline = Date.now() + TQ().PICK_MS; g.total = TQ().PICK_MS; }
    S.log = ['⚔️ Tam Quốc · ' + names.length + ' người · Chúa Công: ' + g.mc];
    return names;
  }
  // everyone picks, then the deal; the turn is moved to `turn` and hands are set
  function play(n, o) {
    o = o || {};
    const names = setup(n, o), g = S.tq;
    if (o.pickOnly) { S.events = []; return names; }
    if (g.stage === 'pick') { names.filter(x => !g.p[x].hero).forEach(x => A(x, { type: 'pick', hero: g.p[x].offer[0] })); if (g.pickDone) Gm.tick(S, g.deadline + 1); } // the last-pick beat runs out: the deal
    names.forEach(x => { const p = g.p[x]; p.hand.forEach(c => g.deck.push(c)); p.hand = []; if (p.judge) { g.deck.push(p.judge); p.judge = null; } });
    let made = 0;
    const hands = Object.assign({ Nam: ['sat', 'ne', 'ruou', 'trom', 'cung', 'dao'], 'Mít': ['sat', 'ne', 'sat', 'pha'], Erik: ['sat', 'sat', 'quyetdau', 'ne'], Linh: ['ne', 'dao', 'sat'],
      Huy: ['dao', 'ne', 'sat', 'muaten'], Thu: ['sat', 'ne'], 'Út': ['ne', 'sat', 'dao'], 'Bảo': ['dao', 'sat', 'ne'] }, o.hands || {});
    names.forEach(x => { g.p[x].hand = (hands[x] || []).map(C); made += g.p[x].hand.length; });
    const eq = Object.assign({ 'Mít': { w: 'cung' }, Erik: { giap: 'giap' }, Linh: { w: 'lienno' }, Huy: { giap: 'giap' }, 'Út': { w: 'lienno' } }, o.eq || {});
    names.forEach(x => { g.p[x].eq = EMPTY(); Object.keys(eq[x] || {}).forEach(k => { g.p[x].eq[k] = C(eq[x][k]); made++; }); });
    names.forEach(x => { const p = g.p[x], H = TQ().HEROES[p.hero]; p.max = (H ? H.hp : 4) + (p.role === 'mc' ? 1 : 0); p.hp = p.max; p.minHp = p.hp; });
    Object.keys(o.hp || {}).forEach(x => { g.p[x].hp = o.hp[x]; });
    Object.keys(o.judge || {}).forEach(x => { g.p[x].judge = C('samset'); made++; });
    (o.dead || []).forEach(x => { const p = g.p[x]; p.alive = false; p.hp = 0; p.hand = []; p.eq = EMPTY(); S.players.find(q => q.name === x).alive = false; g.kills.push({ who: x, role: p.role, by: o.killer || 'Mít', turn: 4, hero: p.hero }); p.diedAt = 4; p.killedBy = o.killer || 'Mít'; });
    g.turn = o.turn || 'Nam'; g.turnNo = o.turnNo || 9; g.sub = o.sub || 'play'; g.sat = 0; g.wine = false; g.drank = false; g.pend = null; g.deadline = Date.now() + 31000; g.total = 45000;
    g.last = o.last || { by: g.mc, t: 'sat', to: names.find(x => x !== g.mc && x !== 'Nam' && g.p[x].alive), turn: (o.turnNo || 9) - 1 }; g.disc.push(C(g.last.t)); made++;
    // the cards made by hand come out of the deck (the deck shows a real count), and the log tells what the table shows
    g.deck.splice(0, Math.min(g.deck.length, made + 12 + (o.turnNo || 9) * 2));
    const gear = names.find(x => g.p[x].alive && g.p[x].eq.w);
    S.log = ['⚔️ Tam Quốc · ' + n + ' người · Chúa Công: ' + g.mc].concat((o.dead || []).map(x => '💀 ' + x + ' tử trận · ' + TQ().ROLE[g.p[x].role] + ' (bởi ' + (o.killer || 'Mít') + ')'))
      .concat(gear ? ['🎒 ' + gear + ' trang bị ' + TQ().CARDS[g.p[gear].eq.w.t].name] : []).concat(g.last.to ? ['⚔️ ' + g.last.by + ' Sát ' + g.last.to, '💨 ' + g.last.to + ' né được'] : []);
    S.events = [];
    return names;
  }
  const id = (n, t) => S.tq.p[n].hand.find(c => c.t === t).id;
  const ids = (n, t, k) => S.tq.p[n].hand.filter(c => c.t === t).slice(0, k).map(c => c.id);
  // a move that is all answered rests a beat on the table: run it out (the cards are swept to the pile)
  const beat = () => { const pd = S.tq.pend; if (pd && pd.doneAt) Gm.tick(S, pd.doneAt + 1); };
  window.__tqid = id; // rows act live: window.__fake.act('Mít', { type: 'play', id: window.__tqid('Mít', 'pha'), to: 'Nam' })
  window.__tqids = ids;
  const kill = (x, by, turn) => { const g = S.tq, p = g.p[x]; p.alive = false; p.hp = 0; p.hand = []; p.eq = EMPTY(); p.judge = null; p.killedBy = by; p.diedAt = turn; S.players.find(q => q.name === x).alive = false; g.kills.push({ who: x, role: p.role, by, turn, hero: p.hero }); };
  return {
    tqlobby: () => { claimAll(N8.slice(0, 5)); S.gameId = 'tamquoc'; S.events = []; },
    tqpick: () => { play(5, { pickOnly: true }); },
    tqpickmc: () => { play(5, { pickOnly: true, roles: { Nam: 'mc', 'Mít': 'pd' } }); },
    tqpicked: () => { play(5, { pickOnly: true }); ['Nam', 'Erik', 'Huy'].forEach(x => A(x, { type: 'pick', hero: S.tq.p[x].offer[0] })); S.events = []; },
    tqpickdone: () => { play(5, { pickOnly: true }); S.tq.order.forEach(x => A(x, { type: 'pick', hero: S.tq.p[x].offer[0] })); S.events = []; },
    tqpick8: () => { play(8, { pickOnly: true }); S.tq.deadline = Date.now() + 60000; }, // 8 at the table: every general handed over, the beat before the deal
    tqturn: () => { play(5); },
    tqturn4: () => { play(4); },
    tqturn7: () => { play(7, { dead: ['Thu'], hp: { Erik: 2, Linh: 2 } }); },
    tqturn8: () => { play(8, { dead: ['Bảo'], killer: 'Huy', hp: { Erik: 2, Linh: 2, 'Út': 3 }, judge: { Thu: 1 } }); },
    tqwait: () => { play(5, { turn: 'Erik', dead: ['Linh'], killer: 'Huy', hp: { Nam: 3, 'Mít': 4 }, judge: { Huy: 1 } }); },
    tqhit: () => { play(5, { turn: 'Mít' }); A('Mít', { type: 'play', id: id('Mít', 'sat'), to: 'Nam' }); S.events = []; },
    tqhitnone: () => { play(5, { turn: 'Mít', hands: { Nam: ['sat', 'trom', 'cung'] }, hp: { Nam: 2 } }); A('Mít', { type: 'play', id: id('Mít', 'sat'), to: 'Nam' }); S.events = []; },
    // Quan Vũ's Sát: I need two Né
    tqquanvu: () => { play(5, { turn: 'Mít', heroes: { 'Mít': 'quanvu', Nam: 'giacat', Erik: 'taothao' }, hands: { Nam: ['ne', 'ne', 'sat', 'dao'] } }); A('Mít', { type: 'play', id: id('Mít', 'sat'), to: 'Nam' }); S.events = []; },
    // Triệu Vân answers with a Sát as his Né
    tqtrieu: () => { play(5, { turn: 'Mít', heroes: { Nam: 'trieuvan', 'Út': 'quanvu' }, hands: { Nam: ['sat', 'sat', 'dao', 'trom'] } }); A('Mít', { type: 'play', id: id('Mít', 'sat'), to: 'Nam' }); S.events = []; },
    // Hứa Chử drank: a Sát that costs 3
    tqheavy: () => { play(5, { turn: 'Mít', heroes: { 'Mít': 'huchu', Thu: 'taothao' }, hands: { 'Mít': ['ruou', 'sat', 'ne'], Nam: ['ne', 'sat', 'dao'] } }); A('Mít', { type: 'play', id: id('Mít', 'ruou') }); A('Mít', { type: 'play', id: id('Mít', 'sat'), to: 'Nam' }); S.events = []; },
    tqheavygo: () => { play(5, { turn: 'Mít', heroes: { 'Mít': 'huchu', Thu: 'taothao' }, hands: { 'Mít': ['ruou', 'sat', 'ne'], Nam: ['sat', 'trom', 'dao'] } }); A('Mít', { type: 'play', id: id('Mít', 'ruou') }); S.events = []; },
    tqmuaten: () => { play(5, { turn: 'Huy' }); A('Huy', { type: 'play', id: id('Huy', 'muaten') }); A('Erik', { type: 'resp', ids: [id('Erik', 'ne')] }); S.events = []; },
    tqmuatendone: () => { play(5, { turn: 'Huy' }); A('Huy', { type: 'play', id: id('Huy', 'muaten') }); A('Erik', { type: 'resp', ids: [id('Erik', 'ne')] }); A('Nam', { type: 'resp', ids: [id('Nam', 'ne')] }); A('Mít', { type: 'resp', ids: [id('Mít', 'ne')] }); A('Linh', { type: 'resp', ids: [] }); S.events = []; },
    tqmuatengo: () => { play(5, { turn: 'Huy' }); },
    tqduel: () => { play(5, { turn: 'Erik', hands: { Nam: ['sat', 'sat', 'ne', 'ruou'] } }); A('Erik', { type: 'play', id: id('Erik', 'quyetdau'), to: 'Nam' }); S.events = []; },
    tqduelgo: () => { play(5, { turn: 'Erik', hands: { Nam: ['sat', 'sat', 'ne', 'ruou'], Erik: ['quyetdau', 'sat'] } }); },
    tqdiscard: () => { play(5, { hands: { Nam: ['sat', 'ne', 'muaten', 'trom', 'pha', 'ruou', 'sat'] }, hp: { Nam: 4 } }); A('Nam', { type: 'end' }); S.events = []; },
    tqdead: () => { play(5, { turn: 'Huy', dead: ['Nam'], killer: 'Huy' }); },
    tqdeadguess: () => { play(6, { turn: 'Huy', dead: ['Nam'], killer: 'Erik' }); S.tq.p.Nam.guess = { Erik: 'md', Linh: 'pd' }; },
    // the killing blow, live: Nam's Sát on Linh (1 máu, no Né) after a short wait
    tqkill: () => { play(5, { hands: { Linh: ['sat'] }, hp: { Linh: 1 }, eq: { Nam: { w: 'cung' } } }); A('Nam', { type: 'play', id: id('Nam', 'sat'), to: 'Linh' }); S.events = []; },
    // Rượu then Sát: the cup on my seat, the hint says −2
    tqwine: () => { play(5, { eq: { Nam: { w: 'cung' } } }); A('Nam', { type: 'play', id: id('Nam', 'ruou') }); S.events = []; },
    // Sấm Sét in front of Nam; Huy ends his turn and Nam's judge runs (the row fixes the roll)
    tqsamset: () => { play(5, { turn: 'Huy', judge: { Nam: 1 }, hands: { Huy: ['ne', 'sat'] } }); },
    tqsamsetset: () => { play(5, { hands: { Nam: ['samset', 'sat', 'ne', 'dao'] } }); },
    // Giáp: Mít's Sát on Huy, Huy takes it, the armour breaks instead of a máu
    tqarmor: () => { play(5, { turn: 'Mít', hands: { Huy: ['sat', 'dao'] } }); A('Mít', { type: 'play', id: id('Mít', 'sat'), to: 'Huy' }); S.events = []; },
    // Gia Cát Lượng's turn starts after Mít's: Thần Toán draws him 3
    tqskill: () => { play(5, { turn: 'Mít' }); },
    // Tào Tháo (Mít) takes a Sát with no Né: Mưu Bá draws him one
    tqtaothao: () => { play(5, { hands: { 'Mít': ['sat', 'pha'] }, eq: { Nam: { w: 'cung' } } }); },
    tqluubi: () => { play(5, { heroes: { Nam: 'luubi', 'Bảo': 'quanvu' }, hp: { Huy: 2 } }); },
    tqrescue: () => { play(5, { turn: 'Mít', hands: { Nam: ['dao', 'sat', 'trom'] }, hp: { Nam: 1 } }); },
    tqmcdeath: () => { play(5, { turn: 'Linh', hp: { 'Mít': 1 }, hands: { 'Mít': ['sat'], Linh: ['sat', 'ne'] }, eq: { Linh: { w: 'cung' } }, dead: ['Huy'], killer: 'Linh' }); S.tq.turnNo = 23; },
    tqmchp: () => { play(5, { turn: 'Mít', hp: { Huy: 1 }, hands: { Huy: ['sat'], 'Mít': ['sat', 'ne', 'pha'] }, eq: { 'Mít': { w: 'cung' }, Huy: {} } }); },
    tqother: () => { play(5, { turn: 'Mít' }); A('Mít', { type: 'play', id: id('Mít', 'sat'), to: 'Linh' }); S.events = []; },
    tqphame: () => { play(5, { turn: 'Mít', eq: { Nam: { w: 'lienno', giap: 'giap' } } }); },
    tqstealme: () => { play(5, { turn: 'Mít', hands: { 'Mít': ['trom', 'sat', 'ne'] } }); },
    tqequip: () => { play(5, {}); },
    tqequipover: () => { play(5, { eq: { Nam: { w: 'lienno' } } }); },
    tqend: () => {
      play(5, { turn: 'Linh', hp: { 'Mít': 1 } }); const g = S.tq;
      kill('Huy', 'Linh', 7);
      Object.assign(g.p.Nam, { dealt: 5, dodges: 3, kills: 0, saves: 1, taken: 4, skills: 4 }); Object.assign(g.p.Linh, { dealt: 6, kills: 1, minHp: 1, duels: 1, skills: 2 }); Object.assign(g.p['Mít'], { dealt: 4, dodges: 2, taken: 2, minHp: 1, skills: 3 }); Object.assign(g.p.Erik, { dealt: 2, armor: 1 });
      g.strikes.push({ who: 'Erik', turn: 12 });
      g.p.Linh.hp = 1; g.p.Linh.eq.w = C('cung'); g.p.Linh.hand.push(C('sat'));
      A('Linh', { type: 'play', id: g.p.Linh.hand.find(c => c.t === 'sat').id, to: 'Mít' }); A('Mít', { type: 'resp', ids: [g.p['Mít'].hand.find(c => c.t === 'ne').id] }); beat();
      g.turn = 'Linh'; g.sat = 0; g.p.Linh.hand.push(C('sat')); g.p['Mít'].hand = [];
      g.turnNo = 23; A('Linh', { type: 'play', id: g.p.Linh.hand.find(c => c.t === 'sat').id, to: 'Mít' }); A('Mít', { type: 'resp', ids: [] }); F.lobbyIn = 30000;
    },
    tqendmc: () => {
      play(5, { turn: 'Mít', hp: { Nam: 1 }, hands: { Nam: ['sat', 'ne'] } }); const g = S.tq;
      kill('Linh', 'Mít', 6); kill('Erik', 'Huy', 11);
      Object.assign(g.p['Mít'], { dealt: 7, kills: 1, dodges: 2, duels: 1, skills: 5 }); Object.assign(g.p.Huy, { dealt: 5, kills: 1, dodges: 4, minHp: 1 }); Object.assign(g.p.Nam, { taken: 4, saves: 1 });
      g.turnNo = 19; A('Mít', { type: 'play', id: id('Mít', 'sat'), to: 'Nam' }); A('Nam', { type: 'resp', ids: [] }); F.lobbyIn = 30000;
    },
    tqendmd: () => {
      play(5, { turn: 'Erik', hp: { 'Mít': 1, Erik: 2 }, hands: { 'Mít': ['sat'], Erik: ['sat', 'ne'] }, eq: { Erik: { w: 'lienno' } } }); const g = S.tq;
      kill('Linh', 'Erik', 8); kill('Huy', 'Mít', 12); kill('Nam', 'Erik', 17);
      Object.assign(g.p.Erik, { dealt: 9, kills: 2, dodges: 3, minHp: 1, skills: 6 }); Object.assign(g.p['Mít'], { dealt: 5, kills: 1 }); g.p.Nam.guess = { Erik: 'md', Huy: 'hp' };
      g.turnNo = 26; A('Erik', { type: 'play', id: id('Erik', 'sat'), to: 'Mít' }); A('Mít', { type: 'resp', ids: [] }); F.lobbyIn = 30000;
    },
    // 8 players, Huy's Mưa Tên: Erik already dodged (the crowded table at 390×650)
    tqam8: () => { play(8, { turn: 'Huy', hands: { Huy: ['muaten', 'ne'] } }); A('Huy', { type: 'play', id: id('Huy', 'muaten') }); A('Erik', { type: 'resp', ids: [id('Erik', 'ne')] }); S.events = []; },
    // 8 players, Nội Gián alone after six kills (the end with the longest kills list)
    tqend8: () => {
      play(8, { turn: 'Erik', hp: { 'Mít': 1, Erik: 2 }, hands: { 'Mít': ['sat'], Erik: ['sat', 'ne'] }, eq: { Erik: { w: 'lienno' } } }); const g = S.tq;
      kill('Linh', 'Erik', 5); kill('Thu', 'Mít', 8); kill('Huy', 'Erik', 11); kill('Út', 'Erik', 15); kill('Bảo', 'Mít', 17); kill('Nam', 'Erik', 19);
      Object.assign(g.p.Erik, { dealt: 12, kills: 4, dodges: 3, minHp: 1, saves: 1, skills: 7 }); Object.assign(g.p['Mít'], { dealt: 6, kills: 2, duels: 1, taken: 5 }); Object.assign(g.p.Nam, { taken: 3, saves: 1 }); g.p.Nam.guess = { Erik: 'md' };
      g.strikes.push({ who: 'Thu', turn: 7 });
      g.turnNo = 23; A('Erik', { type: 'play', id: id('Erik', 'sat'), to: 'Mít' }); A('Mít', { type: 'resp', ids: [] }); F.lobbyIn = 30000;
    },
    // the recording: a fresh 4-player game (Nam on c0 + 3 bots), everyone driven by botMove
    tqrec: () => { Math.random = seeded(11); claimAll(N8.slice(0, 4)); S.gameId = 'tamquoc'; S.tqOpts = { turnSec: 30 }; Gm.start(S); S.events = []; }
  };
});
