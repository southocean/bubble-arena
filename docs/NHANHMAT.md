# Nhanh Mắt (`nhanhmat`)

The spot-the-match race for 2–8 players (genre: Dobble / Spot It!). Round cards with 6 pictures each, and any two cards share exactly one picture. Everyone races at once: see the picture your card shares with the centre card and tap it. Built 5 Dec 2026.

Files: `games/nhanhmat/{engine.js, ui.js, nhanhmat.css}`, `test/nhanhmat-sim.js`, `test/scenes/nhanhmat.js`, `test/rows/nhanhmat.mjs` (shots `nm01…nm58`, recording scene `nmrec`), art in `art/nhanhmat/` (Lật Hình faces referenced by path from `art/lathinh/`).

## The deck
- **A projective plane of order 5:** 31 symbols, 31 cards, 6 symbols a card (q + 1 = 6, q² + q + 1 = 31).
  - The symbols are the 25 points (x, y) of Z5², 5 slope points and 1 vertical point.
  - The cards are the lines: y = mx + b (25 lines), x = c (5) and the line at infinity (1).
  - Two lines always meet in exactly one point, so two cards always share exactly one symbol.
  - Every symbol is on exactly 6 cards.
  - The sim checks all 465 pairs.
- **Why order 5:**
  - Dobble itself is order 7 (57 symbols, 55 cards printed), with 8 symbols a card.
  - Dobble Kids uses 6 symbols a card (the order-5 size; it prints 30 of the 31 cards).
  - Six stickers on a phone card stay big enough to tell apart, at 390 px wide, with room for the size variety.
  - We have art for 31.
- **The 31 symbols:**
  - The 11 Nhanh Mắt stickers: bóng, cỏ bốn lá, dưa hấu, gà, mặt trăng, mặt trời, mèo, ngựa gỗ, ô, ớt, vịt.
  - 20 Lật Hình faces: áo dài, bánh chưng, bánh mì, cá chép, chuối, đèn lồng, dừa, hoa sen, kem, mai vàng, măng cụt, nón lá, ông sao, phở, quạt giấy, rồng, trâu, trống đồng, xe máy, xích lô.
  - Left out, as the brief and WISHLIST asked: thuyền thúng, chùa Một Cột, nón quai thao and cà phê (they read badly at small size or look like another symbol), and the Nhanh Mắt `sym-dua` (it is the same as Lật Hình's dừa).
  - Names are in Vietnamese in `NAMES`. They show on the end screen and as alt text.
- **Card layout (the Dobble look):**
  - Each card uses one of 4 packings of 6 circles of mixed sizes in the card circle. They came from a packing search.
  - The packing is rotated and mirrored by a hash of the card, so the same card always looks the same on every screen.
  - Each symbol gets its own rotation.
  - Size and rotation are the whole difficulty of Dobble: "the duck is small and upside down here".

## Rules as built
- **Players:** 2–8. The lobby option **Kiểu chơi** has two values: *Gom bài* (the default) and *Xả bài*.
- **3 · 2 · 1:** the cards sit face down while a 3 s count runs on the centre card. Then everyone's card and the centre card flip at once.
- **The race:** tap the symbol your card shares with the centre card, on either card (both count).
  - The server decides by arrival order: the first right tap wins.
  - A later right tap, or a tap on a card that has already moved on, is dropped quietly (no error toast).
- **Wrong tap:** a symbol that is not the match freezes you for **1 s**.
  - You see a "Khựng!" pill in the free bottom-left corner of your card with a draining bar, a shake and a buzz. The card greys out, but the symbol you tapped keeps its red ring.
  - The message line stays "Tìm hình giống!" (the pill already says it).
  - Your taps are dropped until the freeze ends.
  - Everyone else sees a red ✗ on your face.
- **Gom bài (Tower, default):**
  - Each player gets one card. The other 31 − n cards are a face-up pile in the centre.
  - Win the race and the centre card becomes your new card. Your count goes up and the next centre card flips.
  - When the pile runs out, most cards wins. Ties share first place.
- **Xả bài (Well):**
  - One card goes to the centre. Everyone gets floor(30 / n) cards, the same count. The odd cards stay out of play.
  - Win the race and your top card goes onto the centre (it becomes the new centre), and your next card shows.
  - First to empty their pile wins. The others are ranked by fewest cards left.
- **Engine beats (§5b):**
  - After a win there is a 0.8 s beat (`WIN_MS`). The match glows on both cards and the card flies (Gom: to the winner; Xả: from the winner onto the centre). Nobody can tap.
  - In Gom the view sends `next` (the next centre card) during the beat. The next card flips face up under the leaving one, starting 420 ms before the beat ends, so it is readable the moment the race resumes.
  - The game's last card gets a 1.9 s beat (`LAST_MS`) before the end screen.
  - While a beat runs, `needed()` is empty and `due()` is the beat's end.
- **Leaving:** a player who leaves takes their cards out of the game. With one player left, the game ends.
- **Host:** the host can end the game early.

## Bots
- Each card, every bot plans one reaction: 1.5 s + 2.5 s × random^1.2, so between 1.5 and 4 s and weighted toward the fast end.
- About 12 % of the time the planned tap is a wrong symbol, so the bot freezes like a human. After the freeze it plans again.
- Bot seats, and players a bot stands in for, are played by `tick()` at exactly the planned moment, which `due()` reports. The Worker's 1.5 s bot polling would otherwise round every reaction up to the next poll and make bots slow and alike.
- `botMove()` returns the same planned tap for any other driver (the sims, the harness).
- A good human, at about 1–1.5 s a card, beats the bots, and a slow one does not.

## Research and decisions
- **The real game:**
  - Dobble / Spot It! (Asmodee, 2009) comes from Jacques Cottereau's 1976 "Insect Hunt" built on the Fano-plane idea.
  - The rulebook has five mini-games that can be played in a row:
    - **The Tower:** the pile in the centre; win the top card; most cards wins.
    - **The Well:** all cards dealt; play your card onto the centre; first to empty wins.
    - **Hot Potato:** rounds where you give your card away; the last one holding cards loses.
    - **Catch Them All:** cards are laid out, and you grab every card that matches.
    - **The Poisoned Gift:** give the centre card to another player; fewest cards wins.
  - Board Game Arena (BGA) plays these as modes. Dobble apps and the online versions keep one round at a time: the centre card plus your card, and you tap the match.
- **Two modes, not five:**
  - The Tower and the Well are the two everyone knows. Both are "spot the match between my card and the centre", so the screen is the same and only the scoring differs.
  - Hot Potato and Poisoned Gift add a target choice (whom to give to). That is a second tap and a second screen, which slows the race on a phone.
  - Catch Them All needs a layout of 9 or more cards, too small on a phone.
  - Essentialism: one screen, one gesture, two scorings.
- **Tap a symbol on either card:**
  - In the board game you shout the name and slap.
  - On a phone, tapping the picture is the slap.
  - Accepting it on either card halves the hunt for the finger: you can tap where your eye found it.
- **Arrival order on the server:**
  - The Worker processes moves one at a time, so the first right tap wins. There is no client time stamp to cheat with.
  - Stale taps (a card already gone) are dropped silently. A loser is told by the win moment, not by an error.
- **1 s freeze:** in the real game a wrong shout costs you nothing but face. Apps add a penalty so that tapping everything at random does not pay. One second is long enough to sting and short enough not to sour the round. It is not a lost card: losing cards would make a slow player fall further behind.
- **The centre card stays on the phone even with a TV:**
  - Your eyes go back and forth between the two cards hundreds of times.
  - Looking up at the TV and down at the phone each time is too slow and unfair to whoever sits far from the TV.
  - So the phone always shows both cards. The TV is the room's view: the centre card huge, everyone's own card small, the counts, the moment.
- **No button row during play:** the whole phone is the two cards and the people. You touch the pictures (§D4a). The Luật button sits in the top strip and the react button in the fab spot.
- **The others around the centre card:** their faces and counts sit down both sides of the centre card, like seats round a table. The card flies to the winner's seat, so everyone sees who took it without reading.
- **Gom's face-up pile:** the centre card sits on a pile whose thickness shows the cards left. The top strip also says "còn N lá".
- **Clock:** none. The race is the clock, and nobody can stall it.

## Juice (the ladder, §0b)
- **Your own win (Gom):** your old card stays and glows on the match while the centre card swells and drops toward you. The won card lands in its place as the old one sinks away, so the table is never empty.
- **Your tap:**
  - The symbol pops under your finger at once (local, before the server answers).
  - On a win: Lật Hình's painted pair burst plays on the symbol on both cards, with "+1" and your time ("0,9s"), the `snap` + `coin` + `chipsWin` sounds (`crackers` on the last card) and a short buzz.
  - A fast win (under 1.5 s) says "Thần nhãn!".
- **Someone else wins:** your phone glows the symbol *your* card shares with the won card, on both cards (so you learn where your match was). The card flies to the winner's seat and stays opaque until it lands there, with a `flip`. Their seat flashes gold and the "+1" pops on it. The TV glows the winning symbol on the centre card and on the winner's mini card.
- **After your own win (Xả):** no glow on your next card (it is a new card, nothing on it was the match).
- **Xả:** the winner's card flies from their seat (or rises from your own card below the table, `nmLandMe`) and lands on the centre with a small overshoot. The old centre stays glowing underneath.
- **Last card:** a gold "Lá cuối!" stamp with turning rays slams over the table (`CT.slam` level 3, a shake, `ding`), then a `gong` and confetti. In Gom the card flies slower and stays on the winner's seat.
- **Your win:** `ding` + `coin` + `chipsWin`; the "+1" pops lifted above the glowing symbol. The message says "Bạn nhanh nhất!" (the time is only in the pop).
- **Xả seats:** the count has a small pile icon (cards left), so it does not read like a Gom score.
- **End screen (staged, §7):**
  1. The winner's face with rays, a stamped title and the crown dropping on as their row lands. A tie shows every winner's face (up to 3), overlapping.
  2. The ranking rolls in last place first.
  3. The race strip "Từng lá về tay ai" (Xả: "Ai xả từng lá") shows a face for every card, in order (it tells the story of the game: the comeback, the streak).
  4. The highlights: Mắt nhanh nhất (fastest win and on which picture), Thắng liền (longest streak), Khựng nhiều nhất (most wrong taps).
  5. Về phòng chờ pinned at the bottom. The react button parks in the head's `.fab-spot.end-ok`, beside the title.
  - On the TV the two panels fill the screen; the ranking rows share the height (big at 2–4 players, smaller at 5–8 so all fit).

## QA notes
- Shots at 390×760 and 390×650.
- `window.__nmGo()` in the harness starts a held beat. A changed CSS animation delay does not restart an animation, so the animated cards are dropped and drawn afresh.
- `window.__nmAt(ms)` freezes every animation at that point in the beat, so mid-flight shots do not depend on how busy the machine is.
- `window.__nmFz()` holds only the freeze marks still (the frozen rows).
- `nm25` checks that three re-renders mid-flight do not restart the flight.
- The phone end fills the screen (`.pk-ph.nm > .nm-end` beats the shell's `flex: none`). `fitEnd()` then hides the highlights from the last up, by layout offsets, until Về phòng chờ fits (`li.cut`). Under 720 px the head and rows are tighter.
- Table sizes: the centre card is `--ct` (up to 4 players `clamp(160px, 30dvh, 240px)`, else `clamp(150px, 25dvh, 190px)`). The table reserves 14 px under it for the pile, and the middle column is 8 px wider than the card for the pile's sideways offset.
- The TV seat card uses the class `nm-mini` (the shell's `.mini` is a dimmed close button: opacity .35). It is face down during 3·2·1; when the seat wins a Gom card its old card stays and the won card pops in on it as the flight lands (`nmArrive`).
- Trâu never takes one of the two smallest slots on a card (`geo()`).
- 2 players: the one seat sits left and the centre card takes the rest (`--ct` up to 33dvh); no empty right column.
- `fitEnd()` cuts Thắng liền first, then Mắt nhanh nhất; Khựng nhiều nhất stays longest. With room to spare the ranking and highlight rows grow (up to 22 px each).
- Harness: `__nmCount()` redraws the 3·2·1 from its start (then `__nmAt` holds a digit); `__nmKeep()` keeps the burst and +1 pop on the page for nm05.
- The TV seats up to 6 players show their own card big on top (27vh at 2–4, 18.5vh at 5–6, 16vh at 7–8). The TV header sits on a dark band over the painted table.
- `nm05` and `nm17` report a small panel overflow mid-animation (+9/+6 at 760, +22/+19 at 650). It comes from the centre card on its way into your hand (it is hidden by then). Nothing shows in the shot.
- The phone layout overrides the shell's phone padding with `.phone:has(> .pk-ph.nm.play)` in our own CSS, and lifts the TV head above the full-screen table with `.tv-wrap:has(> .nm-tv) > .tv-head`. Both rules live in `nhanhmat.css`.
