/* Nhà Ma: stub, replaced by the builder. Pure state machine on the room (s.nh). */
(function (root) {
  'use strict';
  function make(E) {
    const DEFAULTS = {};
    function start(s) { s.nh = { stage: 'play' }; s.phase = 'play'; }
    function again(s) { delete s.nh; s.phase = 'lobby'; }
    function act() { return 'Chưa có'; }
    return { DEFAULTS, OPTS_OK: {}, start, again, act, tick: () => false, needed: () => [], botMove: () => null, kick() {}, due: () => [], view: (s, name) => Object.assign(E.view(s, name), { nh: s.nh }) };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.NhaMa = make(root.Engine);
})(this);
