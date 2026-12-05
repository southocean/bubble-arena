# Thôi Khỏi

Our own game in the genre of *No Thanks!* (Thorsten Gimmler, Amigo 2004): a card nobody wants and a pile of coins that grows on it. 3–7 players, about 10 minutes. Id `thoikhoi`, prefix `tx`, engine `window.ThoiKhoi`, UI `window.ThoiKhoiUI`.

## The reference game (research, 5 Dec 2026)
Sources: the Wikipedia article on No Thanks!, BoardGameArena's game page and its tips page, officialgamerules.org.
- Cards 3–35 (33 cards); **9 removed unseen** before play, so you never know whether the 24 that complete your run are still in.
- Chips: **11 each at 3–5 players, 9 at 6, 7 at 7.**
- A turn: put a chip on the face-up card (pass), or **take the card with every chip on it**. The taker turns the next card and decides again (they go again; play does not move on).
- No chips: you must take.
- Score: each card is its face value, but a **run of consecutive numbers counts only its lowest card**; each chip is −1. **Lowest score wins.** The rulebook shares a tied win; some sources break ties on chips.
- Chips "may be hidden at any time" in the box rules. BGA's tips page tells you to *track* opponents' chips, because a broke opponent is forced to take, which is where the tension comes from.

### Why the board game works (what we keep)
- **The growing pile is the game.** Every pass makes the card more attractive to the next player, so a bad card becomes a good deal at some point; the question is who blinks first. So the pile must be big, central and visibly growing, and every coin must be seen arriving.
- **Runs** turn a high card into a cheap one for the right person (a 31 is free if you hold 30). So you must see, at a glance, which cards each player holds as runs, which card of each run scores, and who the face-up card would help.
- **The taker goes again**, which keeps the pace up and makes a take a small swing of initiative.
- **9 unseen cards** stop perfect counting: a run can be blocked by a card that is in the box.

### How apps present it (BGA and the like)
- One central card with a chip counter on it; the table around it with each player's cards laid out sorted. Chips are a number on the player panel. A turn timer per move. Two big actions.
- They are landscape. For portrait we keep the same three zones stacked: the others on top, the card in the middle, you at the bottom with the two actions under your thumb.

## Decisions for our version
- **Chip counts are open, for everyone.** The box lets players hide their chips; real tables mostly don't bother (the piles sit in front of people). We show them because:
  1. the game's sharpest moment is "she is broke, so she must take it", and hidden purses hide it;
  2. Nam wants a live score with the chip bonus on every seat, which reveals the chips anyway;
  3. memorising other people's chips is busywork on a phone, not bluff; the bluff in this game is in *when* you take, not in your count.
  The 9 removed cards stay hidden until the end screen.
- **Ties:** lower score wins; a tie goes to whoever kept more xu; still tied, the place is shared.
- **The turn clock** (lobby "Mỗi lượt" 8s / 12s / 20s, default 12s) presses **Thôi khỏi** for you (or **Lấy** when you are broke). It rides as a ring on that button; when you wait, it is the corner badge.
- **The take is an engine beat** (`TAKE_MS` 1.4 s, stage `took`): nobody can move while the card and its pile fly to the taker; then the next card turns. The last card gets `FIN_MS` 1.7 s (stage `fin`) so the final take lands before the end.
- **A peek under the card on your turn:** "Lấy: +22 điểm" (or "−3" in green for a card that bridges two runs): what taking it really costs you, runs and pile included. The game is about that one number, and a first-time player gets it without reading rules.
- **Neighbour glow:** a run the face-up card would extend wears a green ring as a whole (dark ink ring inside), yours or another seat's. That is the "who wants this card" read players do at a real table. (A glow on one tucked card was a hairline; Nam Ngu pass 1.)
- **Card faces:** the painted frame with the number big; terracotta numbers for 20+ (the dangerous ones), indigo for the low ones. Small cards (seats, end screen) are a plain cream card with a terracotta or indigo border so the number fills it.
- **Runs:** cards in a run overlap, the lowest (scoring) one in front; the rest are tucked behind, a touch darker, with their number **right-aligned** so the visible strip shows the whole number (13–16 reads 13 14 15 16, not "13 |4|5|6"). The big cards ring the scoring card in brass (dark inner ring); the small seat/end cards drop the ring (at that size it read as offset brackets). A phone seat's tucked step is computed from the seat width (`seatRuns`): ≤4 others get bigger cards and may wrap to a second line, 6 others step down to a 12 px minimum.
- **Every take shows its score change:** the pill "lấy 27" sits on the top edge of the card in its new place (placed once the card's flight has ended); the change hangs just under the taker's score plate and drifts away from it (green −N when it went down or held, terracotta +N when it went up), and a card that joined or bridged a run flashes that run green.
- **Mèo Khỏi, sparingly** (P2): never idle on screen. He shows up only for
  - `cat-chaytui` someone's purse runs out (from now on they must take);
  - `cat-lay` a pile of 8+ taken that really paid for the card (net cost ≤ 5: "Ăn đậm!", confetti on the taker's phone and the TV; bigger at 14+); a fat pile on a costly card gets `cat-nghi` ("13 xu, mà +21 điểm"), no confetti;
  - the cat never lands on the deck or the card: it moves to the empty side of the mat;
  - `cat-hoang` a painful card (costs 18+ net, or 12+ when forced by an empty purse) with a thump and a level-1 shake;
  - `cat-khoi` the pile's second full lap round the table ("Vòng 2!"), once per card;
  - `cat-giau` the winner on the end screen; `cat-nghi` the last place on the end screen and the rules sheet.
- **Sound** (existing kit only): `coin` as each coin lands on the card, `chip` on your own pass, `chips` / `chipsWin` / `snap` for a take by pile size, `wild` when a card lowers your points, `skip` when broke, `thump` for a painful card, `flip` / `deal` for a new card, `yourturn` with a buzz, `flip` + `coin` per end row and `thump` + `win` for the stamp. With a TV in the room phones only sound for your own moves.

- **Seat fairness, checked** (Nam Ngu pass 1): by seat the bots are fair (0.93–1.06 of a fair share over 1400 games at 4 and at 7). The old 0.53 for seat 7 was the metric: it pooled 3–7 player games, so seat 7 sat in only 120. What is real is a **start-player edge** (≈1.14 at 4, ≈1.37 at 7; the seat just before the start ≈1.15 at 7): the first card goes round and the start player (or the seat before) meets the fattest pot first. That is the game, not a seat-order bias. **Decision (coordinator, pass 2): on Ván nữa the last-place player of the previous game starts the next one**, so the start-player edge becomes a catch-up; a room's first game starts at random. No lobby option. (`s.txLoser`, set at the end; sim-checked.)

## Rules as built
- 3–7 players. Cards 3–35, 9 out unseen. 11 xu at 3–5, 9 at 6, 7 at 7. A room's first game: a random player starts; every later game: last place of the previous game starts.
- Your turn: **Thôi khỏi** (1 xu onto the card, the turn passes to the next seat) or **Lấy** (the card and its xu are yours; after the beat you turn the next card and play again). No xu: you must take.
- When the 24th card is taken, the game ends. Score = sum of each run's lowest card − xu. Lowest wins (ties: more xu, then shared).
- Leaving: the player's seat, cards and xu leave the game; the turn moves on. One player left ends the game. The host can end early from the menu.

## The screens
- **Phone:** strip (Ít điểm nhất thắng · Luật) → the others in turn order from the player after you (always 2 a row; an odd last seat sits centred at half width) with avatar, xu, live score and their runs → the mat with the deck count and the card with its pile + pot tag, the peek on your turn, the react button's spot → your box (xu, score, your runs big) → Thôi khỏi | Lấy, or the wait slot ("Linh đang nghĩ…", or "Linh lấy 27 cùng 9 xu" during the beat).
- **Big screen:** the mat (painted frame kept, everything ≥8 px inside its inner edge), seats along the top and bottom in table order (clockwise), the card and pile big in the middle (the numeral sits high so the heap fills the bottom), the clock bar with what happens at zero. The thinker is named by the seat tag and the clock bar only. The cat pops beside a seat toward the middle, never on it.
- **End:** "X thắng!" with Mèo Khỏi on a coin heap on slow rays, "Ít điểm nhất thắng". Rows ranked best first, revealed from **last place up** (900 ms each): the row slides in with all its cards, the runs fold into their scoring cards, the xu come off (🪙−7), the total pops. Then the winner's stamp slams (THẮNG) over the cards area, never over the xu; the last-place cat sits in the row beside the xu. The screen fills the phone height (the slack sits above the buttons, where the react button parks). Highlights: Ăn đậm nhất (biggest pile), Đau nhất (worst net take), Dây dài nhất (longest run), Lì nhất (most passes); then the 9 cards that were out. When those extras would not fit (7 players on a 650 phone), they fold into one toggle row ("▾ 3 điểm nổi bật · 9 lá rút ra"; opened they take the rows' place, "▴ Thu gọn"). The fold is measured (`fitEnd`), never a breakpoint. Về phòng (30 s ring) + Ván nữa.

## Harness
- `node test/thoikhoi-sim.js`: setup per count, pass/take/turn order, broke, clock, runs scoring incl. a bridging card, the beats, ties, leaving, 600 bot games (cards and xu conserved every step), seat fairness per table size by seat (asserted) and by order from the start player (reported), bot vs random players.
- Scenes `test/scenes/thoikhoi.js`; rows `test/rows/thoikhoi.mjs` (`tx01`–`tx28` phone incl. a bridging take, Vòng 2!, a painful card, someone else's pass and the fin beat; `tx50`–`tx60` TV). `txrec` is the recording (Nam + 3 bots; `recGap`, `recGapFor`, `recTap` hooks on `ThoiKhoiUI`).

## Known gaps / ideas
- Shared (not ours to edit): `games/poker/poker.css` gives `.react-fab` an unscoped `transition: bottom`; `placeFab()` clears `bottom` and re-measures on every clock tick, so it measures mid-slide and the button jitters onto the again-row. Thôi Khỏi turns the transition off on its end screen.
- Sounds reuse the shared kit; a coin "clink" and a cat "meo" would be our own world (needs app.js `LIB`).
- WISHLIST nice-to-have: a small 3–5 coin pile art for small pots (today single chips, then chip-pile scaled by the pot).
