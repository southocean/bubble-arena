# Chat

Table talk for every game: text, and dictation (tap the mic and talk; the room server turns the clip into text). Friends only, so no moderation.

## Files
- `chat/chat.js`: the whole client: the button, the chat screen, dictation, the TV toasts. Loaded once in `index.html` (and `test/shots.html`) before `app.js`.
- `chat/chat.css`: every class starts with `chat-`.
- `app.js` wires it in five places, nothing else:
  - `Chat.player({ code, send })` once when a phone joins a room;
  - `Chat.onMsg(m)` first in the phone's message handler (it eats `chat` and `chatlog`);
  - `Chat.update(view, mod, gameId)` after every phone render (who I am, who is online, the theme, the button's place);
  - `Chat.onTV(m, mod)` in the TV's message handler (the game's module, for where its toasts go);
  - the sound kit's `chat` sound and `Arena.soundOn()`.
- Spots: a screen with no bottom row can offer `<i class="chat-spot">` for the button. The waiting room has one in its "In this room" row, left of the emoji button; Nhanh Mắt has one at the top right of your area (`.nm-mine`), across from your score and outside the card circle, so it never covers the Khựng! pill.

## The phone
- **The button:** a slim 💬 docked at the left end of the fixed bottom row (`.pk-act`, Pháo's `.actionbar`, any `.again-row`; the bottom-most one on screen, never one inside a dialog). `chat.js` finds the row's **button line** (it walks down into the last in-flow child, so a hint line or a clock above the buttons is left alone), pads only that line 58 px on the left (inline, re-applied after every render, since `morph()` strips attributes it did not write), and parks the button in the padding at the line's own left edge, matching its top and height. So:
  - every game's own slots keep their order (Vai, Unô! stay the first game button), and a clock ring on the first slot stays 8 px clear of the button;
  - hint lines and status lines above the buttons stay centred;
  - on wide phones and tablets the button follows the row wherever it is centred, not the screen edge;
  - an end screen's row inside a panel (Bầu Cua, Nhanh Mắt) gets the button inside the panel, and the row stays centred in it;
  - the button is re-placed after entrance animations and slides settle (`animationend`, `transitionend`, and 0.4 s and 1.1 s after a render), so a row that slides in (Poker's end) is not left behind.
  No row on screen: a `.chat-spot` (above), else a round chip in the bottom-left corner. Hidden behind dialogs (`body.modal-open`) and while the chat is open.
- **Unread badge:** a red count of messages from others since you last had the chat open (remembered per room in `localStorage`, so a reload does not re-count). In the waiting room the count opens to the left, clear of ☰.
- **Sound:** a new message while the chat is closed plays the soft `chat` pop and a short buzz (silent when the sound is off). **With a TV in the room** (`view.tvs > 0`) the phones stay quiet: only the badge counts up, unless the message has your name in it.
- **The chat screen** takes over the whole phone, Messenger style: the chat icon, the room's faces and ✕ on top (no title word); bubbles with avatar and name on the left for others (the name in a small dark pill so it reads over the painted backgrounds), mine on the right, grouped while one person keeps talking; the newest message always sits right above the box, even when there are only a few. The keyboard is followed with `visualViewport` (iOS does not shrink fixed boxes for it). Someone who has not picked a name can read; the box says "Chọn tên để chat".
- **The send slot:** the mic sits where Send goes while the box is empty; once there is text it turns into Send. No dimmed, dead Send.
- **Your turn while chatting:** when it becomes your turn (the view's `turn` is you, or an enabled timed button appears in the row) a gold "👉 Tới lượt bạn" strip slides in under the top bar with the game's own clock (seconds, red at 5 s), and one buzz. Tapping it closes the chat; your draft stays in the box. The chat closes by itself only when the box is empty, you are not dictating, and under 5 s are left.
- **Dictation:** tap the mic and talk as long as you like: a pause does not stop it (cap 1:00). Tap the mic again to send; **Sửa** puts the words in the box to fix first; **Hủy** drops it. While it turns the clip into text (about a second) the strip says "Đang chép…" and the mic is dimmed. A dictated message carries a tiny 🎤.
  - **How:** the phone records a voice clip (`getUserMedia` + `MediaRecorder`: `audio/mp4` on iPhone, `audio/webm` on Android/desktop) and posts it to the room server's `/stt?room=CODE`, which runs Whisper on Workers AI (`@cf/openai/whisper-large-v3-turbo`, `language: 'vi'`, `vad_filter`). Only the text comes back; the clip is not stored. Whisper's well-known inventions on silence ("subscribe", "Ghiền Mì Gõ", …) are dropped. Limits: 2 MB a clip, 40 clips per 10 min per IP. Cost: about $0.0005 a minute; the free 10,000 neurons a day cover about 200 minutes.
  - **Why not the browser's speech recognition:** on iPhones (WebKit, which Chrome on iOS runs on too) hold-to-talk never started (iOS only starts it from a click), and after that fix it worked once per page and never listened again, whatever we tried (fresh recognizer, no continuous mode, page silent). Its pause cut-off also cut people off mid-sentence. Recording is plain and works every time.
  - The page stays silent while recording (`Arena.hush(true)` suspends the WebAudio context and drops sounds until `hush(false)`), and the mic is let go after each clip (the orange dot goes away).
  - Errors, one short line each: refused mic "Không dùng được mic. Bấm 🎤 trên bàn phím nhé." (and the mic goes away for this visit, `sessionStorage`); nothing heard "Không nghe thấy gì"; upload failed "Mạng yếu, thử lại nhé"; a tap-tap under 0.7 s "Nói xong rồi bấm 🎤 để gửi".
  - **`?micdebug`** in the page URL: the note lists the steps with seconds (ask, rec, stop, up:size, text:length or err:x), for testing on a real phone.
  - No `MediaRecorder` in the browser: no mic button; the keyboard's own mic still works.

| Browser | Dictation |
|---|---|
| Safari / Chrome on iPhone (iOS 14.3+) | yes (`audio/mp4` clip) |
| Chrome on Android, Chrome / Edge / Firefox on a laptop | yes (`audio/webm` clip) |
| In-app browsers without mic access (some Messenger / Zalo versions) | the mic is refused once, then hidden: use the keyboard's mic |

## The big screen
New messages show as small one-line toasts (avatar, name, text, then 🎤 when dictated; a long line ends in …) for 7 s, three at most. The TV never talks. Where they sit, from the game's `chatTheme`:
- `tvDock: '<selector>'`: inside a side panel with room at its foot, newest at the bottom, no wider than the panel. Pháo docks on its play-by-play log; Bầu Cua on the Túi xu panel.
- `tvAnchor: '<selector>'`: stacked just under that box.
- neither: just under the TV header, on the left, at most 26vw wide (Nội Gián, Ma Sói and the rest).

## The server (`server/src/index.js`)
- Message types: phone → server `{ type: 'chat', text, mic }`; server → everyone `{ type: 'chat', m: { id, name, text, mic } }`; server → a new socket `{ type: 'chatlog', list }`. `chat` is on the reserved list in CLAUDE.md and is handled before any game code, so no engine ever sees it as a move.
- Kept **in memory only** on the Room object: the last 20 lines (the phone keeps 30), sent to every socket that connects (a reload or a late join sees recent chat). Never written to storage, never in the game state `S`, never in a view. A room that hibernates or is evicted forgets its chat; that is fine for table talk.
- `id` is the server time (and always grows), so a phone's "seen up to" survives a room that forgot its history.
- Validation:
  - only a phone with a name (seated or claimed) may talk; the TV and nameless phones get "Chọn tên để chat";
  - control characters stripped, whitespace collapsed, trimmed; empty is ignored; over 300 characters is refused;
  - a frame over 4 KB is refused before anything else (the platform allows far bigger WebSocket frames, 1 MiB at the time of writing, so the limit is ours);
  - one line every 0.5 s per phone ("Chậm thôi 😅"); the phone also holds back a second send within 0.5 s.
- `demo.js` (the DEMO room) and the fake server in `test/shots.html` relay the same way.

## A game's look: `chatTheme`
A game's UI module may export `chatTheme`; every key is optional:

```js
window.NoiGianUI = { …,
  chatTheme: {
    bg: 'art/noigian/map-bg.webp',   // picture behind the messages (cover)
    bgPos: 'center top',             // its background-position
    overlay: 'linear-gradient(rgba(42,20,8,.62), rgba(26,11,4,.92))', // laid over bg so the text reads
    page: '#2a1408',                 // colour under everything
    accent: '#f0c060',               // names, the send button, the button's icon
    mine: '#9b2226', mineInk: '#fff3dc',     // my bubbles
    theirs: '#f3e3c3', theirsInk: '#3b1d0e', // everyone else's
    tvDock: '.side-panel', tvAnchor: '.round-label' // big-screen toasts (see above)
  }
};
```

- Without one, a game with portrait art (`art/<id>/bg-ph.webp`, listed in `BG_PH` in chat.js) gets it under the default dark overlay, with the default red and cream bubbles.
- Pháo Nổ's look lives in chat.js (`OWN.phao`, its cover art), because Pháo's UI is app.js.
- Themed so far: Pháo Nổ (cover, red), Nội Gián (the map, lacquer and parchment), Tam Quốc (sunset camp, war red), Nỏ Thần (Cổ Loa, jade), Bầu Cua (the Tết courtyard, gold-coin bubbles).
- The waiting room always uses the plain Bubble Arena look.

## Tests
- `node test/server-smoke.mjs <ws url>`: relay to every screen, trimmed; not in views; the 🎤 flag; the 0.5 s limit; 301 characters and a 5 KB frame refused; the TV and a nameless phone refused; history on join; chat during play is not a move.
- Shots: `test/rows/chat.mjs` (`ONLY='^ch'`). `?chat=1` seeds a conversation in the fake room; `__fake.chat(name, text, mic)` sends one live; `__fake.fakeSR()` / `__fake.fakeSR('deny')` stand in for the speech API and `__fake.say(text, final)` is what it hears. Rows cover the button on each kind of row (ch01, ch11, ch12, ch13b, ch16–ch18), the open screen per theme (ch02–ch06), dictation (ch07–ch08, ch15), typing (ch14), the your-turn strip (ch13), the waiting room (ch09) and the TV toasts per game (ch10–ch10d).
