/* Đua Trâu: stub, replaced by the builder. Pure state machine on the room (s.dl). */
(function (root) {
  'use strict';
  function make(E) {
    const DEFAULTS = {};
    function start(s) { s.dl = { stage: 'play' }; s.phase = 'play'; }
    function again(s) { delete s.dl; s.phase = 'lobby'; }
    function act() { return 'Chưa có'; }
    return { DEFAULTS, OPTS_OK: {}, start, again, act, tick: () => false, needed: () => [], botMove: () => null, kick() {}, due: () => [], view: (s, name) => Object.assign(E.view(s, name), { dl: s.dl }) };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.DuaTrau = make(root.Engine);
})(this);
