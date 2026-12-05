// Khẩn Hoang rows for test/shots.mjs: [file, group, title, note, scene, 'phone'|'tv', extra, steps]
const P = 'phone', T = 'tv', ME = '&room=DEMO&cid=c0', TV = '&host&code=DEMO';
const GP = 'Khẩn Hoang — phone', GT = 'Khẩn Hoang — big screen';
const tap = sel => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('missing ${sel.replace(/'/g, '')}'); e.dispatchEvent(new MouseEvent('click', { bubbles: true })); })()`;
const tapN = (sel, i) => `(() => { const e = document.querySelectorAll(${JSON.stringify(sel)})[${i}]; if (!e) throw new Error('missing ${sel.replace(/'/g, '')} ${i}'); e.dispatchEvent(new MouseEvent('click', { bubbles: true })); })()`;
const act = (who, m) => `window.__fake.act(${JSON.stringify(who)}, ${JSON.stringify(m)})`;
const seven = `(() => { const S = window.__S(); window.KhanHoang._t.roll(S, Date.now(), [3, 4]); window.__fake.broadcast(); })()`;
// roll the number of a tile next to one of Nam's houses (not under the Ghe Cướp), so cards fly to him
const payNam = `(() => { const S = window.__S(), K = window.KhanHoang, k = S.kh; let n = 8;
  K.HEX.some((h, i) => { const t = k.tiles[i]; if (!t.n || t.n === 7 || i === k.robber || !h.v.some(v => k.bld[v] && k.bld[v].o === 'Nam')) return false; n = t.n; return true; });
  K._t.roll(S, Date.now(), [Math.floor(n / 2), Math.ceil(n / 2)]); window.__fake.broadcast(); })()`;
const namLang = `(() => { const S = window.__S(), K = window.KhanHoang; window.__fake.act('Nam', { type: 'build', what: 'lang', at: K._t.legalLang(S.kh, 'Nam', false)[0] }); })()`;
const namTown = `(() => { const S = window.__S(), K = window.KhanHoang; window.__fake.act('Nam', { type: 'build', what: 'town', at: K._t.legalLang ? S.kh.bld.findIndex(b => b && b.o === 'Nam' && b.k === 'lang') : 0 }); })()`;
const bot = who => `(() => { const S = window.__S(); const m = window.Games.botMove(S, ${JSON.stringify(who)}); window.__fake.act(${JSON.stringify(who)}, m); })()`;
export default [
  ['l01-lobby', GP, 'Waiting room set to Khẩn Hoang', 'Settings: points to win, turn clock, friendly Ghe Cướp; seating order matters (turns go round).', 'khlobby', P, ME, [`document.querySelector('.pk-opts') && document.querySelector('.pk-opts').scrollIntoView({ block: 'center' })`]],
  ['l02-setup', GP, 'Setup: place your first Làng', 'Every legal corner glows; distance rule already applied.', 'khsetup', P, ME, []],
  ['l03-setup-sel', GP, 'Setup: a corner picked', 'A ghost Làng in your colour; another tap moves it, ✓ Lập Làng makes it final (two steps, NAM-NGU 5a).', 'khsetupsel', P, ME, [tapN('.kh-tg', 12)]],
  ['l04-setup-kenh', GP, 'Setup: the Kênh next to it', 'Only the edges touching the new Làng glow.', 'khsetupkenh', P, ME, [tapN('.kh-tge', 1)]],
  ['l05-setup-wait', GP, 'Setup: someone else places', '', 'khsetupwait', P, ME, []],
  ['l06-setup-2', GP, 'Setup round 2: the paying Làng', 'The second Làng gives the resources of its tiles.', 'khsetup2', P, ME, []],
  ['l07-roll', GP, 'Your turn: roll', 'One big button; a playable Dân Quân could be used first.', 'khroll', P, ME, []],
  ['l08-rolled', GP, 'The roll: dice, glowing tiles, resources fly in', 'Captured mid-flight after tapping Tung.', 'khmidroll', P, ME, [tap('[data-act=kh-roll]'), 'WAIT:1250']],
  ['l08b-paid', GP, 'A roll that pays me: cards in the air', 'The counts hold back until each card lands.', 'khmidroll', P, ME, [payNam, 'WAIT:1300']],
  ['l08c-landed', GP, 'A roll that pays me: cards landed', 'Each count ticked up as its card landed (green pop).', 'khmidroll', P, ME, [payNam, 'WAIT:2150']],
  ['l09-main', GP, 'Main: what you can afford lights up', 'Cost card under the hand: Kênh / Làng / Thị Trấn / Thẻ; lit = affordable and placeable. Thẻ Vận May on the right (gold edge = playable; “mới” = bought this turn).', 'khmain', P, ME, []],
  ['l10-build-lang', GP, 'Building a Làng', 'Tap Làng: connected legal corners glow; pick one, ✓ Lập Làng.', 'khmain', P, ME, [tap('[data-act=kh-build][data-b=lang]'), tapN('.kh-tg', 0)]],
  ['l11-build-town', GP, 'Upgrading to Thị Trấn', '', 'khmain', P, ME, [tap('[data-act=kh-build][data-b=town]'), tapN('.kh-tg', 0)]],
  ['l12-poor', GP, 'Main with little in hand', 'Nothing affordable: the cost card stays as a dim legend, no buttons.', 'khmainpoor', P, ME, []],
  ['l13-trade', GP, 'Trade sheet: an offer to the table', 'Đưa 2 Gỗ, muốn 1 Lúa → 📣 Mời đổi.', 'khmainpoor', P, ME, [tap('[data-act=kh-trade]'), tap('[data-act=kh-t][data-side=give][data-r=trau]'), tap('[data-act=kh-t][data-side=want][data-r=lua]')]],
  ['l14-trade-bank', GP, 'Trade sheet: a bank trade', 'Four of one kind for one → 🏦 Đổi kho (the button changes to the bank when the pick matches your rate).', 'khmain', P, ME, [tap('[data-act=kh-trade]'), tap('[data-act=kh-t][data-side=give][data-r=lua]'), tap('[data-act=kh-t][data-side=give][data-r=lua]'), tap('[data-act=kh-t][data-side=give][data-r=lua]'), tap('[data-act=kh-t][data-side=give][data-r=lua]'), tap('[data-act=kh-t][data-side=want][data-r=trau]')]],
  ['l15-offer', GP, 'Your offer: who agreed', 'Mít agreed (tap him to trade), Erik refused, Linh still thinking.', 'khoffer', P, ME, []],
  ['l16-answer', GP, 'Someone offers to you', 'Từ chối / Đồng ý (Đồng ý only if you have what they want).', 'khanswer', P, ME, []],
  ['l17-discard', GP, 'Ghe Cướp: discard half', 'Tap resources to pick the cards to drop (red −n); ✓ appears once the count is right.', 'khdiscard', P, ME, [tap('.kh-res[data-res=lua]'), tap('.kh-res[data-res=lua]'), tap('.kh-res[data-res=go]'), tap('.kh-res[data-res=go]')]],
  ['l18-robber', GP, 'You rolled 7: move the Ghe Cướp', 'Every other tile is a target; a ghost boat on your pick.', 'khrobber', P, ME, [tapN('.kh-tgh', 6)]],
  ['l19-steal', GP, 'Pick who to rob', 'One button per player next to the tile.', 'khsteal', P, ME, []],
  ['l20-card', GP, 'Được Mùa: pick two resources', '', 'khcard', P, ME, [tap('[data-act=kh-card][data-c=duocmua]'), tap('.kh-res[data-res=lua]'), tap('.kh-res[data-res=da]')]],
  ['l21-roads', GP, 'Đào Kênh: two free canals', '', 'khroads', P, ME, []],
  ['l22-other', GP, 'Watching someone else', 'Status line at the bottom; their chip glows.', 'khother', P, ME, []],
  ['l23-robbed', GP, 'You get robbed (200 ms)', 'Red edge, buzz, “−1 …” on the tile the card left; the card starts towards the thief.', 'khsteal', P, '&room=DEMO&cid=c1', [act('Nam', { type: 'steal', from: 'Mít' }), 'WAIT:200']],
  ['l23b-robbed', GP, 'You get robbed (800 ms)', 'The card lands on the thief’s chip.', 'khsteal', P, '&room=DEMO&cid=c1', [act('Nam', { type: 'steal', from: 'Mít' }), 'WAIT:800']],
  ['l24-late', GP, 'Late game', 'A crowded island, bonuses on the chips.', 'khlate', P, ME, []],
  ['l25-3p', GP, '3 players', '', 'kh3', P, ME, []],
  ['l26-end', GP, 'The end: the rows land', 'Points per player (Làng, Thị Trấn, bonuses, hidden Điểm still face down), Về phòng / Ván nữa pinned.', 'khend', P, ME, ['WAIT:600']],
  ['l26b-end-reveal', GP, 'The end: the hidden Điểm turn over', 'Each hidden Điểm card turns over its row with a thump (last place first, the winner last); the total ticks up.', 'khend', P, ME, ['WAIT:2350']],
  ['l26c-end-settled', GP, 'The end: settled', 'After the unveiling: the moments rolled in, the highlights popped, the winner glows on slow rays.', 'khend', P, ME, ['WAIT:6500']],
  ['l51-discard-last', GP, 'The last discard lands', 'Linh drops her cards: every chip ticked, “Mọi người đã bỏ bài” for a beat before the Ghe Cướp moves.', 'khdiscardlast', P, ME, [act('Linh', { type: 'discard', cards: { lua: 2, go: 2 } }), 'WAIT:300']],
  ['l52-offer-allno', GP, 'Everyone refuses your offer', 'The last ✗ shows on the card for a beat, then it closes (no toast).', 'khofferallno', P, ME, [act('Linh', { type: 'answer', yes: false }), 'WAIT:300']],
  ['l53-win-build', GP, 'The winning Làng lands', 'The piece drops, ring + “đủ N điểm!”, the winner’s chip glows; then the end screen.', 'khwinbuild', P, ME, [tap('[data-act=kh-build][data-b=lang]'), tapN('.kh-tg', 0), tap('[data-act=kh-ok]'), 'WAIT:500']],
  ['l53b-win-other', GP, 'The winning Làng lands (another phone)', '', 'khwinbuild', P, '&room=DEMO&cid=c1', [namLang, 'WAIT:500']],
  ['l54-tv-win', GT, 'Big screen: the winning Làng lands', 'The winner row glows, the label lands on the island.', 'khwinbuild', T, TV, [namLang, 'WAIT:500']],
  ['l46b-tv-end-settled', GT, 'Big screen: the end, settled', '', 'khend', T, TV, ['WAIT:6500']],
  ['l55-tv-discard-last', GT, 'Big screen: the last discard', '', 'khdiscardlast', T, TV, [act('Linh', { type: 'discard', cards: { lua: 2, go: 2 } }), 'WAIT:300']],
  ['l27-rules', GP, 'Rules', '', 'khroll', P, ME, [tap('[data-act=kh-guide]')]],
  ['l29-seven', GP, 'You roll a 7', '“7 · Ghe Cướp!” over the boat; the players who must discard are marked red.', 'khseven', P, ME, [seven, 'WAIT:1300']],
  ['l28-built', GP, 'A Làng goes down', 'The piece drops in with a ring in your colour.', 'khmain', P, ME, [tap('[data-act=kh-build][data-b=lang]'), tapN('.kh-tg', 0), tap('[data-act=kh-ok]'), 'WAIT:150']],
  ['l30-mono-pick', GP, 'Độc Quyền: pick the resource', 'Tap the card, tap one resource; ✓ Dùng Độc Quyền.', 'khmono', P, ME, [tap('[data-act=kh-card][data-c=docquyen]'), tap('.kh-res[data-res=lua]')]],
  ['l31-mono-victim', GP, 'Độc Quyền hits you (Mít’s phone)', 'All your Lúa fly to Nam; red edge, buzz, the say row says what happened.', 'khmono', P, '&room=DEMO&cid=c1', [act('Nam', { type: 'play', k: 'docquyen', res: 'lua' }), 'WAIT:700']],
  ['l32-army-roll', GP, 'Dân Quân before the roll', 'Played from the roll screen: the Ghe Cướp moves first, then the roll.', 'khmidroll', P, ME, [tap('[data-act=kh-card][data-c=danquan]'), tap('[data-act=kh-ok]'), 'WAIT:400']],
  ['l33-bonus', GP, 'Dân Quân Mạnh Nhất: the bonus moment', 'The third Dân Quân takes the +2 bonus: gold label, confetti, the chip’s shield turns gold.', 'khbonus', P, ME, [tap('[data-act=kh-card][data-c=danquan]'), tap('[data-act=kh-ok]'), 'WAIT:700']],
  ['l34-trade-fly', GP, 'A trade goes through (mid-flight)', 'Nam taps Mít: 2 Gỗ fly to Mít, 1 Lúa flies back.', 'khoffer', P, ME, [tap('[data-act=kh-deal]'), 'WAIT:0']],
  ['l35-agreed', GP, 'You agreed: waiting for Mít to choose', '', 'khanswer', P, ME, [tap('[data-act=kh-yes]'), 'WAIT:200']],
  ['l36-discarded', GP, 'After your discard: waiting for the others', '', 'khdiscard', P, ME, [tap('.kh-res[data-res=lua]'), tap('.kh-res[data-res=lua]'), tap('.kh-res[data-res=go]'), tap('.kh-res[data-res=go]'), tap('[data-act=kh-discard]'), 'WAIT:300']],
  ['l37-spectator', GP, 'Spectator (not in the game)', 'The island and the players, nothing to tap.', 'khmain', P, '&room=DEMO&cid=c9', []],
  ['l40-tv-setup', GT, 'Big screen: setup', '', 'khsetupwait', T, TV, ['WAIT:800']],
  ['l41-tv-roll', GT, 'Big screen: a roll, resources flying to the scoreboard', '', 'khmidroll', T, TV, [act('Nam', { type: 'roll' }), 'WAIT:1300']],
  ['l42-tv-main', GT, 'Big screen: mid-game', '', 'khmain', T, TV, []],
  ['l43-tv-offer', GT, 'Big screen: an open offer', '', 'khoffer', T, TV, []],
  ['l44-tv-seven', GT, 'Big screen: a 7', '“7 · Ghe Cướp!” over the boat; who must discard is marked.', 'khseven', T, TV, [seven, 'WAIT:1300']],
  ['l44b-tv-steal', GT, 'Big screen: the Ghe Cướp picks a victim', 'Victims’ houses ring red.', 'khsteal', T, TV, []],
  ['l45-tv-late', GT, 'Big screen: late game with bonuses', '', 'khlate', T, TV, []],
  ['l46-tv-end', GT, 'Big screen: the end', '', 'khend', T, TV, ['WAIT:800']],
  ['l47-tv-3p', GT, 'Big screen: 3 players', '', 'kh3', T, TV, []],
  ['l49-tv-mono', GT, 'Big screen: Độc Quyền', 'Every Lúa flies to Nam.', 'khmono', T, TV, [act('Nam', { type: 'play', k: 'docquyen', res: 'lua' }), 'WAIT:700']],
  ['l50-tv-trade', GT, 'Big screen: a trade goes through', '', 'khoffer', T, TV, [act('Nam', { type: 'deal', with: 'Mít' }), 'WAIT:0']],
  ['l56-kenh-pick', GP, 'Kênh: picked, waiting for the confirm', 'Two steps (NAM-NGU 5a): the tap only picks (ghost canal), "✓ Đặt Kênh" makes it final; Huỷ backs out.', 'khmain', P, ME, [tap('[data-act=kh-build][data-b=kenh]'), tapN('.kh-tge', 2)]],
  ['l56b-kenh-moved', GP, 'Kênh: tapping another edge moves the pick', '', 'khmain', P, ME, [tap('[data-act=kh-build][data-b=kenh]'), tapN('.kh-tge', 2), tapN('.kh-tge', 0)]],
  ['l57-town-grow', GP, 'Thị Trấn grows out of the Làng (mid-grow)', 'The village swells and gives way, the town grows up in its own corner, sparks, "Thị Trấn! +1 điểm" on the piece.', 'khmain', P, ME, [tap('[data-act=kh-build][data-b=town]'), tapN('.kh-tg', 0), tap('[data-act=kh-ok]'), 'WAIT:420']],
  ['l57b-town-grown', GP, 'Thị Trấn: the burst and the label', '', 'khmain', P, ME, [tap('[data-act=kh-build][data-b=town]'), tapN('.kh-tg', 0), tap('[data-act=kh-ok]'), 'WAIT:900']],
  ['l57c-tv-town', GT, 'Big screen: a Thị Trấn grows', '', 'khmain', T, TV, [namTown, 'WAIT:850']],
  ['l58-tv-dice', GT, 'Big screen: the dice tumble (mid-roll)', '', 'khmidroll', T, TV, [act('Nam', { type: 'roll' }), 'WAIT:90']],
  ['l48-tv-lobby', GT, 'Big screen: waiting room', '', 'khlobby', T, TV, []]
];
void bot;
