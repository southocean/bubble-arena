// Chat shots (chat/chat.js, docs/CHAT.md): [file, group, title, note, scene, 'phone'|'tv', extra, steps]
// ?chat=1 seeds a short conversation in the fake room's history; F.chat(name, text, mic) sends a live one;
// F.fakeSR() / F.fakeSR('deny') stand in for the Web Speech API and F.say(text) is what it hears.
const P = 'phone', T = 'tv', ME = '&room=DEMO&cid=c0&chat=1', G = 'Chat';
const OPEN = `document.querySelector('.chat-fab').click()`;
const HOLD = `(() => { const m = document.querySelector('.chat-mic'), r = m.getBoundingClientRect(); m.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 9, clientX: r.x + 20, clientY: r.y + 20 })); })()`;
const SLIDE = `(() => { const m = document.querySelector('.chat-mic'), r = m.getBoundingClientRect(); m.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 9, clientX: r.x + 20, clientY: r.y - 80 })); })()`;
export default [
  ['ch01-badge-phao', G, 'Pháo Nổ: the chat button with unread messages', 'Slim 💬 at the left end of the button row; the red count is what came in while the chat was closed (a soft pop and a short buzz, silent when the sound is off).', 'other', P, ME, [`window.__fake.chat('Mít', 'Nhanh lên Erik ơi')`, 'WAIT:300']],
  ['ch02-open-phao', G, 'Pháo Nổ: the chat open', 'Takes over the whole phone, Messenger style: avatars and names on the left, mine on the right, newest at the bottom. 🎤 marks a dictated message. ✕ goes back to the game.', 'turn', P, ME, [OPEN, 'WAIT:300']],
  ['ch03-open-noigian', G, 'Nội Gián: chat theme', 'The lacquer red and parchment of the table, over the map.', 'ngvote', P, ME, [OPEN, 'WAIT:300']],
  ['ch04-open-tamquoc', G, 'Tam Quốc: chat theme', 'The sunset camp under a dark veil; war-red bubbles.', 'tqturn', P, ME, [OPEN, 'WAIT:300']],
  ['ch05-open-nothan', G, 'Nỏ Thần: chat theme', 'Cổ Loa from above; bronze bubbles.', 'ntteamme', P, ME, [OPEN, 'WAIT:300']],
  ['ch06-open-baucua', G, 'Bầu Cua: chat theme', 'The Tết courtyard; red and gold.', 'bcbet', P, '&room=DEMO&cid=c0&chat=1', [OPEN, 'WAIT:300']],
  ['ch07-dictate', G, 'Hold the mic: dictation', 'Hold the mic and speak: the words appear in the box as you talk. Release to send; the clock stops at 0:30.', 'turn', P, ME, [`window.__fake.fakeSR()`, OPEN, HOLD, `window.__fake.say('Ai đang giữ lá Xô Nước vậy')`, 'WAIT:1300']],
  ['ch07b-dictate-keep', G, 'Dictation: slide off to edit', 'Slide off the mic before letting go: the words stay in the box to fix, then Send.', 'turn', P, ME, [`window.__fake.fakeSR()`, OPEN, HOLD, `window.__fake.say('Ai đang giữ lá Xô Nước vậy')`, SLIDE, 'WAIT:1300']],
  ['ch07c-dictate-sent', G, 'Dictation: released, sent', 'The message lands with a small 🎤.', 'turn', P, ME, [`window.__fake.fakeSR()`, OPEN, HOLD, `window.__fake.say('Ai đang giữ lá Xô Nước vậy', true)`, `document.querySelector('.chat-mic').dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 9 }))`, 'WAIT:600']],
  ['ch08-mic-denied', G, 'Mic refused', 'One short line, and the mic button goes away for this visit: the keyboard has its own mic.', 'turn', P, ME, [`window.__fake.fakeSR('deny')`, OPEN, HOLD, 'WAIT:500']],
  ['ch09-lobby-badge', G, 'Waiting room: the chat chip', 'No button row here, so the chip sits in the bottom-left corner.', 'lobby', P, ME, []],
  ['ch09b-lobby-open', G, 'Waiting room: chat open', 'The waiting room uses the Bubble Arena look.', 'lobby', P, ME, [OPEN, 'WAIT:300']],
  ['ch09c-lobby-spectator', G, 'Not joined yet: read only', 'Someone who has not picked a name can read; the box asks for a name.', 'lobbynew', P, '&room=DEMO&cid=c9&chat=1', [OPEN, 'WAIT:300']],
  ['ch10-tv-toast', G, 'Big screen: chat toasts', 'New messages show bottom left for 7 s (three at most); dictated ones carry 🎤.', 'tvgame', T, '&host&code=DEMO&chat=1', [`window.__fake.chat('Mít', 'Ván này tui thắng chắc rồi')`, 'WAIT:200', `window.__fake.chat('Linh', 'Nam ơi tới lượt bạn kìa', 1)`, 'WAIT:600']],
  ['ch11-badge-noigian', G, 'Nội Gián: the button beside Vai', 'The row moves over to make room; Vai keeps its slot.', 'ngdeal', P, ME, []],
  ['ch12-badge-tamquoc', G, 'Tam Quốc: the button beside Hết lượt', '', 'tqturn', P, ME, []],
];
