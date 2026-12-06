// Chat shots (chat/chat.js, docs/CHAT.md): [file, group, title, note, scene, 'phone'|'tv', extra, steps]
// ?chat=1 seeds a short conversation in the fake room's history; F.chat(name, text, mic) sends a live one;
// F.fakeSR() / F.fakeSR('deny') stand in for the Web Speech API and F.say(text) is what it hears.
const P = 'phone', T = 'tv', ME = '&room=DEMO&cid=c0&chat=1', G = 'Chat';
const OPEN = `document.querySelector('.chat-fab').click()`;
const TAP = `document.querySelector('.chat-mic').click()`;
const EDIT = `document.querySelector('.chat-edit').click()`;
export default [
  ['ch01-badge-phao', G, 'Pháo Nổ: the chat button with unread messages', 'Slim 💬 at the left end of the button row; the red count is what came in while the chat was closed (a soft pop and a short buzz, silent when the sound is off).', 'other', P, ME, [`window.__fake.chat('Mít', 'Nhanh lên Erik ơi')`, 'WAIT:300']],
  ['ch02-open-phao', G, 'Pháo Nổ: the chat open', 'Takes over the whole phone, Messenger style: avatars and names on the left, mine on the right, newest at the bottom. 🎤 marks a dictated message. ✕ goes back to the game.', 'other', P, ME, [OPEN, 'WAIT:300']],
  ['ch03-open-noigian', G, 'Nội Gián: chat theme', 'The lacquer red and parchment of the table, over the map.', 'ngvote', P, ME, [OPEN, 'WAIT:300']],
  ['ch04-open-tamquoc', G, 'Tam Quốc: chat theme', 'The sunset camp under a dark veil; war-red bubbles.', 'tqturn', P, ME, [OPEN, 'WAIT:300']],
  ['ch05-open-nothan', G, 'Nỏ Thần: chat theme', 'Cổ Loa from above; bronze bubbles.', 'ntteamme', P, ME, [OPEN, 'WAIT:300']],
  ['ch06-open-baucua', G, 'Bầu Cua: chat theme', 'The Tết courtyard; red and gold.', 'bcbet', P, '&room=DEMO&cid=c0&chat=1', [OPEN, 'WAIT:300']],
  ['ch07-dictate', G, 'Tap the mic: dictation', 'The mic sits in the send slot while the box is empty. Tap it and speak: the words appear in the box as you talk; tap the mic again to send; it stops at 0:30.', 'other', P, ME, [`window.__fake.fakeSR()`, OPEN, TAP, `window.__fake.say('Ai đang giữ lá Xô Nước vậy')`, 'WAIT:1300']],
  ['ch07b-dictate-keep', G, 'Dictation: Sửa keeps the words', 'Sửa stops listening and leaves the words in the box to fix, then Send.', 'other', P, ME, [`window.__fake.fakeSR()`, OPEN, TAP, `window.__fake.say('Ai đang giữ lá Xô Nước vậy')`, EDIT, 'WAIT:600']],
  ['ch07c-dictate-sent', G, 'Dictation: tapped again, sent', 'The message lands with a small 🎤.', 'other', P, ME, [`window.__fake.fakeSR()`, OPEN, TAP, `window.__fake.say('Ai đang giữ lá Xô Nước vậy', true)`, TAP, 'WAIT:600']],
  ['ch08-mic-denied', G, 'Mic refused', 'One short line, and the mic button goes away for this visit: the keyboard has its own mic.', 'other', P, ME, [`window.__fake.fakeSR('deny')`, OPEN, TAP, 'WAIT:500']],
  ['ch09-lobby-badge', G, 'Waiting room: the chat chip', 'No button row in the waiting room: the chip sits in the "In this room" row, left of the emoji button; its count opens to the left, clear of ☰.', 'lobby', P, ME, []],
  ['ch09b-lobby-open', G, 'Waiting room: chat open', 'The waiting room uses the Bubble Arena look.', 'lobby', P, ME, [OPEN, 'WAIT:300']],
  ['ch09c-lobby-spectator', G, 'Not joined yet: read only', 'Someone who has not picked a name can read; the box asks for a name.', 'lobbynew', P, '&room=DEMO&cid=c9&chat=1', [OPEN, 'WAIT:300']],
  ['ch10-tv-toast', G, 'Big screen: chat toasts', 'New messages show just under the header for 7 s (three at most), one line each, 🎤 after a dictated one.', 'tvgame', T, '&host&code=DEMO&chat=1', [`window.__fake.chat('Mít', 'Ván này tui thắng chắc rồi')`, 'WAIT:200', `window.__fake.chat('Linh', 'Nam ơi tới lượt bạn kìa', 1)`, 'WAIT:600']],
  ['ch11-badge-noigian', G, 'Nội Gián: the button beside Vai', 'Only the button line moves over (by 58 px, so a clock ring stays 8 px clear); Vai keeps its slot.', 'ngdeal', P, ME, []],
  ['ch12-badge-tamquoc', G, 'Tam Quốc: the button beside Hết lượt', '', 'tqturn', P, ME, []],
  ['ch10b-tv-noigian', G, 'Big screen: chat toasts in Nội Gián', 'Above the seats, under the header; long lines end in …', 'ngvote', T, '&host&code=DEMO&chat=1', [`window.__fake.chat('Mít', 'Ván này tui thắng chắc rồi')`, 'WAIT:200', `window.__fake.chat('Linh', 'Nam ơi tới lượt bạn kìa, nhanh lên không thì hết giờ bây giờ', 1)`, 'WAIT:600']],
  ['ch10c-tv-baucua', G, 'Big screen: chat toasts in Bầu Cua', '', 'bcbet', T, '&host&code=DEMO&chat=1', [`window.__fake.chat('Mít', 'Ván này tui thắng chắc rồi')`, 'WAIT:200', `window.__fake.chat('Linh', 'Nam ơi tới lượt bạn kìa, nhanh lên không thì hết giờ bây giờ', 1)`, 'WAIT:600']],
  ['ch10d-tv-masoi', G, 'Big screen: chat toasts in Ma Sói', '', 'msnight', T, '&host&code=DEMO&chat=1', [`window.__fake.chat('Mít', 'Ván này tui thắng chắc rồi')`, 'WAIT:200', `window.__fake.chat('Linh', 'Nam ơi tới lượt bạn kìa, nhanh lên không thì hết giờ bây giờ', 1)`, 'WAIT:600']],
  ['ch13-yourturn', G, 'Your turn while chatting', 'A gold strip slides in under the header with the game’s own clock; one buzz. Tap it to go back to the game; the draft stays in the box. The chat never closes by itself (only with an empty box and under 5 s left).', 'other', P, ME, [OPEN, `document.querySelector('.chat-in').value = 'để tui xem'; document.querySelector('.chat-in').dispatchEvent(new Event('input'))`, `(() => { const F = window.__fake; F.S.turn = 0; F.turnIdle = { name: 'Nam', ms: 31000, total: 45000 }; F.broadcast(); })()`, 'WAIT:600']],
  ['ch13b-yourturn-back', G, 'Tapped the strip: back to the game', 'The 💬 sits beside the row again; the draft waits in the box.', 'other', P, ME, [OPEN, `document.querySelector('.chat-in').value = 'để tui xem'; document.querySelector('.chat-in').dispatchEvent(new Event('input'))`, `(() => { const F = window.__fake; F.S.turn = 0; F.turnIdle = { name: 'Nam', ms: 31000, total: 45000 }; F.broadcast(); })()`, 'WAIT:500', `document.querySelector('.chat-turn').click()`, 'WAIT:400']],
  ['ch14-typed', G, 'Typing: the mic turns into Send', '', 'other', P, ME, [OPEN, `document.querySelector('.chat-in').value = 'Ai đang giữ Xô Nước?'; document.querySelector('.chat-in').dispatchEvent(new Event('input'))`, 'WAIT:200']],
  ['ch15-mic-silent', G, 'Nothing heard', 'The browser stopped listening by itself with no words: one short line.', 'other', P, ME, [`window.__fake.fakeSR('silent')`, OPEN, TAP, 'WAIT:500']],
  ['ch15b-mic-network', G, 'A speech error', 'Every error says one short line (here: network); the mic stays for the next try.', 'other', P, ME, [`window.__fake.fakeSR('network')`, OPEN, TAP, 'WAIT:400']],
  ['ch15c-mic-stuck', G, 'The browser never starts listening', 'After 3 s the try is let go (aborted) so the next tap starts clean.', 'other', P, ME, [`window.__fake.fakeSR('stuck')`, OPEN, TAP, 'WAIT:3600']],
  ['ch15d-mic-debug', G, '?micdebug: what the browser did', 'For testing on a real phone: the note lists the speech events with seconds.', 'other', P, ME + '&micdebug', [`window.__fake.fakeSR()`, OPEN, TAP, `window.__fake.say('Alo', true)`, 'WAIT:300']],
  ['ch16-nhanhmat-frozen', G, 'Nhanh Mắt: no row, the chip across from your score', 'Top right of your area, outside the card circle: clear of the Khựng! pill.', 'nmfrozen', P, ME, [`window.__nmFz()`]],
  ['ch17-poker-end', G, 'Poker end: docked beside Lobby', 'Re-placed after the entrance animation settles.', 'pkover', P, '&room=DEMO&cid=c0&chat=1', ['WAIT:1500']],
  ['ch18-baucua-end', G, 'Bầu Cua end: inside the panel', 'The button is part of the row: the three sit centred in the panel, clear of its frame.', 'bcend', P, '&room=DEMO&cid=c0&chat=1', ['WAIT:800']],
];
