// Bảng Màu shots: [file, group, title, note, scene, 'phone'|'tv', extra, steps]
const P = 'phone', T = 'tv', ME = '&room=DEMO&cid=c0', TV = '&host&code=DEMO';
const G = 'Bảng Màu — phone', GT = 'Bảng Màu — big screen';
const click = sel => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('missing ${sel}'); e.click(); })()`;
const scrollOpts = `document.querySelector('.pk-opts') && document.querySelector('.pk-opts').scrollIntoView({ block: 'center' })`;
// pick a square in the lens: the 4th column, 3rd row of the 9 × 6 window
const PICK = `(() => { const c = document.querySelectorAll('[data-act=bm-pick]'); if (!c.length) throw new Error('no lens'); c[2 * 9 + 3].click(); })()`;
export default [
  ['bm01-lobby', G, 'Waiting room set to Bảng Màu', 'Mỗi người gợi ý (Tự động = twice at 3–6, once at 7–10), Giờ gợi ý, Giờ đoán.', 'bmlobby', P, ME, [scrollOpts]],
  ['bm02-lobby-10', G, 'Waiting room: 10 players', '', 'bmlobby10', P, ME, [scrollOpts]],
  ['bm03-cue-me', G, 'You give cues: four colour cards', 'Only you see the cards; their squares show as numbered dots on the board.', 'bmcueme', P, ME, []],
  ['bm04-cue-picked', G, 'You give cues: card picked, typing', 'The card rises and the board marks its square; one word, no colour names.', 'bmcueme', P, ME, [click('[data-act=bm-card][data-n="1"]'), `(() => { const i = document.getElementById('bm-word'); i.value = 'chanh'; i.dispatchEvent(new Event('input', { bubbles: true })); i.blur(); })()`, 'WAIT:200']],
  ['bm05-cue-wait', G, 'Someone else is thinking', 'The mascot thinks with Linh; the clock badge says the table gives a cue at zero.', 'bmcuewait', P, ME, []],
  ['bm06-guess', G, 'Your guess: the board and the lens', 'Tap the board to move the lens (white box); the lens squares are big enough for a thumb.', 'bmguess', P, ME, []],
  ['bm07-guess-picked', G, 'Your guess: a square picked', 'The ghost pawn bobs on the square in the lens and on the board; Đặt ở … wears the clock (it places for you at zero).', 'bmguess', P, ME, [PICK, 'WAIT:300']],
  ['bm07b-guess-board-tap', G, 'Your guess: a tap on the board picks too', 'The first natural tap (on the big board) already picks a square and the lens jumps there; the lens is for fine-tuning.', 'bmguess', P, ME, [`(() => { const c = document.querySelector('[data-act=bm-ov][data-i="' + (6 * 30 + 13) + '"]'); if (!c) throw new Error('no board'); c.click(); })()`, 'WAIT:300']],
  ['bm08-placed', G, 'Pawn placed, waiting', 'Only you see your pawn until everyone is in; ✓ on the seats.', 'bmplaced', P, ME, []],
  ['bm09-giver-wait', G, 'You gave the cue: the target framed for you', '', 'bmgiverwait', P, ME, []],
  ['bm10-beat', G, 'All pawns in: every ✓ shows first', 'The beat (§5b) before the pawns are revealed.', 'bmbeat', P, ME, []],
  ['bm10b-timeout', G, 'The guess clock ran out: Hết giờ!', 'Not everyone placed, so the beat says Hết giờ! instead of Đủ quân!', 'bmtimeout', P, ME, []],
  ['bm11-cue2', G, 'Cue 2: the first pawns drop', '', 'bmcue2', P, ME, ['WAIT:1700']],
  ['bm12-cue2-me', G, 'You give the second cue', 'Up to two words; you see where everyone went.', 'bmcue2me', P, ME, ['WAIT:1700']],
  ['bm13-guess2', G, 'Second guess', 'Your first square is hatched (the second pawn goes elsewhere); everyone’s first pawns are visible.', 'bmguess2', P, ME, [PICK, 'WAIT:300']],
  ['bm14-reveal-mid', G, 'Reveal: the frame drops', '', 'bmrevealmid', P, ME, ['WAIT:300']],
  ['bm15-reveal-end', G, 'Reveal: points popped', 'Ones first, then twos, the bull’s-eye last; the seats tick to the new scores.', 'bmrevealend', P, ME, ['WAIT:300']],
  ['bm16-reveal-giver', G, 'Reveal on the cue-giver’s phone', '', 'bmrevealgiver', P, ME, ['WAIT:300']],
  ['bm17-mid', G, 'Mid-game, scores on the seats', '', 'bmmid', P, ME, []],
  ['bm18-max', G, '10 players: cue 2', '', 'bmmax', P, ME, ['WAIT:1700']],
  ['bm19-max-guess2', G, '10 players: second guess', '', 'bmmaxguess2', P, ME, [PICK, 'WAIT:300']],
  ['bm20-max-reveal', G, '10 players: reveal', '', 'bmmaxreveal', P, ME, ['WAIT:300']],
  ['bm21-min', G, '3 players: guessing', '', 'bmmin', P, ME, []],
  ['bm22-rules', G, 'Rules', '', 'bmcuewait', P, ME, [click('[data-act=bm-guide]'), 'WAIT:300']],
  ['bm23-end', G, 'The end', 'The ranking rolls in bottom-up, the title stamps; every round’s colour and cues; highlights; Về phòng + Ván nữa.', 'bmend', P, ME, ['WAIT:4500']],
  ['bm24-end-10', G, 'The end at 10 (rounds folded)', '', 'bmend10', P, ME, ['WAIT:5000']],
  ['bm25-end-10-open', G, 'The end at 10, rounds unfolded', '', 'bmend10', P, ME, ['WAIT:5000', click('[data-act=bm-hist]'), 'WAIT:300']],
  ['bm26-end-3', G, 'The end at 3', '', 'bmend3', P, ME, ['WAIT:4000']],
  ['bm50-tv-cue', GT, 'Big screen: thinking', '', 'bmcuewait', T, TV, []],
  ['bm51-tv-guess', GT, 'Big screen: guessing', '', 'bmplaced', T, TV, []],
  ['bm52-tv-cue2', GT, 'Big screen: first pawns', '', 'bmcue2', T, TV, ['WAIT:1700']],
  ['bm53-tv-reveal-mid', GT, 'Big screen: the frame drops', '', 'bmrevealmid', T, TV, ['WAIT:300']],
  ['bm54-tv-reveal', GT, 'Big screen: points', '', 'bmrevealend', T, TV, ['WAIT:300']],
  ['bm54b-tv-zoom', GT, 'Big screen: the board zoomed into the frame', 'The TV stages the reveal: it zooms into the frame while the points pop, then zooms back out.', 'bmrevealmid', T, TV, ['WAIT:1500']],
  ['bm55-tv-max', GT, 'Big screen: 10 players reveal', '', 'bmmaxreveal', T, TV, ['WAIT:300']],
  ['bm56-tv-min', GT, 'Big screen: 3 players', '', 'bmmin', T, TV, []],
  ['bm57-tv-end', GT, 'Big screen: the end', '', 'bmend', T, TV, ['WAIT:4500']],
  ['bm58-tv-end-10', GT, 'Big screen: the end at 10', '', 'bmend10', T, TV, ['WAIT:5000']]
];
