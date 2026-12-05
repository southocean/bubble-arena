# Cờ Cá Ngựa (`cangua`)

The Vietnamese Ludo every family has in a drawer: four horses per player in a stable, a cross-shaped board, and the joy of
kicking a friend's horse back home. Phones + an optional big screen, 2–4 players, bots fill in for leavers.

## Research (Vietnamese house rules)
Sources read: hoanghamobile / fptshop / mykingdom rule guides, voz threads. Cờ Cá Ngựa differs from Ludo in a few ways that
everyone agrees on, and many that every family argues about:
- Agreed: **ra quân** (leave the stable) needs a 6, or with two dice a 1 or 6 is common; **đá** = land exactly on an
  opponent and it goes back to its stable; **no jumping** over horses (cản đường), the blocking horse holds the road;
  the horse must stop **exactly at the gate** (cửa chuồng) before going up; the **home column 1–6** where step n needs a
  roll of n; the extra roll on a 6 / doubles.
- Argued (we picked one): one die or two; whether a horse may jump; whether climbing inside the column is n→n or stepwise;
  whether you need all four on 3–6 or exactly 1–4 / 6-5-4-3; whether kicking needs an exact roll (yes, everyone).

## Rules (ours)
- 2–4 players. Colours red / green / yellow / blue; 2 players sit opposite (red v yellow). With 3 players a random offset
  decides who sits next to the empty corner (seat fairness).
- **Two dice, used one by one.** Each die is a separate move (6+3 = move one horse 6 and any horse 3, or the same one twice).
  With one die the 4-player game ran ~800 turns in the sim; two dice halve it and give a real choice every turn.
- **Ra quân on a 1 or 6** (option: only 6). The horse appears on the start cell (★). An opponent on your start cell is
  kicked; your own horse there blocks.
- **Race counter-clockwise** round the 52-cell track. **No jumping** over any horse, own or opponent. Landing exactly on an
  opponent **kicks it home** (đá). Your own horse on the landing cell blocks.
- **Exact gate**: you must stop on your gate cell (the cell in front of your column). From the gate, **die n → step n**.
  Inside the column a horse only goes up, with die n to step n, to a free step, never passing your own horse.
- **Win**: all your horses on the top steps (4 horses: steps 3–6; 3 horses: 4–6; 2 horses: 5–6). The rules sheet names the table's own count and steps.
- **Doubles roll again** (three rolls at most). A die with no legal move is lost; no move at all = the turn passes.
- **Số ngựa: Tự động** (the default): 2 players get 4 horses, 3 or 4 players get 3 (win on steps 4–6). The lobby can force 4 / 3 / 2 (ván nhanh).
- **Other options** (lobby): Ra quân 1 hoặc 6 / chỉ 6, Mỗi lượt Tắt / 10 / 20 / 30 s.

## Turn flow and the phone
- Tap the dice cup (it wobbles to be tapped; Gieo also wears the clock) → the cup shakes, two dice tumble out.
- The legal horses for the active die glow; the dice are pickable when they differ. **The clock's choice is preselected**:
  its ghost and path dots show on the board, and the single button names the move (💥 Đá! / 🐴 Ra quân / 🏠 Lên bậc n /
  🐴 Tới cửa chuồng / 🐴 Đi n) and wears the ring. Tap another horse (or the ghost) to change; tap the selected horse
  again or the button to go. Two-step pick, so a mis-tap never moves a horse.
- **One legal move plays itself** after 650 ms (the button shows it, a tap goes at once). No move → "Không đi được" and pass.
- **Clock**: run out on the roll → it rolls and plays; on the move → it plays the bot's best move.
- The board turns on each phone so **your stable sits bottom-left**. The TV shows the board big with a side panel
  (players strip with kicks, dice box, the line, the clock bar).
- Juice: dice rattle + thumps, hop + ticks along the path, **ĐÁ!** stamp, dust puff, the kicked horse spins back to its
  stable, crash/pow sounds, a shake (and a red edge + buzz on the victim's phone), ĐÔI! for doubles, crackers + confetti
  for the win. The end: winner's horse on rays, ranking (horses home, kicks), highlights (Vua đá, Cú đá đau nhất,
  Bị đá nhiều nhất, Tay đổ đôi).

## Bots
Score each legal move: kick +120 (+ the victim's progress), leave the stable +55, home column +60, reach the gate +70,
minus danger (opponents 1–6 cells behind the landing cell), plus a little jitter. They beat a random mover ~67 %.

## Sim (`node test/cangua-sim.js`)
- Rules covered: leaving, no jump, kicks (also on leaving), exact gate, column, win (4 and 2 horses), two dice, doubles cap,
  lost die, picks/refusals, clocks, bots, leavers.
- 600 bot games all end (0 by the turn cap), ~44 kicks/game.
- Turns/game with Tự động: 2p ~90, 3p ~125, 4p ~230 (with 4 horses each a 4p game was ~390).
- Length model (scratchpad cnlen/len.js: a roll ≈ 2.45 s, a pick ≈ 2.5 s, plus hops): 2p (4 horses) ~11 min, 3p (3) ~14 min,
  4p (3) ~24 min plus hops; 4 horses at 4p was ~43 min, which is why Tự động exists. Ván nhanh (2 horses) 4p ~11 min.
- Seat fairness 2p 97/103, 3p 58/65/77, 4p 56/50/50/44.

## Round 3 (Nam Ngu pass 2, final, 5 Dec 2026)
- End: a full table (4 players) gets one extra row (Cú gieo cuối with the dice + Ván đấu: turns · minutes) on tall phones;
  the TV puts it in the left column under the ranking. The title stays on one line (a long name shortens, "về đích!"
  never wraps). "chưa có ngựa nào lên chuồng".
- Board: auto moves show their ghost and path too; a yard draws one circle per horse (3 at a 3-horse table); no path dot
  on a start star; ĐÁ! stamps on the kicked cell itself; 8 px between the board and the table's bottom edge.
- My move: the dice line says what is left to play ("Đi 6 và 3", "Còn 3").
- TV: taller strip rows at 2–3 players. Rules: padding off the scrollbar.
- Harness: cn3p / cn3pick (3 players, Tự động); scenes back-date the clock so "Ván đấu" reads real minutes; cn10 shows the
  short auto ring, cn15 catches the run, cn20 is the end arriving live (cnendlive).

## Round 2 (Nam Ngu pass 1, 5 Dec 2026)
- Length: Số ngựa **Tự động** (default) = 4 horses for 2 players, 3 for 3–4.
- Picking: the clock's choice is preselected but the first tap on any horse only picks it; the move goes on the button,
  the ghost, or a second tap on a horse you picked yourself.
- Horses are one cell big and stand on their cell (base on the centre, a coloured base disc always marks the cell); the
  steps round them stay readable. The board is its own stacking context, so horses never draw over the rules.
- Nothing twice: the dice-bar line only says what the button slot does not (Tới lượt bạn, Đổ đôi, a kick report); no
  "Chạm nút…" line; the kick ghost has no Đá! tag (the button says it); the Gieo button has no second cup. On the TV the
  line never repeats the panel title.
- After doubles the last pair stays on the table, dimmed, until the new roll.
- End: no "Bạn thắng!" under "Bạn về đích!"; the story always has highlights (Cú gieo cuối with the dice, Bám đuổi,
  Ván đấu: turns and minutes) after the kick ones; the phone shows the final board in the room left; a parking spot for
  the react button (fab-spot end-ok) in the head's corner.
- Strip and end pips: home is a white-gold star (yellow's home no longer looks like yellow running).
- TV: the clock row has a fixed height (the dice box no longer jumps). Sounds: the new shared `neigh` on kicks and the win.
- Harness: kick rows fire the move themselves (window.__cnGo) and wait from it; cn07 picks a non-preselected horse;
  new scenes cn3h / cn3hend (4 players, 3 horses), rows cn27–cn29 and cn59.

## Round 1 (built 5 Dec 2026)
- Engine, UI, CSS, scenes (cn*), rows cn01–cn26 (phone) and cn50–cn58 (TV).
- Open:
  - (fixed in round 2) the 4-horse 4-player game was long; Tự động now gives 3 horses at 3–4 players.
  - The recording scene (cnrec) uses 2 horses so a whole game fits the clip.
