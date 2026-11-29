# 🧨 Pháo Party

A firecracker-themed party card game for phones plus one TV. It's in the "don't draw the bomb" genre, with original cards and art.

**Play:** https://southocean.github.io/phao-party/

## How it works
You don't need a TV. Two ways to play:

- **Phones only.** One person taps **Start a room on my phone**. Their phone shows a code, a QR code and a **Share link** button. Everyone else joins with the code and taps their name: Huy, Nam, Mit, Dau, Ut or Thu. The person who started the room plays too. Room controls (expansion on/off, remove a player, end the game) are on every phone: in the lobby, and under **☰** during a game.
- **With a big screen.** On the laptop you cast to the TV, pick **New room on this screen**, or **Watch a room** with the code of a room a phone already started. The screen shows everything public: whose turn it is, card counts, the deck, the explosion odds, a play-by-play log and big animations. It can be added or closed at any time.

Anyone presses **Start**. Each phone shows its own private hand.

No accounts. The game runs on a small room server on Cloudflare (a Worker with one Durable Object per room code), so phones can join from any network: Wi-Fi, mobile data or VPN. Screens only watch, so they can be closed or reopened, and several can watch the same room. If a phone drops, reopening the link puts the player back in their seat. Rooms are forgotten a day after everyone leaves.

## Room server

The server lives in `server/` and reuses `engine.js` as is.

- Live at `https://phao-party.hainam2511.workers.dev` (a WebSocket per device at `/room/CODE`).
- Run it locally with `cd server && npx wrangler dev`, then open the site with `?server=ws://127.0.0.1:8787` added to the URL.
- Deploy with `cd server && npx wrangler deploy`.
- Tests: `node test/sim.js` (engine) and `node test/server-smoke.mjs [ws://127.0.0.1:8787]` (a 3-phone game against a running server).

## Cards
| Card | Does |
|---|---|
| 🧨 Pháo *(Firecracker)* | Draw it without a Xô Nước and you're out |
| 🪣 Xô Nước *(Water Bucket)* | Saves you from a Pháo, then you secretly hide it back in the deck |
| ✋ Không! *(Nope)* | Blocks any action (it can block another Không!) |
| ⏩ Đẩy Qua *(Pass It On)* | End your turn without drawing; the next player takes 2 turns |
| 😴 Ngủ Trưa *(Nap Time)* | End your turn without drawing |
| 🧧 Lì Xì *(Lucky Money)* | A player of your choice must give you a card |
| 🔀 Xào Bài *(Shake Up)* | Shuffle the deck |
| 🔮 Thầy Bói *(Fortune Teller)* | Peek at the top 3 cards |
| 🥖 Bánh Mì · 🍜 Phở · 🧋 Trà Sữa · 🥢 Chả Giò · 🌵 Sầu Riêng | 2 matching cards steal a random card; 3 matching cards name the card you want |

## Expansion cards (switch on/off in the lobby — on by default)
| Card | Does |
|---|---|
| 🎆 Pháo Khủng *(Mega Firecracker)* | First draw: put it back **face-up** anywhere (everyone sees). Draw it face-up and you're out, no Xô Nước can save you |
| 👉 Chỉ Mặt *(Point Finger)* | End your turn without drawing; any player you choose takes 2 turns |
| 🔄 Quay Đầu *(U-Turn)* | Reverse the turn order and end your turn |
| ⬇️ Rút Đáy *(Bottom Draw)* | End your turn by drawing from the bottom |
| 🔮 Đổi Vận *(Change Fate)* | Look at the top 3 cards and rearrange them |
| 🐟 Nước Mắm *(Fish Sauce)* | Wild: counts as any food card in a pair or three |

When the expansion is on, the TV's reference strip shows only the expansion cards. **Card guide** still shows everything.

## Sound
Sound effects are synthesized in the browser, with no audio files. On the TV, click **🔊 Click to enable sound** once, because browsers block audio until you click. Phones play quieter cues: your turn, someone targeting you, a chance to Không!, and a card you drew. Each phone has a 🔊 toggle in its header.

## Dev
Static files only. Run `python -m http.server 5190`. `node test/sim.js` plays 3,000 bot games against the engine.
