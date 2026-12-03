// Capture every UI state from test/shots.html with headless Edge over the DevTools protocol.
// node test/shots.mjs <outDir> [baseUrl]   (needs the static server, e.g. the "phao" preview on :5190)
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = process.argv[2] || 'shots';
const BASE = (process.argv[3] || 'http://localhost:5190') + '/test/shots.html';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const wait = ms => new Promise(r => setTimeout(r, ms));
const click = sel => `(() => { const e = ${sel}; if (!e) throw new Error('missing ${sel.replace(/'/g, '')}'); e.click(); })()`;
// Ma Sói: press and keep holding the card button; drag a role badge from the tray onto the i-th player
const HOLD = `document.querySelector('[data-hold]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 100, clientY: 700 }))`;
const DRAG = (r, i) => `(() => { const b = document.querySelector('.ms-tray [data-badge=${r}]'), t = document.querySelectorAll('.ms-v[data-pl]')[${i}]; if (!b || !t) return; t.scrollIntoView({ block: 'center' }); const a = b.getBoundingClientRect(), c = t.getBoundingClientRect(), o = { bubbles: true, pointerId: 5 }, x = c.x + c.width / 2, y = c.y + c.height / 2;
  b.dispatchEvent(new PointerEvent('pointerdown', Object.assign({ clientX: a.x + 10, clientY: a.y + 10 }, o))); document.dispatchEvent(new PointerEvent('pointermove', Object.assign({ clientX: x, clientY: y }, o))); document.dispatchEvent(new PointerEvent('pointerup', Object.assign({ clientX: x, clientY: y }, o))); })()`;
const card = (t, nth) => `[...document.querySelectorAll('.in-fan')].filter(e => e.querySelector('.ct').textContent.startsWith(${JSON.stringify(t)}))[${nth || 0}]`;

// [file, group, title, note, scene, device, extra url, steps]
const P = 'phone', T = 'tv';
const SHOTS = [
  ['01-landing-phone', 'Start', 'Bubble Arena — landing (phone)', 'The site is a game library now (like Board Game Arena / aike): join with a code on top, then one card per game, and what is coming.', 'landing', P, '', []],
  ['01b-create-room', 'Start', 'Create a room', 'Which game (or decide in the room), and what this device is: a player’s phone, or the big screen. On a phone “I’m a player” is picked for you.', 'landing', P, '', [click(`document.querySelector('[data-land=create][data-game=poker]')`)]],
  ['02-landing-desktop', 'Start', 'Bubble Arena — landing (laptop/TV)', '', 'landing', T, '', []],
  ['02b-create-tv', 'Start', 'Create a room on a laptop', 'On a laptop “I’m the big screen” is picked for you.', 'landing', T, '', [click(`document.querySelector('[data-land=create]')`)]],
  ['03-lobby-new', 'Waiting room', 'Joining — who are you?', 'Only the people in the room are listed. Your name goes in the box; known profiles are bubbles (photos for the regulars).', 'lobbynew', P, '&room=DEMO&cid=c9', []],
  ['04-lobby-typing', 'Waiting room', 'Joining — typing “H”', 'Suggestions narrow as you type (Huy).', 'lobbynew', P, '&room=DEMO&cid=c9', [`(() => { const i = document.getElementById('newname'); i.value = 'h'; i.oninput(); })()`]],
  ['05-lobby-host', 'Waiting room', 'Waiting room — host', 'Only the host (crown) can start.', 'lobby', P, '&room=DEMO&cid=c0', []],
  ['06-lobby-guest', 'Waiting room', 'Waiting room — everyone else', '', 'lobby', P, '&room=DEMO&cid=c1', []],
  ['07-tv-lobby', 'Waiting room', 'Big screen — waiting room', '', 'lobby', T, '&host&code=DEMO', []],
  ['08-turn', 'Your turn', 'Your turn', 'The player list shows the turn order: arrows, whose turn (gold), who is next (dashed).', 'turn', P, '&room=DEMO&cid=c0', []],
  ['09-turn-row2', 'Your turn', 'A card picked in the second row', 'The lifted card rises over the first row.', 'turn', P, '&room=DEMO&cid=c0', [click(card('Trà Sữa')), click(`document.querySelector('[data-act=pick]')`)]],
  ['10-zoom-food', 'Your turn', 'Card zoom — food card', '', 'zoomfood', P, '&room=DEMO&cid=c0', [click(card('Trà Sữa'))]],
  ['10b-zoom-swipe', 'Your turn', 'Card zoom — mid-swipe', 'Halfway through a swipe: the cards are one strip, so the next card is already rising out of the hand while the current one sinks back — they move with your finger, and letting go glides on to the nearest card.', 'zoomfood', P, '&room=DEMO&cid=c0', [click(card('Trốn')), 'WAIT:400', `(() => { const l = document.querySelector('.zoom-lift'), o = { bubbles: true, pointerId: 3 }; l.dispatchEvent(new PointerEvent('pointerdown', Object.assign({ clientX: 260, clientY: 380 }, o))); [240, 200, 160, 140].forEach(x => document.dispatchEvent(new PointerEvent('pointermove', Object.assign({ clientX: x, clientY: 384 }, o)))); })()`]],
  ['10c-zoom-close-area', 'Your turn', 'Card zoom — where a tap closes it', 'Dashed: the ✕’s hit area and the whole top-right corner. A tap anywhere beside the card (not on it) also puts it back.', 'zoomfood', P, '&room=DEMO&cid=c0', [click(card('Trà Sữa')), 'WAIT:400', `(() => { const st = document.createElement('style'); st.textContent = '.zoom-corner, .zoom-x::before { outline: 2px dashed #4de8ff; outline-offset: -2px; background: rgba(77,232,255,.12); }'; document.head.appendChild(st); })()`]],
  ['10d-charm-hand', 'Your turn', 'Bùa Hộ Mệnh in the hand', 'The Bùa Chú pack: the lucky charm sits first in the hand.', 'charmhand', P, '&room=DEMO&cid=c0', []],
  ['10e-charm-zoom', 'Your turn', 'Card zoom — Bùa Hộ Mệnh', '', 'charmhand', P, '&room=DEMO&cid=c0', [click(card('Bùa'))]],
  ['11-zoom-action', 'Your turn', 'Card zoom — action card', '', 'zoomfood', P, '&room=DEMO&cid=c0', [click(card('Lì Xì'))]],
  ['12-combo-start', 'Combos', 'Combo — first card picked', 'Matching cards glow. The picked card and the glowing ones get more room; the rest squeeze together.', 'combo', P, '&room=DEMO&cid=c0', [click(card('Trà Sữa')), click(`document.querySelector('[data-act=pick]')`)]],
  ['12b-pair-middle', 'Combos', 'Pair in the middle — first card picked', 'Before: the second Phở was a 1,100 px² sliver behind the picked card. Now it has 8,200 px² and glows; every other card keeps at least 5,000.', 'pairmid', P, '&room=DEMO&cid=c0', [click(card('Phở')), click(`document.querySelector('[data-act=pick]')`)]],
  ['12c-pair-middle-both', 'Combos', 'Pair in the middle — both picked', 'Picked cards stay in hand order (no jumping on top of their neighbours).', 'pairmid', P, '&room=DEMO&cid=c0', [click(card('Phở')), click(`document.querySelector('[data-act=pick]')`), click(card('Phở', 1))]],
  ['13-combo-three', 'Combos', 'Combo — three of a kind', '', 'combo', P, '&room=DEMO&cid=c0', [click(card('Trà Sữa')), click(`document.querySelector('[data-act=pick]')`), click(card('Trà Sữa', 1)), click(card('Trà Sữa', 2))]],
  ['14-five-start', 'Combos', '5 different — started', 'With 5+ different names in hand, every different card glows too (Xô Nước and the charm never do).', 'five', P, '&room=DEMO&cid=c0', [click(card('Trốn')), click(`document.querySelector('[data-act=pick]')`)]],
  ['15-five-ready', 'Combos', '5 different — ready', 'Five picked: “Play 5 → take from the discard”.', 'five', P, '&room=DEMO&cid=c0', [click(card('Trốn')), click(`document.querySelector('[data-act=pick]')`), click(card('Xào')), click(card('Mở')), click(card('Trà')), click(card('Phở'))]],
  ['16-dig', 'Combos', '5 different — take from the discard pile', 'One of each card in the pile; ×2 when there are more.', 'dig', P, '&room=DEMO&cid=c0', []],
  ['17-target', 'Combos', 'Who are you targeting?', 'Card backs, stacked: who holds the most at a glance.', 'combo', P, '&room=DEMO&cid=c0', [click(card('Trà Sữa')), click(`document.querySelector('[data-act=pick]')`), click(card('Trà Sữa', 1)), click(`document.querySelector('[data-act=play]')`)]],
  ['18-other-turn', 'Waiting', 'Someone else’s turn', 'Two rows: the lower row now always covers the upper one (no corners poking through).', 'other', P, '&room=DEMO&cid=c0', []],
  ['18b-wait-lift', 'Waiting — live', 'Mít is choosing cards', 'No big screen in the room, so your phone shows the table: Mít’s hand face-down, the two cards Mít has picked on their phone are lifted.', 'otherlive', P, '&room=DEMO&cid=c0', [`window.__fake.hold('Mít', [4, 5])`]],
  ['18c-wait-pair', 'Waiting — live', 'Mít plays a pair at Linh', 'The pair slaps onto the table. You hold a Đéo!, so the block button appears with its timer.', 'otherlive', P, '&room=DEMO&cid=c0', [`window.__fake.act('Mít', { type: 'play', ids: window.__fake.ids('Mít', 'pho', 2), target: 'Linh' })`]],
  ['18c2-wait-even', 'Waiting — live', 'Mít’s pair after two Đéo!', 'Linh Đéo!, Mít Đéo! back: when the window closes the two Đéo! tuck under the pair (CANCELLED) and the pair glows blue — it took effect.', 'otherlive', P, '&room=DEMO&cid=c0', [`(() => { const S = window.__fake.S; S.players.find(p => p.name === 'Linh').hand.push({ id: 7001, t: 'nope' }); setInterval(() => { if (window.Engine.tick(S, Date.now())) window.__fake.broadcast(); }, 200); })()`, `window.__fake.act('Mít', { type: 'play', ids: window.__fake.ids('Mít', 'pho', 2), target: 'Linh' })`, `window.__fake.act('Linh', { type: 'nope' })`, `window.__fake.act('Mít', { type: 'nope' })`, 'WAIT:4600']],
  ['18d-wait-nope', 'Waiting — live', 'Erik blocks Mít’s Lì Xì', 'Erik’s Đéo! lands on top, stamped. Toast at the top says who blocked.', 'otherlive', P, '&room=DEMO&cid=c0', [`window.__fake.act('Mít', { type: 'play', ids: window.__fake.ids('Mít', 'favor'), target: 'Linh' })`, `window.__fake.act('Erik', { type: 'nope' })`]],
  ['18e-wait-attack', 'Waiting — live', 'Mít attacks: Erik owes 2 turns', 'Instant card: the turn moves on at once, so the box is already on Erik (×2). The log line says what happened.', 'otherlive', P, '&room=DEMO&cid=c0', [`window.__fake.act('Mít', { type: 'play', ids: window.__fake.ids('Mít', 'attack') })`]],
  ['18f-wait-boom', 'Waiting — live', 'Linh explodes — everyone else’s phone', 'A small card under the header: the burst hits Linh’s avatar and it turns into a ghost. Short buzz.', 'boomlive', P, '&room=DEMO&cid=c0', [`window.__fake.act('Linh', { type: 'draw' })`, 'WAIT:900']],
  ['18h-boom-me', 'Waiting — live', 'You explode — your own phone', 'Full screen: flash, burst on your avatar, it turns into a ghost. Long buzz.', 'boomme', P, '&room=DEMO&cid=c0', [`window.__fake.act('Nam', { type: 'draw' })`, 'WAIT:1100']],
  ['18g-wait-tv', 'Waiting — live', 'Same moment with a big screen in the room', 'When a TV is watching, phones stay clean: the table lives on the TV.', 'otherlive', P, '&room=DEMO&cid=c0&tv=1', [`window.__fake.act('Mít', { type: 'play', ids: window.__fake.ids('Mít', 'pho', 2), target: 'Linh' })`]],
  ['19b-react-float', 'Waiting', 'Reactions — mid-flight', 'Smooth now: each face rises on one eased curve with a slow sine sway (own size, speed and drift), no zig-zag. With the tray open they start above it.', 'other', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=react-open]')`), `window.__fake.react('Mít','laugh')`, 'WAIT:500', `window.__fake.react('Erik','fire')`, 'WAIT:500', `window.__fake.react('Linh','love')`, 'WAIT:600']],
  ['19c-cheats', 'Waiting', 'DEMO room — cheats', 'Room code DEMO runs in your browser with bots (no server). ☰ → Cheats: give yourself any card, rig the top of the deck, jump to your turn, peek, bot speed, play as another seat, reset.', 'turn', P, '&room=DEMO&cid=c0&demo=1', [click(`document.querySelector('[data-act=room]')`), `document.querySelector('.cheats').scrollIntoView({ block: 'center' })`]],
  ['19-react', 'Waiting', 'Reactions', 'Painted reactions from your sheet. Button bottom right; faces drift up from it.', 'other', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=react-open]')`), `window.__fake.react('Mít','laugh'); window.__fake.react('Erik','skull'); window.__fake.react('Linh','fire')`]],
  ['20-nope', 'Đéo!', 'Đéo! window (instant card)', '', 'nope', P, '&room=DEMO&cid=c0', []],
  ['21-arrange', 'Stealing', 'Being stolen from — arrange', 'Just your cards, already shuffled once. Shuffle until you like it.', 'arrange', P, '&room=DEMO&cid=c0', []],
  ['22-pick', 'Stealing', 'Stealing — pick a card', 'No explanation text; more room between cards and the timer.', 'pick', P, '&room=DEMO&cid=c0', []],
  ['23-pick-one', 'Stealing', 'Stealing — only one card', 'One tap takes it.', 'pick1', P, '&room=DEMO&cid=c0', []],
  ['24-being-picked', 'Stealing', 'Victim watching the pick', '', 'picked', P, '&room=DEMO&cid=c0', []],
  ['25-favor', 'Prompts', 'Lì Xì — 6 cards', 'One card per name, ×2 on repeats (same view as taking from the discard pile).', 'favor', P, '&room=DEMO&cid=c0', []],
  ['26-favor15', 'Prompts', 'Lì Xì — 15 cards', '15 cards → 11 kinds, so bigger cards and nothing to scroll.', 'favor15', P, '&room=DEMO&cid=c0', []],
  ['27-defuse', 'Prompts', 'Saved — hide the Pháo', '', 'defuse', P, '&room=DEMO&cid=c0', []],
  ['28-alter', 'Prompts', 'Đổi Vận — change the future', 'Slots are numbered and stay put; drag a card into a slot. #1 is drawn next.', 'alter', P, '&room=DEMO&cid=c0', []],
  ['28b-alter-drag', 'Prompts', 'Đổi Vận — dragging the Pháo to #3', 'The cards in between slide over to make way; let go and it drops in.', 'alter', P, '&room=DEMO&cid=c0', [`(() => { const a = [...document.querySelectorAll('.alter-h .ah')], r0 = a[0].getBoundingClientRect(), r2 = a[2].getBoundingClientRect(); const f = (t, x) => a[0].dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 7, clientX: x, clientY: r0.top + 40, isPrimary: true })); f('pointerdown', r0.left + 20); for (let k = 1; k <= 6; k++) f('pointermove', r0.left + 20 + (r2.left - r0.left) * 0.8 * k / 6); })()`]],
  ['29-alter5', 'Prompts', 'Đổi Vận Lớn — five cards', '', 'alter5', P, '&room=DEMO&cid=c0', []],
  ['30-garbage', 'Prompts', 'Gom Rác — throw a card in', 'Grouped the same way as Lì Xì.', 'garbage', P, '&room=DEMO&cid=c0', []],
  ['31-blind', 'Prompts', 'Bịt Mắt — notice', 'Tucks itself away after 6 s.', 'blind', P, '&room=DEMO&cid=c0', []],
  ['32-blind-min', 'Prompts', 'Bịt Mắt — tucked away', 'A small button under the turn box; the layout does not move.', 'blind', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=blind-min]')`)]],
  ['33-ghost', 'Out', 'First ghost', 'The first 8 seconds: the big intro, then it tucks away (#33b). Secret powers are labelled.', 'ghost', P, '&room=DEMO&cid=c0', [`(() => { const p = window.__fake.S.players[0]; p.ghost.bomb = 1; window.__fake.S.firstGhost = 'Nam'; window.__fake.broadcast(); })()`]],
  ['33b-ghost-later', 'Out', 'Ghost — after the first few seconds', 'The intro (big ghost, where you finished, “once each”) shows once for 8 s; then the powers move up.', 'ghost', P, '&room=DEMO&cid=c0', ['WAIT:8400']],
  ['34-ghost2', 'Out', 'Later ghost', 'Gài Pháo is greyed out: tapping it says Linh (the first ghost) claimed it.', 'ghost2', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=ghost-claimed]')`)]],
  ['35-away', 'Away', 'Away', 'A real “I’m back” button. Tapping anywhere still brings you back.', 'away', P, '&room=DEMO&cid=c0', []],
  ['36-over', 'End', 'Game over (phone)', 'The highlight is a small screenshot of the phone that tells it best (here Nam’s hand, Xô Nước being taken). Tap it to see it big. “Back to waiting room” stays pinned at the bottom.', 'over', P, '&room=DEMO&cid=c0', []],
  ['36c-over-starting', 'End', 'The host started a new game', 'Someone already back in the waiting room pressed Start while you were still reading: your button turns into a 3 s countdown you cannot tap.', 'over', P, '&room=DEMO&cid=c0', [`window.__fake.startIn = 2600; window.__fake.broadcast()`]],
  ['36d-lobby-starting', 'End', 'Back early: the countdown', 'You went back to the waiting room before the 30 s ran out (only you; the others stay on the result). When the host starts, everyone in the waiting room sees the countdown.', 'over', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=again]')`), `window.__fake.startIn = 2600; window.__fake.broadcast()`]],
  ['36b-over-zoom', 'End', 'Highlight — tapped', 'Full size. Tap anywhere to close.', 'over', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-hl-zoom]')`)]],
  ['37-menu', 'Menu', 'Room menu', 'The link wraps instead of running off the screen.', 'other', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=room]')`)]],
  ['38-tv-game', 'Big screen', 'Big screen — the turn wheel', 'The player on turn holds their hand up on the table, face-down. The deck is a real stack (10 cards drawn when more are left).', 'tvgame', T, '&host&code=DEMO', []],
  ['38b-tv-hold', 'Big screen', 'Big screen — Mít lifts two cards', 'The player on turn holds their hand up on the table, face-down. Cards they pick on their phone rise here too.', 'tvgame', T, '&host&code=DEMO', [`window.__fake.hold('Nam', [3, 4])`]],
  ['38c-tv-played', 'Big screen', 'Big screen — cards on the table', 'The Lì Xì was Đéo’d: the Đéo! sits on top and it reads CANCELLED. The Phở pair took effect, so it glows blue. The discard pile still shows what was there before this turn (nothing yet) — no duplicates.', 'tvplay', T, '&host&code=DEMO', []],
  ['38d-tv-even', 'Big screen', 'Big screen — two Đéo! vs one', 'Mít’s Phở pair: Linh Đéo!, Mít Đéo! back — the two Đéo! cancel out and tuck under the pair (labelled CANCELLED); the pair took effect, so it glows blue. Then Mít’s Lì Xì gets one Đéo! from Erik: Đéo! on top, CANCELLED, no glow.', 'tvplay2', T, '&host&code=DEMO', []],
  ['39-tv-few', 'Big screen', 'Big screen — 4 cards left, order reversed', 'Arrows turned round after Quay Xe. The stack shows every card when 10 or fewer are left.', 'tvfew', T, '&host&code=DEMO', []],
  ['39b-tv-mega-top', 'Big screen', 'Pháo Cụ face-up on top', 'The deck shows it: the top card lies face up.', 'tvmega', T, '&host&code=DEMO', []],
  ['39c-tv-mega-3rd', 'Big screen', 'Pháo Cụ face-up, 3rd from the top', 'It sits at its real place in the stack, sticking out so everyone sees how many cards are above it.', 'tvmega3', T, '&host&code=DEMO', []],
  ['40-tv-two', 'Big screen', 'Big screen — two players', '', 'tv2', T, '&host&code=DEMO', []],
  ['41-tv-nope', 'Big screen', 'Big screen — Đéo! window', '', 'tvnope', T, '&host&code=DEMO', []],
  ['41b-tv-boom', 'Big screen', 'Big screen — an explosion', 'Big: the same burst-to-ghost as the phone, with the screen shaking.', 'boomlive', T, '&host&code=DEMO', [`window.__fake.act('Linh', { type: 'draw' })`, 'WAIT:2700']],
  ['42-tv-pick', 'Big screen', 'Big screen — a steal in progress', '', 'tvpick', T, '&host&code=DEMO', []],
  ['43-tv-react', 'Big screen', 'Big screen — reactions', '', 'tvgame', T, '&host&code=DEMO', [`window.__fake.react('Mít','laugh'); window.__fake.react('Linh','shock')`]],
  ['44-tv-over', 'Big screen', 'Big screen — game over', 'Highlight screenshot shown bigger on the TV; tap to enlarge.', 'over', T, '&host&code=DEMO', []],
  ['45-tv-empty', 'Big screen', 'Big screen — everyone offline', '', 'lobbyoff', T, '&host&code=DEMO', []],

  // ---------------- Poker ----------------
  ['p01-lobby', 'Poker — lobby', 'Waiting room set to Poker', 'Any phone (or the TV) switches the room’s game. Poker settings: starting chips, how fast the blinds climb, the turn clock.', 'pklobby', P, '&room=DEMO&cid=c0', [`document.querySelector('.pk-opts').scrollIntoView({ block: 'center' })`]],
  ['p02-tv-lobby', 'Poker — lobby', 'Big screen — waiting room, Poker', '', 'pklobby', T, '&host&code=DEMO', []],
  ['p03-wait', 'Poker — phone', 'Before the flop, Erik is thinking', 'Your cards arrive face-down — tap to peek. Seats in turn order: dealer coin, blinds in orange, the gold bar under whoever is thinking runs out with their clock.', 'pkwait', P, '&room=DEMO&cid=c0', []],
  ['p04-peek', 'Poker — phone', 'Peeking at your cards', 'Tap again to turn them back down. Court cards carry their Vietnamese names: Già (K), Đầm (Q), Bồi (J).', 'pkwait', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=pk-peek]')`), 'WAIT:500']],
  ['p05-turn', 'Poker — phone', 'Your turn: facing a raise', 'Fold · Call 50 · Raise, each with the word the table uses (Bỏ, Theo, Tố). Your clock runs on top.', 'pkturn', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=pk-peek]')`), 'WAIT:400']],
  ['p06-raise', 'Poker — phone', 'Raising', 'Slider with − / + (one big blind), presets Min · ½ pot · Pot · All-in, the amount big in gold. Back returns to the three buttons.', 'pkturn', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=pk-peek]')`), click(`document.querySelector('[data-act=pk-raise]')`), click(`document.querySelectorAll('[data-act=pk-set]')[2]`)]],
  ['p07-flop', 'Poker — phone', 'On the flop: you check or bet', 'Your best hand so far under your stack: Đôi (a pair of kings).', 'pkflop', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=pk-peek]')`), 'WAIT:400']],
  ['p08-folded', 'Poker — phone', 'You folded', 'Cards dim; you keep watching the hand.', 'pkfold', P, '&room=DEMO&cid=c0', []],
  ['p09-allin', 'Poker — phone', 'All-in: the board runs out', 'Nobody can bet any more, so everyone’s cards turn up and the board comes out one street at a time.', 'pkallin', P, '&room=DEMO&cid=c0', []],
  ['p10-showdown', 'Poker — phone', 'Showdown', 'The winning five glow, the rest of the board dims; who won, how much, with what (Thú — two pair, aces up).', 'pkshow', P, '&room=DEMO&cid=c0', []],
  ['p11-bust', 'Poker — phone', 'Out of chips', 'Cháy túi! You keep the table to watch; your place is shown.', 'pkbust', P, '&room=DEMO&cid=c0', []],
  ['p12-over', 'Poker — phone', 'Game over', 'Whoever has every chip; then everyone’s place.', 'pkover', P, '&room=DEMO&cid=c0', []],
  ['p13-ranks', 'Poker — phone', 'Hand ranks', 'Best on top, with the Vietnamese names first.', 'pkwait', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=pk-guide]')`)]],
  ['p14-cheats', 'Poker — phone', 'DEMO room — poker cheats', 'Deal yourself AA / KK / AKs / 72, +1.000 chips, see everyone’s cards; bot speed, play as another seat, reset.', 'pkwait', P, '&room=DEMO&cid=c0&demo=1', [click(`document.querySelector('[data-act=room]')`), `document.querySelector('.cheats').scrollIntoView({ block: 'center' })`]],
  ['p15-react', 'Poker — phone', 'Reactions during poker', 'The emoji button moves up to the info row, clear of the action buttons and the raise sheet.', 'pkturn', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=react-open]')`), `window.__fake.react('Erik','laugh')`, 'WAIT:600']],
  ['p20-tv-pre', 'Poker — big screen', 'Big screen — before the flop', 'Jade felt in a lacquer rim. Seats round the table: cards, name, stack, the ring of the clock on whoever is thinking, what each did last (Vietnamese under it), bets in front of them, the dealer’s coin.', 'pktv', T, '&host&code=DEMO', []],
  ['p21-tv-flop', 'Poker — big screen', 'Big screen — betting on the flop', '', 'pktvflop', T, '&host&code=DEMO', []],
  ['p22-tv-allin', 'Poker — big screen', 'Big screen — all-in, cards up', 'Linh is all-in for less: Nam’s extra chips come back to him as a side pot nobody else can win.', 'pktvallin', T, '&host&code=DEMO', []],
  ['p23-tv-show', 'Poker — big screen', 'Big screen — showdown', 'Winning five highlighted on the board and in the winner’s hand; hand names under the seats.', 'pktvshow', T, '&host&code=DEMO', []],
  ['p24-tv-over', 'Poker — big screen', 'Big screen — game over', '', 'pkover', T, '&host&code=DEMO', []],

  // ---------------- Tá Lả · Phỏm ----------------
  ['t01-lobby', 'Tá Lả — lobby', 'Waiting room set to Tá Lả', 'Hands per game and the turn clock; the rules underneath.', 'tllobby', P, '&room=DEMO&cid=c0', [`document.querySelector('.pk-opts').scrollIntoView({ block: 'center' })`]],
  ['t03-wait', 'Tá Lả — phone', 'The table: four sides', 'You at the bottom; play goes counter-clockwise, so Mít (next) sits on the right and Linh (before you: you eat her throws) on the left. In front of each player: what they ate, face up and gold (top row), then their own pile of throws with dashed slots for the throws still to come. Deck and round in the middle.', 'tlwait', P, '&room=DEMO&cid=c0', []],
  ['t04-eat', 'Tá Lả — phone', 'My turn: eat or draw', 'Linh\'s newest throw glows green on her pile: it makes a phỏm with my cards, so Ăn is lit.', 'tleat', P, '&room=DEMO&cid=c0', []],
  ['t04b-eat-move', 'Tá Lả — phone', 'Eating, mid-move', 'Tapped Ăn (slowed down for the picture): the card slides from Linh\'s pile into my hand, a coin flies from her seat to mine (−1 / +1), and my newest throw slides onto her pile (chuyển bài), so every pile still counts its owner\'s throws.', 'tleat', P, '&room=DEMO&cid=c0', ['window.__slowMo = 3', click(`document.querySelector('[data-act=tl-eat]')`)]],
  ['t05-throw', 'Tá Lả — phone', 'My turn: throw a card', 'One hand row: each phỏm underlined green, the eaten card marked “ăn” (it stays in the hand, so a private phỏm can still be rearranged), loose cards last, points on the right. Cards I must keep for the eaten phỏm are dimmed.', 'tlthrow', P, '&room=DEMO&cid=c0', [click(`[...document.querySelectorAll('.hc:not(.locked)')].pop()`)]],
  ['t05b-ha', 'Tá Lả — phone', 'Laying down (hạ)', 'The turn of my 4th throw starts with hạ. The hand shows the phỏm I am about to lay; Đổi steps through the other ways to lay (7-8-9 or 8-9-10 out of 7-8-9-10). Players who already laid show their phỏm face up.', 'tlha', P, '&room=DEMO&cid=c0', []],
  ['t05c-ha-other', 'Tá Lả — phone', 'Laying down: another way', 'After one tap on Đổi.', 'tlha', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=tl-lay]')`)]],
  ['t05d-gui', 'Tá Lả — phone', 'Gửi', 'After laying: cards that fit a phỏm already on the table glow blue; pick one and Gửi sends it there (it lands blue on their phỏm). Or just throw.', 'tlgui', P, '&room=DEMO&cid=c0', [`(() => { const e = document.querySelector('.hc.send'); if (e) e.click(); })()`]],
  ['t06-u', 'Tá Lả — phone', 'Ù!', 'Every card but one sits in phỏm: the gold Ù button wins the hand on the spot.', 'tlu', P, '&room=DEMO&cid=c0', []],
  ['t07-result', 'Tá Lả — phone', 'Hand over: the result', 'In the middle of the table: place (Nhất, Nhì, Ba, Bét, or Móm / Ù), points left, chips this hand and the running total; ✓ when someone tapped Sẵn sàng. The next hand starts when everyone is ready. Tap the title to hide it and look at the table.', 'tlresult', P, '&room=DEMO&cid=c0', []],
  ['t07h-total', 'Tá Lả — phone', 'Hand over: the overall ranking', 'After 4.5 s the result turns into the overall ranking: rows start in the old order with the old totals, each +/− pops and the totals tick over, then the rows slide into the new order, and the climbers get a cheer, the fallers a groan.', 'tlhand2', P, '&room=DEMO&cid=c0', ['WAIT:5600']],
  ['t10-final', 'Tá Lả — phone', 'The end: final result', 'The host ends the game between hands (Kết thúc trò chơi, tapped twice). Final ranking with medals, how everyone’s score moved hand by hand, then who pays whom.', 'tlfinal', P, '&room=DEMO&cid=c0', ['WAIT:1800']],
  ['t10b-final-pay', 'Tá Lả — phone', 'The end: who pays whom', 'Fewest payments that settle every score. The Swish button opens Swish with the receiver’s number (no amount: the table decides what a point is worth). No number yet: dimmed; your own row says Thêm Swish and pulses three times.', 'tlfinal', P, '&room=DEMO&cid=c0', ['WAIT:1800', `document.querySelector('.cf-pays').scrollIntoView({ block: 'center' })`]],
  ['t07a-table', 'Tá Lả — phone', 'Hand over: the table behind it', 'Result tucked away: everyone’s laid phỏm (gold = eaten, blue = sent to them), leftover cards in red, place tags on the seats.', 'tlresult', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=tl-respanel]')`)]],
  ['t07e-mom', 'Tá Lả — phone', 'Someone móm', 'A rain cloud over their photo (greyed), a grey row in the result, and a big MÓM splash after the winner’s.', 'tlmom', P, '&room=DEMO&cid=c0', []],
  ['t07f-swap', 'Tá Lả — phone', 'Đổi chỗ: Erik asks', 'Last three hands running: Erik asked to change seats. The first to tap Đổi chỗ (15 s) swaps seats with him; nobody → he can ask again next hand if still last.', 'tlswap', P, '&room=DEMO&cid=c0', []],
  ['t07g-swapme', 'Tá Lả — phone', 'Đổi chỗ: you may ask', 'You were last three hands running: Xin đổi chỗ.', 'tlswapme', P, '&room=DEMO&cid=c0', []],
  ['t07b-u-den', 'Tá Lả — phone', 'Ù on an eaten card: đền làng', 'Erik Ù\'d on the card he just ate: the player who threw it pays for the whole table.', 'tluden', P, '&room=DEMO&cid=c0', []],
  ['t07c-3p', 'Tá Lả — phone', 'Three players', 'Next on the right, the one before you on the left; the top stays empty.', 'tl3', P, '&room=DEMO&cid=c0', []],
  ['t07d-2p', 'Tá Lả — phone', 'Two players', 'Face to face.', 'tl2', P, '&room=DEMO&cid=c0', []],
  ['t08-over', 'Tá Lả — phone', 'Game over', 'Ranked by chips after all hands.', 'tlover', P, '&room=DEMO&cid=c0', []],
  ['t09-rules', 'Tá Lả — phone', 'Rules', '', 'tlwait', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=tl-guide]')`)]],
  ['t20-tv', 'Tá Lả — big screen', 'Big screen', 'The same table, landscape: every pile, every eaten card, laid phỏm, the deck and the round.', 'tltv', T, '&host&code=DEMO', []],
  ['t21-tv-result', 'Tá Lả — big screen', 'Big screen — hand over', '', 'tlresult', T, '&host&code=DEMO', []],
  ['t21b-tv-u', 'Tá Lả — big screen', 'Big screen — Ù with đền làng', '', 'tluden', T, '&host&code=DEMO', []],

  // ---------------- Sâm Lốc ----------------
  ['s01-lobby', 'Sâm — lobby', 'Waiting room set to Sâm', '', 'smlobby', P, '&room=DEMO&cid=c0', [`document.querySelector('.pk-opts').scrollIntoView({ block: 'center' })`]],
  ['s02-ask', 'Sâm — phone', 'Báo Sâm?', 'Before the first card everyone may call Sâm.', 'smask', P, '&room=DEMO&cid=c0', []],
  ['s03-lead', 'Sâm — phone', 'I lead', 'Gợi ý picked my lowest play.', 'smlead', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=sm-hint]')`)]],
  ['s04-beat', 'Sâm — phone', 'Beat it or pass', 'The play to beat in the middle with who played it; earlier plays of the trick faded behind. A player who passed is dimmed with “Bỏ”.', 'smbeat', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=sm-hint]')`)]],
  ['s04b-play-move', 'Sâm — phone', 'Playing, mid-move', 'Tapped Đánh: the cards slide from my hand into the middle.', 'smbeat', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=sm-hint]')`), 'window.__slowMo = 3', click(`document.querySelector('[data-act=sm-play]')`)]],
  ['s05-one', 'Sâm — phone', 'Someone báo 1', 'One card left: a pulsing red tag on their seat.', 'smone', P, '&room=DEMO&cid=c0', []],
  ['s06-chop', 'Sâm — phone', 'Tứ quý chặt heo', 'Erik led a 2; my four 7s can cut it.', 'smchop', P, '&room=DEMO&cid=c0', [`(() => { [...document.querySelectorAll('.hc')].filter(x => x.dataset.c[0] === '7').forEach(b => b.click()); })()`]],
  ['s07-result', 'Sâm — phone', 'Hand over', 'Everyone\'s leftover cards face up in front of them, a tag for cóng / thối heo / đền, and what each pays.', 'smresult', P, '&room=DEMO&cid=c0', []],
  ['s07b-total', 'Sâm — phone', 'Hand over: the overall ranking', 'Same as Tá Lả: old order and totals, +/− pops, totals tick, rows slide into the new order, then the reaction.', 'smtotal', P, '&room=DEMO&cid=c0', ['WAIT:5600']],
  ['s10-final', 'Sâm — phone', 'The end: final result', 'Same ending as Tá Lả: the host ends the game between hands; medals, the score chart, who pays whom.', 'smfinal', P, '&room=DEMO&cid=c0', ['WAIT:1800']],
  ['s10b-final-pay', 'Sâm — phone', 'The end: who pays whom', 'Swish numbers imported from KambuChia (Nam, Út, Mít, Emma, Dauto, Joakim, Tony, Sơn): Nam and Mít get a live Swish button; Erik and Linh have no number, so theirs is dimmed.', 'smfinal', P, '&room=DEMO&cid=c0', ['WAIT:1800', `document.querySelector('.cf-pays') && document.querySelector('.cf-pays').scrollIntoView({ block: 'center' })`]],
  ['s08-over', 'Sâm — phone', 'Game over', '', 'smover', P, '&room=DEMO&cid=c0', []],
  ['s09-rules', 'Sâm — phone', 'Rules', '', 'smlead', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=sm-guide]')`)]],
  ['s20-tv-ask', 'Sâm — big screen', 'Big screen — Báo Sâm?', '', 'smask', T, '&host&code=DEMO', []],
  ['s21-tv', 'Sâm — big screen', 'Big screen — a trick', '', 'smtv', T, '&host&code=DEMO', []],
  ['s22-tv-result', 'Sâm — big screen', 'Big screen — hand over', '', 'smresult', T, '&host&code=DEMO', []],
  ['n01-lobby', 'Tiến Lên — lobby', 'Waiting room set to Tiến Lên', 'Hands (until the table stops, or 4 / 6 / 10) and the turn clock.', 'tnlobby', P, '&room=DEMO&cid=c0', [`document.querySelector('.pk-opts').scrollIntoView({ block: 'center' })`]],
  ['n02-first', 'Tiến Lên — phone', 'First hand: I hold 3♠', 'The lowest card leads the first hand and has to be in the play: it glows green, and the clock bar says so.', 'tnfirst', P, '&room=DEMO&cid=c0', []],
  ['n03-hint', 'Tiến Lên — phone', 'Gợi ý', 'Gợi ý lifts a play that uses the 3♠ (here a pair of 3s); Đánh lights up.', 'tnfirst', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=tn-hint]')`)]],
  ['n04-beat', 'Tiến Lên — phone', 'Beat it or pass', 'The play to beat in the middle with who played it and what it is; earlier plays fade behind. Players who passed are dimmed with “Bỏ” and sit out the round.', 'tnbeat', P, '&room=DEMO&cid=c0', []],
  ['n05-pairs', 'Tiến Lên — phone', 'Erik leads a heo', 'I hold 3 đôi thông (5 5 6 6 7 7): picking them, Đánh lights up because 3 đôi thông chặt one heo.', 'tnpairs', P, '&room=DEMO&cid=c0', [`(() => { ['5s','5h','6d','6c','7s','7h'].forEach(c => document.querySelector('.hc[data-c="' + c + '"]').click()); })()`]],
  ['n06-chop', 'Tiến Lên — phone', 'Chặt!', 'The đôi thông land on the 2: Erik pays on the spot (red heo: 2). Now only a bigger bomb beats it.', 'tnchop', P, '&room=DEMO&cid=c0', []],
  ['n07-out', 'Tiến Lên — phone', 'Linh went out first', '“Về nhất” on her seat; the rest play on for nhì, ba, bét. I am down to one card: “Báo 1”.', 'tnout', P, '&room=DEMO&cid=c0', []],
  ['n08-result', 'Tiến Lên — phone', 'Hand over', 'Places in the order people went out: bét pays nhất 2, ba pays nhì 1. Cards still held lie face up in front of their owner.', 'tnresult', P, '&room=DEMO&cid=c0', []],
  ['n09-total', 'Tiến Lên — phone', 'Hand over: the overall ranking', 'Same show as Tá Lả and Sâm: old order, +/− pops, totals tick, rows slide, then the reaction.', 'tntotal', P, '&room=DEMO&cid=c0', ['WAIT:5600']],
  ['n10-toi', 'Tiến Lên — phone', 'Tới trắng', 'Dealt a winning hand (here 6 đôi): it shows in the middle, the hand ends at once and everyone pays 4.', 'tntoi', P, '&room=DEMO&cid=c0', []],
  ['n11-final', 'Tiến Lên — phone', 'The end: final result', 'The host ends the game between hands; medals, the score chart, who pays whom with Swish.', 'tnfinal', P, '&room=DEMO&cid=c0', ['WAIT:2600']],
  ['n12-rules', 'Tiến Lên — phone', 'Luật', 'All in Vietnamese; examples on their own row.', 'tnbeat', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=tn-guide]')`)]],
  ['n20-tv', 'Tiến Lên — big screen', 'Big screen — a round', '', 'tntv', T, '&host&code=DEMO', []],
  ['n21-tv-result', 'Tiến Lên — big screen', 'Big screen — hand over', '', 'tnresult', T, '&host&code=DEMO', []],
  ['u01-lobby', 'Unô — lobby', 'Waiting room set to Unô', 'Hands, the turn clock, and whether +2 / +4 may be stacked (off by default, like the official rules).', 'unlobby', P, '&room=DEMO&cid=c0', [`document.querySelector('.pk-opts').scrollIntoView({ block: 'center' })`]],
  ['u02-turn', 'Unô — phone', 'My turn', 'Deck on the left (glowing: you may draw), the pile on the right in a ring of the colour in play, the arrows show which way play goes. Cards I can play stand up; the rest dim.', 'unturn', P, '&room=DEMO&cid=c0', []],
  ['u03-pick', 'Unô — phone', 'Picked a card', 'Tap lifts it and Play lights up; tapping it again plays it straight away.', 'unturn', P, '&room=DEMO&cid=c0', [click(`document.querySelector('.hc.ok')`)]],
  ['u04-wild', 'Unô — phone', 'A wild: pick a colour', 'The four colours take the place of the buttons, in the same thumb zone.', 'unwild', P, '&room=DEMO&cid=c0', [click(`document.querySelector('.hc[data-c=Fa]')`), click(`document.querySelector('.hc[data-c=Fa]')`)]],
  ['u05-draw', 'Unô — phone', 'Nothing fits', 'The clock bar says it: draw. Draw is the lit button.', 'undraw', P, '&room=DEMO&cid=c0', []],
  ['u06-drew', 'Unô — phone', 'The drawn card fits', 'It stands up alone: play it or keep it.', 'undrew', P, '&room=DEMO&cid=c0', []],
  ['u07-uno', 'Unô — phone', 'Two cards left', 'Unô! is always there and never lights up: remembering it is your job. Call it with more than one card and you draw 2.', 'ununo', P, '&room=DEMO&cid=c0', []],
  ['u07b-owe', 'Unô — phone', 'Hit by a +4', 'You draw the cards yourself, one tap each (the deck glows red too). Everyone waits until they are drawn; the clock draws the rest.', 'unowe', P, '&room=DEMO&cid=c0', []],
  ['u07c-owewait', 'Unô — phone', 'Someone else draws first', 'Even on my turn, owed cards come first: the bar says who draws.', 'unowait', P, '&room=DEMO&cid=c0', []],
  ['u08-catch', 'Unô — phone', 'Catch!', 'Erik is on one card without the UNÔ! tag on his seat: the same Unô! button catches him (+2 for Erik) until the next player moves. Nothing lights up: spotting it is the game.', 'uncatch', P, '&room=DEMO&cid=c0', []],
  ['u09-wait', 'Unô — phone', 'Someone else’s turn', 'The thumb zone shows who is thinking; my hand stays put.', 'unwait', P, '&room=DEMO&cid=c0', []],
  ['u10-result', 'Unô — phone', 'Hand over', 'Everyone pays the winner the points left in their hand (numbers at face value, actions 20, wilds 50); leftover cards lie face up.', 'unresult', P, '&room=DEMO&cid=c0', ['WAIT:1200']],
  ['u11-total', 'Unô — phone', 'Hand over: the overall ranking', '', 'untotal', P, '&room=DEMO&cid=c0', ['WAIT:5600']],
  ['u12-final', 'Unô — phone', 'The end: final result', 'Same ending as the other card games, in English.', 'unfinal', P, '&room=DEMO&cid=c0', ['WAIT:2600']],
  ['u13-rules', 'Unô — phone', 'Rules', 'Examples on their own rows, drawn with the same cards as the table.', 'unturn', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=un-guide]')`)]],
  ['u20-tv', 'Unô — big screen', 'Big screen — mid-hand', '', 'untv', T, '&host&code=DEMO', []],
  ['u21-tv-result', 'Unô — big screen', 'Big screen — hand over', '', 'unresult', T, '&host&code=DEMO', ['WAIT:1200']],
  ['m01-lobby', 'Ma Sói — setup', 'Waiting room set to Ma Sói', 'Pick the narrator, the number of wolves (auto by table size), which roles are in, and the house rules; the line at the bottom shows the exact cards for this table.', 'mslobby', P, '&room=DEMO&cid=c0', [`document.querySelector('.ms-opts').scrollIntoView({ block: 'center' })`]],
  ['m02-card-back', 'Ma Sói — player', 'Your role, face down', 'Tap to look; nobody beside you sees it by accident.', 'mscard', P, '&room=DEMO&cid=c0', []],
  ['m03-card', 'Ma Sói — player', 'Your role card', 'The role, the team, and exactly what happens with you at night: the seer learns that the narrator nods for a wolf and shakes their head for anyone else.', 'mscard', P, '&room=DEMO&cid=c0', [HOLD]],
  ['m04-narr-deal', 'Ma Sói — narrator', 'Narrator: dealing', 'The narrator sees every role, who has looked at their card, and can reorder the seats to match the real table.', 'msnarrdeal', P, '&room=DEMO&cid=c0', []],
  ['m05-narr-guard', 'Ma Sói — narrator', 'Narrator: the bodyguard wakes', 'The lines to read, in order; tap who the bodyguard points at. Last night’s pick is greyed out.', 'msnarrguard', P, '&room=DEMO&cid=c0', []],
  ['m06-narr-witch', 'Ma Sói — narrator', 'Narrator: the witch', 'The script names the wolves’ victim to point at; heal yes/no and the poison pick, with what is left of each potion.', 'msnarrwitch', P, '&room=DEMO&cid=c0', []],
  ['m07-narr-seer', 'Ma Sói — narrator', 'Narrator: the seer', 'The narrator taps who the seer points at; the screen says which sign to give: nod (a wolf) or shake (not a wolf).', 'msnarrseer', P, '&room=DEMO&cid=c0', []],
  ['m08-night', 'Ma Sói — player', 'Night on a player’s phone', 'The same dark screen for everyone: nothing glows, nothing gives a role away.', 'msnight', P, '&room=DEMO&cid=c0', []],
  ['m09-dawn', 'Ma Sói — player', 'Morning: the comic strip', 'Three panels slide in; the last one names who died.', 'msdawn', P, '&room=DEMO&cid=c0', ['WAIT:6500']],
  ['m09b-day', 'Ma Sói — player', 'Daytime: talk until sunset', 'The day clock is the sun: when it sets, the vote opens by itself.', 'msday', P, '&room=DEMO&cid=c0', []],
  ['m09c-narr-day', 'Ma Sói — narrator', 'Narrator: the day', 'The sun bar, +1 minute or stop the clock; Next opens the vote early.', 'msnarrday', P, '&room=DEMO&cid=c0', []],
  ['m09d-dawn-1', 'Ma Sói — player', 'Morning comic: one death', 'The same comic as the big screen, as a strip.', 'msdawn1', P, '&room=DEMO&cid=c0', ['WAIT:1500']],
  ['m09e-pins', 'Ma Sói — player', 'Nghi ngờ pins', 'Tap a player to pin a suspicion; everyone sees the counts.', 'mspins', P, '&room=DEMO&cid=c0', []],
  ['m09f-narr-dawn', 'Ma Sói — narrator', 'Narrator waits for the comic', 'Next unlocks when the strip ends.', 'msnarrdawn', P, '&room=DEMO&cid=c0', []],
  ['m06b-narr-witch2', 'Ma Sói — narrator', 'Narrator: the witch, two answers', 'Heal answered, poison still open.', 'msnarrwitch2', P, '&room=DEMO&cid=c0', []],
  ['m10-vote', 'Ma Sói — player', 'Voting on the phone', 'Tap who to vote out (or skip), then Chốt to lock it in: a vote can’t be changed. Votes stay hidden until the vote closes.', 'msvote', P, '&room=DEMO&cid=c0', []],
  ['m11-narr-vote', 'Ma Sói — narrator', 'Narrator: the vote', 'Live tally, who has not voted yet, and a dropdown per player for anyone voting by hand.', 'msnarrvote', P, '&room=DEMO&cid=c0', []],
  ['m12b-narr-replay', 'Ma Sói — narrator', 'Narrator: the replay', 'The narrator steps through the game (or lets it run) and every screen follows, so they can stop and tell what happened at the table.', 'msnarrend', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=ms-replay]')`), 'WAIT:300', click(`document.querySelector('[data-op=next]')`), 'WAIT:200', click(`document.querySelector('[data-op=next]')`), 'WAIT:200', click(`document.querySelector('[data-op=next]')`), 'WAIT:500']],
  ['m12-end', 'Ma Sói — player', 'The end', 'Who won, every role revealed, and the replay.', 'msend', P, '&room=DEMO&cid=c0', []],
  ['m13-replay', 'Ma Sói — player', 'Replay', 'The whole game step by step, with what really happened at night.', 'msend', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=ms-replay]')`), 'WAIT:600']],
  ['m20-tv-night', 'Ma Sói — big screen', 'Big screen — night', '', 'msnight', T, '&host&code=DEMO', ['WAIT:4000']],
  ['m21-tv-dawn', 'Ma Sói — big screen', 'Big screen — morning strip', '', 'msdawn', T, '&host&code=DEMO', ['WAIT:6500']],
  ['m21d-tv-comic-1', 'Ma Sói — big screen', 'Comic: one death', '', 'msdawn1', T, '&host&code=DEMO', ['WAIT:1500']],
  ['m21e-tv-comic-2', 'Ma Sói — big screen', 'Comic: two deaths', '', 'msdawn2', T, '&host&code=DEMO', ['WAIT:1500']],
  ['m21f-tv-comic-0', 'Ma Sói — big screen', 'Comic: nobody died', '', 'msdawn0', T, '&host&code=DEMO', ['WAIT:1500']],
  ['m21g-tv-comic-1b', 'Ma Sói — big screen', 'Comic: one death, another path', '', 'msdawn1b', T, '&host&code=DEMO', ['WAIT:1500']],
  ['m21h-tv-pins', 'Ma Sói — big screen', 'Day with suspicion pins', '', 'mspins', T, '&host&code=DEMO', []],
  ['m21b-tv-day', 'Ma Sói — big screen', 'Big screen — the sun crosses the sky', 'Daylight is the talk timer: the sun moves across, the village turns golden.', 'msday', T, '&host&code=DEMO', []],
  ['m21c-tv-dusk', 'Ma Sói — big screen', 'Big screen — dusk', 'Seconds before sunset: dusk falls, then the vote opens.', 'msdusk', T, '&host&code=DEMO', []],
  ['m22b-tv-vote', 'Ma Sói — big screen', 'Big screen — voting', 'Who has voted gets a stamp; nobody sees for whom until the result.', 'msvote', T, '&host&code=DEMO', ['WAIT:1200']],
  ['m22-tv-verdict', 'Ma Sói — big screen', 'Big screen — the vote lines', 'Every voter’s line to who they voted for, after the vote closes.', 'msverdict', T, '&host&code=DEMO', ['WAIT:1500']],
  ['m23-tv-end', 'Ma Sói — big screen', 'Big screen — the end', '', 'msend', T, '&host&code=DEMO', ['WAIT:3500']],
  // round 4
  ['o01-deal', 'Ma Sói — online', 'Online: look at your role', 'The clock ring: the night starts when everyone has looked, or at zero.', 'msadeal', P, '&room=DEMO&cid=c0', ['WAIT:900']],
  ['o02-guard', 'Ma Sói — online', 'Online: the bodyguard picks', 'The job is on the phone; the bar says what happens at zero.', 'msaguard', P, '&room=DEMO&cid=c0', ['WAIT:900']],
  ['o03-wolf-split', 'Ma Sói — online', 'Online: the pack disagrees', 'Each wolf’s tap is one scratch that goes faint; the card keeps a red frame. Split = nobody eaten.', 'msawolf', P, '&room=DEMO&cid=c0', ['WAIT:2200']],
  ['o04-wolf-ok', 'Ma Sói — online', 'Online: the pack agrees', 'Cắn is open now; any wolf can press it. If the clock runs out while they agree, the bite happens anyway.', 'msawolfok', P, '&room=DEMO&cid=c0', ['WAIT:2200']],
  ['r9a-deck', 'Ma Sói — setup', 'Setup: expansion roles', 'Tap a card to add it; ⓘ opens the card.', 'mslobbyx', P, '&room=DEMO&cid=c0', [`document.querySelector('.ms-soon').scrollIntoView({ block: 'center' })`]],
  ['r9b-info', 'Ma Sói — setup', 'Setup: ⓘ on Sói Trắng', 'Verdict, difficulty and the card.', 'mslobbyx', P, '&room=DEMO&cid=c0', ["MaSoiUI._info('white')", 'WAIT:500']],
  ['r9c-cupid', 'Ma Sói — online', 'Online: Cupid', 'Two picks, then Bắn tên.', 'msacupid', P, '&room=DEMO&cid=c0', ['WAIT:900']],
  ['r9d-fox', 'Ma Sói — online', 'Online: Con Cáo', 'Three seats sniffed.', 'msafox', P, '&room=DEMO&cid=c0', ['WAIT:1400']],
  ['r9e-piper', 'Ma Sói — online', 'Online: Kẻ Thổi Sáo', 'Charm two.', 'msapiper', P, '&room=DEMO&cid=c0', ['WAIT:900']],
  ['r9f0-girl', 'Ma Sói — online', 'Online: Cô Bé, eyes shut', 'Hold the button to peek while the wolves choose.', 'msagirl0', P, '&room=DEMO&cid=c0', ['WAIT:900']],
  ['r9f-girl', 'Ma Sói — online', 'Online: Cô Bé peeks', 'Holding: the longer she looks, the more wolves she sees and the higher the risk.', 'msagirl', P, '&room=DEMO&cid=c0', ['WAIT:900']],
  ['r9h-goat', 'Ma Sói — online', 'Online: Kẻ Thế Mạng chooses', 'He died for the tie: he names who may vote tomorrow.', 'msagoat', P, '&room=DEMO&cid=c0', ['WAIT:900']],
  ['r9i-goatban', 'Ma Sói — online', 'Online: sitting out the vote', 'The scapegoat left you out: you can talk, not vote.', 'msagoatban', P, '&room=DEMO&cid=c0', ['WAIT:900']],
  ['r9g-rage', 'Ma Sói — online', 'Online: Sói Con rage', 'Two bites tonight.', 'msarage', P, '&room=DEMO&cid=c0', ['WAIT:1200']],
  ['r9h-elect', 'Ma Sói — player', 'Electing the mayor', 'Day 1 morning.', 'msaelect', P, '&room=DEMO&cid=c0', ['WAIT:900']],
  ['r9i-mayor', 'Ma Sói — player', 'The mayor’s sash', 'Linh is mayor.', 'msamayor', P, '&room=DEMO&cid=c0', ['WAIT:2500']],
  ['r10a-deck', 'Ma Sói — setup', 'Setup: the six new cards', '', 'mslobbyx10', P, '&room=DEMO&cid=c0', [`document.querySelector('.ms-soon').scrollIntoView({ block: 'end' })`]],
  ['r10b-thief', 'Ma Sói — online', 'Online: Ăn Trộm, swap or keep', '', 'msathief', P, '&room=DEMO&cid=c0', ['WAIT:900']],
  ['r10c-thiefw', 'Ma Sói — online', 'Online: Ăn Trộm, two wolves', 'Must take one.', 'msathiefw', P, '&room=DEMO&cid=c0', ['WAIT:900']],
  ['r10d-wseer', 'Ma Sói — online', 'Online: Sói Tiên Tri reads Erik', '', 'msawseer', P, '&room=DEMO&cid=c0', ['WAIT:3000']],
  ['r10e-twins', 'Ma Sói — player', 'Anh Em: the card knows the twin', '', 'msatwins', P, '&room=DEMO&cid=c0', ['WAIT:900']],
  ['r10f-narr-thief', 'Ma Sói — narrator', 'Narrator: the thief step', '', 'msntief', P, '&room=DEMO&cid=c0', ['WAIT:600']],
  ['r10g-tanner', 'Ma Sói — player', 'Chán Đời wins', '', 'msatanner', P, '&room=DEMO&cid=c0', ['WAIT:1500']],
  ['r9j-white', 'Ma Sói — player', 'Sói Trắng wins', 'The lone wolf.', 'msawhite', P, '&room=DEMO&cid=c0', ['WAIT:1500']],
  ['o04b-wolf-bit', 'Ma Sói — online', 'Online: a wolf pressed Cắn', 'The faint picks clear, the 3-claw scratch draws.', 'msawolfbit', P, '&room=DEMO&cid=c0', ['WAIT:2200']],
  ['o05-fx-wolf', 'Ma Sói — online', 'Night action: wolf', 'The quiet burst on the chosen card (caught mid-way).', 'msawolf', P, '&room=DEMO&cid=c0', ['WAIT:600', "setTimeout(() => MaSoiUI._fx('wolf', 'Thu'), 220)"]],
  ['o05-fx-guard', 'Ma Sói — online', 'Night action: guard', 'The quiet burst on the chosen card (caught mid-way).', 'msawolf', P, '&room=DEMO&cid=c0', ['WAIT:600', "setTimeout(() => MaSoiUI._fx('guard', 'Thu'), 220)"]],
  ['o05-fx-heal', 'Ma Sói — online', 'Night action: heal', 'The quiet burst on the chosen card (caught mid-way).', 'msawolf', P, '&room=DEMO&cid=c0', ['WAIT:600', "setTimeout(() => MaSoiUI._fx('heal', 'Thu'), 220)"]],
  ['o05-fx-poison', 'Ma Sói — online', 'Night action: poison', 'The quiet burst on the chosen card (caught mid-way).', 'msawolf', P, '&room=DEMO&cid=c0', ['WAIT:600', "setTimeout(() => MaSoiUI._fx('poison', 'Thu'), 220)"]],
  ['o05-fx-seer-wolf', 'Ma Sói — online', 'Night action: seer-wolf', 'The quiet burst on the chosen card (caught mid-way).', 'msawolf', P, '&room=DEMO&cid=c0', ['WAIT:600', "setTimeout(() => MaSoiUI._fx('seer-wolf', 'Thu'), 220)"]],
  ['o05-fx-shot', 'Ma Sói — online', 'Night action: shot', 'The quiet burst on the chosen card (caught mid-way).', 'msawolf', P, '&room=DEMO&cid=c0', ['WAIT:600', "setTimeout(() => MaSoiUI._fx('shot', 'Thu'), 220)"]],
  ['o05-seer', 'Ma Sói — online', 'Online: the seer sees at once', '', 'msaseer', P, '&room=DEMO&cid=c0', ['WAIT:900']],
  ['o06-witch', 'Ma Sói — online', 'Online: the witch decides', '', 'msawitch', P, '&room=DEMO&cid=c0', ['WAIT:900']],
  ['o07-night', 'Ma Sói — online', 'Online: nothing to do tonight', '', 'msanight', P, '&room=DEMO&cid=c0', ['WAIT:900']],
  ['o08-wake', 'Ma Sói — online', 'Online: morning comic', '', 'msawake', P, '&room=DEMO&cid=c0', ['WAIT:900']],
  ['o09-day', 'Ma Sói — online', 'Online: talk, then ready to vote', 'The vote opens when every living player taps Ready, or at sunset.', 'msaday', P, '&room=DEMO&cid=c0', ['WAIT:900']],
  ['o10-vote', 'Ma Sói — online', 'Online: the vote', '', 'msavote', P, '&room=DEMO&cid=c0', ['WAIT:900']],
  ['o11-verdict', 'Ma Sói — online', 'Online: the result, then sleep', 'The night starts when everyone taps Sleep, or at zero.', 'msaverdict', P, '&room=DEMO&cid=c0', ['WAIT:900']],
  ['o12-end', 'Ma Sói — online', 'Online: the end', '', 'msaend', P, '&room=DEMO&cid=c0', ['WAIT:900']],
  ['o20-tv-verdict', 'Ma Sói — online', 'Online: big screen (if any)', '', 'msaverdict', T, '&host&code=DEMO', ['WAIT:2500']],
  ['m30-hold-wolf', 'Ma Sói — player', 'Holding the card (a wolf)', '', 'msdaywolf', P, '&room=DEMO&cid=c0', [HOLD]],
  ['m31-badges', 'Ma Sói — player', 'Role badges dragged onto the village', '', 'mspins', P, '&room=DEMO&cid=c0', [DRAG('seer', 1), DRAG('guard', 2), DRAG('hunter', 4), 'WAIT:300']],
  ['m32-verdict', 'Ma Sói — player', 'The verdict, in the page', '', 'msliveverdict', P, '&room=DEMO&cid=c0', ['WAIT:1500']],
  ['m33-dead', 'Ma Sói — player', 'Dead, still following', '', 'msdeadverdict', P, '&room=DEMO&cid=c0', ['WAIT:1500']],
  ['m34-short', 'Ma Sói — player', 'Not more than half', '', 'msshort', P, '&room=DEMO&cid=c0', ['WAIT:800']],
  ['m35-comic-tap', 'Ma Sói — player', 'The comic page, two panels in', '', 'msdawnlive', P, '&room=DEMO&cid=c0', ['WAIT:400', click(`document.querySelector('[data-act=ms-ff]')`), 'WAIT:900']],
  ['m36-dawn-2', 'Ma Sói — player', 'Comic page: two deaths', '', 'msdawn2', P, '&room=DEMO&cid=c0', ['WAIT:1500']],
  ['m37-dawn-0', 'Ma Sói — player', 'Comic page: nobody died', '', 'msdawn0', P, '&room=DEMO&cid=c0', ['WAIT:1500']],
  ['m38-end-wolves', 'Ma Sói — player', 'The end (wolves win)', '', 'msendwolves', P, '&room=DEMO&cid=c0', ['WAIT:3600']],
  ['m12c-end-mid', 'Ma Sói — player', 'The end, half way', '', 'msend', P, '&room=DEMO&cid=c0', ['WAIT:1500']],
  ['m24-tv-sunrise', 'Ma Sói — big screen', 'Sunrise', '', 'msday', T, '&host&code=DEMO', ['window.MaSoiUI._sky(.27)', 'WAIT:1500']],
  ['m25-tv-morning', 'Ma Sói — big screen', 'Morning', '', 'msday', T, '&host&code=DEMO', ['window.MaSoiUI._sky(.36)', 'WAIT:1500']],
  ['m26-tv-noon', 'Ma Sói — big screen', 'Noon', '', 'msday', T, '&host&code=DEMO', ['window.MaSoiUI._sky(.5)', 'WAIT:1500']],
  ['m27-tv-sunset', 'Ma Sói — big screen', 'Sunset', '', 'msday', T, '&host&code=DEMO', ['window.MaSoiUI._sky(.735)', 'WAIT:1500']],
  ['m28-tv-moonrise', 'Ma Sói — big screen', 'Moonrise', '', 'msday', T, '&host&code=DEMO', ['window.MaSoiUI._sky(.8)', 'WAIT:1500']],
  ['m29-tv-midnight', 'Ma Sói — big screen', 'Midnight', '', 'msday', T, '&host&code=DEMO', ['window.MaSoiUI._sky(.0)', 'WAIT:1500']],
  ['k01-lobby', 'Tranh Kể — phone', 'Waiting room set to Tranh Kể', '', 'tklobby', P, '&room=DEMO&cid=c0', [`document.querySelector('.pk-opts') && document.querySelector('.pk-opts').scrollIntoView({ block: 'center' })`]],
  ['k02-tell', 'Tranh Kể — phone', 'Bà kể: choose a painting', '', 'tktell', P, '&room=DEMO&cid=c0', []],
  ['k03-tell-sel', 'Tranh Kể — phone', 'Bà kể: one chosen, clue typed', '', 'tktell', P, '&room=DEMO&cid=c0', [`document.querySelectorAll('.tk-grid .tk-card')[2].click()`, `document.getElementById('tk-clue').value = 'Nước chảy đá mòn'; document.getElementById('tk-clue').dispatchEvent(new Event('input', { bubbles: true }))`]],
  ['k04-wait', 'Tranh Kể — phone', 'Waiting for the storyteller', '', 'tkwait', P, '&room=DEMO&cid=c0', []],
  ['k05-pick', 'Tranh Kể — phone', 'Pick a card for the clue', '', 'tkpick', P, '&room=DEMO&cid=c0', [`document.querySelectorAll('.tk-grid .tk-card')[1].click()`]],
  ['k06-picked', 'Tranh Kể — phone', 'Picked, waiting for others', '', 'tkpicked', P, '&room=DEMO&cid=c0', []],
  ['k07-pick3', 'Tranh Kể — phone', '3 players: two cards each', '', 'tkpick3', P, '&room=DEMO&cid=c0', [`document.querySelectorAll('.tk-grid .tk-card')[0].click()`, `document.querySelector('[data-act=tk-give]').click()`]],
  ['k08-teller-wait', 'Tranh Kể — phone', 'Storyteller waits', '', 'tktellerwait', P, '&room=DEMO&cid=c0', []],
  ['k09-vote', 'Tranh Kể — phone', 'Vote: find the storyteller painting', '', 'tkvote', P, '&room=DEMO&cid=c0', [`document.querySelectorAll('.tk-slot[data-act]')[0].click()`]],
  ['k10-voted', 'Tranh Kể — phone', 'Voted', '', 'tkvoted', P, '&room=DEMO&cid=c0', []],
  ['k11-vote-teller', 'Tranh Kể — phone', 'Storyteller during the vote', '', 'tkvoteteller', P, '&room=DEMO&cid=c0', []],
  ['k12-result', 'Tranh Kể — phone', 'Result: some found it', '', 'tkresult', P, '&room=DEMO&cid=c0', ['WAIT:2500']],
  ['k13-result-me', 'Tranh Kể — phone', 'Result: my perfect round', '', 'tkresultme', P, '&room=DEMO&cid=c0', ['WAIT:2500']],
  ['k14-result-all', 'Tranh Kể — phone', 'Result: everyone found it', '', 'tkresultall', P, '&room=DEMO&cid=c0', ['WAIT:2500']],
  ['k15-zoom', 'Tranh Kể — phone', 'A painting, big', '', 'tkpick', P, '&room=DEMO&cid=c0', [`document.querySelectorAll('.tk-grid .tk-card')[1].click()`, `document.querySelectorAll('.tk-grid .tk-card')[1].click()`]],
  ['k16-board', 'Tranh Kể — phone', 'Standings and gallery', '', 'tkmid', P, '&room=DEMO&cid=c0', [`document.querySelector('[data-act=tk-board]').click()`]],
  ['k17-end', 'Tranh Kể — phone', 'The end: a carp becomes a dragon', '', 'tkend', P, '&room=DEMO&cid=c0', ['WAIT:11500']],
  ['k18-rules', 'Tranh Kể — phone', 'Rules', '', 'tktell', P, '&room=DEMO&cid=c0', [`document.querySelector('[data-act=tk-guide]').click()`]],
  ['k20-tv-tell', 'Tranh Kể — big screen', 'Big screen: Bà kể chooses', '', 'tkwait', T, '&host&code=DEMO', []],
  ['k21-tv-pick', 'Tranh Kể — big screen', 'Big screen: cards going down', '', 'tkpick', T, '&host&code=DEMO', ['WAIT:800']],
  ['k22-tv-vote', 'Tranh Kể — big screen', 'Big screen: the table', '', 'tkvote', T, '&host&code=DEMO', []],
  ['k23-tv-result', 'Tranh Kể — big screen', 'Big screen: the coins', '', 'tkresult', T, '&host&code=DEMO', ['WAIT:3000']],
  ['k24-tv-mid', 'Tranh Kể — big screen', 'Big screen: the river mid-game', '', 'tkmid', T, '&host&code=DEMO', ['WAIT:2000']],
  ['k25-tv-end', 'Tranh Kể — big screen', 'Big screen: the dragon', '', 'tkend', T, '&host&code=DEMO', ['WAIT:13500']],
  ['k30-tv-intro', 'Tranh Kể — big screen', 'The opening: carp waiting', 'Spread over the lower river before the first round.', 'tkrec', T, '&host&code=DEMO', ['WAIT:900']],
  ['k31-tv-intro-jump', 'Tranh Kể — big screen', 'The opening: the leap', 'One after another they leap to the start line.', 'tkrec', T, '&host&code=DEMO', ['WAIT:2700']],
  ['k32-tv-swim', 'Tranh Kể — big screen', 'Swimming up the river', 'After the coins land, each carp swims its points along the water.', 'tkresult', T, '&host&code=DEMO', ['WAIT:4600']],
  ['k33-tv-ready', 'Tranh Kể — big screen', 'Ready: leap and flip', 'Ready carp leap and flip on the spot; a green Sẵn sàng under the name.', 'tkready', T, '&host&code=DEMO', ['WAIT:9000']],
  ['k34-tv-cut1', 'Tranh Kể — big screen', 'Dragon Gate: the leap from the pool', '', 'tkend', T, '&host&code=DEMO', ['WAIT:2500']],
  ['k35-tv-cut2', 'Tranh Kể — big screen', 'Dragon Gate: the climb', '', 'tkend', T, '&host&code=DEMO', ['WAIT:3600']],
  ['k36-tv-cut3', 'Tranh Kể — big screen', 'Dragon Gate: the change', '', 'tkend', T, '&host&code=DEMO', ['WAIT:4900']],
  ['k36b-tv-cut4', 'Tranh Kể — big screen', 'Dragon Gate: the dragon', '', 'tkend', T, '&host&code=DEMO', ['WAIT:6600']],
  ['k37-ph-cut', 'Tranh Kể — phone', 'Phone: the climb to the gate', '', 'tkend', P, '&room=DEMO&cid=c0', ['WAIT:2800']],
  ['k38-ph-cut2', 'Tranh Kể — phone', 'Phone: the dragon', '', 'tkend', P, '&room=DEMO&cid=c0', ['WAIT:7000']],
  ['k39-tv-cut2x', 'Tranh Kể — big screen', 'Dragon Gate: two cross at once', 'Both koi leap; both become dragons, the leader in front.', 'tkend2', T, '&host&code=DEMO', ['WAIT:6600']],
  ['k40-ph-cut2x', 'Tranh Kể — phone', 'Phone: two cross at once', '', 'tkend2', P, '&room=DEMO&cid=c0', ['WAIT:7000']],
];

const port = 9333;
const edge = spawn(EDGE, ['--headless=new', '--remote-debugging-port=' + port, '--disable-gpu', '--no-first-run', '--user-data-dir=' + join(process.env.TEMP || '.', 'phao-shots-edge'), 'about:blank'], { stdio: 'ignore' });
let wsUrl = null;
for (let i = 0; i < 50 && !wsUrl; i++) {
  await wait(200);
  try { const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); const pg = list.find(t => t.type === 'page'); if (pg) wsUrl = pg.webSocketDebuggerUrl; } catch (e) { /* not up yet */ }
}
if (!wsUrl) { console.error('Edge did not start'); edge.kill(); process.exit(1); }
const ws = new WebSocket(wsUrl);
await new Promise(r => { ws.onopen = r; });
let id = 0; const pending = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') console.log('PAGE ERROR', (m.params.exceptionDetails.exception || {}).description || m.params.exceptionDetails.text); };
const cdp = (method, params) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Network.enable'); await cdp('Network.setCacheDisabled', { cacheDisabled: true });

mkdirSync(OUT, { recursive: true });
const index = [];
const ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null; // ONLY=regex re-shoots just those files
for (const [file, group, title, note, scene, device, extra, steps] of SHOTS) {
  if (ONLY && !ONLY.test(file)) continue;
  const phone = device === P;
  await cdp('Emulation.setDeviceMetricsOverride', phone ? { width: 390, height: 760, deviceScaleFactor: 2, mobile: true } : { width: +(process.env.TVW || 1600), height: +(process.env.TVH || 900), deviceScaleFactor: 1, mobile: false });
  await cdp('Emulation.setUserAgentOverride', { userAgent: phone ? PHONE_UA : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36 Edg/130.0' });
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: phone, maxTouchPoints: phone ? 5 : 0 });
  await cdp('Page.navigate', { url: BASE + '?scene=' + scene + extra });
  await wait(1400);
  let err = null;
  for (const s of steps) {
    if (s.startsWith('WAIT:')) { await wait(+s.slice(5)); continue; } // let an animation reach the frame we want
    const r = await cdp('Runtime.evaluate', { expression: s });
    if (r.result && r.result.exceptionDetails) err = r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description;
    await wait(250);
  }
  if (group !== 'Waiting — live') await cdp('Runtime.evaluate', { expression: "document.getElementById('toasts').innerHTML = ''" }); // live shots keep their toasts
  await wait(300);
  // nothing may scroll on a phone (round 6): report the page and the game panel when they are taller than the screen
  const ov = phone ? await cdp('Runtime.evaluate', { expression: "(() => { const d = document.scrollingElement, q = document.querySelector('.pk-ph'); return [d.scrollHeight - innerHeight, q ? q.scrollHeight - q.clientHeight : 0].join(',') })()", returnByValue: true }) : null;
  const over = ov && ov.result && ov.result.result ? ov.result.result.value.split(',').map(Number) : [0, 0];
  if (over[0] > 1 || over[1] > 1) console.log('OVERFLOW ' + file + ' page+' + over[0] + ' panel+' + over[1]);
  const shot = await cdp('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(OUT, file + '.png'), Buffer.from(shot.result.data, 'base64'));
  index.push({ file: file + '.png', group, title, note, device });
  console.log(err ? 'WARN ' + file + ' ' + err : 'ok ' + file);
}
if (!ONLY) writeFileSync(join(OUT, 'index.json'), JSON.stringify(index, null, 1));
ws.close(); edge.kill();
process.exit(0);
