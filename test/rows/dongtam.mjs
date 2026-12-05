// Đồng Tâm shots: [file, group, title, note, scene, 'phone'|'tv', extra, steps]
const P = 'phone', T = 'tv', ME = '&room=DEMO&cid=c0', TV = '&host&code=DEMO';
const G = 'Đồng Tâm — phone', GT = 'Đồng Tâm — big screen';
const click = sel => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('missing ${sel}'); e.click(); })()`;
const opts = `document.querySelector('.pk-opts') && document.querySelector('.pk-opts').scrollIntoView({ block: 'center' })`;
const go = ms => [`window.__dtGo()`, 'WAIT:' + Math.max(60, ms - 200), `window.__dtAt(${ms})`];
export default [
  ['dt01-lobby', G, 'Waiting room set to Đồng Tâm', 'One option: Số màn (Ngắn / Đủ), with the table it gives.', 'dtlobby', P, ME, [opts]],
  ['dt02-lobby-2', G, 'Waiting room: 2 players, full run', '', 'dtlobby2', P, ME, [opts]],
  ['dt03-sync', G, 'Màn 1: touch in', 'Your card glows with a ripple: touch it to be ready. Mít and Linh have ✓.', 'dtsync', P, ME, []],
  ['dt04-sync3', G, 'Màn 3: touched in, waiting for Erik', 'The reward for clearing it shows in the plate.', 'dtsync3', P, ME, []],
  ['dt05-count', G, '3 · 2 · 1', '', 'dtcount', P, ME, ['WAIT:200']],
  ['dt06-play', G, 'Playing: your lowest card big', 'The lake with the pile; the others with their card counts; your lowest card is the tap target, the rest small.', 'dtplay', P, ME, []],
  ['dt07-play-hot', G, 'Your card is close', 'Your card glows pink and the spirit sweats.', 'dtplayhot', P, ME, []],
  ['dt08-lay', G, 'You lay your card (live)', 'The card flies from your hand to the lake, a ripple.', 'dtplay', P, ME, [click('[data-act=dt-play]'), 'WAIT:180']],
  ['dt09-fail', G, 'The crack: Erik laid too high', 'The crack medallion, the lower cards still held (whose), −1 sen; a shake.', 'dtfail', P, ME, go(1500)],
  ['dt10-fail-me', G, 'The crack: you laid too high', '', 'dtfailme', P, ME, go(1500)],
  ['dt11-fail-last', G, 'The last sen breaks', '', 'dtfaillast', P, ME, go(1500)],
  ['dt12-vote', G, 'Erik strikes the chuông', 'Thôi / Đồng ý; who agreed so far.', 'dtvote', P, ME, ['WAIT:400']],
  ['dt13-vote-me', G, 'You struck it: waiting for the others', 'Left slot: Thôi takes it back.', 'dtvoteme', P, ME, ['WAIT:400']],
  ['dt14-calm', G, 'The chuông rings: the lowest cards turn up', '', 'dtcalm', P, ME, go(1500)],
  ['dt15-clear', G, 'A perfect màn: lanterns, +1 sen', '', 'dtclear', P, ME, go(1400)],
  ['dt16-clear-ok', G, 'Màn cleared after a crack, +1 chuông', '', 'dtclearok', P, ME, go(1400)],
  ['dt17-empty', G, 'You are out of cards', '', 'dtempty', P, ME, []],
  ['dt18-idle', G, 'A long silence: the AFK badge', 'The corner badge: the lowest card on the table plays itself at zero.', 'dtidle', P, ME, []],
  ['dt19-play2', G, '2 players, màn 9 of 12', 'The biggest hand.', 'dtplay2', P, ME, []],
  ['dt20-play3', G, '3 players, cards thrown out', '', 'dtplay3', P, ME, []],
  ['dt21-end', G, 'The end: Đồng Tâm!', 'The màn track (perfect ones glow), the closest calls, the biggest crack, who laid the most.', 'dtend', P, ME, ['WAIT:5000']],
  ['dt21b-end-mid', G, 'The end, rolling in', '', 'dtend', P, ME, ['WAIT:1300']],
  ['dt22-end-lose', G, 'The end: out of sen', '', 'dtendlose', P, ME, ['WAIT:5000']],
  ['dt23-end-2', G, 'The end at 2 players (12 màn)', '', 'dtend2', P, ME, ['WAIT:6000']],
  ['dt24-end-2-lose', G, 'The end at 2: lost', '', 'dtend2lose', P, ME, ['WAIT:6000']],
  ['dt25-rules', G, 'Rules', '', 'dtplay', P, ME, [click('[data-act=dt-guide]'), 'WAIT:300']],
  ['dt26-rerender', G, 'A re-render mid-crack (nothing replays)', 'Three forced broadcasts during the crack.', 'dtfail', P, ME, [`window.__dtGo()`, 'WAIT:700', `window.__fake.broadcast()`, `window.__fake.broadcast()`, 'WAIT:100', `window.__fake.broadcast()`, `(() => { const a = document.querySelector('.dt-lw').getAnimations()[0]; if (a && a.currentTime < 600) throw new Error('the crack restarted'); })()`]],
  ['dt50-tv-sync', GT, 'Big screen: touch in', '', 'dtsync3', T, TV, []],
  ['dt51-tv-count', GT, 'Big screen: 3 · 2 · 1', '', 'dtcount', T, TV, ['WAIT:200']],
  ['dt52-tv-play', GT, 'Big screen: the lake', 'The pile huge in the middle; everyone down both sides with their cards face down.', 'dtplay', T, TV, []],
  ['dt53-tv-fail', GT, 'Big screen: the crack', '', 'dtfail', T, TV, go(1500)],
  ['dt54-tv-vote', GT, 'Big screen: the chuông', '', 'dtvote', T, TV, ['WAIT:400']],
  ['dt55-tv-calm', GT, 'Big screen: the lowest cards turn up', '', 'dtcalm', T, TV, go(1500)],
  ['dt56-tv-clear', GT, 'Big screen: a perfect màn', '', 'dtclear', T, TV, go(1300)],
  ['dt57-tv-2', GT, 'Big screen: 2 players', '', 'dtplay2', T, TV, []],
  ['dt58-tv-3', GT, 'Big screen: 3 players', '', 'dtplay3', T, TV, []],
  ['dt59-tv-end', GT, 'Big screen: the end', '', 'dtend', T, TV, ['WAIT:5000']],
  ['dt60-tv-end-lose', GT, 'Big screen: the end, lost', '', 'dtendlose', T, TV, ['WAIT:5000']]
];
