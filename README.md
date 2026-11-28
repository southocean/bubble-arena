# 🧨 Pháo Party

A firecracker-themed party card game for phones plus one TV. It's in the "don't draw the bomb" genre, with original cards and art.

**Play:** https://southocean.github.io/phao-party/

## How it works
1. **TV / observer.** Open the site on the laptop you cast to the TV and pick **Host on this screen**. It shows a room code and a QR code, and it runs the game.
2. **Players.** Everyone scans the QR code (or enters the code) on their phone and taps their name: Huy, Nam, Mit, Dau, Ut or Thu.
3. Anyone presses **Start**. Each phone shows its own private hand. The TV shows everything that's public: whose turn it is, card counts, the deck, the explosion odds, a play-by-play log, and big animations.

No accounts and no server. The TV connects straight to the phones with WebRTC (PeerJS). Everyone needs internet. If a phone drops, reopening the link puts the player back in their seat.

## Cards
| Card | Does |
|---|---|
| 🧨 Pháo | Draw it without a Water Bucket and you're out |
| 🪣 Water Bucket | Saves you from a Pháo, then you secretly hide it back in the deck |
| ✋ Không! | Blocks any action (it can block another Không!) |
| ⏩ Pass It On | End your turn without drawing; the next player takes 2 turns |
| 😴 Nap Time | End your turn without drawing |
| 🧧 Lì Xì | A player of your choice must give you a card |
| 🔀 Shake Up | Shuffle the deck |
| 🔮 Fortune Teller | Peek at the top 3 cards |
| 🥖 Bánh Mì · 🍜 Phở · 🧋 Trà Sữa · 🥢 Chả Giò · 🌵 Sầu Riêng | 2 matching cards steal a random card; 3 matching cards name the card you want |

## Expansion cards (switch on/off in the TV lobby — on by default)
| Card | Does |
|---|---|
| 🎆 Mega Pháo | First draw: put it back **face-up** anywhere (everyone sees). Draw it face-up and you're out, no bucket can save you |
| 👉 Point Finger | End your turn without drawing; any player you choose takes 2 turns |
| 🔄 U-Turn | Reverse the turn order and end your turn |
| ⬇️ Bottom Draw | End your turn by drawing from the bottom |
| 🔮 Change Fate | Look at the top 3 cards and rearrange them |
| 🐟 Nước Mắm | Wild: counts as any food card in a pair or three |

When the expansion is on, the TV's reference strip shows only the expansion cards. **Card guide** still shows everything.

## Sound
Sound effects are synthesized in the browser, with no audio files. On the TV, click **🔊 Click to enable sound** once, because browsers block audio until you click. Phones play quieter cues: your turn, someone targeting you, a chance to Không!, and a card you drew. Each phone has a 🔊 toggle in its header.

## Dev
Static files only. Run `python -m http.server 5190`. `node test/sim.js` plays 3,000 bot games against the engine.
