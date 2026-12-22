const P = 'phone', T = 'tv', ME = '&room=DEMO&cid=c0', TV = '&host&code=DEMO', G = 'Cướp Quà — phone', B = 'Cướp Quà — big screen';
export default [
  ['gq01-wrap', G, 'Write a hint', '', 'gqwrap', P, ME, []],
  ['gq02-turn', G, 'Your turn', '', 'gqturn', P, ME, []],
  ['gq03-pick', G, 'One picked', '', 'gqturn', P, ME, [`document.querySelector('[data-act=gq-sel]').click()`]],
  ['gq04-open', G, 'A box opens', '', 'gqopen', P, ME, []],
  ['gq05-steal', G, 'A robbery', '', 'gqsteal', P, ME, []],
  ['gq06-end', G, 'Who takes whose', '', 'gqend', P, ME, []],
  ['gq07-rules', G, 'Rules', '', 'gqturn', P, ME, [`document.querySelector('[data-act=gq-guide]').click()`]],
  ['gq10-tv-turn', B, 'Choosing', '', 'gqturn', T, TV, []],
  ['gq11-tv-open', B, 'A box opens', '', 'gqopen', T, TV, []],
  ['gq12-tv-end', B, 'Who takes whose', '', 'gqend', T, TV, []]
];
