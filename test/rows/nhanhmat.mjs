// Nhanh Mắt shots: [file, group, title, note, scene, 'phone'|'tv', extra, steps]
const P = 'phone', T = 'tv', ME = '&room=DEMO&cid=c0', TV = '&host&code=DEMO';
const G = 'Nhanh Mắt — phone', GT = 'Nhanh Mắt — big screen';
const click = sel => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('missing ${sel}'); e.click(); })()`;
const opts = `document.querySelector('.pk-opts') && document.querySelector('.pk-opts').scrollIntoView({ block: 'center' })`;
export default [
  ['nm01-lobby', G, 'Waiting room set to Nhanh Mắt', 'One option: Kiểu chơi (Gom bài / Xả bài), with one line on how you win.', 'nmlobby', P, ME, [opts]],
  ['nm02-lobby-xa', G, 'Waiting room: 8 players, Xả bài', '', 'nmlobbyxa', P, ME, [opts]],
  ['nm03-count', G, '3 · 2 · 1', 'Both cards face down; the count over the centre card; then both flip at once.', 'nmcount', P, ME, [`window.__nmCount()`, `window.__nmAt(450)`]],
  ['nm04-race', G, 'The race: find the match', 'Your card big at the bottom, the centre card with the others down both sides. Tap the symbol your card shares with the centre.', 'nmrace', P, ME, []],
  ['nm05-tap-right', G, 'You tap the match (live)', 'The symbol pops at once; the burst on both cards; +1 and the time.', 'nmlive', P, ME, [`window.__nmKeep(); window.__nmTap(true)`, `window.__nmAt(220)`]],
  ['nm06-won-me', G, 'You won the card', 'The centre card drops into your hand and becomes your card; the match glows.', 'nmwonme', P, ME, [`window.__nmGo()`, 'WAIT:60', `window.__nmAt(560)`]],
  ['nm07-won-other', G, 'Someone was faster', 'The match glows on the centre card, then it flies to Linh; your card shows where its match was.', 'nmwonother', P, ME, [`window.__nmGo()`, 'WAIT:60', `window.__nmAt(300)`]],
  ['nm07b-won-other-fly', G, 'Someone was faster: the card flies', '', 'nmwonother', P, ME, [`window.__nmGo()`, 'WAIT:60', `window.__nmAt(560)`]],
  ['nm08-miss', G, 'A wrong tap (live)', 'Red on the symbol, the card shakes, Khựng! with the 1 s bar; a buzz.', 'nmlive', P, ME, [`window.__nmTap(false)`, 'WAIT:60', `window.__nmAt(200)`]],
  ['nm09-frozen', G, 'Frozen', '', 'nmfrozen', P, ME, [`window.__nmFz()`]],
  ['nm10-frozen-others', G, 'Others frozen (8 players)', 'A red ✗ on their faces.', 'nmfrozenothers', P, ME, [`window.__nmFz()`]],
  ['nm11-xa', G, 'Xả bài: the race', 'Counts are cards left; your card goes to the centre when you win.', 'nmxa', P, ME, []],
  ['nm12-xa-won', G, 'Xả bài: Erik\'s card lands on the centre', '', 'nmxawon', P, ME, [`window.__nmGo()`, 'WAIT:60', `window.__nmAt(170)`]],
  ['nm13-xa-won-me', G, 'Xả bài: your card flies up', 'Your next card rises in its place.', 'nmxawonme', P, ME, [`window.__nmGo()`, 'WAIT:60', `window.__nmAt(200)`]],
  ['nm14-race-8', G, '8 players: the race', 'The crowded case: 7 others, 4 + 3 down the sides.', 'nmrace8', P, ME, []],
  ['nm15-race-2', G, '2 players', '', 'nmrace2', P, ME, []],
  ['nm16-xa-8', G, 'Xả bài at 8', '', 'nmxa8', P, ME, []],
  ['nm17-last', G, 'The last card lands', 'The winning card plays out before the end screen.', 'nmlast', P, ME, [`window.__nmGo()`, 'WAIT:60', `window.__nmAt(700)`]],
  ['nm18-end-mid', G, 'The end: the ranking rolls in', 'Last place first.', 'nmend', P, ME, ['WAIT:1500']],
  ['nm19-end', G, 'The end', 'The winner with rays and a crown, the ranking, the race strip (who won each card), the fastest eyes, the streak, the most frozen; Về phòng + Ván nữa.', 'nmend', P, ME, ['WAIT:5000']],
  ['nm20-end-lose', G, 'The end: you lost', '', 'nmendlose', P, ME, ['WAIT:5000']],
  ['nm21-end-xa', G, 'The end: Xả bài', '', 'nmendxa', P, ME, ['WAIT:5000']],
  ['nm22-end-8', G, 'The end at 8', '', 'nmend8', P, ME, ['WAIT:6000']],
  ['nm23-end-2', G, 'The end at 2', '', 'nmend2', P, ME, ['WAIT:5000']],
  ['nm24-rules', G, 'Rules', 'Two real cards side by side with their one shared symbol glowing.', 'nmrace', P, ME, [click('[data-act=nm-guide]'), 'WAIT:300']],
  ['nm25-rerender', G, 'A re-render mid-win (nothing replays)', 'Three forced broadcasts while the card flies.', 'nmwonother', P, ME, [`window.__nmGo()`, 'WAIT:400', `window.__fake.broadcast()`, `window.__fake.broadcast()`, 'WAIT:100', `window.__fake.broadcast()`, 'WAIT:150', `(() => { const a = document.querySelector('.nm-ccard.nm-out').getAnimations()[0]; if (!a || a.currentTime < 400) throw new Error('the flight restarted'); window.__nmAt(a.currentTime); })()`]],
  ['nm50-tv-count', GT, 'Big screen: 3 · 2 · 1', '', 'nmcount', T, TV, [`window.__nmCount()`, `window.__nmAt(450)`]],
  ['nm51-tv-race', GT, 'Big screen: the race', 'The centre card huge; everyone down both sides with their own card and count.', 'nmrace', T, TV, []],
  ['nm52-tv-won', GT, 'Big screen: Linh was fastest', 'The match glows, then the card flies to Linh.', 'nmwonother', T, TV, [`window.__nmGo()`, 'WAIT:60', `window.__nmAt(300)`]],
  ['nm52b-tv-won-fly', GT, 'Big screen: the card flies', '', 'nmwonother', T, TV, [`window.__nmGo()`, 'WAIT:60', `window.__nmAt(560)`]],
  ['nm53-tv-xa', GT, 'Big screen: Xả bài, a card lands', '', 'nmxawon', T, TV, [`window.__nmGo()`, 'WAIT:60', `window.__nmAt(170)`]],
  ['nm54-tv-8', GT, 'Big screen: 8 players', '', 'nmrace8', T, TV, []],
  ['nm55-tv-frozen', GT, 'Big screen: two frozen', '', 'nmfrozenothers', T, TV, [`window.__nmFz()`]],
  ['nm56-tv-2', GT, 'Big screen: 2 players', '', 'nmrace2', T, TV, []],
  ['nm57-tv-end', GT, 'Big screen: the end', '', 'nmend', T, TV, ['WAIT:5000']],
  ['nm58-tv-end-8', GT, 'Big screen: the end at 8', '', 'nmend8', T, TV, ['WAIT:6000']]
];
