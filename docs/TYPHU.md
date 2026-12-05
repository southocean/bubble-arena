# Tỷ Phú (`typhu`)

The property-trading board game for 2–6 players (genre: Monopoly / Cờ Tỷ Phú), as our own short party version. Gieo xúc xắc, đi vòng quanh Việt Nam from Cà Mau to Sài Gòn, buy streets, build nhà and khách sạn, collect rent. It has a round limit so a party night gets a winner in about 10–20 minutes. Built 5 Dec 2026.

Files: `games/typhu/{engine.js, ui.js, typhu.css}`, `test/typhu-sim.js`, `test/scenes/typhu.js`, `test/rows/typhu.mjs` (shots `tp01…tp47`, incl. Cứu trợ, Mua lại, the last round and the tally, recording scene `tprec`). The art is in `art/typhu/`.

## Research: what the genre is, and what we cut
- **Monopoly (and Cờ Tỷ Phú, its Vietnamese street version).** A ring of 40 spaces, two dice, and you buy what you land on. Rent rises with houses, and a full colour group doubles it. Doubles roll again, three doubles send you to jail. There is a salary at GO, chance and community cards, and mortgages, auctions, free trading and bankruptcy.
- **Why it drags:** auctions, mortgages and open trading negotiations stop the table, and the game only ends when everyone else is broke, which takes hours.
- **What makes it fun:** the rent hit, the "I own the whole set" moment, the hotel, someone going broke, and the pot on Free Parking (a house rule everyone plays).
- **Our cut (essentialism):**
  - No auctions, no mortgages, no negotiation.
  - The trade survives as the forced **Mua lại** take-over, which is quick and dramatic.
  - There is a **round limit**, and the richest by net worth wins.
  - The board is 32 spaces, not 40.
  - Houses can be bought several at once, so the board heats up within 15 rounds.

## Our names
- **Board:** 8 regions × 22 streets, from Mũi Cà Mau through Miền Tây, Biển & đồi, Nam Trung Bộ, Miền Trung, Miền Bắc and Phố cổ Hà Nội, up to Sài Gòn (Đồng Khởi 400).
- **Corners:**
  - **Xuất phát** pays +200 when you pass.
  - **Đồn** (jail).
  - **Cà phê** holds the hũ (pot).
  - **Vào đồn** sends you to jail.
- **Cards:**
  - **Cơ hội** has 12 cards: move, back 3, jail, repairs, a free nhà, treat the table, money.
  - **Lì xì** has 12 cards: money, everyone gives, birthdays, go to Xuất phát.
  - All card texts are original.
- **Tokens:** xích lô, Vespa, nón lá, phở, trâu, thuyền rồng.

## Rules as built
- **Seats and cash:**
  - 2–6 players, each starting with 1.500.
  - Each later seat gets +100 for every turn it waits for its first roll. This evens out first-mover advantage, measured below.
- **Lobby:**
  - *Số vòng*: 10, 15 or 20. Left alone it is 15 at 2–4 players and 10 at 5–6 (the lobby lights the effective value). There is no unlimited game.
  - *Mỗi lượt*: Tắt, 15s, 20s (the default), or 30s. At zero the clock does the safe move, labelled "Hết giờ: …": it rolls; in the đồn it pays 50 if the bot would and can, else tries for a double ("Hết giờ: nộp 50" / "Hết giờ: gieo đôi"); on an empty street it buys **only the land**; on your own street it never builds and it never takes over ("Hết giờ: thôi").
- **Turn:**
  - Roll 2 dice and move.
  - A double rolls again. Three doubles in one turn go to the Đồn.
- **Empty street:**
  - *Mua* or *Bỏ qua*. The card opens on Đất (the land only).
  - When buying you may build straight to 1–3 nhà: tap a level on the street card, then Mua.
- **Your own street:** *Xây*, up to 3 nhà, then the khách sạn once you have 3. The card opens on the level it has now (ink outline, ✓); Thôi is the default.
- **Someone else's street:**
  - Pay rent from the card ladder. It doubles if the owner holds the whole group.
  - After paying, you may **Mua lại** at 2× the street's value (land + houses), paid to the owner. The owner can't refuse. A khách sạn can never be taken over. The default (and the clock) is Thôi.
- **Cards** read per viewer ("Sinh nhật Mít"; on a mỗi người card each phone shows its own share). Coins fly between the pawns.
- **The hũ:** Thuế (100 or 150), bail and negative cards go into the hũ. Landing on **Cà phê** takes it all. The pouch on the board grows in tiers (150 / 400 / 800).
- **Đồn:** pay 50, or try for a double. A double walks out with no extra roll. On the third failure you pay 50 and move.
- **Short of cash:**
  - The bank sells your houses at half price (least rent lost first), then your streets at half price.
  - Still short the **first** time: **Cứu trợ**. Every street you had goes back on sale, you restart with 300 and are marked 🛟.
  - Still short a second time: **phá sản**. Your money goes to whoever you owed, the streets flash and go back on sale. Out players keep the reaction tray.
- **End:**
  - The last round is announced (red pulsing chip, "Vòng cuối!" banner on the board and the TV).
  - After it, a 3.4 s tally: owned streets flash in turn and a worth race fills the centre (every token rides a bar rising to its net worth), then the end screen.
  - The richest by net worth (cash + streets + houses) is Tỷ Phú. If everyone else has gone bankrupt, the last player wins at once.
  - Bankrupt players are ranked in reverse order of going out.

## Sim results (`node test/typhu-sim.js`, bots, default rounds: 15 at 2–4, 10 at 5–6)

| Players | Games | Turns | ≈ minutes | Rounds ended / last standing | Cứu trợ per game | Out per game | Take-overs per game | Biggest rent |
|---|---|---|---|---|---|---|---|---|
| 2 | 200 | 30 | 7 | 188 / 12 | 0.2 | 0.1 | 0.1 | 543 |
| 3 | 200 | 44 | 10 | 191 / 9 | 0.8 | 0.4 | 0.4 | 774 |
| 4 | 300 | 56 | 13 | 296 / 4 | 1.5 | 1.0 | 0.9 | 898 |
| 5 | 150 | 49 | 11 | 150 / 0 | 1.3 | 0.6 | 1.2 | 911 |
| 6 | 150 | 58 | 14 | 150 / 0 | 2.1 | 1.0 | 2.3 | 989 |

- **Assumptions:** minutes assume about 14 s per turn. Real players deciding take longer.
- **Max level:** about 3.5–3.9. Most games see khách sạn.
- **Cứu trợ:** about half of the first-time failures never fail again; out players dropped from 1.5 to 1.0 per game at 4 players and from 3.1 to 1.0 at 6.
- **Fairness (wins by order from the first player):** 2p 105 / 95; 3p 76 / 68 / 56; 4p 90 / 84 / 68 / 58 (30 / 28 / 23 / 19%); 5p 42 / 24 / 27 / 28 / 29; 6p 34 / 29 / 22 / 29 / 19 / 17. The first two seats still lead a little at 3–4 players.
- **Invariants checked:** cash is never below 0, levels stay in 0–4, only live players own streets, and no game gets stuck.

## UI notes
- **Phone:** one screen.
  - Top: the player strip (token, cash, 👑 richest, 🚔 in the đồn).
  - Middle: the 9×9 board as big as the phone allows. The centre of the board is the moment: the dice cup on your turn, the street card with its rent ladder for a decision, the rent hit, the card flip, the hũ, the đồn, a bankruptcy.
  - Bottom: the action row with the clock on the default.
- **Board reading:** an owned street carries the owner's tiny token in the corner of its colour band (player colours never touch a space: they clash with the group colours) and the rent it charges now in an ink pill. Pawns stand astride the inner edge, never over the name. The strip shows cash and ≈net worth; at 5–6 players it is two rows of three.
- **Board sizing:** sizes are in `cqmin` of the board, so the TV draws the same board at 88vh, with the players down both sides.
- **End screen:**
  - A neutral "Hết N/N vòng!" head while the ranking rolls in; the winner slams in with the first-place row.
  - The winner's token on rays.
  - The ranking by net worth, rolling in from the bottom.
  - The worth chart per round.
  - Highlights: the biggest rent, Vua mua lại, Đất hái ra tiền, the biggest hũ, "Được cứu trợ mà vẫn trụ", and the first bankruptcy. Highlights that don't fit fold behind a toggle.
