# Đào Vàng

A push-your-luck cave crawl for 3–8 players, in the genre of Diamant / Incan Gold. Our own names, rules text and art.
Engine `games/daovang/engine.js` (state `s.dv`, global `window.DaoVang`), UI `games/daovang/ui.js` (`window.DaoVangUI`),
sim `test/daovang-sim.js`, scenes `test/scenes/daovang.js` (recording scene `dvrec`), rows `test/rows/daovang.mjs` (`dv01…`).

## Research: the reference game and why it looks the way it does
- **Real rules (Incan Gold / Diamant):** 5 rounds (temples). Deck: 15 treasure cards (1,2,3,4,5,5,7,7,9,11,11,13,14,15,17),
  3 copies of each of 5 hazards, and the artifacts (one shuffled in per round). Each turn a card is turned; treasure is split
  evenly among the explorers still inside, the remainder stays on the card. Then everyone decides **at once and in secret**
  (a torch card or a camp card in the hand, revealed together). Leavers share the leftovers on the path (remainder stays), a
  lone leaver takes the artifacts (the first three out are worth 5, later ones 10), and bank everything in their tent. The
  second copy of a hazard ends the round: everyone inside loses that round's treasure and one copy of the hazard leaves the
  game. Tents are screens: your total is hidden. Most treasure after 5 rounds wins; ties go to more artifacts.
  Sources disagree on per-card versus pooled splitting of the leftovers; the physical game leaves gems lying on each card,
  so we split **card by card** (what the table would do with the stones in front of them).
- **Why the table looks like it does, and what we kept:**
  - *The path of cards in a row:* everyone sees how deep the group is, what is left on each card, and which hazards are
    already out. Kept: the path grows across the screen, row by row; leftover stones sit on each card as a little pile.
  - *Hazards visible on the path:* the danger is counting how many types have shown once. Kept, and made glanceable: a
    danger strip of the five hazards, the ones seen once in this cave glowing red with "!", the copies removed from the game
    as hollow dots under each.
  - *Secret simultaneous choice with cards in the fist:* nobody can wait to see what others do; the reveal is the drama. Kept
    as a face-down card on each face (✓ once picked), every face ticked (§5b), a drum roll, then all turn over at once
    (torch / tent) on every screen.
  - *Tent screens:* hidden totals make the end a reveal. Kept: you see only your own tent (top bar); the others open one by
    one on the end screen. What each explorer **carries this cave** is public (it is on the table at the real game too).
  - *Apps (BGA's Diamant, the Incan Gold apps):* landscape, the path across the middle, players round the edge with a tent
    icon and their carried gems, decision cards flipped together. Portrait adaptation: the crew is a compact grid above the
    cave (4 per row), the path is a grid that grows to fit the box (the card size is computed from the cards on the path), and
    the two choices are the two big buttons in the thumb zone.

## Rules as built
- 3–8 players, 5 caves (hang). Deck per cave: the 15 treasure cards, the hazards still in the game (3 of each minus those
  removed), and the cổ vật pool (+1 at the start of each cave; one not taken by the end of its cave is lost).
- Hazards: rắn hổ mang, nhện độc, sập hầm, nước ngập, ma trơi. Relic: cổ vật (5, 5, 5, then 10, 10 in the order taken).
- A turn: a card turns → treasure splits among those inside (remainder stays on the card) → everyone inside picks Ở lại or
  Về trại (they may change until the last pick is in; the clock, if on, makes the rest Ở lại) → the picks turn over together →
  leavers split each card's leftover evenly (remainder stays), a lone leaver takes every cổ vật on the path, and all bank
  into their tent → the next card, unless nobody is left.
- The second copy of a hazard in a cave: everyone still inside drops this cave's ngọc; one copy of that hazard leaves the
  game for good. The cave also ends when everyone has gone home.
- After cave 5: tent + cổ vật values; most wins; a tie goes to more cổ vật, then it is shared.
- Leaving the room: that explorer walks home at the next choice with their share; the tent keeps what it has.
- Lobby option: **Giờ chọn** Tắt / 10s / 15s (default) / 20s.

## Stages and beats (engine)
`enter` (2.2 s) → `flip` (1.7 s, a first hazard 2.1 s) → `choose` (clock optional) → `reveal` (0.9 s every pick ticked,
0.8 s drum roll, then the turn-over, 3.0 s in all) → `leave` (2.3 s, only when someone left) → `flip` …;
the second hazard → `boom` (4.3 s) → `camp` (4.4 s, what each explorer brought home) → `enter` of the next cave, or the end.
All but `choose` are engine beats: needed() empty, moves refused, due() = the beat's end, view carries `beatMs`.

## Bots
Each bot gets a nerve (0.9–1.6, new each game). Each choice weighs the chance the next card is a killer (copies left in the
deck of the hazards already seen once / cards left) times what it would drop (its carry, its cut of the leftovers, the cổ vật
if it might be alone), against its share of the expected next treasure; plus a little noise. Nothing to lose → stays; no
hazard seen yet → stays. Sim (1200 games, 3–8 bots): avg 23 ngọc a player, 5 lost a player, 63% of caves end in a collapse, 7.2 cards a cave,
1.6 cổ vật taken a game; win share by seat 0.88–1.18 at 8 players over 3000 games (no seat bias).

## Screens
- **Phone:** Luật · the five caves (done ones show the hazard that closed them or teal for all safe) · your tent (only you;
  a cổ vật shows as its icon + value inside the pill, the HANG label steps aside so the strip always fits) · the react spot.
  The crew: avatar, name (the cổ vật they hold as a small icon beside it), carried ngọc (it ticks up when the flying gems
  land on it) or the tent when home (a leaver shows "+N" banked on the turn they walk out), the choice card in the chip's
  right corner (face down + ✓, then turned: torch or tent; the face stays visible). The caves pill is always compact.
  The cave: danger strip, the path (cards glide when the grid changes shape), the explorers (×N) on the next slot, the line
  of the moment ("n/N đã chọn"; once you picked "Đã chọn · chờ N" with the clock badge on it). The row: Về trại (a tent) |
  Ở lại (wears the ring: at zero you stay). Home: the dashed wait slot, exactly the row's height, with the clock badge.
  Nothing is said twice (the camp plate leaves "Hang N sắp mở" to the wait slot).
- **Big screen:** the painted cave, caves + danger strip on top, the path big (a short path uses the box width), the clock
  big under it (vh, long bar), the crew down the right with big faces (smaller at 7–8, clear of the host controls).
- **Juice:** a card turns in place with the explorers walking onto the next slot; gems fly from the card to each explorer;
  a first hazard thumps, shakes (level 1) and says "Cẩn thận!"; the reveal drums and turns; leavers' gems and the cổ vật fly
  to them, "+N" pops, your tent pulses; the collapse is level 3: the hazard slams at the screen with a red flash and its own
  sound, rocks fall on the path, the explorers run back, jagged rocks fall, gems spill from every victim (the line says only "N người mất ngọc"), −N on their chips, the victim's phone
  buzzes long with the red edge.
- **End:** "Mở lều…", then the tents open one by one, last place first, each count ticking up; then the stamp, the
  winner's face drops onto the open chest with rays and confetti; the biggest haul, the worst loss, the five caves; Về phòng
  (30 s) + Ván nữa. At 7–8 on a phone the least important rows fold into one ("▾ 4 người · 3 ngọc": the tied group at the
  bottom, else the last three; tap to open), so the story and the buttons stay on screen.

## Known gaps / next
- No painted treasure card or card back (CSS stone cards stand in; see art/daovang/WISHLIST.md).
- Not yet QA'd by Nam Ngu (three passes still to do).
