/* Nỏ Thần harness rigs. 7 players by default: Nam Mít Erik Linh Huy Thu Út (seat order).
   Roles: Erik Trọng Thủy, Thu Rùa Giả, Út Gián Điệp (Triệu); Mít Rùa Vàng, Linh Mỵ Châu, Nam and Huy Quân Âu Lạc.
   o.nam swaps Nam into another role. Every state is reached with real engine moves. Scene ntrec is the recording. */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const N7 = ['Nam', 'Mít', 'Erik', 'Linh', 'Huy', 'Thu', 'Út'];
  const N10 = N7.concat(['Khang', 'Lộc', 'Na']);
  const N5 = ['Nam', 'Mít', 'Erik', 'Linh', 'Huy'];
  const ROLES = {
    5: { Erik: 'tt', Huy: 'gd', Mít: 'rua', Nam: 'quan', Linh: 'quan' },
    7: { Erik: 'tt', Thu: 'gia', Út: 'gd', Mít: 'rua', Linh: 'my', Nam: 'quan', Huy: 'quan' },
    10: { Erik: 'tt', Thu: 'gia', Út: 'gd', Lộc: 'gd', Mít: 'rua', Linh: 'my', Nam: 'quan', Huy: 'quan', Khang: 'quan', Na: 'quan' }
  };
  const SIDE_OF = { rua: 'al', my: 'al', quan: 'al', tt: 'tr', gia: 'tr', gd: 'tr' };
  const A = (n, m) => { const e = Gm.act(S, n, m, Date.now()); if (e) console.warn('nt scene:', n, JSON.stringify(m), e); };
  function start(o) {
    o = o || {}; const names = o.names || N7;
    Math.random = seeded(o.seed || 7); S.gameId = 'nothan'; claimAll(names); S.ntOpts = Object.assign({ roles2: 2, talkSec: 0, voteSec: 0 }, o.opts || {}); Gm.start(S);
    const r = Object.assign({}, ROLES[names.length] || ROLES[7]);
    if (o.nam) { const h = Object.keys(r).find(n => r[n] === o.nam); if (h) { r[h] = r.Nam; r.Nam = o.nam; } }
    names.forEach(n => { S.nt.role[n] = r[n]; S.nt.side[n] = SIDE_OF[r[n]]; });
    if (o.deal) { S.events = []; return; }
    names.forEach(n => A(n, { type: 'ready' }));
  }
  const ix = n => S.players.findIndex(p => p.name === n);
  const lead = n => { S.nt.lead = ix(n); };
  const tick = () => Gm.tick(S, S.nt.deadline);
  function pick(by, team) { lead(by); team.forEach(n => A(by, { type: 'pick', who: n })); }
  function propose(by, team) { pick(by, team); A(by, { type: 'propose' }); }
  function vote(yesList) { S.players.forEach(p => { if (!(p.name in S.nt.votes)) A(p.name, { type: 'vote', yes: yesList === true || (yesList && yesList.indexOf(p.name) >= 0) }); }); }
  const voteNo = nays => vote(S.players.map(p => p.name).filter(n => nays.indexOf(n) < 0));
  // a whole ring: team goes (nays vote Không, it still passes), plays (Phá from the listed Triệu), cards flip, the game moves on
  function run(by, team, pha, rejectFirst, nays) {
    if (rejectFirst) { propose(by, team); vote(['Mít', 'Erik']); tick(); by = S.players[S.nt.lead].name; }
    propose(by, team); voteNo(nays || []); tick(); team.forEach(n => A(n, { type: 'play', card: (pha || []).indexOf(n) >= 0 ? 'p' : 'x' })); tick();
  }
  const done = () => { S.events = []; };
  function asNam(role) { const r = S.nt.role, h = Object.keys(r).find(n => r[n] === role); if (!h || h === 'Nam') return; r[h] = r.Nam; r.Nam = role; [h, 'Nam'].forEach(n => { S.nt.side[n] = SIDE_OF[r[n]]; }); if (S.nt.hunter === h) S.nt.hunter = 'Nam'; else if (S.nt.hunter === 'Nam') S.nt.hunter = h; }
  // halfway: ring 1 stands, ring 2 collapsed (Erik broke it)
  function half(o) {
    start(o);
    run('Mít', ['Mít', 'Nam'], [], true, ['Út']);
    run('Linh', ['Linh', 'Erik', 'Huy'], ['Erik'], false, ['Mít', 'Thu']);
  }
  // three rings stand (ring 4 at 7 needs two Phá: Út's one is not enough): the last chance opens
  function three(o) {
    half(o);
    run('Huy', ['Huy', 'Linh', 'Nam'], [], false, ['Thu', 'Erik']);
    run('Út', ['Út', 'Mít', 'Linh', 'Nam'], ['Út'], true, ['Erik']);
  }
  // the hunt, then the strike at a given moment (ms after it began)
  function strikeAt(o, who, ms) { three(); if (o.nam) asNam(o.nam); A(S.nt.hunter, { type: 'aim', who }); A(S.nt.hunter, { type: 'stab' }); S.nt.stageAt = Date.now() - ms; S.nt.deadline = later(60000); done(); }
  function toEnd(kind) {
    if (kind === 'fail') { half(); run('Huy', ['Huy', 'Thu', 'Nam'], ['Thu']); run('Út', ['Út', 'Erik', 'Linh', 'Nam'], ['Út', 'Erik'], true); }
    else { three(); A('Erik', { type: 'aim', who: kind === 'hit' ? 'Mít' : 'Linh' }); A('Erik', { type: 'stab' }); tick(); }
    F.lobbyIn = 26000; done();
  }
  return {
    ntlobby: () => { S.gameId = 'nothan'; claimAll(N7); S.events = []; },
    ntlobby10: () => { S.gameId = 'nothan'; claimAll(N10); S.ntOpts = { roles2: 2, talkSec: 60, voteSec: 30 }; S.events = []; },
    ntdeal: () => { start({ deal: 1 }); ['Mít', 'Linh', 'Thu'].forEach(n => A(n, { type: 'ready' })); done(); },
    ntdealrua: () => { start({ deal: 1, nam: 'rua' }); ['Linh', 'Thu'].forEach(n => A(n, { type: 'ready' })); done(); },
    ntdealmy: () => { start({ deal: 1, nam: 'my' }); ['Mít', 'Thu'].forEach(n => A(n, { type: 'ready' })); done(); },
    ntdealtt: () => { start({ deal: 1, nam: 'tt' }); ['Mít', 'Linh'].forEach(n => A(n, { type: 'ready' })); done(); },
    ntdealgia: () => { start({ deal: 1, nam: 'gia' }); ['Mít', 'Linh'].forEach(n => A(n, { type: 'ready' })); done(); },
    ntdealgd: () => { start({ deal: 1, nam: 'gd' }); ['Mít', 'Linh'].forEach(n => A(n, { type: 'ready' })); done(); },
    ntdealready: () => { start({ deal: 1 }); ['Nam', 'Mít', 'Linh', 'Thu', 'Huy'].forEach(n => A(n, { type: 'ready' })); done(); },
    ntteamme: () => { start({ opts: { talkSec: 60 } }); S.nt.lead = 0; S.nt.deadline = later(42000); pick('Nam', ['Nam']); done(); },
    ntteamfull: () => { start({ opts: { talkSec: 60 } }); S.nt.deadline = later(31000); pick('Nam', ['Nam', 'Linh']); done(); },
    ntteamwait: () => { start(); pick('Mít', ['Mít', 'Huy']); done(); },
    ntvote: () => { start({ opts: { voteSec: 30 } }); propose('Mít', ['Mít', 'Nam']); S.nt.deadline = later(22000); ['Linh', 'Thu', 'Út'].forEach(n => A(n, { type: 'vote', yes: true })); done(); },
    ntvoted: () => { start({ opts: { voteSec: 30 } }); propose('Mít', ['Mít', 'Nam']); S.nt.deadline = later(19000); ['Nam', 'Linh', 'Thu', 'Út', 'Huy'].forEach((n, i) => A(n, { type: 'vote', yes: i !== 2 })); done(); },
    ntreveal: () => { start(); propose('Mít', ['Mít', 'Nam']); done(); vote(['Nam', 'Mít', 'Linh', 'Huy', 'Út']); S.nt.deadline = later(60000); },
    ntrevealno: () => { start(); S.nt.rejects = 2; propose('Erik', ['Erik', 'Thu']); done(); vote(['Erik', 'Thu', 'Út']); S.nt.deadline = later(60000); },
    ntreject5: () => { start(); ['Mít', 'Erik', 'Linh', 'Huy'].forEach(n => { propose(n, [n, 'Thu']); vote(['Thu']); tick(); }); propose('Thu', ['Thu', 'Út']); done(); vote(['Thu', 'Út', 'Erik']); S.nt.deadline = later(60000); },
    ntmission: () => { start(); propose('Mít', ['Mít', 'Nam']); vote(true); tick(); done(); },
    ntmissionclock: () => { start({ opts: { voteSec: 30 } }); propose('Mít', ['Mít', 'Nam']); vote(true); tick(); S.nt.deadline = later(19000); A('Mít', { type: 'play', card: 'x' }); done(); },
    ntmissiontr: () => { start({ nam: 'gd' }); propose('Mít', ['Mít', 'Nam']); vote(true); tick(); done(); },
    ntmissionwait: () => { start(); propose('Mít', ['Mít', 'Erik']); vote(true); tick(); A('Mít', { type: 'play', card: 'x' }); done(); },
    ntplayed: () => { half(); propose('Huy', ['Huy', 'Nam', 'Thu']); vote(true); tick(); A('Nam', { type: 'play', card: 'x' }); done(); },
    ntflip: () => { half(); propose('Huy', ['Huy', 'Nam', 'Thu']); vote(true); tick(); done(); ['Huy', 'Nam'].forEach(n => A(n, { type: 'play', card: 'x' })); A('Thu', { type: 'play', card: 'p' }); S.nt.deadline = later(60000); },
    ntflipmid: () => { half(); propose('Huy', ['Huy', 'Nam', 'Thu']); vote(true); tick(); done(); ['Huy', 'Nam'].forEach(n => A(n, { type: 'play', card: 'x' })); A('Thu', { type: 'play', card: 'p' }); S.nt.flipAt = Date.now() - 2700; S.nt.deadline = later(60000); },
    ntflipok: () => { start(); propose('Mít', ['Mít', 'Nam']); vote(true); tick(); done(); ['Mít', 'Nam'].forEach(n => A(n, { type: 'play', card: 'x' })); S.nt.flipAt = Date.now() - 4300; S.nt.deadline = later(60000); },
    ntflipfail: () => { half(); propose('Huy', ['Huy', 'Nam', 'Thu']); vote(true); tick(); done(); ['Huy', 'Nam'].forEach(n => A(n, { type: 'play', card: 'x' })); A('Thu', { type: 'play', card: 'p' }); S.nt.flipAt = Date.now() - 5600; S.nt.deadline = later(60000); },
    ntflip4: () => { half(); run('Huy', ['Huy', 'Linh', 'Nam'], []);
      propose('Út', ['Út', 'Erik', 'Linh', 'Nam']); vote(true); tick(); done(); ['Út', 'Linh', 'Nam'].forEach(n => A(n, { type: 'play', card: 'x' })); A('Erik', { type: 'play', card: 'p' }); S.nt.flipAt = Date.now() - 6400; S.nt.deadline = later(60000); },
    ntmid: () => { half(); S.nt.lead = ix('Huy'); pick('Huy', ['Huy']); done(); },
    // the last chance
    nthunt: () => { three(); S.nt.stageAt = Date.now() - 2600; S.nt.deadline = later(71000); done(); },
    nthuntintro: () => { three(); S.nt.stageAt = Date.now() - 900; S.nt.deadline = later(88000); done(); },
    nthuntaim: () => { three(); ['Linh', 'Mít', 'Linh'].forEach(w => A('Erik', { type: 'aim', who: w })); S.nt.stageAt = Date.now() - 9000; S.nt.deadline = later(52000); done(); },
    nthuntme: () => { three(); asNam('tt'); A('Nam', { type: 'aim', who: 'Mít' }); A('Nam', { type: 'aim', who: 'Linh' }); S.nt.stageAt = Date.now() - 9000; S.nt.deadline = later(52000); done(); },
    nthuntmenone: () => { three(); asNam('tt'); S.nt.stageAt = Date.now() - 4000; S.nt.deadline = later(80000); done(); },
    nthunttr: () => { three(); asNam('gd'); A('Erik', { type: 'aim', who: 'Mít' }); S.nt.stageAt = Date.now() - 9000; S.nt.deadline = later(52000); done(); },
    ntstrikespot: () => { strikeAt({}, 'Linh', -1500); },
    ntstrikedrum: () => { strikeAt({}, 'Linh', 0); },
    ntstrikemiss: () => { strikeAt({}, 'Linh', 3200); },
    ntstrikehit: () => { strikeAt({}, 'Mít', 3200); },
    ntstrikeme: () => { strikeAt({ nam: 'rua' }, 'Nam', 3200); },
    ntendmiss: () => { toEnd('miss'); },
    ntendhit: () => { toEnd('hit'); },
    ntendfail: () => { toEnd('fail'); },
    ntendreject: () => { start(); ['Mít', 'Erik', 'Linh', 'Huy', 'Thu'].forEach(n => { propose(n, [n, n === 'Thu' ? 'Út' : 'Thu']); vote(['Thu']); tick(); }); F.lobbyIn = 26000; done(); },
    ntmax: () => { start({ names: N10, opts: { voteSec: 30 } }); propose('Mít', ['Mít', 'Nam', 'Lộc']); S.nt.deadline = later(24000); ['Linh', 'Thu', 'Út', 'Khang', 'Na'].forEach(n => A(n, { type: 'vote', yes: true })); done(); },
    ntmaxreveal: () => { start({ names: N10 }); propose('Mít', ['Mít', 'Nam', 'Lộc']); done(); vote(['Mít', 'Nam', 'Linh', 'Huy', 'Khang', 'Lộc']); S.nt.deadline = later(60000); },
    ntmaxhunt: () => { start({ names: N10 }); run('Mít', ['Mít', 'Nam', 'Linh'], []); run('Erik', ['Erik', 'Huy', 'Khang', 'Na'], ['Erik'], false, ['Mít', 'Linh']);
      run('Linh', ['Linh', 'Nam', 'Mít', 'Khang'], [], false, ['Thu', 'Út']); run('Huy', ['Huy', 'Nam', 'Mít', 'Linh', 'Khang'], [], true, ['Erik', 'Thu', 'Út', 'Lộc']);
      A('Erik', { type: 'aim', who: 'Mít' }); S.nt.stageAt = Date.now() - 9000; S.nt.deadline = later(48000); done(); },
    ntmaxend: () => { start({ names: N10 }); run('Mít', ['Mít', 'Nam', 'Linh'], []); run('Erik', ['Erik', 'Huy', 'Khang', 'Na'], ['Erik']);
      run('Linh', ['Linh', 'Nam', 'Mít', 'Khang'], []);
      propose('Huy', ['Huy', 'Nam', 'Mít', 'Linh', 'Khang']); vote(['Nam', 'Mít', 'Erik']); tick();
      run('Thu', ['Thu', 'Nam', 'Mít', 'Linh', 'Khang'], [], false, ['Erik', 'Út', 'Lộc', 'Na']);
      A('Erik', { type: 'aim', who: 'Khang' }); A('Erik', { type: 'stab' }); tick(); F.lobbyIn = 26000; done(); },
    ntmin: () => { start({ names: N5 }); propose('Linh', ['Linh', 'Nam']); vote(true); tick(); done(); },
    // the last chance after Trọng Thủy walked out: another Triệu takes the bow
    nthuntgone: () => { three(); window.NoThan.kick(S, 'Erik'); S.nt.stageAt = Date.now() - 6000; S.nt.deadline = later(60000); done(); },
    // the hunt at 5, seen from Rùa Vàng's phone
    ntminhuntrua: () => { start({ names: N5, nam: 'rua' }); run('Linh', ['Linh', 'Nam'], []); run('Mít', ['Mít', 'Nam', 'Linh'], []); run('Nam', ['Nam', 'Linh'], []);
      A('Erik', { type: 'aim', who: 'Nam' }); S.nt.stageAt = Date.now() - 8000; S.nt.deadline = later(60000); done(); },
    ntminhunt: () => { start({ names: N5 }); run('Linh', ['Linh', 'Nam'], []); run('Mít', ['Mít', 'Nam', 'Linh'], []); run('Nam', ['Nam', 'Linh'], []);
      S.nt.stageAt = Date.now() - 3000; S.nt.deadline = later(70000); done(); },
    // the recording: a fresh 7-player game with clocks; Nam (c0) is a seat like any other, every seat played by botMove
    // at a human pace (test/record.mjs GEN_AUTO with NoThanUI.recGapFor / recTap). The hunter waits a moment first, so
    // the table sees the Triệu turn face up before the crosshair moves.
    ntrec: () => {
      start({ deal: 1, seed: 11, opts: { roles2: 2, talkSec: 60, voteSec: 30 } }); done();
      const M = window.NoThan, bm = M.botMove;
      M.botMove = (s, n) => (s.nt && s.nt.stage === 'hunt' && Date.now() - s.nt.stageAt < 3800) || (s.nt && s.nt.stage === 'deal' && Date.now() - s.nt.stageAt < 2500) ? null : bm(s, n);
    }
  };
});
