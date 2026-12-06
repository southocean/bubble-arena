# Chat

Table talk for every game: text, and dictation (hold the mic and speak, the words become text). Friends only, so no moderation.

## Files
- `chat/chat.js`: the whole client: the button, the chat screen, dictation, the TV toasts. Loaded once in `index.html` (and `test/shots.html`) before `app.js`.
- `chat/chat.css`: every class starts with `chat-`.
- `app.js` wires it in five places, nothing else:
  - `Chat.player({ code, send })` once when a phone joins a room;
  - `Chat.onMsg(m)` first in the phone's message handler (it eats `chat` and `chatlog`);
  - `Chat.update(view, mod, gameId)` after every phone render (who I am, who is online, the theme, the button's place);
  - `Chat.onTV(m)` in the TV's message handler;
  - the sound kit's `chat` sound and `Arena.soundOn()`.
- The waiting room has a `<span class="chat-spot">` in its "In this room" row, left of the emoji button.

## The phone
- **The button:** a slim 💬 docked at the left end of the fixed bottom row (`.pk-act`, Pháo's `.actionbar`, any `.again-row`). `chat.js` measures the row's last line of buttons and matches its top and height; `body.chat-on` moves the row 56 px right, so every game's own slots keep their order (Vai, Unô! stay the first game button). No row on screen: the waiting room's spot, else a round chip in the bottom-left corner. Hidden behind dialogs (`body.modal-open`).
- **Unread badge:** a red count of messages from others since you last had the chat open (remembered per room in `localStorage`, so a reload does not re-count). A new one while the chat is closed plays the soft `chat` pop and a short buzz; both stay silent when the sound is off.
- **The chat screen** takes over the whole phone, Messenger style: the room's faces and ✕ on top; bubbles with avatar and name on the left for others, mine on the right, grouped while one person keeps talking; newest at the bottom; the box at the bottom. The keyboard is followed with `visualViewport` (iOS does not shrink fixed boxes for it). Someone who has not picked a name can read; the box says "Chọn tên để chat".
- **Dictation:** hold the mic, speak, release to send. Slide off the mic before letting go and the words stay in the box to fix, then Send. The words appear in the box while you speak (`interimResults`), a red dot and a clock show it is listening, and it stops itself at 0:30. A dictated message carries a tiny 🎤.
  - API: `SpeechRecognition || webkitSpeechRecognition`, `lang = 'vi-VN'`, `interimResults = true`, `continuous = true`. Nothing is recorded or sent but the text.
  - The first hold asks for the mic (and on iOS, speech recognition). Refused (`not-allowed`, `service-not-allowed`, `audio-capture`): one line, "Không dùng được mic. Bấm 🎤 trên bàn phím nhé.", and the mic button goes away for this visit (`sessionStorage`).
  - No API in this browser: no mic button at all; the keyboard's own mic still works.

| Browser | Dictation |
|---|---|
| Chrome on Android | yes (Google's speech service, needs the network) |
| Safari on iOS 14.5+ (the friends run iOS 17) | yes (`webkitSpeechRecognition`, Siri dictation; needs Dictation on in Settings, and can stop on a long pause) |
| Chrome / Edge on a laptop | yes |
| Firefox, and some in-app browsers (Messenger, Zalo) | no: the mic button is hidden, use the keyboard's mic |

## The big screen
New messages show as small toasts bottom left (avatar, name, text; 🎤 when dictated) for 7 s, three at most. The TV never talks.

## The server (`server/src/index.js`)
- Message types: phone → server `{ type: 'chat', text, mic }`; server → everyone `{ type: 'chat', m: { id, name, text, mic } }`; server → a new socket `{ type: 'chatlog', list }`. `chat` is on the reserved list in CLAUDE.md and is handled before any game code, so no engine ever sees it as a move.
- Kept **in memory only** on the Room object: the last 60 lines, sent to every socket that connects (a reload or a late join sees recent chat). Never written to storage, never in the game state `S`, never in a view. A room that hibernates or is evicted forgets its chat; that is fine for table talk.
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
    theirs: '#f3e3c3', theirsInk: '#3b1d0e'  // everyone else's
  }
};
```

- Without one, a game with portrait art (`art/<id>/bg-ph.webp`, listed in `BG_PH` in chat.js) gets it under the default dark overlay, with the default red and cream bubbles.
- Pháo Nổ's look lives in chat.js (`OWN.phao`, its cover art), because Pháo's UI is app.js.
- Themed so far: Pháo Nổ (cover, red), Nội Gián (the map, lacquer and parchment), Tam Quốc (sunset camp, war red), Nỏ Thần (Cổ Loa, jade), Bầu Cua (the Tết courtyard, gold-coin bubbles).
- The waiting room always uses the plain Bubble Arena look.

## Tests
- `node test/server-smoke.mjs <ws url>`: relay to every screen, trimmed; not in views; the 🎤 flag; the 0.5 s limit; 301 characters and a 5 KB frame refused; the TV and a nameless phone refused; history on join; chat during play is not a move.
- Shots: `test/rows/chat.mjs` (`ONLY='^ch'`). `?chat=1` seeds a conversation in the fake room; `__fake.chat(name, text, mic)` sends one live; `__fake.fakeSR()` / `__fake.fakeSR('deny')` stand in for the speech API and `__fake.say(text, final)` is what it hears.
