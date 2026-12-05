# Đua Trâu (`duatrau`)

Buffalo racing round a village paddy, for 2–8 players. It is our take on Camel Up (2nd edition): nobody owns a buffalo, everyone bets, and the buffaloes carry each other. Files: `games/duatrau/{engine.js,ui.js,duatrau.css}`, `test/duatrau-sim.js`, `test/scenes/duatrau.js`, `test/rows/duatrau.mjs`, art in `art/duatrau/`.

## Research (Camel Up, 2nd edition)

- 16 spaces. Each leg, every die leaves the pyramid once, in random order, and moves its camel 1–3. A camel carries everything stacked on its back. Landing on others puts it on top, and the top camel leads.
- A turn is one action:
  - take the top leg ticket of a colour (5/3/2/2);
  - place or move your spectator tile (oasis +1 / mirage −1; not on space 1, not on or next to another tile, not under a camel; the owner earns 1 each time a unit lands on it);
  - take a pyramid die (earns 1);
  - bet a finish card on the overall winner or loser.
- Leg scoring: the leader pays the ticket value, second place pays 1, any other camel costs 1.
- Finish bets pay 8/5/3/2/1 to the right cards in the order they were laid. A wrong card costs 1.
- Crazy camels (black and white) run backwards. The grey die names one of the two. If one carries racers, that one moves. If one sits directly on top of the other, the top one moves. A leg ends after 5 of the 6 dice.
- Sources: board-game.co.uk, zatu.com, officialgamerules.org, and geekyhobbies.com rules pages (checked for the spectator-tile rules).

## Rules (ours)

- **Racers.** 5 buffaloes: Đỏ, Lam, Lục, Vàng, Tím. They start on spaces 1–3, stacked in the order their setup die rolls.
- **Purses.** Each player starts with 3 xu. Coins never go below 0, and the ledger records every coin in or out.
- **Spectator tiles.** Ao sen (lotus, +1: the unit hops forward and stacks on top) and Bùn lầy (mud, −1: it slides back and goes *under* whoever is there). A tile triggers once per move.
- **Leg tickets** are 5/3/2/2.
- **Finish cards.** One per colour per player, played to 🏆 Về nhất or 🐢 Về bét. Others' colours stay hidden until the end.
- **The race ends** the moment a racer crosses space 16. The leg is scored, then the finish cards.
- **Winner.** The most coins wins, and ties share the place.
- **Trâu điên** (Mun and Bạch) is a lobby option, off by default.
  - They run backwards and use the real-game rules for which one moves.
  - They stop at space 1 instead of wrapping round.
  - They never rank.
  - The grey die makes six, and 5 of the 6 end a leg.
- **Turn clock.** Choices are Tắt/20/30/45 s (default 30). When it runs out, the game rolls for you.

## Turn flow and the phone

- **Board.** A rectangular ring of 6+6+2+2 spaces round a middle panel. The panel holds the tower, the dice out this leg, the pile counts, and the five ticket stacks. Buffaloes face the way they travel, and stacks step up by a fixed offset that squeezes when a stack is tall.
- **Actions.**
  - 🎲 Gieo is one tap.
  - A ticket, a space, or a final card is a pick, then a confirm (NAM-NGU §5a): Cược chặng / Ao sen + Bùn lầy / Về nhất + Về bét.
  - The clock ring sits on Gieo until something is picked, then moves to the confirm.
- **The roll is the show.**
  1. The tower shakes and the die tumbles out to its slot.
  2. Then the unit hops one space at a time (a WAAPI lift per step), with a tile bounce and a coin flying to the tile's owner.
  3. A thump squashes the stack it lands on, and "Cõng N tầng" appears.
  4. A finish brings crackers and confetti.
- **Leg scoring.**
  1. The gong sounds and the board drops over the ring: Nhất and Nhì on a podium.
  2. Each player's line follows, losses first and the biggest win last, with coins flying.
- **End screen** (NAM-NGU §5c). The trophy and title, then the finish order. Then the finish cards flip one by one, wrong cards first and the 8 last, with a slam on the 8. Last come the final ranking with each player's change and three highlights: Bất ngờ nhất (the buffalo that finished best compared with its start), Cú cược đẹp nhất (best bet), and Tay gieo cừ nhất (most rolls).
- **TV.** The full painted oval track with spaces on the ellipse, the tower and tray, the ticket stacks between the 🏆 and 🐢 piles, a say line, the clock, and a players row with each player's tickets. The end screen splits in two: the story on the left, the race on the right.

## Bots

- **Odds.** Rough odds come from Monte Carlo: 120 leg simulations, plus 60 whole-race simulations late in the game.
- **Choice.** Each option is scored by expected value: the best ticket, the best tile spot, a finish card when its odds are strong, or a roll (worth 1). On top of that, a 12% chance of rolling anyway.
- **Result.** The bot beats a random player about 149 times in 150.

## Sim (`node test/duatrau-sim.js`)

- **Rules checked:** setup, stacking, tiles (+1/−1, adjacency, moving a tile or flipping its side), leg tickets and scoring, the finish and finish cards (paying order, hidden colours, reveal order), crazies, turn refusals and reserved types, the clock, leaving, and the view.
- **600 bot games across 2–8 players.** All ended, none by the turn cap. Games averaged 4.9 legs and 61 turns. Money was conserved after every move: purses = 3n + ledger, with no negatives.
- **Seat fairness** (wins by seat, counted from the first player; about 86 games per player count) stayed within noise across runs, for example 4p 27/20/26/14 and 27/21/22/18.

## Round 1 (built 5 Dec 2026)

- **Shots:** `SHOTS_PORT=9377 ONLY='^dl[0-9]' node test/shots.mjs <dir>`, plus `PHW=390 PHH=650` for the short phone. All rows fit at 390×760 and 390×650. The lobby rows report the shell's normal page scroll.
- **Known gaps:**
  - There is no buffalo "moo" in the sound library: rattle, tick/knock, thump, boing, splat and gong stand in.
  - A reload mid-roll shows the jump without the hop.
  - The phone pieces are capped by the column width (about 55 px), so the 6×4 cells have spare height.

## Round 2 (persona pass 1, 5 Dec 2026)

- **Suspense held back:**
  - A gold 1 and a silver 2 ride on the two leading racers (crazies excluded), on phone and TV, recomputed every render.
  - During the leg board, purses hold back the lines not yet revealed and tick up as each line lands (`coinsShown`). `sync()` schedules its own re-renders, so a reload mid-board also ticks.
  - The end head shows only "Trâu X về nhất!" while the finish cards turn. The winner, the coins and your place stamp in after the last card (`--t0`).
  - The end screen has a leg-leaders timeline, one buffalo per chặng.
- **Actions:**
  - Về bét is a real red button and Bùn lầy a mud-brown one, both bordered.
  - The final cards fill with buffalo art, carry one 🏁 on the row, and a used card gets a centred 🏆 / 🐢 stamp.
  - Legal tile cells are plain (no dashed outline).
  - Bet confirm just says "Cược chặng"; the wait row says "Bạn gieo" on your own phone.
- **TV:**
  - Buffaloes are 1.4× (14.5vh) and labels about 4vh, and the centre plate stages the moment (Cõng N tầng / chui xuống / về đích).
  - The clock sits on a dark pill.
  - At 6+ players the players row wraps four by four.
  - The end's reveal cards no longer clip.
- **Space:**
  - My purse appears once (in the strip), and the tower count badge is gone.
  - The leg board is opaque.
  - Phone pieces are wider (column − 2px) with stack steps up to 0.8 × height.
  - Labels clamp by their own half-width.
- **Sound:** `moo` plays at the finish and on the grey (trâu điên) die.
- **New scenes:** `dl5stack` (all five on one space), `dlmud` (Bùn lầy, "Chui xuống!"). The mid-hop row dl11 runs at WAIT 1000, because shot latency adds about 500 ms.
- **Scene fix:** the helper `endBeat` ticks at now, so the leg and finish timestamps are not in the future.
- **Known:** in a tight 5-high stack at 650 the silver 2 hides under the leader's body. The gold 1 on top always shows.

## Round 3 (persona pass 2, 5 Dec 2026)

- **Badges** are one overlay layer above every piece (`badgesHTML`). The top piece of a stack wears its badge on its back; a covered piece wears it at the stack's side edge, on its visible strip. Until the landing, the old ranks hold and the flying unit's badge waits; `sync()` redraws at the landing.
- **Clock:** the ring always sits on 🎲 Gieo, because the clock rolls whatever is picked.
- **Labels:**
  - On TV, the moment is told only on the centre plate, tiles included ("Bùn lầy · trâu Vàng chui xuống!"), with no pill over the stack.
  - On the phone, one merged pill ("🟤 Bùn lầy · chui xuống!", "🪷 Ao sen · Cõng 3 tầng") sits above the stack's top piece, clamped inside the ring.
- **TV track:** the ellipse shrank to rx 43%, ry 33%, so the outer spaces and stacks stay on screen.
- **Stacks:** the step is capped at (cell height − piece height − 24px) / (n − 1), so the space number stays clear.
- **Results:**
  - The leg board has bigger podium buffaloes and taller rows, and Nhì no longer carries "· +1". The wait slot says "Đang chia xu…".
  - Wrong finish cards keep their colour at 60% with a small grey ✗ in the corner. Medals 1–3 are drawn in gold, silver and bronze (no emoji).
  - The end header drops the xu. Upset copy is short ("Thứ 5 → Nhất"). "Tay gieo cừ nhất" gave way to "Ăn đậm nhất chặng", the biggest single-leg line; the roll count remains the fallback when no leg paid. There are 8px above Về phòng.
  - Long finish piles (5+ cards) switch to compact cards with the avatar on the card corner (scene `dl8many`, row dl30).
- **Misc:**
  - The disabled Gieo is dim grey.
  - TV tickets are 4vh and the pile cards larger.
  - Taking a ticket pops its stack and flies the ticket into your row (scene `dlbet`, row dl31).

## Round 4 (persona pass 3, 5 Dec 2026)

- **Phone pills:**
  - `label()` takes one element or a whole stack and tries above, below, inward and outward. It keeps the first spot whose box hits no buffalo, ticket or badge; otherwise it takes the spot that covers least.
  - A tile is told once, on the landed stack ("🪷 Ao sen · lên 1 ô"), not on the tile's cell.
  - Về đích tries the empty cells 2–3 first, then cell 3.
  - Pills appear 80 ms after the landing, so the badges have already moved.
- **Pill colours:** stack and finish pills are dark with gold text and a gold ring. Any Bùn lầy pill uses the brown `.minus` fill, and an Ao sen pill uses the green `.plus` fill.
- **TV stacks:** `tvStack()` caps the step up by the room to the space above (or the screen top). Where there is no room (spaces 6–8, 16 and the finish), the stack fans inward by 3.4vh a piece. Pieces, badges and the hop all use `tvOff()`.
- **TV plate:** the buffalo is named and the line is capitalised ("Trâu Tím cõng 3 tầng!", with the carrier at the bottom of the stack). The moment is keyed per roll and re-timed to the hop's landing, so it never shows while the stack is still in the air.
- **End:**
  - The ranking rows wait as dim placeholders in seat order (avatar, name, "?"), and each is replaced in place as the real ranking stamps in.
  - On the phone, a pile of 5+ cards folds its wrong cards into one "✗ N · −N" chip under the row head; the right ones stay full size.
  - TV finish cards and faces are 1.4× bigger.
- **Phone stacks:** the step keeps 30px at the top of the cell, so the space number (and the badge) stay clear.
- **Wait slot:** "hoặc chọn vé · ô · thẻ" shows only on your first turn; after that the slot says "Lượt của bạn".
- **TV, 8 players:** a tighter middle (gap .5vh) keeps the players row clear of the bottom track.
