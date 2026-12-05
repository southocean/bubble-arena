# Bảng Màu (`bangmau`)

A Hues and Cues game for 3–10 people. One person secretly sees a colour, gives a one-word cue, and everyone else puts a pawn on the square they think it is. Then comes a second cue of up to two words and a second pawn. A gold frame drops on the real colour: who got closest?

## The real game (research, 5 Dec 2026)
Sources: officialgamerules.org (Hues and Cues rules), Wikipedia "Hues and Cues", geekyhobbies.com review/rules.
- The board has **480 colour squares in a 30 × 16 grid**, with letters A–P on one side and numbers 1–30 along the other. The colours run through the hues left to right and from light to dark top to bottom.
- 3–10 players. The **cue giver** draws a card showing 4 colours with their coordinates, picks one, and gives a **one-word cue**. Going clockwise, every other player puts one cone on a square.
- Then the cue giver gives a **second cue of up to two words**. Going counter-clockwise, every player puts a second cone.
- **Cue rules:** no basic colour names (red, blue, ...). No mentioning the board or a coordinate. No word you already used. In the second cue, no comparatives like "lighter" or "darker". Pointing at things in the room is allowed in the real game.
- **One cone per square** at the table.
- **Scoring:** a 3 × 3 scoring frame is put around the target.
  - 3 points for a cone on the target.
  - 2 points for a cone inside the frame.
  - 1 point for a cone touching the frame (the 5 × 5 ring).
  - The cue giver gets 1 point per cone inside the frame. Officially that is 2 per cone at 3 players, with a maximum of 9.
- Each player is cue giver **twice at 3–6 players, once at 7–10**. The highest score wins.

## Phone adaptation (what we changed and why)
- **The lens: tap, then pick, then confirm (NAM-NGU §5a).** At 390 px wide the 30 columns are about 10 px each, which a thumb cannot hit.
  - The phone shows the full board as an overview, and a **9 × 6 zoom lens** below it (white frame, like its box on the board) shows a patch with squares of about 32–36 px (at least 26 px at 650 tall).
  - **The first natural tap counts:** a tap on the big board already picks that square and the lens jumps there. Taps in the lens refine the pick. A swipe on the lens pans it.
  - The picked square gets a dashed white ring (its colour stays fully visible) with a small see-through doll at its corner, so it never looks like a placed pawn.
  - The **"Đặt ở H14"** button shows a swatch of the picked colour and the address, and makes it final.
  - Before the first pick, the button row says "👆 Chạm vào bảng màu để chọn ô" and the lens glows twice (no disabled button).
  - There is no pinch zoom anywhere.
- **Everyone places at once, and pawns stay hidden until everyone is in.** Turn order matters at the table because cones block squares. On phones, waiting for nine people one at a time would be dead time.
  - Placement is therefore simultaneous and secret: you see only your own pawn and the ✓ on each seat.
  - The beat (§5b) shows every ✓, and then all the first pawns drop together at cue 2.
  - Since nobody can see where others went, **pawns may share a square**. Your own second pawn must go on a different square from your first one (hatched in the lens).
- **Cue checks are light.** The game counts words as Vietnamese syllables (tiếng):
  - Cue 1 allows at most 2 tiếng, so a single word like "hoa sen" or "cà rốt" fits.
  - Cue 2 allows at most 4 tiếng.
  - A cue is at most 24 characters and may not contain digits.
  - It may not contain a colour name, in Vietnamese or English (đỏ, xanh, vàng, tím, hồng, cam, nâu, đen, trắng, xám, lục, lam, ...), or the words "màu", "hơn", "lighter" or "darker".
  - It may not repeat a cue already used this game.
  - We check on the phone (a toast) and again in the engine. Anything cleverer is left to the table, as in the real game.
- **Clocks (the lobby options):**
  - Giờ gợi ý: 45 / 60 / 90 s / Tắt.
  - Giờ đoán: 30 / 45 / 60 s / Tắt.
  - If the cue clock runs out, the table gives a cue from the word list, marked as automatic. If the guess clock runs out, the button places your picked square, and a missing pawn just scores nothing.
- **Rounds:** Mỗi người gợi ý can be Tự động (twice at 3–6 players, once at 7–10), 1 or 2.
- **The cue giver's score:** we use the official rule: 1 point per pawn inside the frame, 2 per pawn at 3 players, with a cap of 9.

## Rules as built
1. A Người Gợi Ý is chosen (seat order from a random first seat). Only they see 4 colour cards, each also shown as a numbered dot on their board. They pick one and send a one-word cue.
2. Everyone else picks a square in the lens and confirms it. When the last ✓ is in, there is a short beat.
3. Everyone's first pawns drop onto the board. The Người Gợi Ý, who can see where everyone went, sends a second cue of up to two words.
4. Everyone places a second pawn, on a different square from their first. Then there is a beat.
5. **The reveal:** the second pawns drop. The gold 3 × 3 frame slams down on the target with a dashed ring round it (thump, the board jolts).
   - Points pop as small badges on each pawn's own square, ringed in the pawn's colour and stacked when hits share a square, furthest first and the bull's-eye last.
   - Each badge then flies to its player's seat and fades, so the board clears and the seat's +gain is the readout.
   - The TV zooms its board into the frame for the drop and the points, then zooms back out (the A–P / 1–30 labels fade while zoomed).
   - Every pawn has a disc in its colour on the square it stands on, so it reads on the right row.
   - An exact hit gets confetti and "Trúng phóc!".
   - The seats count up to the new scores, and the Người Gợi Ý's gain shows on their seat.
6. The next player gives cues. After everyone's turns, the highest score wins (ties share the place).
- Scoring per pawn is by Chebyshev distance to the target: 0 → 3, 1 → 2, 2 → 1.

## Screens
- **Phone:**
  - The seats strip: pawn, name, score, ✓ and the 🖌 for the Người Gợi Ý.
  - The cue line (round n/N, giver, cue chips), then the overview board (it gives way on short phones), then the lens or the 4 cards or the mascot thinking, then the button row.
  - The giver's phone types the cue in the button row.
- **TV:** the full 30 × 16 board fills the left side with every pawn on it and the frame dropping on it. Seats and scores sit on the right, and the cue line plus clock sit on top.
- **End:**
  - The mascot cheers and the ranking rolls in (two columns at 6+ players).
  - Every round's colour and cues are listed with the best guess; the list folds to fit the screen and opens with "▾ n lượt nữa".
  - Highlights: Mắt thần (most exact hits), Gợi ý hay nhất (biggest cue-giver gain), Lạc trôi (furthest pawn).
  - The TV also shows a mini board with every round's target numbered.

## Bots
- The cue giver picks the card that has the best word nearby. The word comes from a Vietnamese table of about 111 things with a colour, for example máu, ớt, chanh, biển, trời, mây, hoa sim, bằng lăng, cẩm tú cầu, Doraemon, cà rốt, rau má.
  - Each word's home square is the nearest cell in OKLab.
  - The bot chooses among the 3 closest words.
- The second cue adds a modifier (non, nhạt, phai, chín, già, đậm, sẫm) to shift lightness, or uses another word.
- A guesser reads the longest table phrase in the cue plus any modifiers and aims there, with gaussian noise and a per-name skill.

## Sim (`node test/bangmau-sim.js`)
- 400 bot games at 3–10 players all end: 3320 rounds.
- 84% of pawns score, and 11.2% are exact.
- Points per round by seat are about 3.4 for every seat, and everyone gives cues equally often.
- Also checked: card secrecy, hidden pawns, the beat, cue rules, both clocks, leaving mid-round and host end.

## The colours
- The grid is drawn in code. Hue anchors run from red through orange, yellow, lime, green, teal, cyan, blue, violet and magenta, interpolated per column. Lightness goes from 0.95 down to 0.31 in OKLCH.
- Chroma is pushed to the edge of the sRGB gamut with a binary search, so every square is as vivid as the screen allows and neighbours differ evenly.

## Open
- Hear every sound on a real phone. The game only uses existing LIB sounds: turn, yourturn, gong, blip, tick, chip, snap, thump, coin, chipsWin, crackers, win, nope, flip.
- The cue check can't catch made-up spellings or English colour words outside the list. That is left to the table.

## Persona pass 1 (Nam Ngu, 5 Dec 2026), fixed in one batch
- Placing: a board tap picks; the ghost is a ring plus a corner doll; no coordinate label in the cell; the swatch on Đặt; a hint row instead of a disabled button; the lens frame is white like its box.
- Reveal: small colour-tagged badges that stack and then fly to the seats; pawns outside the lens are never drawn; a foot disc on the real square; the TV zooms into the frame; the lens box hides when the target frame sits under it.
- Copy: "đang nghĩ" said once (the mascot panel); "Hết giờ!" when the guess clock ran out; no stray gaps; pawns as everyone's face in the game (cue line, end list).
- Seats and space: the ✓ stays inside its seat at 10 players; the cards fill the slot; the TV seats grow at 3–5 players.
- End: the round list is measured after drawing (whole rows only, the fold toggle sits outside the list); a dark plate under Về phòng / Ván nữa; a free spot (`fab-spot end-ok`) in the header for the react button; the rounds board on the phone when there is room (3–5 players); bigger swatches; the TV board rings each round's square with a number tag beside it.

## Persona pass 2 (final, 5 Dec 2026)
- **The answer is the hero:**
  - Once the frame drops, the true colour pops onto the target square above the dolls, and the dolls on it step aside.
  - An answer swatch slams into the cue line ("rau má › rừng phai = ■").
  - The TV shows a big "Màu thật" swatch plate instead of "Đáp án: ô I15".
- **Reactions:** exact hits hop, and second pawns that scored nothing wobble.
- **Guess 2:** the others' first pawns shrink to a small faded doll in the lens, and nothing stands on your picked square.
- **650 tall:**
  - The lens squares become rectangles (`--lcw` × `--lc`), so the width is used.
  - Tighter chrome gives the overview its width back.
  - 4–5 players rank in two columns.
  - The rounds board is height-capped before it is dropped.
  - The highlight grid fits the number of highlights.
- **Lens:** it centres on your pawn after you place, also after a reload.
- **Cue clock:** the badge sits over the cue input, not on Gửi.
- **Copy trimmed:** no "X gợi ý được +n" in the wait row, no "Bạn về thứ…", and "Gõ một từ gợi ý".
- **TV:**
  - Bigger dolls, and a 1.7× zoom onto the first pawns at cue 2.
  - Each badge carries a tiny pawn head.
  - The end screen at 10 players shows a "Lượt 1–n: …" summary row for the rounds that don't fit.
- **Seat names:** 10 px at 9–10 players.
