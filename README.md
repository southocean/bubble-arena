# 🫧 Bubble Arena · Đấu Trường Bọt Game

Party and card games for a group of friends: everyone plays on their phone, and a TV or laptop can be the big screen.

| Game | Folder | Status |
|---|---|---|
| 🧨 **Pháo Nổ** — firecracker party cards ("don't draw the bomb" genre, original cards and art) | `games/phao/` | playing |
| 🃏 **Poker** — no-limit Texas Hold'em with Vietnamese table talk | `games/poker/` | new |
| 🀄 **Tá Lả · Phỏm** — real-table rules (chuyển bài, hạ, gửi, ăn chốt), portrait four-sided table | `games/tala/` + `games/cards/` | new |
| 🎴 **Sâm Lốc** — same table | `games/sam/` + `games/cards/` | new |

One room runs one game; anyone in the lobby can switch it. `games/index.js` routes the room to the right engine; the lobby (names, seats, host) is shared. Room code **DEMO** runs entirely in your browser with bots and a cheat menu.

**Play:** https://southocean.github.io/bubble-arena/

## How it works
You don't need a TV. Two ways to play:

- **Phones only.** One person taps **Start a room on my phone**. Their phone shows a code, a QR code and a **Share link** button. Everyone else joins with the code and taps their name: Huy, Nam, Mít, Emma, Út or Thu. The person who started the room plays too. Room controls (expansion on/off, remove a player, end the game) are on every phone: in the lobby, and under **☰** during a game.
- **With a big screen.** On the laptop you cast to the TV, pick **New room on this screen**, or **Watch a room** with the code of a room a phone already started. The screen shows everything public: whose turn it is, card counts, the deck, the explosion odds, a play-by-play log and big animations. It can be added or closed at any time.

Anyone presses **Start**. Each phone shows its own private hand.

No accounts. The game runs on a small room server on Cloudflare (a Worker with one Durable Object per room code), so phones can join from any network: Wi-Fi, mobile data or VPN. Screens only watch, so they can be closed or reopened, and several can watch the same room. If a phone drops, reopening the link puts the player back in their seat. Rooms are forgotten a day after everyone leaves.

## Feels like a real table
- **Instant cards.** Trốn Tiết, Tấn Công, Úp Sọt, Quay Xe and Xào Bài work the moment they're played: the turn moves on straight away. The 4-second Đéo! window still runs, and a Đéo! rewinds the table to just before the card (a second Đéo! brings it back). The next player can plan during the window and moves when it ends. Cards that reveal something or move cards between players (Mở Quẻ, Đổi Vận, Vét Đáy, Lì Xì, food combos) still wait for the window first.
- **Stealing with a pair is hands-on.** The victim arranges their hand face-down (shuffle, or hide the Xô Nước somewhere sneaky) and holds it out. The thief taps a card to pull it up (everyone sees which, on the TV too), and taps again to take it. They get exactly that card.
- **Lì Xì:** the victim *chooses* which card to give. **Three of a kind:** you name a card; you get it only if they have it.

## Room server

The server lives in `server/` and reuses `games/phao/engine.js` as is.

- Live at `https://phao-party.hainam2511.workers.dev` (a WebSocket per device at `/room/CODE`).
- Run it locally with `cd server && npx wrangler dev`, then open the site with `?server=ws://127.0.0.1:8787` added to the URL.
- Deploy with `cd server && npx wrangler deploy`.
- Tests: `node test/sim.js` (engine) and `node test/server-smoke.mjs [ws://127.0.0.1:8787]` (a 3-phone game against a running server).

## Cards
| Card | Does |
|---|---|
| 🧨 Pháo *(Firecracker)* | Draw it without a Xô Nước and you're out |
| 🪣 Xô Nước *(Water Bucket)* | Saves you from a Pháo, then you secretly hide it back in the deck |
| ✋ Đéo! *(Nope)* | Blocks any action (it can block another Đéo!) |
| ⏩ Tấn Công *(Attack)* | End your turn without drawing; the next player takes 2 turns |
| 🎒 Trốn Tiết *(Skip Class)* | End your turn without drawing |
| 🧧 Lì Xì *(Lucky Money)* | A player of your choice must give you a card |
| 🔀 Xào Bài *(Shake Up)* | Shuffle the deck |
| 🔮 Mở Quẻ *(Fortune Teller)* | Peek at the top 3 cards |
| 🥖 Bánh Mì · 🍜 Phở · 🧋 Trà Sữa · 🥢 Chả Giò · 🌵 Sầu Riêng | 2 matching cards steal a random card; 3 matching cards name the card you want |

## Gói Pháo Cụ 🎆 (optional pack — switch on in the lobby)
| Card | Does |
|---|---|
| 🎆 Pháo Cụ *(Mega Firecracker)* | First draw: put it back **face-up** anywhere (everyone sees). Draw it face-up and you're out, no Xô Nước can save you |
| 🫣 Úp Sọt *(Ambush)* | End your turn without drawing; any player you choose takes 2 turns |
| 🔄 Quay Xe *(U-Turn)* | Reverse the turn order and end your turn |
| ⬇️ Vét Đáy *(Scrape the Bottom)* | End your turn by drawing from the bottom |
| 🔮 Đổi Vận *(Change Fate)* | Look at the top 3 cards and rearrange them |
| 🐟 Nước Mắm *(Fish Sauce)* | Wild: counts as any food card in a pair or three |

## Gói Bùa Chú 🧿 (optional pack — our take on a "streaking" expansion; adds one extra Pháo)
| Card | Does |
|---|---|
| 🧿 Bùa Hộ Mệnh *(Lucky Charm)* | Keep it: a Pháo you draw stays quietly in your hand. Lose the charm (stolen, given, thrown away) and that Pháo goes off |
| 🏠 Pháo Lên Nóc *(All Pháo to the top)* | Every Pháo goes on top of the deck, the rest is shuffled; your turn ends |
| 🏖️ Trốn Học Cả Tuần *(Super Skip)* | End your turn and cancel every turn you still owe |
| 🔮 Mở Quẻ Lớn / 🌀 Đổi Vận Lớn | See / rearrange the top 5 |
| 🔃 Đầu Đuôi *(Swap Top & Bottom)* | Swap the top and bottom cards |
| 🗑️ Gom Rác *(Garbage Collection)* | Everyone throws a card of their choice into the deck, then it's shuffled |
| 👁️ Chỉ Điểm *(Mark)* | One random card in a player's hand is shown to everyone until it leaves their hand |
| 🙈 Bịt Mắt *(Blindfold)* | A player plays their next turn without seeing their cards |

When a pack is on, the TV's reference strip shows that pack's cards. **Card guide** shows everything in the game.

## Ghosts 👻
Once you're out, you get four one-time powers (one per turn): peek at the top card, move a Pháo to the top, shuffle the deck — all secret, the table only sees "a ghost used a power" — and **Lì Xì từ cõi âm**, a public gift of a food card from the discard pile to a living player.

## Profiles, history, trophies
No sign-up: your phone remembers your name and a secret key, and joins rooms as you automatically. Every finished game is saved by the server (a second Durable Object, `Club`), which gives each profile stats, recent games, 15 trophies and a club leaderboard at `?me`. To use a profile on another device, open the "copy my link" link from `?me` there. Email sign-in can come later with a domain.

## Tutorial
`?tutorial` (or 🎓 on the TV / phone lobby) plays a self-running animated walkthrough.

## Any name
Players can type any name (up to 8 players); Huy, Nam, Mít, Emma, Út, Thu stay as quick picks.

## Sound
Sound effects are synthesized in the browser, with no audio files. On the TV, click **🔊 Click to enable sound** once, because browsers block audio until you click. Phones play quieter cues: your turn, someone targeting you, a chance to play Đéo!, and a card you drew. Each phone has a 🔊 toggle in its header.

## Dev
Static files only. Run `python -m http.server 5190`. `node test/sim.js` plays 6,000 bot games (all packs, ghosts, 2–8 players) plus targeted rule tests.
