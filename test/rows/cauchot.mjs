// Câu Chốt shots: [file, group, title, note, scene, 'phone'|'tv', extra, steps]
const P = 'phone', T = 'tv', ME = '&room=DEMO&cid=c0', TV = '&host&code=DEMO';
const G = 'Câu Chốt — phone', GT = 'Câu Chốt — big screen';
const click = sel => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('missing ${sel}'); e.click(); })()`;
export default [
  ['cc01-pick', G, 'Pick an answer', '', 'ccpick', P, ME, []],
  ['cc02-picked', G, 'One card picked', '', 'ccpick', P, ME, [click('[data-act=cc-card]')]],
  ['cc03-rules', G, 'Rules', '', 'ccpick', P, ME, [click('[data-act=cc-guide]')]],
  ['cc04-judge', G, 'Someone else judges', '', 'ccjudge', P, ME, []],
  ['cc05-judge-me', G, 'You judge', '', 'ccjudgeme', P, ME, []],
  ['cc06-show', G, 'The winner', '', 'ccshow', P, ME, []],
  ['cc07-end', G, 'Game over', '', 'ccend', P, ME, []],
  ['cc10-tv-pick', GT, 'Picking', '', 'ccpick', T, TV, []],
  ['cc11-tv-judge', GT, 'Judging', '', 'ccjudge', T, TV, []],
  ['cc12-tv-show', GT, 'The winner', '', 'ccshow', T, TV, []],
  ['cc13-tv-end', GT, 'Game over', '', 'ccend', T, TV, []]
];
