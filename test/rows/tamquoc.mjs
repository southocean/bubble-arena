// Tam Quốc shots: [file, group, title, note, scene, 'phone'|'tv', extra, steps]
const P = 'phone', T = 'tv', ME = '&room=DEMO&cid=c0', TV = '&host&code=DEMO';
const GP = 'Tam Quốc — phone', GT = 'Tam Quốc — big screen';
const click = sel => `(() => { const e = ${sel}; if (!e) throw new Error('missing'); e.click(); })()`;
const cardT = t => `document.querySelector('.tq-hand .tq-card.t-${t}')`;
const seat = n => `document.querySelector('.tq-seat[data-n="${n}"]')`;
const PEEK = `window.TamQuocUI._peek(true)`;
const act = (n, m) => `window.__fake.act(${JSON.stringify(n)}, ${m})`;
const play = (n, t, to, what) => act(n, `{ type: 'play', id: window.__tqid(${JSON.stringify(n)}, '${t}')${to ? `, to: ${JSON.stringify(to)}` : ''}${what ? `, what: '${what}'` : ''} }`);
const resp = (n, t, k) => act(n, t ? `{ type: 'resp', ids: window.__tqids(${JSON.stringify(n)}, '${t}', ${k || 1}) }` : `{ type: 'resp', ids: [] }`);
const end = n => act(n, `{ type: 'end' }`);
// the lightning's roll, fixed for the shot: 0 strikes, .99 passes
const ROLL = r => `Math.random = () => ${r}`;
// the move's beat runs out now (the shots page has no clock): the cards are swept to the pile
const BEAT = `(() => { const F = window.__fake, pd = F.S.tq.pend; if (pd && pd.doneAt) { window.TamQuoc.tick(F.S, pd.doneAt + 1); F.broadcast(); } })()`;
const LATER = (ms, expr) => `setTimeout(() => { ${expr} }, ${ms})`;
const RESP = click(`document.querySelector('[data-act=tq-resp]:not([data-no])')`);
const READY = ['WAIT:500', `(() => { if (!document.querySelector('.pk-ph.tq, .tq-tv, .pk-opts')) throw new Error('game view not up'); })()`];
const rows = [
  ['tq01-lobby', GP, 'Waiting room set to Tam Quốc', 'One option: the turn clock (Tắt / 30s / 45s / 60s). Seat order matters (distance).', 'tqlobby', P, ME, [`document.querySelector('.pk-opts') && document.querySelector('.pk-opts').scrollIntoView({ block: 'center' })`]],
  ['tq02-pick', GP, 'Pick 1 of 2 generals', 'Each tile: art, name, máu, the skill in gold and one line. Hold the role card to peek.', 'tqpick', P, ME, []],
  ['tq03-pick-peek', GP, 'Holding the role card', 'Phản Tặc: the card turns over in place, let go and it hides.', 'tqpick', P, ME, [PEEK]],
  ['tq04-pick-mc', GP, 'Chúa Công picks', 'Chúa Công is open from the start (+1 máu on the hearts).', 'tqpickmc', P, ME, []],
  ['tq05-picked', GP, 'Picked, waiting for the table', '', 'tqpicked', P, ME, []],
  ['tq05b-pick-done', GP, 'Everyone has picked: the beat', 'Every seat ✓ for 0.9 s; then the deal.', 'tqpickdone', P, ME, []],
  ['tq05c-pick8', GP, '8 players: the general is handed over', '8 generals, 8 players: one each, given at once (no fake choice); a beat, then the deal.', 'tqpick8', P, ME, []],
  ['tq06-turn', GP, 'My turn (Quan Vũ)', 'Jade hearts, card count, one weapon chip with its range big, Giáp; the general under each name; no distance badges until aiming.', 'tqturn', P, ME, []],
  ['tq07-aim-sat', GP, 'Sát picked: the seats in range light up', '', 'tqturn', P, ME, [click(cardT('sat'))]],
  ['tq07b-aim-linh', GP, 'Sát aimed at Mít', 'The hint names the general; the button just says Sát.', 'tqturn', P, ME, [click(cardT('sat')), click(seat('Mít'))]],
  ['tq08-ruou', GP, 'Rượu picked: Uống', '', 'tqturn', P, ME, [click(cardT('ruou'))]],
  ['tq08b-wine', GP, 'Drunk: the cup on my seat, the next Sát costs 2', '', 'tqwine', P, ME, [click(cardT('sat')), click(seat('Linh'))]],
  ['tq09-trom-pick', GP, 'Trộm on Mít: hand or gear?', '', 'tqturn', P, ME, [click(cardT('trom')), click(seat('Mít'))]],
  ['tq10-hit', GP, 'Mít Sát me: Né or Chịu đòn', 'The Né in hand glows; the bar wears the clock.', 'tqhit', P, ME, []],
  ['tq10b-ne-line', GP, 'Sát and Né on the line', '', 'tqhit', P, ME, [RESP, 'WAIT:150']],
  ['tq10c-sweep', GP, 'Swept to the pile', '', 'tqhit', P, ME, [RESP, 'WAIT:400', LATER(380, BEAT)]],
  ['tq11-hit-none', GP, 'Sát with no Né in hand', 'Only Chịu đòn.', 'tqhitnone', P, ME, []],
  ['tq12-quanvu', GP, 'Quan Vũ’s Sát: I must play 2 Né', 'The caption and the button both say Ra 2 Né.', 'tqquanvu', P, ME, []],
  ['tq12b-quanvu-skill', GP, 'Quan Vũ’s Uy Chấn fires', 'The golden swirl and the skill name on his seat.', 'tqturn', P, ME, [LATER(0, play('Nam', 'sat', 'Mít')), 'WAIT:100']],
  ['tq13-trieu', GP, 'Triệu Vân answers a Sát with a Sát', 'Long Thương: his Sát glows as a Né; the button shows the Sát.', 'tqtrieu', P, ME, []],
  ['tq13b-trieu-skill', GP, 'Long Thương fires on the answer', 'The skill swirl on my seat as the Sát goes out as a Né.', 'tqtrieu', P, ME, [RESP, 'WAIT:200']],
  ['tq14-heavy', GP, 'Hứa Chử drank: his Sát costs 3', 'Caption −3; the heavy slash.', 'tqheavy', P, ME, []],
  ['tq14b-heavy-hit', GP, 'The −3 lands', 'The juice ladder top: megaBoom, the big red −3.', 'tqheavygo', P, ME, [play('Mít', 'sat', 'Nam'), resp('Nam'), 'WAIT:250']],
  ['tq15-muaten', GP, 'Mưa Tên: everyone answers at once', 'Erik dodged (💨 chip).', 'tqmuaten', P, ME, []],
  ['tq15b-muaten-moment', GP, 'Mưa Tên: the big moment', 'The arrow volley art over a dimmed table.', 'tqmuatengo', P, ME, [play('Huy', 'muaten'), 'WAIT:500']],
  ['tq15c-muaten-done', GP, 'Mưa Tên: every answer in', '', 'tqmuatendone', P, ME, []],
  ['tq16-duel-moment', GP, 'Erik thách Quyết Đấu', '', 'tqduelgo', P, ME, [play('Erik', 'quyetdau', 'Nam'), 'WAIT:700']],
  ['tq16b-duel', GP, 'Quyết Đấu: ra Sát or lose', '', 'tqduel', P, ME, []],
  ['tq17-wait', GP, 'Someone else’s turn', 'Linh is dead; Huy has the Sấm Sét crackling in his gear row.', 'tqwait', P, ME, []],
  ['tq18-discard', GP, 'Discard down to máu', '', 'tqdiscard', P, ME, [click(cardT('pha'))]],
  ['tq19-samset-set', GP, 'Sấm Sét: Đặt', 'The card flies to my own gear row.', 'tqsamsetset', P, ME, [click(cardT('samset')), click(`document.querySelector('[data-act=tq-use]')`), 'WAIT:700']],
  ['tq19b-samset-strike', GP, 'Sét đánh! (my seat)', 'White flash, the bolt, −3.', 'tqsamset', P, ME, [ROLL(0), LATER(0, end('Huy')), 'WAIT:400']],
  ['tq19c-samset-pass', GP, 'Thoát sét: the lightning moves on', 'It flies from my seat to Mít’s.', 'tqsamset', P, ME, [ROLL(0.99), LATER(0, end('Huy')), 'WAIT:150']],
  ['tq20-armor', GP, 'Giáp đỡ: Huy’s armour breaks instead of a máu', '', 'tqarmor', P, ME, [LATER(0, resp('Huy')), 'WAIT:300']],
  ['tq21-skill-giacat', GP, 'Gia Cát Lượng’s Thần Toán: draws 3', '', 'tqskill', P, ME, [LATER(0, end('Mít')), 'WAIT:300']],
  ['tq22-luubi', GP, 'Lưu Bị gives a Đào to Huy', 'Full máu: the Đào needs a target.', 'tqluubi', P, ME, [click(cardT('dao')), click(seat('Huy'))]],
  ['tq22b-luubi-skill', GP, 'Nhân Tâm fires: Huy heals, I draw 1', '', 'tqluubi', P, ME, [play('Nam', 'dao', 'Huy'), 'WAIT:350']],
  ['tq22c-taothao-skill', GP, 'Mưu Bá fires: Tào Tháo hit, draws 1', 'Nam Sát Mít (no Né): −1, then the swirl and a card to Mít.', 'tqtaothao', P, ME, [play('Nam', 'sat', 'Mít'), resp('Mít'), 'WAIT:700']],
  ['tq22d-look', GP, 'Tapping a seat: its general and skill', 'No card picked: the hint line names the general and the skill.', 'tqwait', P, ME, [click(seat('Mít'))]],
  ['tq23-dead', GP, 'Fallen: guessing the others', '', 'tqdeadguess', P, ME, []],
  ['tq24-kill', GP, 'The killing blow: the role reveal', 'The fallen general with the role badge slammed on.', 'tqkill', P, ME, [resp('Linh'), 'WAIT:900']],
  ['tq24b-reward', GP, 'The reward after the banner', '', 'tqkill', P, ME, [resp('Linh'), 'WAIT:900', BEAT, 'WAIT:2300']],
  ['tq25-rescue', GP, 'Thoát chết! (my Đào at 0 máu)', '', 'tqrescue', P, ME, [play('Mít', 'sat', 'Nam'), resp('Nam'), 'WAIT:500']],
  ['tq26-mc-death', GP, 'Chúa Công falls', '', 'tqmcdeath', P, ME, [play('Linh', 'sat', 'Mít'), resp('Mít'), 'WAIT:1100']],
  ['tq27-mc-kills-hp', GP, 'Chúa Công kills his Trung Thần', '', 'tqmchp', P, ME, [play('Mít', 'sat', 'Huy'), resp('Huy'), 'WAIT:3600']],
  ['tq28-pha-me', GP, 'Mít phá my Giáp', '', 'tqphame', P, ME, [play('Mít', 'pha', 'Nam', 'giap'), 'WAIT:500']],
  ['tq29-steal-me', GP, 'Mít trộm a card from me', '', 'tqstealme', P, ME, [play('Mít', 'trom', 'Nam', 'hand'), 'WAIT:250']],
  ['tq30-equipped', GP, 'Cung equipped', '', 'tqequip', P, ME, [click(cardT('cung')), click(`document.querySelector('[data-act=tq-use]')`), 'WAIT:900']],
  ['tq30b-equip-over', GP, 'Cung replaces my Liên Nỏ', '', 'tqequipover', P, ME, [click(cardT('cung')), LATER(250, click(`document.querySelector('[data-act=tq-use]')`))]],
  ['tq31-end-pd', GP, 'The end: Phản Tặc win (mine)', '', 'tqend', P, ME, ['WAIT:6500']],
  ['tq31b-end-flip', GP, 'The end, staged: the roles turn', '', 'tqend', P, ME, ['window.TamQuocUI._endAt(850)', 'WAIT:100']],
  ['tq32-end-mc', GP, 'The end: Chúa Công wins (Mít’s phone)', '', 'tqendmc', P, '&room=DEMO&cid=c1', ['WAIT:6500']],
  ['tq32b-end-lose', GP, 'The end: I lost', '', 'tqendmc', P, ME, ['window.TamQuocUI._endAt(1900)', 'WAIT:100']],
  ['tq33-end-md', GP, 'The end: Nội Gián alone', '', 'tqendmd', P, '&room=DEMO&cid=c2', ['WAIT:6500']],
  ['tq33b-end-eight', GP, 'The end: 8 players, six kills', 'Folded to fit.', 'tqend8', P, '&room=DEMO&cid=c2', ['WAIT:6500']],
  ['tq34-rules', GP, 'Rules (Luật)', 'Roles table 4–8, the generals, the cards.', 'tqturn', P, ME, [click(`document.querySelector('[data-act=tq-guide]')`)]],
  ['tq35-seven', GP, '7 players', '', 'tqturn7', P, ME, []],
  ['tq35b-eight', GP, '8 players', 'Thu holds the Sấm Sét; Bảo is dead.', 'tqturn8', P, ME, []],
  ['tq35c-eight-muaten', GP, '8 players: Mưa Tên', 'Crowded table: played cards clear of seats and caption.', 'tqam8', P, ME, []],
  ['tq36-four', GP, '4 players', '', 'tqturn4', P, ME, []],
  ['tq37-peek', GP, 'Holding the role card mid-game', '', 'tqturn', P, ME, [PEEK]],
  ['tq38-other-hit', GP, 'Mít Sát Linh (on my phone)', '', 'tqother', P, ME, []],
  ['tq39-spectator', GP, 'Spectator (not in the game)', '', 'tqturn', P, '&room=DEMO', []],
  ['tq40-tv-lobby', GT, 'Big screen: waiting room', '', 'tqlobby', T, TV, []],
  ['tq41-tv-pick', GT, 'Big screen: picking generals', '', 'tqpicked', T, TV, []],
  ['tq42-tv-turn', GT, 'Big screen: a turn', 'General name + skill under every seat.', 'tqwait', T, TV, []],
  ['tq43-tv-hit', GT, 'Big screen: Mít Sát Nam', '', 'tqhit', T, TV, []],
  ['tq43b-tv-quanvu', GT, 'Big screen: Quan Vũ’s Sát needs 2 Né', '', 'tqquanvu', T, TV, []],
  ['tq43c-tv-heavy', GT, 'Big screen: Hứa Chử’s −3', '', 'tqheavygo', T, TV, [play('Mít', 'sat', 'Nam'), resp('Nam'), 'WAIT:250']],
  ['tq44-tv-muaten', GT, 'Big screen: Mưa Tên moment', '', 'tqmuatengo', T, TV, [play('Huy', 'muaten'), 'WAIT:500']],
  ['tq45-tv-kill', GT, 'Big screen: the role reveal', '', 'tqkill', T, TV, [resp('Linh'), 'WAIT:900']],
  ['tq45b-tv-strike', GT, 'Big screen: Sét đánh!', '', 'tqsamset', T, TV, [ROLL(0), LATER(0, end('Huy')), 'WAIT:400']],
  ['tq45c-tv-skill', GT, 'Big screen: a skill fires', 'Thần Toán on Gia Cát Lượng’s seat.', 'tqskill', T, TV, [LATER(0, end('Mít')), 'WAIT:300']],
  ['tq45d-tv-armor', GT, 'Big screen: Giáp đỡ', '', 'tqarmor', T, TV, [LATER(0, resp('Huy')), 'WAIT:300']],
  ['tq46-tv-end', GT, 'Big screen: the end', '', 'tqend', T, TV, ['WAIT:6500']],
  ['tq46b-tv-end-md', GT, 'Big screen: Nội Gián alone', '', 'tqendmd', T, TV, ['WAIT:6500']],
  ['tq46c-tv-end8', GT, 'Big screen: the end, 8 players', '', 'tqend8', T, TV, ['WAIT:6500']],
  ['tq47-tv-seven', GT, 'Big screen: 7 players', '', 'tqturn7', T, TV, []],
  ['tq47a-tv-six', GT, 'Big screen: 6 players (Nam fallen)', '', 'tqdeadguess', T, TV, []],
  ['tq47b-tv-eight', GT, 'Big screen: 8 players', '', 'tqturn8', T, TV, []],
  ['tq47c-tv-eight-muaten', GT, 'Big screen: 8 players, Mưa Tên', '', 'tqam8', T, TV, []],
  ['tq48-tv-duel', GT, 'Big screen: Quyết Đấu', '', 'tqduel', T, TV, []],
  ['tq49-tv-four', GT, 'Big screen: 4 players', '', 'tqturn4', T, TV, []]
];
export default rows.map(r => r.slice(0, 7).concat([READY.concat(r[7])]));
