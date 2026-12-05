/* Khẩn Hoang harness rigs: a seeded island, Nam (seat 0, colour Đỏ) goes first; bots play real moves to reach each moment. */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded } = rig;
  const N4 = ['Nam', 'Mít', 'Erik', 'Linh'];
  const KH = () => window.KhanHoang;
  const now = () => Date.now();
  // start with Nam first in seat order (the engine picks a random first player; the rig pins it)
  function start(names, o, seed) {
    Math.random = seeded(seed || 7); names = names || N4;
    claimAll(names); S.gameId = 'khanhoang'; S.khOpts = Object.assign({ target: 10, turnSec: 90, friendly: 1 }, o || {});
    Gm.start(S);
    const k = S.kh; k.order = names.slice(); S.players = names.map(n => S.players.find(p => p.name === n));
    names.forEach((n, i) => { k.color[n] = KH().COLORS[i]; });
    S.events = [];
  }
  const cur = () => KH()._t.curName(S);
  // bots move until pred() (Nam too unless keep says otherwise)
  function bots(pred, max, keep) {
    for (let i = 0; i < (max || 3000) && S.phase === 'play' && !pred(); i++) {
      const need = Gm.needed(S).filter(n => !(keep && keep.indexOf(n) >= 0));
      let moved = false;
      for (const n of need) { const m = Gm.botMove(S, n); if (m && !Gm.act(S, n, m, now())) { moved = true; break; } }
      if (!moved && S.kh && S.kh.beat) { Gm.tick(S, S.kh.beat.at); continue; } // a beat (last discard, all ✗, the winning build): skip its clock
      if (!moved) break;
    }
  }
  const setupDone = () => S.kh.stage !== 'setup';
  const hand = (n, h) => { const k = S.kh; Object.keys(h).forEach(r => { const d = h[r] - k.hands[n][r]; k.hands[n][r] = h[r]; k.bank[r] -= d; }); };
  // a lived-in island: bots play some rounds, then it is Nam's turn to roll
  function mid(rounds, seed) {
    start(null, null, seed || 11);
    bots(() => S.kh.turnNo >= (rounds || 7) * 4 + 1 && cur() === 'Nam' && S.kh.stage === 'roll', 4000);
    S.kh.deadline = now() + 90000; S.events = [];
  }
  // give Nam a canal towards a free corner so a Làng can go down
  function room4lang() {
    const k = S.kh, T = KH()._t;
    for (let i = 0; i < 4 && !T.legalLang(k, 'Nam', false).length; i++) {
      const l = T.legalKenh(k, 'Nam'); if (!l.length) break;
      const e = l.find(x => { const ed = KH().ED[x]; return [ed.a, ed.b].some(v => !k.bld[v] && KH().VX[v].n.every(y => !k.bld[y])); }) || l[0];
      k.road[e] = 'Nam';
    }
  }
  function rollTo(n, d) { KH()._t.roll(S, now(), d); S.kh.deadline = now() + 90000; }
  return {
    khlobby: () => { claimAll(N4); S.gameId = 'khanhoang'; S.events = []; },
    khlobby3: () => { claimAll(N4.slice(0, 3)); S.gameId = 'khanhoang'; S.events = []; },
    // setup
    khsetup: () => { start(); },
    khsetupsel: () => { start(); },
    khsetupkenh: () => { start(); const m = Gm.botMove(S, 'Nam'); Gm.act(S, 'Nam', m, now()); S.events = []; },
    khsetupwait: () => { start(); bots(() => cur() === 'Erik'); S.events = []; },
    khsetup2: () => { start(); bots(() => S.kh.setupStep === 7 && S.kh.setupWant === 'lang'); S.events = []; },
    // turns
    khroll: () => { start(); bots(setupDone); S.events = []; },
    khmain: () => { mid(6); room4lang(); rollTo('Nam', [4, 4]); hand('Nam', { lua: 4, go: 2, dat: 2, trau: 1, da: 3 }); S.kh.dev.Nam = [{ k: 'danquan', born: 0 }, { k: 'duocmua', born: 0 }, { k: 'diem', born: 0 }, { k: 'danquan', born: S.kh.turnNo }]; S.events = []; },
    khmainpoor: () => { mid(6); rollTo('Nam', [2, 3]); hand('Nam', { lua: 0, go: 1, dat: 0, trau: 2, da: 1 }); S.kh.dev.Nam = []; S.events = []; },
    khmidroll: () => { mid(6); hand('Nam', { lua: 1, go: 1, dat: 2, trau: 1, da: 0 }); S.kh.dev.Nam = [{ k: 'danquan', born: 0 }]; },
    khother: () => { mid(6); S.kh.stage = 'main'; S.kh.rolled = true; KH().act(S, 'Nam', { type: 'end' }, now()); rollTo('Mít', [5, 4]); S.events = []; },
    // trading
    khoffer: () => { mid(6); rollTo('Nam', [3, 3]); hand('Nam', { lua: 0, go: 3, dat: 1, trau: 1, da: 0 }); ['Mít', 'Erik', 'Linh'].forEach(n => hand(n, { lua: 2, go: 0, dat: 1, trau: 1, da: 1 }));
      KH().act(S, 'Nam', { type: 'offer', give: { go: 2 }, want: { lua: 1 } }, now()); KH().act(S, 'Mít', { type: 'answer', yes: true }, now()); KH().act(S, 'Erik', { type: 'answer', yes: false }, now()); S.events = []; },
    khanswer: () => { mid(6); S.kh.stage = 'main'; S.kh.rolled = true; KH().act(S, 'Nam', { type: 'end' }, now()); rollTo('Mít', [5, 5]); hand('Nam', { lua: 2, go: 1, dat: 2, trau: 1, da: 1 }); hand('Mít', { lua: 0, go: 0, dat: 0, trau: 3, da: 0 });
      KH().act(S, 'Mít', { type: 'offer', give: { trau: 2 }, want: { dat: 1 } }, now()); KH().act(S, 'Linh', { type: 'answer', yes: false }, now()); S.events = []; },
    // the 7
    khdiscard: () => { mid(6); S.kh.stage = 'main'; S.kh.rolled = true; KH().act(S, 'Nam', { type: 'end' }, now()); hand('Nam', { lua: 3, go: 2, dat: 2, trau: 1, da: 1 }); hand('Linh', { lua: 2, go: 2, dat: 2, trau: 2, da: 1 }); rollTo('Mít', [3, 4]); S.events = []; },
    khrobber: () => { mid(6); ['Mít', 'Erik', 'Linh'].forEach(n => hand(n, { lua: 1, go: 1, dat: 1, trau: 1, da: 1 })); hand('Nam', { lua: 1, go: 1, dat: 1, trau: 1, da: 1 }); rollTo('Nam', [6, 1]); S.events = []; },
    khsteal: () => { mid(6); ['Mít', 'Erik', 'Linh'].forEach(n => hand(n, { lua: 1, go: 1, dat: 1, trau: 1, da: 1 })); rollTo('Nam', [6, 1]);
      const k = S.kh, H = KH().HEX; let best = -1, bn = 0;
      H.forEach((h, i) => { if (i === k.robber) return; const o = new Set(h.v.filter(v => k.bld[v] && k.bld[v].o !== 'Nam').map(v => k.bld[v].o)); if (h.v.some(v => k.bld[v] && k.bld[v].o === 'Nam')) return; if (o.size > bn) { bn = o.size; best = i; } });
      KH().act(S, 'Nam', { type: 'robber', h: best }, now()); S.kh.deadline = now() + 90000; S.events = []; },
    // cards
    khcard: () => { mid(6); rollTo('Nam', [4, 4]); hand('Nam', { lua: 0, go: 1, dat: 1, trau: 0, da: 2 }); S.kh.dev.Nam = [{ k: 'duocmua', born: 0 }, { k: 'docquyen', born: 0 }, { k: 'daokenh', born: 0 }]; S.events = []; },
    khroads: () => { mid(6); rollTo('Nam', [4, 4]); S.kh.dev.Nam = [{ k: 'daokenh', born: 0 }]; KH().act(S, 'Nam', { type: 'play', k: 'daokenh' }, now()); S.kh.deadline = now() + 90000; S.events = []; },
    // the end
    // hidden Điểm cards in three hands, so the end has its unveiling (each card turns over its row, the total ticks)
    khend: () => { start(null, null, 5); S.kh.dev.Nam.push({ k: 'diem', born: 0 }); S.kh.dev['Mít'].push({ k: 'diem', born: 0 }, { k: 'diem', born: 0 }); S.kh.dev.Linh.push({ k: 'diem', born: 0 });
      bots(() => false, 20000); S.events = []; F.lobbyIn = 21000; },
    // the last discard lands: Nam has dropped, Linh is the last (the row makes her discard)
    khdiscardlast: () => { mid(6); S.kh.stage = 'main'; S.kh.rolled = true; KH().act(S, 'Nam', { type: 'end' }, now()); hand('Nam', { lua: 3, go: 2, dat: 2, trau: 1, da: 1 }); hand('Linh', { lua: 2, go: 2, dat: 2, trau: 2, da: 1 }); hand('Mít', { lua: 1, go: 1, dat: 1, trau: 1, da: 1 }); hand('Erik', { lua: 1, go: 1, dat: 1, trau: 1, da: 0 }); rollTo('Mít', [3, 4]);
      KH().act(S, 'Nam', { type: 'discard', cards: { lua: 2, go: 2 } }, now()); S.kh.deadline = now() + 40000; S.events = []; },
    // Nam's offer, Mít and Erik said no; the row makes Linh refuse too
    khofferallno: () => { mid(6); rollTo('Nam', [3, 3]); hand('Nam', { lua: 0, go: 3, dat: 1, trau: 1, da: 0 }); ['Mít', 'Erik', 'Linh'].forEach(n => hand(n, { lua: 2, go: 0, dat: 1, trau: 1, da: 1 }));
      KH().act(S, 'Nam', { type: 'offer', give: { go: 2 }, want: { lua: 1 } }, now()); KH().act(S, 'Mít', { type: 'answer', yes: false }, now()); KH().act(S, 'Erik', { type: 'answer', yes: false }, now()); S.events = []; },
    // Nam one Làng from the target: the row builds it (the winning beat)
    khwinbuild: () => { mid(6); room4lang(); rollTo('Nam', [4, 4]); hand('Nam', { lua: 2, go: 2, dat: 2, trau: 2, da: 0 }); S.kh.dev.Nam = [];
      S.kh.target = KH()._t.points(S.kh, 'Nam', true) + 1; S.events = []; },
    khend3: () => { start(N4.slice(0, 3), { target: 8 }, 9); bots(() => false, 20000); S.events = []; F.lobbyIn = 21000; },
    // Nam about to roll, two players over 7 cards (a row forces the 7)
    khseven: () => { mid(6); hand('Nam', { lua: 2, go: 2, dat: 2, trau: 1, da: 1 }); hand('Linh', { lua: 2, go: 2, dat: 2, trau: 2, da: 1 }); S.kh.deadline = now() + 90000; S.events = []; },
    khlate: () => { mid(14, 5); },
    // Độc Quyền ready: Mít and Erik hold Lúa
    khmono: () => { mid(6); rollTo('Nam', [4, 4]); hand('Nam', { lua: 1, go: 1, dat: 1, trau: 0, da: 1 }); hand('Mít', { lua: 3, go: 1, dat: 0, trau: 1, da: 0 }); hand('Erik', { lua: 1, go: 0, dat: 1, trau: 0, da: 1 }); hand('Linh', { lua: 0, go: 2, dat: 1, trau: 0, da: 0 });
      S.kh.dev.Nam = [{ k: 'docquyen', born: 0 }, { k: 'danquan', born: 0 }]; S.events = []; },
    // Nam before his roll, one Dân Quân from Dân Quân Mạnh Nhất
    khbonus: () => { mid(6); hand('Nam', { lua: 1, go: 1, dat: 2, trau: 1, da: 0 }); S.kh.dev.Nam = [{ k: 'danquan', born: 0 }]; Object.keys(S.kh.army).forEach(n => { S.kh.army[n] = Math.min(S.kh.army[n], 1); }); S.kh.army.Nam = 2; S.kh.mightiest = null; S.kh.deadline = now() + 90000; S.events = []; },
    kh3: () => { start(N4.slice(0, 3), { target: 8 }, 3); bots(() => S.kh.turnNo >= 12 && cur() === 'Nam' && S.kh.stage === 'roll', 3000); S.kh.deadline = now() + 90000; S.events = []; },
    // recording: a fresh game, everyone (Nam too) driven by botMove
    khrec: () => { start(null, { turnSec: 60, target: 7 }, 21); }  // shorter race so a whole game fits the video
  };
});
