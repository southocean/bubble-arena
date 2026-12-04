// Giang Hồ shots: [file, group, title, note, scene, 'phone'|'tv', extra, steps]
const P = 'phone', T = 'tv', ME = '&room=DEMO&cid=c0', TV = '&host&code=DEMO';
const GP = 'Giang Hồ — phone', GT = 'Giang Hồ — big screen';
const click = sel => `(() => { const e = ${sel}; if (!e) throw new Error('missing'); e.click(); })()`;
const cardT = t => `document.querySelector('.gh-hand .gh-card.t-${t}')`;
const seat = n => `document.querySelector('.gh-seat[data-n="${n}"]')`;
const PEEK = `window.GiangHoUI._peek(true)`;
const act = (n, m) => `window.__fake.act(${JSON.stringify(n)}, ${m})`;
const play = (n, t, to, what) => act(n, `{ type: 'play', id: window.__ghid(${JSON.stringify(n)}, '${t}')${to ? `, to: ${JSON.stringify(to)}` : ''}${what ? `, what: '${what}'` : ''} }`);
const resp = (n, t) => act(n, t ? `{ type: 'resp', ids: [window.__ghid(${JSON.stringify(n)}, '${t}')] }` : `{ type: 'resp', ids: [] }`);
// the guard: the game view must be up (not the landing, not a half-built header) before any step or the shot
const READY = ['WAIT:500', `(() => { if (!document.querySelector('.pk-ph.gh, .gh-tv, .pk-opts')) throw new Error('game view not up'); })()`];
const rows = [
  ['h01-lobby', GP, 'Waiting room set to Giang Hồ', 'Turn clock and heroes on/off; seat order matters (distance), so it is shown.', 'ghlobby', P, ME, [`document.querySelector('.pk-opts') && document.querySelector('.pk-opts').scrollIntoView({ block: 'center' })`]],
  ['h02-pick', GP, 'Pick 1 of 2 heroes', 'One status: Chạm một nhân vật để chọn. Hold the role card itself to peek.', 'ghpick', P, ME, []],
  ['h03-pick-peek', GP, 'Holding the role card', 'Phản Đồ: the card turns over in place, let go and it hides.', 'ghpick', P, ME, [PEEK]],
  ['h04-pick-mc', GP, 'Minh Chủ picks', 'Minh Chủ is open from the start (+1 máu shown on the hero hearts).', 'ghpickmc', P, ME, []],
  ['h05-picked', GP, 'Picked, waiting for the table', 'Chờ … names who is left; the clock says what happens then.', 'ghpicked', P, ME, []],
  ['h06-turn', GP, 'My turn', 'Seats: hearts, a card back with the count, gear as mini cards (range big), the distance (round, gold = in range).', 'ghturn', P, ME, []],
  ['h07-aim-chem', GP, 'Chém picked: the seats in range light up', 'Tap a lit seat to aim.', 'ghturn', P, ME, [click(cardT('chem'))]],
  ['h07b-aim-linh', GP, 'Chém aimed at Linh', 'The hint names her hero; the bar is one wide Chém Linh; the ✕ clears it.', 'ghturn', P, ME, [click(cardT('chem')), click(seat('Linh'))]],
  ['h08-use', GP, 'Tình Báo picked: Dùng', 'No target: Dùng (or tap the card again).', 'ghturn', P, ME, [click(cardT('tinhbao'))]],
  ['h09-trom-pick', GP, 'Trộm on Mít: hand or gear?', 'Hint: Trộm lá nào của Mít? Mít is marked; the bar is one wide Trộm button; the ✕ clears it.', 'ghturn', P, ME, [click(cardT('trom')), click(seat('Mít'))]],
  ['h09b-trom-chosen', GP, 'Trộm: the Thương chosen', '', 'ghturn', P, ME, [click(cardT('trom')), click(seat('Mít')), click(`document.querySelector('.gh-take[data-what=w]')`)]],
  ['h10-hit', GP, 'Mít chém me: Đỡ or Chịu đòn', 'The answer is the bar with a 10 s clock; the Đỡ in hand glows.', 'ghhit', P, ME, []],
  ['h11-hit-nodo', GP, 'Chém with no Đỡ in hand', 'Only Chịu đòn.', 'ghhitnodo', P, ME, []],
  ['h12-amkhi', GP, 'Ám Khí: everyone answers at once', 'The Ám Khí stays on the pile; Erik blocked (🛡️ chip, line faded).', 'ghamkhi', P, ME, []],
  ['h13b-duel-moment', GP, 'Erik thách Quyết Đấu', 'Both portraits face off in one big moment; the table shakes.', 'ghduelgo', P, ME, [play('Erik', 'quyetdau', 'Nam'), 'WAIT:700']],
  ['h13-duel', GP, 'Quyết Đấu with Võ Sư: 2 Chém a time', 'Bạn phải ra 2 Chém; clock: Hết giờ: chịu thua.', 'ghduel', P, ME, []],
  ['h14-wait', GP, 'Someone else’s turn', 'Linh is dead: role chip, 💀 lượt 4. The hand rests (dimmed).', 'ghwait', P, ME, []],
  ['h15-discard', GP, 'Discard down to máu', 'Tap cards to mark them; Bỏ 3 lá when the count is right.', 'ghdiscard', P, ME, [click(cardT('pha'))]],
  ['h16-thief', GP, 'Đạo Tặc draws: steal from a seat or the deck', '', 'ghthief', P, ME, []],
  ['h17-monk', GP, 'Hòa Thượng: Thiền (2 cards for 1 máu)', 'Only Thiền (the ✕ on the line cancels).', 'ghmonk', P, ME, [click(`document.querySelector('[data-act=gh-monk]')`), click(cardT('trom')), click(cardT('kiem'))]],
  ['h18-dead', GP, 'Fallen: my role face up, guessing the others', 'Tap a living seat to cycle a guess; scored at the end.', 'ghdeadguess', P, ME, []],
  ['h19-kill', GP, 'The killing blow', 'Opaque banner over a dimmed table; the +3 reward comes after it.', 'ghkill', P, ME, [resp('Linh'), 'WAIT:900']],
  ['h19b-reward', GP, 'The reward after the banner', 'Three cards fly from the deck into my hand.', 'ghkill', P, ME, [resp('Linh'), 'WAIT:3500']],
  ['h20-end-pd', GP, 'The end: Phản Đồ win (mine)', 'Every role, the kills in order, the best moments; Về phòng (30 s) + Ván nữa in the bar.', 'ghend', P, ME, ['WAIT:600']],
  ['h21-end-mc', GP, 'The end: Minh Chủ wins (Mít’s phone)', '', 'ghendmc', P, '&room=DEMO&cid=c1', ['WAIT:600']],
  ['h21b-end-lose', GP, 'The end: I lost', 'Grey rain over the story for a few seconds, a groan.', 'ghendmc', P, ME, ['WAIT:900']],
  ['h21c-end-md', GP, 'The end: Ma Đầu alone', 'Its own splash: the demon behind the title, purple smoke.', 'ghendmd', P, '&room=DEMO&cid=c2', ['WAIT:900']],
  ['h22-rules', GP, 'Rules', 'Role counts as a table.', 'ghturn', P, ME, [click(`document.querySelector('[data-act=gh-guide]')`)]],
  ['h23-seven', GP, '7 players', '', 'ghturn7', P, ME, []],
  ['h24-peek', GP, 'Holding the role card mid-game', 'One reveal: the panel over the table.', 'ghturn', P, ME, [PEEK]],
  ['h25-other-hit', GP, 'Mít chém Linh (on my phone)', 'Quiet: the line, the caption, Linh pulses; my bar says Linh đang đỡ.', 'ghother', P, ME, []],
  ['h26-loan', GP, 'Loạn Chiến: I must answer with Chém', 'Linh already answered (🛡️ chip).', 'ghloan', P, ME, []],
  ['h27-pha-me', GP, 'Mít phá my Kiếm', 'The Kiếm flies from my seat to the pile.', 'ghphame', P, ME, [play('Mít', 'pha', 'Nam', 'w'), 'WAIT:250']],
  ['h28-steal-me', GP, 'Mít trộm a card from me', 'A card back flies from my seat to Mít.', 'ghstealme', P, ME, [play('Mít', 'trom', 'Nam', 'hand'), 'WAIT:250']],
  ['h29b-equipped', GP, 'Kiếm equipped', 'Range 2 on the mini card; my range in the hint.', 'ghequip', P, ME, [click(cardT('kiem')), click(`document.querySelector('[data-act=gh-use]')`), 'WAIT:900']],
  ['h30-thany', GP, 'Thần Y: Rượu for Linh', 'Full máu: Rượu needs a target; Linh aimed, hint shows her hero.', 'ghthany', P, ME, [click(cardT('ruou')), click(seat('Linh'))]],
  ['h31-tiec', GP, 'Huy opens Tiệc Rượu', '+1 on every seat that was hurt.', 'ghtiec', P, ME, [play('Huy', 'tiecruou'), 'WAIT:700']],
  ['h32-rescue', GP, 'Thoát chết!', 'At 0 máu my Rượu Thuốc saves me.', 'ghrescue', P, ME, [play('Mít', 'chem', 'Nam'), resp('Nam'), 'WAIT:500']],
  ['h33-mc-death', GP, 'Minh Chủ falls', 'The banner over the table; the end follows.', 'ghmcdeath', P, ME, [play('Linh', 'chem', 'Mít'), resp('Mít'), 'WAIT:1100']],
  ['h34-mc-kills-hp', GP, 'Minh Chủ kills his Hộ Pháp', 'Banner, then Mất hết bài on Mít.', 'ghmchp', P, ME, [play('Mít', 'chem', 'Huy'), resp('Huy'), 'WAIT:3600']],
  ['h35-four', GP, '4 players', '', 'ghturn4', P, ME, []],
  ['h36-noheroes', GP, 'Heroes off', 'Everyone is Hiệp Khách: the seats show the players’ own avatars.', 'ghnoheroes', P, ME, []],
  ['h37-spectator', GP, 'Spectator (not in the game)', '', 'ghturn', P, '&room=DEMO', []],
  ['h40-tv-lobby', GT, 'Big screen: waiting room', '', 'ghlobby', T, TV, []],
  ['h41-tv-pick', GT, 'Big screen: picking heroes', '', 'ghpicked', T, TV, []],
  ['h42-tv-turn', GT, 'Big screen: a turn', 'Hero name + power under every seat; clock on top; log bottom left.', 'ghwait', T, TV, []],
  ['h43-tv-hit', GT, 'Big screen: Mít chém Nam', '', 'ghhit', T, TV, []],
  ['h44-tv-amkhi', GT, 'Big screen: Ám Khí', '', 'ghamkhi', T, TV, []],
  ['h45-tv-kill', GT, 'Big screen: the killing blow', '', 'ghkill', T, TV, [resp('Linh'), 'WAIT:900']],
  ['h46-tv-end', GT, 'Big screen: the end', 'Big title across the top, then three columns.', 'ghend', T, TV, ['WAIT:600']],
  ['h47-tv-seven', GT, 'Big screen: 7 players', '', 'ghturn7', T, TV, []],
  ['h48-tv-duel', GT, 'Big screen: Quyết Đấu', '', 'ghduel', T, TV, []],
  ['h49-tv-discard', GT, 'Big screen: Nam discards', '', 'ghdiscard', T, TV, []],
  ['h50-tv-end-md', GT, 'Big screen: Ma Đầu alone', '', 'ghendmd', T, TV, ['WAIT:600']],
  ['h51-tv-draw', GT, 'Big screen: a draw in flight', 'Cards fly from the deck one by one; the deck count drops as each leaves.', 'ghturn', T, TV, [act('Nam', `{ type: 'play', id: window.__ghid('Nam', 'tinhbao') }`), 'WAIT:150']]
];
export default rows.map(r => r.slice(0, 7).concat([READY.concat(r[7])]));
