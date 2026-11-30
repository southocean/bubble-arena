/* Bubble Arena — the game router. One room, one lobby (names, seats, host: games/phao/engine.js keeps those),
   and whichever game the room is set to runs on top. Works in the browser (window.Games) and on the server. */
(function (root) {
  'use strict';
  function make(E, P) {
    const LIST = ['phao', 'poker'];
    const G = s => (s.gameId === 'poker' ? P : E);
    return {
      LIST,
      id: s => (s.gameId === 'poker' ? 'poker' : 'phao'),
      view(s, name, now) {
        const v = (s.gameId === 'poker' && s.phase !== 'lobby' && s.pk) ? P.view(s, name, now) : E.view(s, name, now);
        v.gameId = s.gameId === 'poker' ? 'poker' : 'phao';
        v.pkOpts = Object.assign({}, P.DEFAULTS, s.pkOpts || {});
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
        if (s.phase === 'over') G(s).again(s);
        s.gameId = g;
        return null;
      },
      setPokerOpts(s, o) {
        if (s.phase === 'play') return 'Change this between games';
        o = o || {};
        const cur = Object.assign({}, P.DEFAULTS, s.pkOpts || {});
        if ([500, 1000, 2000, 5000].indexOf(+o.stack) >= 0) cur.stack = +o.stack;
        if (P.SPEEDS[o.speed] != null) cur.speed = o.speed;
        if ([20, 40, 60].indexOf(+o.turnSec) >= 0) cur.turnSec = +o.turnSec;
        s.pkOpts = cur;
        return null;
      }
    };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.Games = make(root.Engine, root.Poker);
})(this);
