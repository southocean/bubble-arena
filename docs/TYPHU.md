# Tỷ Phú (`typhu`)

The property-trading board game for 2–6 players (genre: Monopoly / Cờ Tỷ Phú), as our own short party version. Gieo xúc xắc, đi vòng quanh Việt Nam from Cà Mau to Sài Gòn, buy streets, build nhà and khách sạn, collect rent. It has a round limit so a party night gets a winner in about 10–20 minutes. Built 5 Dec 2026.

Files: `games/typhu/{engine.js, ui.js, typhu.css}`, `test/typhu-sim.js`, `test/scenes/typhu.js`, `test/rows/typhu.mjs` (shots `tp01…tp47`, recording scene `tprec`). The art is in `art/typhu/`.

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
  - *Số vòng*: 10, 15 (the default), 20, or Không giới hạn.
  - *Mỗi lượt*: Tắt, 15s, 20s (the default), or 30s. At zero the clock does the sensible move, labelled "Hết giờ: …".
- **Turn:**
  - Roll 2 dice and move.
  - A double rolls again. Three doubles in one turn go to the Đồn.
- **Empty street:**
  - *Mua* or *Bỏ qua*.
  - When buying you may build straight to 1–3 nhà: tap a level on the street card, then Mua.
- **Your own street:** *Xây*, up to 3 nhà, then the khách sạn once you have 3.
- **Someone else's street:**
  - Pay rent from the card ladder. It doubles if the owner holds the whole group.
  - After paying, you may **Mua lại** at 1.5× the street's value (land + houses), paid to the owner. The owner can't refuse. A khách sạn can never be taken over.
- **The hũ:** Thuế (100 or 150), bail and negative cards go into the hũ. Landing on **Cà phê** takes it all.
- **Đồn:** pay 50, or try for a double. A double walks out with no extra roll. On the third failure you pay 50 and move.
- **Short of cash:**
  - The bank sells your houses at half price (least rent lost first), then your streets at half price.
  - If that is still not enough you are **phá sản**: your streets go back on sale, and your money goes to whoever you owed.
- **End:**
  - After the last round, the richest by net worth (cash + streets + houses) is Tỷ Phú.
  - If everyone else has gone bankrupt, the last player wins at once.
  - Bankrupt players are ranked in reverse order of going out.

## Sim results (`node test/typhu-sim.js`, bots, 15 rounds)

| Players | Games | Turns | ≈ minutes | Rounds ended / last standing | Bankrupt per game | Biggest rent |
|---|---|---|---|---|---|---|
| 2 | 200 | 28 | 7 | 157 / 43 | 0.2 | 563 |
| 3 | 200 | 40 | 9 | 174 / 26 | 0.8 | 778 |
| 4 | 300 | 51 | 12 | 272 / 28 | 1.5 | 915 |
| 5 | 150 | 61 | 14 | 136 / 14 | 2.4 | ~1.000 |
| 6 | 150 | 71 | 17 | 148 / 2 | 3.1 | ~1.080 |

- **Assumptions:** minutes assume about 14 s per turn. Real players deciding take longer.
- **Max level:** about 3.8–3.9. Most games see khách sạn.
- **Take-overs:** about 1 per game at 4 players, about 4 at 6 players.
- **Fairness:** without the later-seat bonus the first mover won 35% at 4 players. With +100 per turn waited, wins by order from the first player are 92 / 70 / 75 / 63 at 4 players and 36 / 26 / 25 / 22 / 23 / 18 at 6 players, roughly level.
- **Invariants checked:** cash is never below 0, levels stay in 0–4, only live players own streets, and no game gets stuck.

## UI notes
- **Phone:** one screen.
  - Top: the player strip (token, cash, 👑 richest, 🚔 in the đồn).
  - Middle: the 9×9 board as big as the phone allows. The centre of the board is the moment: the dice cup on your turn, the street card with its rent ladder for a decision, the rent hit, the card flip, the hũ, the đồn, a bankruptcy.
  - Bottom: the action row with the clock on the default.
- **Board sizing:** sizes are in `cqmin` of the board, so the TV draws the same board at 84vh, with the players down both sides.
- **End screen:**
  - The winner's token on rays.
  - The ranking by net worth, rolling in from the bottom.
  - The worth chart per round.
  - Highlights: the biggest rent, Vua mua lại, Đất hái ra tiền, the biggest hũ, and the first bankruptcy. Highlights that don't fit fold behind a toggle.
