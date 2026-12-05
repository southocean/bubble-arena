/* Tam Quốc: stub, replaced by the builder. Pure state machine on the room (s.tq). */
(function (root) {
  'use strict';
  function make(E) {
    const DEFAULTS = {};
    function start(s) { s.tq = { stage: 'play' }; s.phase = 'play'; }
    function again(s) { delete s.tq; s.phase = 'lobby'; }
    function act() { return 'Chưa có'; }
    return { DEFAULTS, OPTS_OK: {}, start, again, act, tick: () => false, needed: () => [], botMove: () => null, kick() {}, due: () => [], view: (s, name) => Object.assign(E.view(s, name), { tq: s.tq }) };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.TamQuoc = make(root.Engine);
})(this);
