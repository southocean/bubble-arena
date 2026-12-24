/* Bubble Arena — the game router. One room, one lobby (names, seats, host: games/phao/engine.js keeps those),
   and whichever game the room is set to runs on top. Works in the browser (window.Games) and on the server. */
(function (root) {
  'use strict';
  const Odds = typeof module !== 'undefined' && module.exports ? require('./odds.js') : root.Odds; // win odds + when a game is decided (docs/CONCEDE.md)
  function make(E, P, T, S, N, U, M, K, B, Y, D, GH, NG, KH, XV, LatHinh, BayLa, ThoiKhoi, DaoVang, ChemGio, BangMau, NhanhMat, CaNgua, DongTam, OAnQuan, DuaTrau, ChoNgoc, TyPhu, NhaMa, TamQuoc, NoThan, CauChot, CuopQua) {
    const MOD = { phao: E, poker: P, tala: T, sam: S, tienlen: N, uno: U, masoi: M, tranhke: K, baucua: B, spy: Y, matma: D, giangho: GH, noigian: NG, khanhoang: KH, xuyenviet: XV , lathinh: LatHinh , bayla: BayLa , thoikhoi: ThoiKhoi , daovang: DaoVang , chemgio: ChemGio , bangmau: BangMau , nhanhmat: NhanhMat , cangua: CaNgua , dongtam: DongTam , oanquan: OAnQuan , duatrau: DuaTrau , chongoc: ChoNgoc , typhu: TyPhu , nhama: NhaMa , tamquoc: TamQuoc , nothan: NoThan , cauchot: CauChot , cuopqua: CuopQua };
    const STATE = { poker: 'pk', tala: 'tl', sam: 'sm', tienlen: 'tn', uno: 'un', masoi: 'ms', tranhke: 'tk', baucua: 'bc', spy: 'sp', matma: 'mm', giangho: 'gh', noigian: 'ng', khanhoang: 'kh', xuyenviet: 'xv' , lathinh: 'lh' , bayla: 'bl' , thoikhoi: 'tx' , daovang: 'dv' , chemgio: 'cg' , bangmau: 'bm' , nhanhmat: 'nm' , cangua: 'cn' , dongtam: 'dt' , oanquan: 'oq' , duatrau: 'dl' , chongoc: 'cq' , typhu: 'tp' , nhama: 'nh' , tamquoc: 'tq' , nothan: 'nt' , cauchot: 'cc' , cuopqua: 'gq' };      // where each game keeps its state on the room
    const OPTS = { poker: 'pkOpts', tala: 'tlOpts', sam: 'smOpts', tienlen: 'tnOpts', uno: 'unOpts', masoi: 'msOpts', tranhke: 'tkOpts', baucua: 'bcOpts', spy: 'spOpts', matma: 'mmOpts', giangho: 'ghOpts', noigian: 'ngOpts', khanhoang: 'khOpts', xuyenviet: 'xvOpts' , lathinh: 'lhOpts' , bayla: 'blOpts' , thoikhoi: 'txOpts' , daovang: 'dvOpts' , chemgio: 'cgOpts' , bangmau: 'bmOpts' , nhanhmat: 'nmOpts' , cangua: 'cnOpts' , dongtam: 'dtOpts' , oanquan: 'oqOpts' , duatrau: 'dlOpts' , chongoc: 'cqOpts' , typhu: 'tpOpts' , nhama: 'nhOpts' , tamquoc: 'tqOpts' , nothan: 'ntOpts' , cauchot: 'ccOpts' , cuopqua: 'gqOpts' };
    // seats per game (the lobby holds any number of humans; Start refuses when seated > cap)
    const CAP = { tala: 4, sam: 5, tienlen: 4, uno: 5, masoi: 19, baucua: 12, spy: 12, matma: 12, giangho: 7, noigian: 10, khanhoang: 4, xuyenviet: 5 , lathinh: 10 , bayla: 12 , thoikhoi: 7 , chemgio: 10 , bangmau: 10 , cangua: 4 , dongtam: 4 , oanquan: 2 , chongoc: 5 , typhu: 6 , nhama: 6 , nothan: 10 , cauchot: 10 , cuopqua: 16 };
    const cap = g => CAP[g] || 8;
    const LIST = Object.keys(MOD).filter(k => MOD[k]);
    const id = s => (MOD[s.gameId] && s.gameId) || 'phao';
    const G = s => MOD[id(s)];
    /* Xin thua. When a game is really decided (games/odds.js) everyone but the leader may give up; once they all have
       (bots and away seats agree by themselves), the game ends the way the host's "end game" does, with the leader on top. */
    const pub = (s, now) => G(s).view(s, null, now);
    const isBot = (s, n) => /^bot/.test(String((s.claims || {})[n] || '')) || !!(s.away && s.away[n]);
    function odds(s, now) { const g = id(s); return s.phase === 'play' && Odds && Odds.has(g) && s[STATE[g]] ? Odds.chances(g, pub(s, now)) : null; }
    const givers = (s, o, lead) => Object.keys(o).filter(n => n !== lead);
    function concede(s, name, msg, now) {
      const g = id(s), o = odds(s, now); if (!o || !(name in o)) return 'Không xin thua được lúc này';
      const list = (s.gaveUp || []).filter(n => n in o && n !== name);
      if (msg.on === false) { s.gaveUp = list; return null; }
      const lead = Odds.decided(g, pub(s, now), o); if (!lead) return 'Ván chưa ngã ngũ, chơi tiếp đi';
      if (name === lead) return 'Bạn đang thắng mà';
      s.gaveUp = list.concat(name);
      if (givers(s, o, lead).every(n => s.gaveUp.indexOf(n) >= 0 || isBot(s, n))) {
        const host = E.pickHost(s), by = s.players.some(p => p.name === host) ? host : name;
        const err = MOD[g].act(s, by, { type: 'endgame' }, now); if (err) return err;
        const st = s[STATE[g]]; st.why = 'concede'; if (st.tally) st.tally.why = 'concede';
        (s.events || []).slice(-1).forEach(e => { if (e.why === 'host') e.why = 'concede'; });
        s.gaveUp = [];
      }
      return null;
    }
    return {
      LIST, odds,
      id,
      CAP, cap,
      view(s, name, now) {
        const g = id(s);
        const isWatcher = !!(name && s.watch && s.watch[name]);
        const vName = isWatcher ? null : name; // spectators always receive the public game view (never leak hidden cards)
        const v = (g !== 'phao' && s.phase !== 'lobby' && s[STATE[g]]) ? G(s).view(s, vName, now) : E.view(s, vName, now);
        v.gameId = g;
        v.me = name || null;
        v.host = E.pickHost(s);
        v.watchers = E.watchers(s);
        v.sitNext = (s.sitNext || []).filter(n => s.watch && s.watch[n]);
        v.watching = isWatcher;
        if (isWatcher) v.inGame = false;
        v.hostTook = s.hostTook || null; // Làm chủ phòng: who took the host role last (every screen says so)
        v.pkOpts = Object.assign({}, P.DEFAULTS, s.pkOpts || {});
        if (T) v.tlOpts = Object.assign({}, T.DEFAULTS, s.tlOpts || {});
        if (S) v.smOpts = Object.assign({}, S.DEFAULTS, s.smOpts || {});
        if (N) v.tnOpts = Object.assign({}, N.DEFAULTS, s.tnOpts || {});
        if (U) v.unOpts = Object.assign({}, U.DEFAULTS, s.unOpts || {});
        if (M) v.msOpts = Object.assign({}, M.DEFAULTS, s.msOpts || {});
        if (K) v.tkOpts = Object.assign({}, K.DEFAULTS, s.tkOpts || {});
        if (B) v.bcOpts = Object.assign({}, B.DEFAULTS, s.bcOpts || {});
        if (Y) v.spOpts = Object.assign({}, Y.DEFAULTS, s.spOpts || {});
        if (D) v.mmOpts = Object.assign({}, D.DEFAULTS, s.mmOpts || {});
        [['giangho', GH], ['noigian', NG], ['khanhoang', KH], ['xuyenviet', XV], ['lathinh', LatHinh], ['bayla', BayLa], ['thoikhoi', ThoiKhoi], ['daovang', DaoVang], ['chemgio', ChemGio], ['bangmau', BangMau], ['nhanhmat', NhanhMat], ['cangua', CaNgua], ['dongtam', DongTam], ['oanquan', OAnQuan], ['duatrau', DuaTrau], ['chongoc', ChoNgoc], ['typhu', TyPhu], ['nhama', NhaMa], ['tamquoc', TamQuoc], ['nothan', NoThan], ['cauchot', CauChot], ['cuopqua', CuopQua]].forEach(x => { if (x[1]) v[OPTS[x[0]]] = Object.assign({}, x[1].DEFAULTS, s[OPTS[x[0]]] || {}); });
        v.seatCap = cap(g);
        if (Odds && Odds.has(g) && v.phase === 'play') {
          const w = vName ? pub(s, now) : v;
          v.odds = Odds.chances(g, w); v.decided = Odds.decided(g, w, v.odds);
          v.gaveUp = v.decided ? (s.gaveUp || []).slice() : []; // a comeback clears it
          v.giveUpWait = v.decided ? givers(s, v.odds, v.decided).filter(n => v.gaveUp.indexOf(n) < 0 && !isBot(s, n)) : [];
        }
        return v;
      },
      start(s, online) {
        if (s.phase === 'play') return 'Game already running';
        E.flushSitNext(s, online);
        const mx = cap(id(s)), n = E.seatOrder(s).length;
        if (n > mx) { s.more = []; return 'Max ' + mx + ' at this table (' + (n - mx) + ' must watch)'; }
        const err = G(s).start(s);
        if (!err) { s.away = {}; s.more = []; s.gaveUp = []; }
        return err;
      },
      again(s, online) {
        const err = G(s).again(s);
        if (!err) { E.flushSitNext(s, online); s.away = {}; s.more = []; }
        return err;
      },
      act(s, n, m, t) {
        if (m && m.type === 'concede') return concede(s, n, m, t || Date.now());
        const err = G(s).act(s, n, m, t);
        if (!err && s.gaveUp && s.gaveUp.length) { const o = odds(s, t); if (!o || !Odds.decided(id(s), pub(s, t), o)) s.gaveUp = []; }
        return err;
      },
      tick: (s, t) => G(s).tick(s, t),
      needed: s => G(s).needed(s),
      botMove: (s, n) => G(s).botMove(s, n),
      kick: (s, n) => G(s).kick(s, n),
      watch: (s, n, online) => E.watch(s, n, (st, nm) => G(st).kick(st, nm), online),
      sit: (s, n, online) => E.sit(s, n, online),
      boot: (s, n, online) => E.boot(s, n, (st, nm) => G(st).kick(st, nm), online),
      canReact: (s, cid) => E.nameOf(s, cid) || E.watchNameOf(s, cid) || null,
      due: s => (G(s).due ? G(s).due(s) : []),
      // the host switches the room to another game between games (Start enforces the cap, so switching with extra seated players is allowed)
      setGame(s, g) {
        if (LIST.indexOf(g) < 0) return 'Unknown game';
        if (s.phase === 'play') return 'Finish this game first';
        if (s.phase === 'over') this.again(s);
        s.gameId = g;
        return null;
      },
      setPokerOpts(s, o) { return this.setOpts(s, o, 'poker'); },
      // lobby settings of the current game (only the values each game offers are accepted)
      setOpts(s, o, g) {
        g = g || id(s);
        if (s.phase === 'play') return 'Change this between games';
        if (!OPTS[g]) return 'This game has no settings';
        o = o || {};
        const cur = Object.assign({}, MOD[g].DEFAULTS, s[OPTS[g]] || {});
        const ok = {
          poker: { stack: [500, 1000, 2000, 5000], speed: Object.keys(P.SPEEDS), turnSec: [20, 40, 60] },
          tala: { hands: [0, 4, 6, 10], turnSec: [20, 30, 45] },
          sam: { hands: [0, 4, 6, 10], turnSec: [20, 30, 45] },
          tienlen: { hands: [0, 4, 6, 10], turnSec: [20, 30, 45] },
          uno: { hands: [0, 3, 5, 8], turnSec: [15, 20, 30], stack: [0, 1] },
          baucua: { rounds: [0, 10, 15, 20], betSec: [15, 20, 30] },
          spy: { pack: ['all', 'food', 'drink', 'fruit', 'animal', 'place', 'travel', 'thing', 'vehicle', 'job', 'sport', 'hobby', 'film', 'brand', 'school', 'tet', 'love', 'life'], spies: [0, 1, 2], blank: [0, 1], spyGuess: [0, 1], clue: ['topic', 'word'], know: [1, 0], descSec: [0, 30, 60], voteSec: [0, 45, 90] },
          matma: { clueSec: [0, 60, 90, 120], guessSec: [0, 90, 120, 180] },
          tranhke: { target: [10, 20, 30], tellSec: [60, 90, 120], pickSec: [45, 60, 90], voteSec: [30, 45, 60] },
          masoi: { wolves: [0, 1, 2, 3, 4, 5, 6], seer: [0, 1], guard: [0, 1], witch: [0, 1], hunter: [0, 1], cupid: [0, 1], mayor: [0, 1], elder: [0, 1], cursed: [0, 1], idiot: [0, 1], girl: [0, 1], cub: [0, 1], wild: [0, 1], white: [0, 1], piper: [0, 1], fox: [0, 1], scapegoat: [0, 1], thief: [0, 1], wseer: [0, 1], lycan: [0, 1], knight: [0, 1], twins: [0, 1], tanner: [0, 1], reveal: [0, 1], guardSelf: [0, 1], witchSelf: [0, 1], deadSee: [0, 1], auto: [0, 1], vote: ['half', 'most'], talk: [0, 60, 120, 180, 300], narrator: [''].concat(Object.keys(s.claims || {})) }
        }[g] || MOD[g].OPTS_OK || {}; // newer games list their own allowed values (OPTS_OK)
        // Mật Mã packs: several at once; a tap toggles one, at least one stays on
        if (g === 'matma' && o.pack && MOD.matma.PACK_IDS && MOD.matma.PACK_IDS.indexOf(String(o.pack)) >= 0) {
          const on = String(cur.packs || 'classic').split(',').filter(k => MOD.matma.PACK_IDS.indexOf(k) >= 0), k = String(o.pack), i = on.indexOf(k);
          if (i >= 0) { if (on.length > 1) on.splice(i, 1); } else on.push(k);
          cur.packs = MOD.matma.PACK_IDS.filter(x => on.indexOf(x) >= 0).join(',');
        }
        Object.keys(o).forEach(k => {
          if (!ok[k]) return;
          const want = typeof ok[k][0] === 'number' ? +o[k] : String(o[k]);
          if (ok[k].indexOf(want) >= 0) cur[k] = want;
        });
        s[OPTS[g]] = cur;
        return null;
      }
    };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.Games = make(root.Engine, root.Poker, root.Tala, root.Sam, root.TienLen, root.Uno, root.MaSoi, root.TranhKe, root.BauCua, root.Spy, root.MatMa, root.GiangHo, root.NoiGian, root.KhanHoang, root.XuyenViet, root.LatHinh, root.BayLa, root.ThoiKhoi, root.DaoVang, root.ChemGio, root.BangMau, root.NhanhMat, root.CaNgua, root.DongTam, root.OAnQuan, root.DuaTrau, root.ChoNgoc, root.TyPhu, root.NhaMa, root.TamQuoc, root.NoThan, root.CauChot, root.CuopQua);
})(this);
