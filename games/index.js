/* Bubble Arena — the game router. One room, one lobby (names, seats, host: games/phao/engine.js keeps those),
   and whichever game the room is set to runs on top. Works in the browser (window.Games) and on the server. */
(function (root) {
  'use strict';
  function make(E, P, T, S, N, U, M, K, B, Y, D) {
    const MOD = { phao: E, poker: P, tala: T, sam: S, tienlen: N, uno: U, masoi: M, tranhke: K, baucua: B, spy: Y, matma: D };
    const STATE = { poker: 'pk', tala: 'tl', sam: 'sm', tienlen: 'tn', uno: 'un', masoi: 'ms', tranhke: 'tk', baucua: 'bc', spy: 'sp', matma: 'mm' };      // where each game keeps its state on the room
    const OPTS = { poker: 'pkOpts', tala: 'tlOpts', sam: 'smOpts', tienlen: 'tnOpts', uno: 'unOpts', masoi: 'msOpts', tranhke: 'tkOpts', baucua: 'bcOpts', spy: 'spOpts', matma: 'mmOpts' };
    // seats per game (the lobby holds up to the biggest; the rest of the games are for 8)
    const CAP = { masoi: 19, baucua: 12, spy: 12, matma: 12 };
    const cap = g => CAP[g] || 8;
    const LIST = Object.keys(MOD).filter(k => MOD[k]);
    const id = s => (MOD[s.gameId] && s.gameId) || 'phao';
    const G = s => MOD[id(s)];
    return {
      LIST,
      id,
      CAP, cap,
      view(s, name, now) {
        const g = id(s);
        const v = (g !== 'phao' && s.phase !== 'lobby' && s[STATE[g]]) ? G(s).view(s, name, now) : E.view(s, name, now);
        v.gameId = g;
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
        v.seatCap = cap(g);
        return v;
      },
      start: s => G(s).start(s),
      again: s => G(s).again(s),
      act: (s, n, m, t) => G(s).act(s, n, m, t),
      tick: (s, t) => G(s).tick(s, t),
      needed: s => G(s).needed(s),
      botMove: (s, n) => G(s).botMove(s, n),
      kick: (s, n) => G(s).kick(s, n),
      due: s => (G(s).due ? G(s).due(s) : []),
      // the host switches the room to another game between games
      setGame(s, g) {
        if (LIST.indexOf(g) < 0) return 'Unknown game';
        if (s.phase === 'play') return 'Finish this game first';
        if (Object.keys(s.claims || {}).length > cap(g)) return 'Too many at the table for this game (' + cap(g) + ' at most)';
        if (s.phase === 'over') G(s).again(s);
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
          spy: { spies: [0, 1, 2], blank: [0, 1], descSec: [15, 20, 30], voteSec: [30, 45, 60] },
          matma: { clueSec: [0, 60, 90, 120], guessSec: [0, 90, 120, 180] },
          tranhke: { target: [10, 20, 30], tellSec: [60, 90, 120], pickSec: [45, 60, 90], voteSec: [30, 45, 60] },
          masoi: { wolves: [0, 1, 2, 3, 4, 5, 6], seer: [0, 1], guard: [0, 1], witch: [0, 1], hunter: [0, 1], cupid: [0, 1], mayor: [0, 1], elder: [0, 1], cursed: [0, 1], idiot: [0, 1], girl: [0, 1], cub: [0, 1], wild: [0, 1], white: [0, 1], piper: [0, 1], fox: [0, 1], scapegoat: [0, 1], thief: [0, 1], wseer: [0, 1], lycan: [0, 1], knight: [0, 1], twins: [0, 1], tanner: [0, 1], reveal: [0, 1], guardSelf: [0, 1], witchSelf: [0, 1], deadSee: [0, 1], auto: [0, 1], vote: ['half', 'most'], talk: [0, 60, 120, 180, 300], narrator: [''].concat(Object.keys(s.claims || {})) }
        }[g];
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
  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.Games = make(root.Engine, root.Poker, root.Tala, root.Sam, root.TienLen, root.Uno, root.MaSoi, root.TranhKe, root.BauCua, root.Spy, root.MatMa);
})(this);
