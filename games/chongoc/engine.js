/* Chợ Ngọc: stub, replaced by the builder. Pure state machine on the room (s.cq). */
(function (root) {
  'use strict';
  function make(E) {
    const DEFAULTS = {};
    function start(s) { s.cq = { stage: 'play' }; s.phase = 'play'; }
    function again(s) { delete s.cq; s.phase = 'lobby'; }
    function act() { return 'Chưa có'; }
    return { DEFAULTS, OPTS_OK: {}, start, again, act, tick: () => false, needed: () => [], botMove: () => null, kick() {}, due: () => [], view: (s, name) => Object.assign(E.view(s, name), { cq: s.cq }) };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.ChoNgoc = make(root.Engine);
})(this);
