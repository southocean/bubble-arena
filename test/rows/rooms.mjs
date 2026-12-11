// Spectators, seat switching, over-cap start refusal, and host menus (test/scenes/rooms.js).
// Row prefix: sp* (run ONLY='^sp' node test/shots.mjs).
const P = 'phone', T = 'tv', G = 'Rooms & Spectators';
export default [
  ['sp01-lobby-watch', G, 'Waiting room: spectators row + Watch switch', 'Seated host sees the Watching row under "In this room" (dashed outline, 👀 badge) and the "👀 Watch" switch beside Đổi chỗ ngồi.', 'rmlobby', P, '&room=DEMO&cid=c0', ['WAIT:200']],
  ['sp01b-lobby-watcher', G, 'Waiting room: spectator phone', 'Spectator sees "🪑 Sit down" without Đổi chỗ ngồi in the waiting room tools (and no 💬 chat).', 'rmlobby', P, '&room=DEMO&cid=c9', [`document.querySelector('.lb-tools').scrollIntoView({block:'center'})`, 'WAIT:200']],
  ['sp02-lobby-overcap', G, 'Waiting room: over the cap', '6 seated in Tá Lả (max 4): status line above Start says how many must watch; Start is dimmed.', 'rmovercap', P, '&room=DEMO&cid=c0', [`document.querySelector('.lb-cap-warn').scrollIntoView({block:'center'})`, 'WAIT:200']],
  ['sp03-phao-watch', G, 'Pháo Nổ: spectator phone mid-game', 'Table view, slim "👀 Watching" status line, emoji button, and single "🪑 Sit next game" button.', 'rmphaowatch', P, '&room=DEMO&cid=c9', ['WAIT:250']],
  ['sp04-phao-sitnext', G, 'Pháo Nổ: "Sit next game" on', 'Hint line shows "✓ You sit at the next game" and the button flips to "Stay watching".', 'rmphaositnext', P, '&room=DEMO&cid=c9', ['WAIT:250']],
  ['sp05-tala-watch', G, 'Tá Lả: spectator phone mid-game', 'Public table view (no hidden cards), slim "👀 Watching" bar, emoji button, and "🪑 Sit next game".', 'rmtalawatch', P, '&room=DEMO&cid=c9', ['WAIT:300']],
  ['sp06-host-menu', G, 'Host menu on a player tile', 'Tap a seated player in the lobby: "👀 Make spectator" and "🚪 Remove from room".', 'rmlobby', P, '&room=DEMO&cid=c0', [`document.querySelector('.ph-name [data-act="hostmenu"], .ph-name[data-act="hostmenu"]').click()`, 'WAIT:200']],
  ['sp07-room-watch', G, 'Mid-game room menu: "Watch instead"', 'Seated player opens ☰ during play and can switch to watching.', 'rmphaowatch', P, '&room=DEMO&cid=c1', [`document.querySelector('[data-act="room"]').click()`, 'WAIT:200']],
  ['sp08-tv-head', G, 'TV mid-game: 👀 N in shared header', 'Compact spectator counter in tv-head, never over seats.', 'rmtvwatch', T, '&host&code=DEMO', ['WAIT:250']],
  ['sp09-tv-lobby-watch', G, 'TV waiting room: spectators panel + head badge', 'Spectator names with seat/remove controls under the seats, plus 👀 2 in tv-head.', 'rmlobby', T, '&host&code=DEMO', ['WAIT:250']],
  ['sp10-phao-over-sitnext', G, 'Pháo Nổ over: spectator with Sit next queued', 'Spectator on Pháo Nổ over screen with fixed hint slot ("✓ You sit at the next game") above Lobby + Stay watching.', 'rmphaoover', P, '&room=DEMO&cid=c9', ['WAIT:250']],
  ['sp11-tala-over-watch', G, 'Tá Lả over: spectator phone', 'Spectator on non-Pháo (Tá Lả) over screen with Sit next queued stacked cleanly above Về phòng + Stay watching.', 'rmtalaover', P, '&room=DEMO&cid=c9', ['WAIT:250']],
  ['sp12-host-room-menu', G, 'Mid-game host ☰ menu', 'Host opens ☰ during play: Watch instead, Players & Watching host-control chips, End game, Leave.', 'rmphaowatch', P, '&room=DEMO&cid=c0', [`document.querySelector('[data-act="room"]').click()`, 'WAIT:200']],
  ['sp13-tv-overcap', G, 'TV waiting room: over the cap', '6 seated in Tá Lả (max 4) on TV: over-cap status line, dimmed Start game, clear seat corner controls.', 'rmovercap', T, '&host&code=DEMO', ['WAIT:250']],
  ['sp14-lobby-watcher-row', G, 'Waiting room: spectator phone (Watching row)', 'Spectator phone at top of lobby showing dashed header badge and the Watching row with Huy (you).', 'rmlobby', P, '&room=DEMO&cid=c9', ['WAIT:200']],
];
