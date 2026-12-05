# Lật Hình (`lathinh`)

Memory / Concentration for 1–10 players: a big board of face-down cards, two flips a turn, a pair is yours. Nam's pick ("nothing special, just a big board and you find the matching pairs"). Built 5 Dec 2026.

Files: `games/lathinh/{engine.js, ui.js, lathinh.css}`, `test/lathinh-sim.js`, `test/scenes/lathinh.js`, `test/rows/lathinh.mjs` (shots `lh01…lh58`, recording scene `lhrec`), art in `art/lathinh/`.

## Rules as built
- **Board:** 16 / 24 / 36 / 48 cards (8–24 pairs) from 24 painted faces, each face exactly twice. Lobby option **Số lá**: Tự động (default) picks by table size: 1–2 players 24, 3–4 players 36, 5+ players 48. The grid is 4×4, 4×6, 6×6, 6×8, the same columns × rows on every phone and the big screen.
- **Turn:** a random seat starts; turns go round in seat order. Tap two face-down cards. Every flip is public on every screen.
- **Pair:** it is yours (taken off the board, an empty inlay stays) and you go again. Pairs in a row build a **chuỗi** (streak) that is pure juice, no points.
- **Miss:** both cards stay up for 1.7 s so the whole table can memorise, then turn back; the next seat plays.
- **Clock (Giờ lật 10s / 15s / 20s, default 15s):** per flip. At zero the table flips a random card for you (it wears a red **Hết giờ** pill until the turn ends; the view's `autoUp` lists them); the second follows after 3 s. Shown as the badge on the turn banner, never a bar on the phone.
- **End:** when the last pair is taken (its pair beat plays first). Most pairs wins; a tie is shared (everyone on the top count is place 1). The host can end early.
- **Leaving:** the leaver keeps their pairs on the results and drops out of the turn order; a card they had up turns back.
- **Solo:** works (a miss passes the turn back to you), but the shell's Start button needs 2 seats, so solo means you plus bots for now.
- **Engine beats (§5b):** `deal` (1.6 s), `pair` (1.5 s), `miss` (1.7 s). While a beat runs `needed()` is empty, moves are refused and `due()` is the beat's end.

## Bots
A bot remembers what it saw imperfectly: for each face-down card it has seen, the chance it recalls the face is `sharp × e^(−age/span)`, where `age` is how many flips ago it saw it, and `sharp` (0.85–0.97) and `span` (10–25 flips) differ per bot name. The roll happens per decision, so a bot can blank on a card it knew a moment ago. A remembered pair is taken; otherwise it tries cards nobody has seen. The sim measures it: a pair seen 1 and 6 flips ago is taken about half the time. Bots are beatable.

## Research and decisions
- **The real game:** Concentration / Memory (Ravensburger's *Memory*, 1959; the playground card game). The rules everywhere: flip two, a match is kept and you go again, a miss turns back and passes the turn, most pairs wins. Kept exactly.
- **What the apps add** (App Store listings of Memory Match – Concentration, Memory Matches 2, Flip & Match, Match Blitz):
  - *a preview of the whole board at the start* (Memory Match). It exists for solo time-attack. In a party game it rewards whoever stares hardest in 3 s and spoils the slow build of "who remembers". **Not taken.**
  - *combo / streak multipliers* (Flip & Match, Match Blitz). These exist to make solo score-chasing feel good. Points multipliers would add a rule and break "most pairs wins" as one plain number. **Taken as juice only:** ×2/×3/×4 over the pair, rising sounds, a 🔥 count on the player, "Chuỗi dài nhất" on the end screen.
  - *pass-and-play turn keeping* (Memory Matches 2: "when you match a pair, you keep your turn"). The real rule; kept.
- **Same board everywhere:** the TV draws the very same grid as the phones (not a rotated landscape grid), so "top row, third card" means one card for the whole room (NAM-NGU §4c). The TV puts the players down both sides, which fills the 16:9.
- **The top strip:** the react spot on the left, the turn banner, **Luật** on the right (D8).
- **The board area hugs the board:** the painted frame is measured from its inner edge (rails ~3 % in, corner clouds ~7.5 % down), so the felt keeps 12 px from the rails and clears the clouds; spare height on a tall phone goes to a taller banner and strip.
- **9–10 players on the phone:** the strip becomes two rows of five, each face with its count beside it (no names).
- **End rows on the phone:** a pile shows at most 7 faces (5 on a winner's row, clear of the stamp), then "+N".
- **No buttons during play:** you touch the cards (§D4a "touch the thing"). The bottom row is the players strip (pairs on each face, the turn ringed in gold), a status row, not a button; your turn also lights the gold screen frame.
- **Red on red:** the table and the card backs are both lacquer red, so the grid sits on a dark felt inlay with a thin gold rim (WISHLIST note 2).
- **Card faces:** ivory CSS square with a thin gold rim, the sticker at 86 %. Names in Vietnamese as alt text (Phở, Bánh mì, Nón lá, Áo dài, Xích lô, Đèn lồng, Con trâu, Hoa sen, Cà phê phin, Bánh chưng, Chùa Một Cột, Xe máy, Trái dừa, Con rồng, Mai vàng, Kem, Cá chép, Nải chuối, Thuyền thúng, Trống đồng, Quạt giấy, Nón quai thao, Măng cụt, Đèn ông sao).
- **Last pairs:** with 2 pairs left the inlay pulses, the banner says "Còn 2 cặp cuối" / "Cặp cuối!", and each flip gets a soft heartbeat (`thump`).

## Juice (the ladder, §0b)
- A tap: the card lifts under the finger at once (`.press`), and only turns when the view brings its face, so a slow network never shows a blank ivory card.
- Each face answers its pair once it has popped: one sound from the kit and a move of its own (xe máy `honk` + zoom, trống đồng / chùa `gong` + boom, cá chép / thuyền thúng `splash`, rồng `roar`, trâu `growl`, đèn lồng / ông sao sway, nón lá / quai thao spin, dừa `knock`, chuối / kem `boing`, măng cụt `pow`…). The pair that ends the game glows gold and slams the table (level 2) with a `thump`.
- The pair leaves the board as its copies fly (never two of it on screen); the last pair's banner names the moment ("Bạn lật cặp cuối! · Cặp cuối! · Đèn lồng") instead of "lật tiếp".
- The count goes up once, when the pair lands on its owner: during the pair beat the owner shows the count (and, on the big screen, the won faces) from before it.
- Every flip: the card turns in place (CSS transition on the class, so re-renders never replay it), `flip`.
- Pair: green-gold glow and pop, `fx-pair` burst on both cards, the pair flies to its owner's face (strip or TV panel) and the count pops. Streak 1 `coin`, 2 `chipsWin` + ×2, 3 `wild` + ×3 + a board slam, 4+ `wild` + `crackers` + ×4.
- Miss: red rim and a wobble, a soft `miss`, `flip` as they turn back.
- Your turn: `yourturn` and a buzz. Phones stay quiet for other people's moves when a TV is in the room.
- End: the winner's row arrives plain (gold, 🥇 and the gold count land with the stamp); rows roll in last place first (`chips` each), counts tick up from 0, then the winner's hero on slow rays, the title swaps from "Đếm cặp…" to "X thắng!", the THẮNG stamp slams (`thump`), `win` + confetti. The story in two lines: Chuỗi dài nhất, Lật hên nhất (pairs found with both cards never seen before). Về phòng (30 s) + Ván nữa pinned at the bottom.

## Sim (`node test/lathinh-sim.js`)
Sizes, the deal beat, legal flips, hidden faces, pair keeps the turn, miss passes after the beat, the clock auto-flip, the final pair beat, shared ties, host end, leaving, solo, bot memory rate, and 600 bot games (1–6 players, every size) that all end with every pair owned. Seat fairness is printed (win share by position from the starter); it is near even at 2 and 4 players and noisy at 3, 5, 6 because each seat keeps the same bot (memory strength is per name).

## Known gaps
- No sounds of its own in the kit (it uses `flip`, `coin`, `chipsWin`, `wild`, `crackers`, `miss`, `thump`, `chips`, `win`, `turn`, `yourturn`, `shuffle`, `deal`, `tick`).
- Solo needs the shell's Start button to allow 1 seat.
