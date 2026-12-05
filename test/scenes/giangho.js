/* Giang Hồ harness rigs (test/shots.html). Nam is seat 0. Fixed roles and heroes, hands set by hand, then real moves. */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded } = rig;
  const N7 = ['Nam', 'Mít', 'Erik', 'Linh', 'Huy', 'Thu', 'Út'];
  const HERO = { Nam: 'cungthu', 'Mít': 'kiemkhach', Erik: 'vosu', Linh: 'nuhiep', Huy: 'thany', Thu: 'tuuquy', 'Út': 'hoathuong' };
  const ROLES = { Nam: 'pd', 'Mít': 'mc', Erik: 'md', Linh: 'pd', Huy: 'hp', Thu: 'pd', 'Út': 'hp' };
  const A = (n, m) => { const e = Gm.act(S, n, m, Date.now()); if (e) console.warn('gh scene:', n, JSON.stringify(m), e); return e; };
  let nid = 600;
  const C = t => ({ id: nid++, t });
  function setup(n, o) {
    o = o || {};
    Math.random = seeded(o.seed || 7);
    const names = N7.slice(0, n || 5);
    claimAll(names); S.gameId = 'giangho'; S.ghOpts = Object.assign({ turnSec: 45, heroes: 1 }, o.opts || {});
    Gm.start(S);
    const g = S.gh, roles = Object.assign({}, ROLES, o.roles || {}), heroes = Object.assign({}, HERO, o.heroes || {});
    // unique offers, as the engine deals them: everyone gets their own hero; the spare heroes go out as second choices
    const used = names.map(x => heroes[x]), spare = Object.keys(window.GiangHo.HEROES).filter(h => used.indexOf(h) < 0);
    names.forEach(x => { g.p[x].role = roles[x]; g.p[x].offer = [heroes[x]].concat(spare.length ? [spare.shift()] : []); });
    if (n === 4) g.p['Linh'].role = 'pd';
    if (n === 4 || n === 5) { /* 5: mc, hp, md, pd, pd */ }
    g.mc = names.find(x => g.p[x].role === 'mc');
    S.log = ['⚔️ Giang Hồ · ' + names.length + ' người · Minh Chủ: ' + g.mc];
    return names;
  }
  // everyone picks, then the deal; the turn is moved to `turn` and hands are set
  function play(n, o) {
    o = o || {};
    const names = setup(n, o), g = S.gh;
    if (o.pickOnly) { S.events = []; return names; }
    if (g.stage === 'pick') { names.forEach(x => A(x, { type: 'pick', hero: g.p[x].offer[0] })); if (g.pickDone) Gm.tick(S, g.deadline + 1); } // the last-pick beat runs out: the deal
    names.forEach(x => { g.p[x].hand.forEach(c => g.deck.push(c)); g.p[x].hand = []; });
    let made = 0;
    const hands = Object.assign({ Nam: ['chem', 'do', 'tinhbao', 'trom', 'kiem', 'ruou'], 'Mít': ['chem', 'do', 'chem', 'pha'], Erik: ['chem', 'chem', 'quyetdau', 'do'], Linh: ['do', 'ruou', 'chem'], Huy: ['ruou', 'do', 'chem', 'amkhi'], Thu: ['chem', 'do'], 'Út': ['do', 'chem', 'ruou'] }, o.hands || {});
    names.forEach(x => { g.p[x].hand = (hands[x] || []).map(C); made += g.p[x].hand.length; });
    const eq = Object.assign({ 'Mít': { w: 'thuong' }, Erik: { nguao: 'nguao' }, Linh: { w: 'kiem', khinhcong: 'khinhcong' } }, o.eq || {});
    names.forEach(x => Object.keys(eq[x] || {}).forEach(k => { g.p[x].eq[k] = C(eq[x][k]); made++; }));
    names.forEach(x => { const p = g.p[x], H = window.GiangHo.HEROES[p.hero]; p.max = (H ? H.hp : 4) + (p.role === 'mc' ? 1 : 0); p.hp = p.max; });
    Object.keys(o.hp || {}).forEach(x => { g.p[x].hp = o.hp[x]; });
    (o.dead || []).forEach(x => { const p = g.p[x]; p.alive = false; p.hp = 0; p.hand = []; p.eq = { w: null, nguao: null, khinhcong: null }; S.players.find(q => q.name === x).alive = false; g.kills.push({ who: x, role: p.role, by: o.killer || 'Mít', turn: 4 }); p.diedAt = 4; p.killedBy = o.killer || 'Mít'; });
    g.turn = o.turn || 'Nam'; g.turnNo = o.turnNo || 9; g.sub = o.sub || 'play'; g.chem = 0; g.pend = null; g.deadline = Date.now() + 31000; g.total = 45000;
    g.last = o.last || { by: g.mc, t: 'chem', to: names.find(x => x !== g.mc && x !== 'Nam' && g.p[x].alive), turn: (o.turnNo || 9) - 1 }; g.disc.push(C(g.last.t)); made++;
    // the cards made by hand come out of the deck (the deck shows a real count), and the log tells what the table shows
    g.deck.splice(0, Math.min(g.deck.length, made + 12 + (o.turnNo || 9) * 2));
    const gear = names.find(x => g.p[x].alive && g.p[x].eq.w);
    S.log = ['⚔️ Giang Hồ · ' + n + ' người · Minh Chủ: ' + g.mc].concat((o.dead || []).map(x => '💀 ' + x + ' gục ngã · ' + window.GiangHo.ROLE[g.p[x].role] + ' (bởi ' + (o.killer || 'Mít') + ')'))
      .concat(gear ? ['🎒 ' + gear + ' trang bị ' + window.GiangHo.CARDS[g.p[gear].eq.w.t].name] : []).concat(g.last.to ? ['⚔️ ' + g.last.by + ' chém ' + g.last.to, '🛡️ ' + g.last.to + ' đỡ được'] : []);
    S.events = [];
    return names;
  }
  const id = (n, t) => S.gh.p[n].hand.find(c => c.t === t).id;
  // a move that is all answered rests a beat on the table: run it out (the cards are swept to the pile)
  const beat = () => { const pd = S.gh.pend; if (pd && pd.doneAt) Gm.tick(S, pd.doneAt + 1); };
  window.__ghid = id; // rows act live: window.__fake.act('Mít', { type: 'play', id: window.__ghid('Mít', 'pha'), to: 'Nam' })
  const kill = (x, by, turn) => { const g = S.gh, p = g.p[x]; p.alive = false; p.hp = 0; p.hand = []; p.eq = { w: null, nguao: null, khinhcong: null }; p.killedBy = by; p.diedAt = turn; S.players.find(q => q.name === x).alive = false; g.kills.push({ who: x, role: p.role, by, turn }); };
  return {
    ghlobby: () => { claimAll(N7.slice(0, 5)); S.gameId = 'giangho'; S.events = []; },
    ghpick: () => { play(5, { pickOnly: true }); },
    ghpickmc: () => { play(5, { pickOnly: true, roles: { Nam: 'mc', 'Mít': 'pd' } }); },
    ghpicked: () => { play(5, { pickOnly: true }); ['Nam', 'Erik', 'Huy'].forEach(x => A(x, { type: 'pick', hero: S.gh.p[x].offer[0] })); S.events = []; },
    // the last pick is in: every seat ticked, '5/5 đã chọn', for a beat before the deal (no tick here, so it holds)
    ghpickdone: () => { play(5, { pickOnly: true }); S.gh.order.forEach(x => A(x, { type: 'pick', hero: S.gh.p[x].offer[0] })); S.events = []; },
    // everyone has answered the Ám Khí: the beat with every chip, the lines done, '4/4 đã đáp'
    ghamkhidone: () => { play(5, { turn: 'Huy' }); A('Huy', { type: 'play', id: id('Huy', 'amkhi') }); A('Erik', { type: 'resp', ids: [id('Erik', 'do')] }); A('Nam', { type: 'resp', ids: [id('Nam', 'do')] }); A('Mít', { type: 'resp', ids: [id('Mít', 'do')] }); A('Linh', { type: 'resp', ids: [] }); S.events = []; },
    ghturn: () => { play(5); },
    ghturn7: () => { play(7, { dead: ['Thu'], hp: { Erik: 2, Linh: 3 } }); },
    ghwait: () => { play(5, { turn: 'Erik', dead: ['Linh'], killer: 'Huy', hp: { Nam: 3, 'Mít': 4 } }); },
    ghhit: () => { play(5, { turn: 'Mít' }); S.gh.p['Mít'].eq.w = C('thuong'); A('Mít', { type: 'play', id: id('Mít', 'chem'), to: 'Nam' }); S.events = []; },
    ghhitnodo: () => { play(5, { turn: 'Mít', hands: { Nam: ['chem', 'tinhbao', 'trom'] }, hp: { Nam: 2 } }); A('Mít', { type: 'play', id: id('Mít', 'chem'), to: 'Nam' }); S.events = []; },
    ghamkhi: () => { play(5, { turn: 'Huy' }); A('Huy', { type: 'play', id: id('Huy', 'amkhi') }); A('Erik', { type: 'resp', ids: [id('Erik', 'do')] }); S.events = []; },
    ghduel: () => { play(5, { turn: 'Erik', hands: { Nam: ['chem', 'chem', 'do', 'ruou'] } }); A('Erik', { type: 'play', id: id('Erik', 'quyetdau'), to: 'Nam' }); S.events = []; },
    ghduelgo: () => { play(5, { turn: 'Erik', hands: { Nam: ['chem', 'chem', 'do', 'ruou'], Erik: ['quyetdau', 'chem'] } }); },
    ghdiscard: () => { play(5, { hands: { Nam: ['chem', 'do', 'tinhbao', 'trom', 'pha', 'ruou', 'chem'] }, hp: { Nam: 4 } }); A('Nam', { type: 'end' }); S.events = []; },
    ghthief: () => { play(5, { heroes: { Nam: 'daotac' }, sub: 'draw' }); },
    ghmonk: () => { play(5, { heroes: { Nam: 'hoathuong' }, hp: { Nam: 2 } }); },
    ghdead: () => { play(5, { turn: 'Huy', dead: ['Nam'], killer: 'Huy' }); },
    // the killing blow, live: Nam's Chém on Linh (1 máu, no Đỡ) after a short wait
    ghkill: () => { play(5, { hands: { Linh: ['chem'] }, hp: { Linh: 1 }, eq: { 'Nam': { w: 'kiem' } } }); A('Nam', { type: 'play', id: id('Nam', 'chem'), to: 'Linh' }); S.events = []; },
    ghend: () => {
      play(5, { turn: 'Linh', hp: { 'Mít': 1 } }); const g = S.gh;
      kill('Huy', 'Linh', 7);
      Object.assign(g.p.Nam, { dealt: 5, dodges: 3, kills: 0 }); Object.assign(g.p.Linh, { dealt: 6, kills: 1, minHp: 1 }); Object.assign(g.p['Mít'], { dealt: 4, dodges: 2 }); Object.assign(g.p.Erik, { dealt: 2 }); Object.assign(g.p.Nam, { saves: 1, taken: 4 }); Object.assign(g.p.Linh, { duels: 1 }); Object.assign(g.p['Mít'], { taken: 2, minHp: 1 });
      g.p.Linh.hp = 1; g.p.Linh.eq.w = C('cung'); g.p.Linh.hand.push(C('chem'));
      A('Linh', { type: 'play', id: g.p.Linh.hand.find(c => c.t === 'chem').id, to: 'Mít' }); A('Mít', { type: 'resp', ids: [g.p['Mít'].hand.find(c => c.t === 'do').id] }); beat();
      g.turn = 'Linh'; g.chem = 0; g.p.Linh.hand.push(C('chem')); g.p['Mít'].hand = [];
      g.turnNo = 23; A('Linh', { type: 'play', id: g.p.Linh.hand.find(c => c.t === 'chem').id, to: 'Mít' }); A('Mít', { type: 'resp', ids: [] }); F.lobbyIn = 21000;
    },
    ghendmc: () => {
      play(5, { turn: 'Mít', hp: { Nam: 1 }, hands: { Nam: ['chem', 'do'] } }); const g = S.gh;
      kill('Linh', 'Mít', 6); kill('Erik', 'Huy', 11);
      Object.assign(g.p['Mít'], { dealt: 7, kills: 1, dodges: 2 }); Object.assign(g.p.Huy, { dealt: 5, kills: 1, dodges: 4, minHp: 1 }); Object.assign(g.p.Nam, { taken: 4, saves: 1 }); Object.assign(g.p['Mít'], { duels: 1 });
      g.turnNo = 19; A('Mít', { type: 'play', id: id('Mít', 'chem'), to: 'Nam' }); A('Nam', { type: 'resp', ids: [] }); F.lobbyIn = 21000;
    },
    // someone else is attacked: my phone just watches
    ghother: () => { play(5, { turn: 'Mít' }); A('Mít', { type: 'play', id: id('Mít', 'chem'), to: 'Linh' }); S.events = []; },
    ghloan: () => { play(5, { turn: 'Erik', hands: { Erik: ['loanchien', 'chem', 'do'] } }); A('Erik', { type: 'play', id: id('Erik', 'loanchien') }); A('Linh', { type: 'resp', ids: [id('Linh', 'chem')] }); S.events = []; },
    ghphame: () => { play(5, { turn: 'Mít', eq: { Nam: { w: 'kiem', nguao: 'nguao' } } }); },
    ghstealme: () => { play(5, { turn: 'Mít', hands: { 'Mít': ['trom', 'chem', 'do'] } }); },
    ghequip: () => { play(5, {}); },
    // Nam already holds a Thương: the Kiếm in hand replaces it on the seat
    ghequipover: () => { play(5, { eq: { Nam: { w: 'thuong' } } }); },
    ghthany: () => { play(5, { heroes: { Nam: 'thany', Huy: 'cungthu' }, hp: { Linh: 2 } }); },
    ghtiec: () => { play(5, { turn: 'Huy', hands: { Huy: ['tiecruou', 'do'] }, hp: { Nam: 2, Linh: 3, 'Mít': 4, Erik: 2 } }); },
    ghrescue: () => { play(5, { turn: 'Mít', hands: { Nam: ['ruou', 'chem', 'trom'] }, hp: { Nam: 1 } }); },
    // Minh Chủ falls to Linh: the banner, then the end
    ghmcdeath: () => { play(5, { turn: 'Linh', hp: { 'Mít': 1 }, hands: { 'Mít': ['chem'], Linh: ['chem', 'do'] }, eq: { Linh: { w: 'cung' } }, dead: ['Huy'], killer: 'Linh' }); S.gh.turnNo = 23; },
    // Minh Chủ cuts down his own Hộ Pháp
    ghmchp: () => { play(5, { turn: 'Mít', hp: { Huy: 1 }, hands: { Huy: ['chem'], 'Mít': ['chem', 'do', 'ruou'] } }); },
    ghendmd: () => {
      play(5, { turn: 'Erik', hp: { 'Mít': 1, Erik: 2 }, hands: { 'Mít': ['chem'], Erik: ['chem', 'do'] }, eq: { Erik: { w: 'no' } } }); const g = S.gh;
      kill('Linh', 'Erik', 8); kill('Huy', 'Mít', 12); kill('Nam', 'Erik', 17);
      Object.assign(g.p.Erik, { dealt: 9, kills: 2, dodges: 3, minHp: 1 }); Object.assign(g.p['Mít'], { dealt: 5, kills: 1 }); g.p.Nam.guess = { Erik: 'md', 'Huy': 'hp' };
      g.turnNo = 26; A('Erik', { type: 'play', id: id('Erik', 'chem'), to: 'Mít' }); A('Mít', { type: 'resp', ids: [] }); F.lobbyIn = 21000;
    },
    // 7 players, Huy's Ám Khí: Erik already blocked (the crowded table at 390×650)
    gham7: () => { play(7, { turn: 'Huy', hands: { Huy: ['amkhi', 'do'] } }); A('Huy', { type: 'play', id: id('Huy', 'amkhi') }); A('Erik', { type: 'resp', ids: [id('Erik', 'do')] }); S.events = []; },
    // 7 players, Ma Đầu alone after five kills, with moments (the end at 760 with a long kills list)
    ghend7: () => {
      play(7, { turn: 'Erik', hp: { 'Mít': 1, Erik: 2 }, hands: { 'Mít': ['chem'], Erik: ['chem', 'do'] }, eq: { Erik: { w: 'no' } } }); const g = S.gh;
      kill('Linh', 'Erik', 5); kill('Thu', 'Mít', 8); kill('Huy', 'Erik', 11); kill('Út', 'Erik', 15); kill('Nam', 'Erik', 19);
      Object.assign(g.p.Erik, { dealt: 12, kills: 4, dodges: 3, minHp: 1, saves: 1 }); Object.assign(g.p['Mít'], { dealt: 6, kills: 1, duels: 1, taken: 5 }); Object.assign(g.p.Nam, { taken: 3, saves: 1 }); g.p.Nam.guess = { Erik: 'md' };
      g.turnNo = 23; A('Erik', { type: 'play', id: id('Erik', 'chem'), to: 'Mít' }); A('Mít', { type: 'resp', ids: [] }); F.lobbyIn = 21000;
    },
    ghturn4: () => { play(4, { roles: { Linh: 'pd', Erik: 'md' } }); },
    ghnoheroes: () => { play(5, { opts: { heroes: 0 } }); },
    ghdeadguess: () => { play(6, { turn: 'Huy', dead: ['Nam'], killer: 'Erik' }); S.gh.p.Nam.guess = { Erik: 'md', Linh: 'pd' }; },
    // the recording: a fresh 5-player game, heroes on, everyone driven by botMove
    ghrec: () => { Math.random = seeded(11); claimAll(N7.slice(0, 5)); S.gameId = 'giangho'; S.ghOpts = { turnSec: 30, heroes: 1 }; Gm.start(S); S.events = []; }
  };
});
