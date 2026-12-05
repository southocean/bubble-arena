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
    kept it as its own step: each tile shows the net change of *your* stash if you lay that gem: the rest of that
    colour climbs to the next price, the laid one is gone ((h−1)·new − h·old; green above zero, grey at ±0, red below).
    A dashed, faintly pulsing ghost gem sits in the next cell and the row's price reads "2→5". Then a confirm (NAM-NGU §5a two-step). The gem the clock would lay is pre-picked and
    the button wears the ring.
  - *Apps and the board game:* landscape tables with the chart in the middle and players round the edge. In portrait we
    stack it: seats as a compact row, the auction stage (card + bidding) in the middle, the chart below, and the actions
    in the thumb zone.

## Rules as built
- **Setup:**
  - 3–5 merchants, 20 xu each (secret).
  - Five gems, six of each: Hồng ngọc, Lam ngọc, Lục bảo, Thạch anh, Hoàng ngọc.
  - Hands: 3 gems each at 3–4 players, 2 at 5 (secret).
  - A few gems from the bag open the market face up: 1 / 2 / 4 at 3 / 4 / 5 players.
- **The chart, one for every colour:** 0 1 2 3 4 face up → 0 2 5 10 16 xu per gem.
- **A phiên (round):**
  - The next merchant in seat order is the người rao (auctioneer). The next auction card turns over with 1–2 gems from
    the bag.
  - The deck has 12 / 12 / 10 cards at 3 / 4 / 5 (4 / 3 / 2 laps), so everyone is người rao equally often. Half the
    cards are each type, and four carry two gems.
- **↻ Một vòng (once around):**
  - Starting left of the người rao, each merchant once bids higher than the highest so far, or passes. The người rao
    answers last: passing then means selling at the high bid (the button reads "Bán N").
  - The winner pays the người rao. If the người rao wins, they pay the market.
- **✉ Giá kín (sealed):**
  - Everyone, the người rao too, bids once in secret. Who has bid shows as ✓, never how much.
  - The envelopes open together, lowest first.
  - The highest bid wins and pays the market. A tie goes to the người rao, then round the table from them; the sale
    stamp line says so ("Mít · 4 xu · hoà, gần rao").
- **Nobody bids:** the người rao takes the lot for nothing.
- **Sold:** the winner takes the gems.
- **Lay a gem:** the winner then lays one gem of their choice from their stash face up. That colour climbs a column.
  The buyer always holds a gem (they just bought some), so a reveal is always possible.
- **The market closes** when:
  - **chốt chợ:** a colour reaches 4 face up. The market shuts on the spot, mid-game;
  - the cards run out;
  - or the bag can't fill the next card.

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
- **Mission scrolls: cut entirely** (persona pass 1). The first build had three one-glance scrolls (pairs, sets,
  rainbow) paying bonus coins. Playtest personas found they split attention from the one thing the game is about,
  which colour will rise, and crowded the stage on both screens. Without them the phone stage has room for the mascot
  beside the card, and the TV gets a bigger stage. Re-balance check: winners drop from ~51 to ~44–47 xu and prices
  from ~7 to ~6 (the bonus money is gone). Seats stay even, and no lot goes unbid.
- **Equal turns as người rao.** A fixed 15-card deck gave the first seats extra auctions. At 5 players the first người
  rao won 26% vs 13% for the seat before them. The deck is now n × laps, so everyone rao the same number of times. The
  sim shows the seats even.
- **No loans, no selling during the game, no trading.** Your money only moves through auctions.
- **Simple payment rule:** once around pays the người rao, sealed pays the market. Two types, two destinations, easy to
  explain ("rao thì được tiền khi người khác mua").
- **Length:** 10–12 phiên of about 30–45 s each (fewer when the market is chốt early): roughly 7–10 minutes for bots,
  15–20 for a first table that talks.
- **Chốt chợ (persona pass 2, approved hook):** the old close at 5 face up almost never happened (1 game in 400), so
  nobody had to watch the hot colour. Now a colour at 4 face up shuts the market, with a steeper chart (0 2 5 10 16) so
  the 4th gem is worth chasing. Tuning with the sim:
  - The close rate depends on how many gems can go face up (opening gems + one per phiên) and on how much merchants
    concentrate. At 5 players, 15 phiên meant 16 face up, so some colour *had* to reach 4 (100% top closes). 5 players
    now play 2 laps (10 phiên).
  - The opening gems are tuned per table size (1 / 2 / 4) to land the colour close at about 25–35%.
  - The bots now weigh the gem they give up at 45% (was 60%), so they push their own colours a little harder, as people
    do.
  - Result: colour closes in 22–29% / 28–35% / 25–30% of games at 3 / 4 / 5, with seats still even (below).

## Phone
- **Top bar:** Phiên n/N, your purse (secret 🔒), 💎 what your stash is worth at today's chart, the react button's
  spot, Luật.
- **Seats row:** the others, each with 🎴 count and the gavel on the người rao. Nothing is said twice: the bids live
  only on the ladder beside the card, never as seat badges.
- **The stage:**
  - The auction card with the lot gems, its type medallion and the mascot (welcoming, scheming, shouting "Bán!").
  - Beside it, by stage:
    - the bid chips −1 / +1 / +5 / +10, with the ladder of once-around bids under them on your own turn;
    - the ladder of once-around bids;
    - the envelopes; from the 4/4 beat to the hammer the chips stay in seat order at the same height, each a closed ✉
      until its moment, then flipping to the number (lowest first);
    - the "Bán!" stamp (who · how much → to whom), only when the hammer falls;
    - the reveal tiles (your gain on each; a colour at 3 face up wears a red "chốt" tag);
    - the laid gem with its price jump.
  - After the sale the card turns face down (card-back), so no ghost gems linger into the next stages.
- **The chart:** the lot's colours glow; the gold frame slides on each reveal. When a colour is one gem from the
  close, its last cell pulses red with "chốt", and the market wait line says "Chợ sắp tan: một màu còn 1 viên" (or
  "+5 xu · còn 1 viên là chốt" when your gems rose too). Picking the closing lay turns the ghost and the frame red in the
  chốt cell and the confirm reads "🔔 Chốt chợ".
- **Actions (two-step, §5a):** Bỏ on the left (it wears the clock ring when it is your move; "Bán N" when you rao and
  answer last; a dimmed Bỏ when there is nothing to do; an empty slot in the reveal). On the right, "🔨 Trả N" on one
  line, with the amount set by the chips, or "💎 Bày lên chợ". When you can't outbid, there is no Trả button: the right
  slot says "Cao nhất 19" (or "Hết xu").
- **The wait slot only says new things:** where you stand ("Còn 2 người tới bạn", "Bạn nói cuối", "Đang dẫn · còn 2
  người" when you hold the high bid, "Bạn đã trả 5"),
  "Mở phong bì…" while the envelopes open (no buyer yet: the stamp says it), "Bạn nhận 7 xu", "Màu nào sẽ lên giá?",
  "Ngọc của bạn +3 xu". The clock badge says what happens at zero ("Hết giờ: Mít bỏ").
- **Secrecy until the hammer (sealed):** during the 4/4 beat and the opening, the buyer's seat does not glow, its 🎴
  count does not rise, no coins move in your purse or 💎, and the winning chip gets its outline only when the hammer
  falls. The ladder writes the người rao's pass after a bid as "bán".
- **💎 chip:** "giá" caption; it pulses green when the value changes.
- **Fits 390×760 and 390×650:** at short heights the chart rows shrink, the end table puts names beside the avatars,
  the reveal tiles flatten, and one rule hides the mascot whenever the side holds chips, envelopes, a stamp or picks.
  In the market stage the mascot steps aside at every height so the laid line reads.

## Juice
- **A lot:** the card deals in, the gems pop into the window, then flip and ding.
- **Bids:** your turn chimes; raises and passes pop on the seat that made them, with chips and knock sounds.
- **Sold:**
  - The envelopes flip (sealed: the 4/4 ✓ beat first, then lowest first; the winner stays a secret until the hammer),
    then the gavel slams onto the card (fx-gavel art, the shared `gavel` sound + chipsWin), with a shake on big prices.
    The lot gems fade only when the hammer falls.
  - Coins fly from the buyer to the người rao (or to the card when the market is paid), and the gems fly to the buyer.
- **The market:** the gem flies into its cell; the gold frame slides (a beat later); the price slams and a "+jump" pops.
- **Chốt chợ:** a red "Chốt chợ! đủ 4 viên" stamp (bigger than Bán!; the laid line under it names the colour), a gong,
  crackers, a shake and confetti; the wait slot says what's next ("Bán hết ngọc…") and the end head says
  "Chốt chợ: Lam ngọc đủ 4 viên".
- **The end (§5c suspense order):**
  - The stashes turn over and are sold colour by colour, the cheapest colour first and the dearest last. Each step
    pings a coin and the running totals tick up.
  - Until the last colour the head says only "Chợ tan". Then the winner's title, the rays and the medals land, and the
    rows slide into rank order. The win sound and confetti follow.
  - Highlights: Món hời nhất (the best buy: what the buyer kept, at the chart, vs the price), Hớ nặng nhất (the worst
    overpay), Ngọc lên giá (the colour that climbed most; on a chốt end the decisive moment instead: "Linh chốt chợ ·
    💧 · 10 → 16"). The table rows and highlights grow into the screen, with no empty band. A lot gem the buyer then laid face up is not theirs to sell:
    it is dimmed and tagged "bày" and not counted.
  - Về phòng (30 s) + Ván nữa pinned, with the react button's end-ok spot in the header.

## TV
- **Left:** a big stage (Phiên, the card with the mascot, the type, who rao, the ladder and envelopes at sofa size with
  a big ✉, a clock bar). A big "Bán!" stamp lands over the card when the hammer falls; on chốt chợ a big red
  "Chốt chợ!" stamp lands there too (colour, who, 10 → 16).
- **Middle:** the big chart; the gems fill about 80% of a cell.
- **Right:** "Thương lái", the merchants with their gem count.
- **End:** the winner's art on the left; the sell-off table and the highlights on the right ("bày" in vh, the gem
  struck through).

## Bots
- **Estimating value:** a bot estimates each colour's end value from the face-up count plus its expected share of the
  reveals still to come (unseen gems of that colour, its own stash, how many phiên are left).
- **Lot value:** the lot is worth the gems at that estimate, plus the value of the reveal it would get to make.
  - Colours the bot hides are shaded ×0.85, so it doesn't overpay to signal them.
- **Sealed:** the bot bids its value × 0.55–0.9 (noise), capped by its purse.
- **Once around:** the bot (value × 0.75–1.05 noise) jumps to 70–95% of its value while the high bid is below it, so
  wars climb in a few big steps. As người rao it passes when the
  high bid reaches 85% of its value, taking the money.
- **Laying a gem:** the bot lays the colour whose climb lifts the rest of its stash most, minus 45% of the gem it gives
  up (so it doesn't throw away its most valuable gem for a small lift). The clock uses the same rule without noise,
  which is what the phone pre-picks.

## Sim (test/chongoc-sim.js)
- **Rules checks:**
  - seats (2 and 6 refused);
  - the deal;
  - once-around order and payment;
  - sealed secrecy, ties and the clock bid;
  - the reveal and the next người rao;
  - all three closing conditions;
  - leaving;
  - reserved message types.
- **1,200 bot games** (400 at each of 3, 4 and 5 players): all end, xu (purses + market) and gems (bag + hands +
  market + lot) are conserved at every step, and nobody goes into debt. A typical run:

  | Players | Phiên per game | Ends | Winner's total | Avg price (sealed / once around) | Hottest colour face up |
  |---|---|---|---|---|---|
  | 3 | 11.7 | chốt 22–29%, else deck | ~45 | 6.1 / 6.1 | 3.3 |
  | 4 | 11.6 | chốt 28–35%, else deck | ~50–51 | 6.7 / 7.0 | 3.3 |
  | 5 | 9.7 | chốt 25–30%, else deck | ~46 | 8.4 / 8.8 | 3.3 |

  No lot goes unbid.
- **Seat fairness, wins by seat counted from the first người rao** (it varies ±4 points between runs):

  | Players | Wins by seat |
  |---|---|
  | 3 | 29–38% |
  | 4 | 22–27% |
  | 5 | 14–25% (single seats dip to 14–17% in some runs, a different seat each time: noise at 400 games, worth watching) |

- **Chốt chợ** now ends about a quarter to a third of games (above). The scenes `cqendtop`, `cqclose` and `cqrevealhot` (the closing lay, row cq15b) force it by
  having every buyer lay their hottest colour.

## Open questions / ideas
- If real tables find 12 phiên short at 4 players, a 4th lap (16 cards) does not fit the bag: it needs 20 gems and
  only 17 are left after the deal. It would need fewer two-gem cards or 7 gems per colour.
- A third auction type (fixed price) could return as an option for experienced tables.
- The scrolls could return as an option if real tables find the game too flat (five kinds, three per game, auto-claimed).
