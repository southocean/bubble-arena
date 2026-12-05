# Chợ Ngọc

A hidden-value gem auction for 3–5 merchants, in the genre of Mega Gems / Sapphire: you bid on gems whose final price
nobody knows yet, because the price of a colour is set by how many of that colour end up face up in the market. Our own
names, rules text and art (art/chongoc/).
Engine `games/chongoc/engine.js` (state `s.cq`, global `window.ChoNgoc`), UI `games/chongoc/ui.js` + `chongoc.css`
(`window.ChoNgocUI`), sim `test/chongoc-sim.js`, scenes `test/scenes/chongoc.js` (recording scene `cqrec`), rows
`test/rows/chongoc.mjs` (`cq01…`, TV `cq50…`).

## Research: the reference and why it looks the way it does
Sources were thin: the publisher's rules page for Mega Gems answered 404, so the rules below come from rules summaries,
reviews and play reports, and from the brief.
- **The reference, in short:**
  - Gems in five colours. Everyone holds a few gems in secret, plus secret money.
  - A value chart reads the number of each colour lying face up in the market, so every gem of that colour is worth the
    chart's price at the end.
  - Auction cards carry 1–2 gems and an auction type: open, once around, sealed, fixed price and others.
  - The winner pays the auctioneer (or the bank, by type), takes the gems, and must then put one gem from their hand face
    up in the market. That lifts the price of that colour for everyone who holds it, so you reveal what helps you most and
    hurts your rivals.
  - Mission cards pay a bonus for sets.
  - The game ends when the auction cards run out or a gem can't be revealed. Hands are sold at the chart and the richest
    player wins.
- **Why the table looks like it does, and what we kept:**
  - *The value chart in the middle of the table, the market count on it:* it is the one thing everybody reads all the
    time. We kept it as the heart of the phone and the TV: five rows of six cells, the face-up gems filling from the left,
    a gold frame that slides to the current column, and the price at the end of each row. On the phone, each row also
    shows how many of that colour *you* hold (×N), so you see at a glance what the market is worth to you.
  - *Secret money behind a screen:* hidden cash makes every bid a bluff and the end a reveal. We kept it: your purse
    (🔒) is on the top bar. Others' coins never show until the sell-off.
  - *Secret hands, open count:* how many gems someone holds is public, which colours are not. The seat chips show
    🎴 N; the stash opens only at the sell-off.
  - *Auction types on the card:* the type changes the tension of each lot. We kept two (see the cuts below), marked by
    a medallion on the card (↻ / ✉) and named on the type line.
  - *The forced reveal after you win:* this is the clever part of the genre. You choose which colour to push up. We
    kept it as its own step, with big tiles showing what the climb does (2 → 5), a ghost gem on the chart, then a
    confirm (NAM-NGU §5a two-step).
  - *Apps and the board game:* landscape tables with the chart in the middle and players round the edge. In portrait we
    stack it: seats as a compact row, the auction stage (card + bidding) in the middle, the chart below, and the actions
    in the thumb zone.

## Rules as built
- **Setup:**
  - 3–5 merchants, 20 xu each (secret).
  - Five gems, six of each: Hồng ngọc, Lam ngọc, Lục bảo, Thạch anh, Hoàng ngọc.
  - Hands: 3 gems each at 3–4 players, 2 at 5 (secret).
  - One gem from the bag opens the market.
  - Three mission scrolls are laid out.
- **The chart, one for every colour:** 0 1 2 3 4 5 face up → 0 2 5 9 14 20 xu per gem.
- **A phiên (round):**
  - The next merchant in seat order is the người rao (auctioneer). The next auction card turns over with 1–2 gems from
    the bag.
  - The deck has 12 / 12 / 15 cards at 3 / 4 / 5, so everyone is người rao equally often. Half the cards are each type,
    and four carry two gems.
- **↻ Một vòng (once around):**
  - Starting left of the người rao, each merchant once bids higher than the highest so far, or passes. The người rao
    answers last.
  - The winner pays the người rao. If the người rao wins, they pay the market.
- **✉ Giá kín (sealed):**
  - Everyone, the người rao too, bids once in secret. Who has bid shows as ✓, never how much.
  - The envelopes open together, lowest first.
  - The highest bid wins and pays the market. A tie goes to the người rao, then round the table from them.
- **Nobody bids:** the người rao takes the lot for nothing.
- **Sold:** the winner takes the gems. Any scroll they now complete is claimed at once: the bonus is paid from the
  market, and each scroll can be claimed only once.
- **Lay a gem:** the winner then lays one gem of their choice from their stash face up. That colour climbs a column.
  The buyer always holds a gem (they just bought some), so a reveal is always possible.
- **The scrolls (three of these five per game):**

  | Scroll | Needs | Bonus |
  |---|---|---|
  | Pair | 2 of a named colour | +5 |
  | Three colours | 3 named different colours | +7 |
  | Same colour | 3 of any one colour | +8 |
  | Rainbow | All 5 colours | +12 |
  | Two pairs | 2 + 2 of two colours | +7 |

- **The market closes** when:
  - the cards run out;
  - the bag can't fill the next card;
  - or a colour reaches 5 face up.

  Every stash is sold colour by colour at the chart. Xu plus sales gives the total, and the richest merchant wins (on a
  tie, more xu).
- **Clocks (option Giờ trả giá: 15 s / 25 s / Tắt):**
  - In once around, when the clock runs out you pass.
  - In sealed, you bid 0.
  - When laying a gem, the clock lays your best gem (20 s).
  - With Tắt there are no clocks at all.
- **A merchant who leaves** passes from then on. With one merchant left, the market closes.

## What we cut, and why (essentialism)
- **Auction types: two, not five or six.**
  - Once around is the social one: you hear every bid and the người rao has the last word. Sealed is the bluff: one
    secret number.
  - Together they carry the whole tension curve: public pressure, then private guessing.
  - Open real-time bidding was cut. On phones it is a tapping race that punishes the slow and needs a shared live clock;
    once around keeps the bidding war in turn order.
  - Fixed price was cut. It needs the người rao to set a price and then a "who takes it" round, a third flow to learn
    for little extra fun.
- **One chart for every colour.** The reference varies values by colour and setup. One chart means you learn it once
  (the rules show it as a two-line table) and the price at the end of each row is all you need to read.
- **Missions: only five kinds, each readable in one glance** (the gems drawn on the scroll, the bonus in a red tab),
  with three per game.
  - Cut: missions about the market, about money, or about other players. They need reading and arithmetic mid-auction.
  - Scrolls are claimed automatically the moment you hold the set. There is no "play a mission" action to forget.
- **Equal turns as người rao.** A fixed 15-card deck gave the first seats extra auctions. At 5 players the first người
  rao won 26% vs 13% for the seat before them. The deck is now n × laps, so everyone rao the same number of times. The
  sim shows the seats even.
- **No loans, no selling during the game, no trading.** Your money only moves through auctions and scrolls.
- **Simple payment rule:** once around pays the người rao, sealed pays the market. Two types, two destinations, easy to
  explain ("rao thì được tiền khi người khác mua").
- **Length:** 12–15 phiên of about 30–45 s each: roughly 8–12 minutes for bots, 15–20 for a first table that talks.

## Phone
- **Top bar:** Phiên n/N, your purse (secret 🔒), the react button's spot, Luật.
- **Seats row:** the others, each with 🎴 count, scrolls they took, the gavel on the người rao, and a bid badge (the
  amount in once around, ✓ in sealed, "bỏ" on a pass).
- **The stage:**
  - The auction card with the lot gems, its type medallion and the mascot (welcoming, scheming, shouting "Bán!").
  - Beside it, by stage:
    - the bid chips −1 / +1 / +5 / +10;
    - the ladder of once-around bids;
    - the envelopes, then opened lowest first;
    - the "Bán!" stamp (who · how much → to whom);
    - the reveal tiles;
    - the laid gem with its price jump.
  - Then the scrolls.
- **The chart:** the lot's colours glow; the gold frame slides on each reveal.
- **Actions (two-step, §5a):** Bỏ on the left (it wears the clock ring when it is your move). On the right, Trả N, with
  the amount on the button, set by the chips. Waiting states say what the clock will do ("Hết giờ: Mít bỏ").
- **Fits 390×760 and 390×650:** at short heights the end table and the reveal tiles compact. The scrolls hide while
  you pick a gem, since they are settled by then.

## Juice
- **A lot:** the card deals in, the gems pop into the window, then flip and ding.
- **Bids:** your turn chimes; raises and passes pop on the seat that made them, with chips and knock sounds.
- **Sold:**
  - The envelopes flip, then the gavel slams onto the card (fx-gavel art, thump + chipsWin) with a shake on big prices.
  - Coins fly from the buyer to the người rao (or to the card when the market is paid), and the gems fly to the buyer.
  - A claimed scroll flies to its owner with a bonus pop and confetti.
- **The market:** the gem flies into its cell; the gold frame slides (a beat later); the price slams and a "+jump" pops.
  Crackers play when a colour hits 5.
- **The end (§5c suspense order):**
  - The stashes turn over and are sold colour by colour, the cheapest colour first and the dearest last. Each step
    pings a coin and the running totals tick up.
  - Medals land last, then the win sound and confetti.
  - Highlights: Món hời nhất (the best buy: chart value vs price), Hớ nặng nhất (the worst overpay), Ngọc lên giá (the
    colour that climbed most).
  - Về phòng (30 s) + Ván nữa pinned, with the react button's end-ok spot in the header.

## TV
- **Left:** the stage (Phiên, the card with the mascot, the type, who rao, the bidding, a clock bar).
- **Middle:** the big chart and the scrolls.
- **Right:** "Thương lái", the merchants with their gem count, scrolls and bid badges.
- **End:** the winner's art on the left; the sell-off table and the highlights on the right.

## Bots
- **Estimating value:** a bot estimates each colour's end value from the face-up count plus its expected share of the
  reveals still to come (unseen gems of that colour, its own stash, how many phiên are left).
- **Lot value:** the lot is worth the gems at that estimate, plus any scroll it would complete, plus the value of the
  reveal it would get to make.
  - Colours the bot hides are shaded ×0.85, so it doesn't overpay to signal them.
- **Sealed:** the bot bids its value × 0.55–0.9 (noise), capped by its purse.
- **Once around:** the bot (value × 0.75–1.05 noise) jumps to 70–95% of its value while the high bid is below it, so
  wars climb in a few big steps. As người rao it passes when the
  high bid reaches 85% of its value, taking the money.
- **Laying a gem:** the bot lays the colour whose climb lifts the rest of its stash most, minus 60% of the gem it gives
  up (so it doesn't throw away its most valuable gem for a small lift).

## Sim (test/chongoc-sim.js)
- **Rules checks:**
  - seats (2 and 6 refused);
  - the deal;
  - once-around order and payment;
  - sealed secrecy, ties and the clock bid;
  - scroll claims;
  - the reveal and the next người rao;
  - all three closing conditions;
  - leaving;
  - reserved message types.
- **1,200 bot games** (400 at each of 3, 4 and 5 players): all end, xu (purses + market) and gems (bag + hands +
  market + lot) are conserved at every step, and nobody goes into debt. A typical run:

  | Players | Phiên per game | Ends | Winner's total | Scrolls taken | Avg price (sealed / once around) | Hottest colour face up |
  |---|---|---|---|---|---|---|
  | 3 | 12 | all by deck | ~51 | 2.8 / 3 | 6.8 / 6.9 | 3.2 |
  | 4 | 12 | all by deck | ~52 | 2.9 / 3 | 7.0 / 7.2 | 3.2 |
  | 5 | 15 | deck (rarely top) | ~50 | 2.1 / 3 | 8.0 / 8.1 | 4.0 |

  No lot goes unbid.
- **Seat fairness, wins by seat counted from the first người rao** (it varies ±4 points between runs):

  | Players | Wins by seat |
  |---|---|
  | 3 | 32–35% each |
  | 4 | 20–29% |
  | 5 | 18–22% |

- **The 5-face-up close is rare** (about 1 game in 400 with bots), because reveals spread over five colours. It stays
  as a safety rule. The scene `cqendtop` forces it by having every buyer lay their hottest colour.

## Open questions / ideas
- **A gavel sound:** the shared kit has none, so the game uses thump + chipsWin. A real "cộc cộc" gavel in the Arena LIB
  would sell the slam.
- If real tables find 12 phiên short at 4 players, a 4th lap (16 cards) does not fit the bag: it needs 20 gems and
  only 17 are left after the deal. It would need fewer two-gem cards or 7 gems per colour.
- A third auction type (fixed price) could return as an option for experienced tables.
