# Bảy Lá

Push-your-luck card race for 2–12 players, in the genre of Flip 7 (The Op, 2024), with our own names, rules text and art. Vietnamese UI only.

Files: `games/bayla/engine.js` (rules, `window.BayLa`), `games/bayla/ui.js` (`window.BayLaUI`), `games/bayla/bayla.css` (`.bl-…`), `test/bayla-sim.js`, `test/scenes/bayla.js`, `test/rows/bayla.mjs` (shots `bl01…`), art in `art/bayla/`.

## Research: the reference game

Flip 7's real rules (rulebook, BGA panel, GeekyHobbies and Asmodee how-to-play):
- **94 cards.** Number cards 0–12 where number N appears N times, plus a single 0 (79 cards). Six modifiers: +2, +4, +6, +8, +10 and ×2. Nine actions: three each of Freeze, Flip Three, Second Chance.
- **The deal:** the dealer gives everyone one card face up; an action dealt is resolved on the spot, then the deal goes on.
- **Turns** go round the table: each active player either takes one card (hit) or stays (banks). With no cards you must hit. You can hit as many times as you like, one card per turn.
- **Bust:** a number you already have. 0 points this round.
- **Flip 7:** seven different numbers end the round for everyone at once, +15.
- **Score:** numbers, ×2 doubles the numbers only, then the + modifiers, then +15.
- **Freeze:** the target banks now. **Flip Three:** the target takes three cards one at a time; a bust or Flip 7 stops it; Freeze / Flip Three drawn meanwhile wait until the three are done (and are lost if they bust). **Second Chance:** kept; it cancels one duplicate (both are discarded); one per player; a second must go to an active player without one, else it is discarded. Whoever draws an action picks its target, themselves included.
- **End:** after a round in which someone reaches 200, the highest total wins. Cards from finished rounds are set aside and only reshuffled when the deck runs out.

Why it works: the distribution is the whole game. Big numbers score more but come in many copies, so a row of 11, 12, 10 is rich and fragile; the lone 0 and 1 are safe. Everyone flips in the open, one card per turn, so the whole table watches every flip, and the actions are how you hurt the leader (Flip Three on a fat row) or protect yourself (Freeze yourself when it gets hot).

How it is presented (the box, the BGA adaptation, play videos): every player's cards lie in a row in front of them, numbers big; the running round score is what people say out loud; the deck is in the middle. On a phone in portrait we keep that: your row big at the bottom, everyone else as one compact line each (their numbers as chips, their round score, their total), the deck in the middle where every card comes from.

## Rules as built
Same mechanics as above, our words:

- **Rút** (flip) or **Dừng** (bank) on your turn. **Cháy** (bust) = a number you already hold: 0 this round. **Bảy Lá** = seven different numbers: the round ends at once, +15.
- **Xu +2…+10** (coin-bonus) and **Nhân Đôi ×2** (medal-x2). Score = numbers ×2 (if held) + Xu (+15 for Bảy Lá).
- **Đóng Băng** (freeze): the target banks now. **Lật Ba** (flip three): the target flips three, one by one; actions flipped meanwhile wait; a bust or Bảy Lá stops it. **Phao Cứu** (second chance): kept; eats one duplicate (both go); one each; a second must be given to someone in without one, or it is discarded.
- **Targets** are picked by the player who flipped the action, in two steps (tap a row, then the button that names the card and the person, NAM-NGU §5a). If only one player is still in, it is theirs without asking.
- **Goal:** first to the goal (lobby: 100 / 150 / **200**) after a round; highest total wins. **Tie at the top** past the goal: one more round (house rule; the rulebook is silent).
- **Dealer** moves one seat each round; the deal starts from the seat after the dealer; the first turn is the first seat dealt.
- **Clocks:** turn clock (lobby "Mỗi lượt": Tắt / 10s / **15s** / 20s). At zero you Dừng (you Rút if you have no cards yet). Choosing a target uses the same clock (15 s if the clock is off); at zero the bot's pick is used. The round result waits for **Vòng sau** from everyone, or 12 s; each tap puts a green ✓ on that player's row, and when the last one taps the full set of ✓ stays up for 900 ms (engine beat `DONE_MS`, NAM-NGU §5b) before the next deal.
- **Leaving:** the seat banks what it has and sits out; with one player left, the game ends.

### The extra packs (23 Dec 2026, Nam: "a steal, a destroy, minus cards … then an extension we can select")
Two lobby switches. A pick only ever hits players still in: banking makes you safe.

| Pack | Cards | What it does |
|---|---|---|
| **Lá phá bàn** (`war`, on) | Trộm ×2 | Take a card from someone's row, never a number you hold. A stolen seventh number is Bảy Lá |
| | Đập ×2 | Destroy a card of someone else, or a Xu Âm / Chia Đôi on your own row |
| | Xu Âm −2 −4 −6 −8 −10, Chia Đôi ½ | Goes to someone else |
| **Bộ Loạn** (`chaos`, off) | Đổi Hàng ×2 | Swap your whole row with someone, or keep yours |
| | Động Đất ×2 | Everyone in loses their highest number |
| | Thu Thuế ×2 | Everyone else in pays you 3 of this round's points |
| | Chung Thuyền ×2 | Tied to someone for the round: one busts, both bust (unless banked); one makes Bảy Lá, both +15 |

- A card with nobody to use it on is discarded: nothing you draw forces you to hurt yourself.
- 94 cards alone, 104 with `war`, 112 with both. Score: numbers, ×2, ½ (rounded down), ± coins and tax, never under 0, then +15.
- After the original's attack edition (*With a Vengeance*: swap, steal, discard, minus cards, ÷2). Left out: its single-card swap, its Zero / Unlucky 7 / Lucky 13. Changed: a steal can never bust you.
- Trộm and Đập take two steps: tap a row, then a card on the sheet. One row to take from: the sheet opens by itself.

### The bust hint: kept
Nam asked whether a hint like "còn 3 lá có thể cháy bạn" helps or kills the tension. Decision: **show it, as one chip by the deck for whoever's turn it is: 🔥 23%** (green under 12 %, amber, orange, red over 40 % with a slow pulse; 🛟 an toàn while you hold a Phao Cứu).
- At a real table every card is face up and the discard pile is a heap you can look at; good players count. On a phone the discards are gone, so the counting skill is lost anyway, and new players don't know the N-copies-of-N rule. The chip gives everyone what a sharp player would know.
- It does not kill tension: the card is still random, and the number climbing as the row grows (8 %… 21 %… 38 %) is the tension, said out loud. The TV shows it big, so the room reacts to "38 %!" before the flip.
- Essentialism: one chip, only during a turn, in one place (by the deck). A percentage, not "N of M cards", because that is the thing you decide on. The tooltip keeps the card count.

### Bots ("reasonable risk")
Expected-value with a steady personality per name: hit while `(1 − p) × gain × nerve > p × round points`, where p is the real bust chance, gain ≈ 6.5 (×2 with Nhân Đôi, +15 when one card from Bảy Lá), nerve 0.8–1.25 per name, ×1.25 when far behind, ×1.3 when someone is about to win; they always bank when banking wins the game. Targets: Đóng Băng on themselves when their row is worth it and hot, else on a threat with a small round; Lật Ba on whoever has most to lose; a spare Phao Cứu to whoever is furthest behind. In the sim about 28 % of rows bust and a banked row averages about 28 points (the real game's feel: 6–8 rounds to 200).

## Screens
- **Phone (390×650 worst case, no scrolling):** top strip (Vòng, 🎯 goal, the leader's total, Luật). The others as compact rows in turn order from the seat after you, under a tiny "vòng này · tổng" header: name, number chips (a duplicate rings red, a bust chip is cracked; on 2–5-player tables the chips grow), ×2 / +Xu summed / Phao Cứu ring (from 5 numbers on they shrink into one small gold line over the score so every number stays visible), the round score (gold with a pouch once banked, ice for frozen, 🌟 for Bảy Lá, CHÁY in red), the total. While you choose a target, the action's icon (❄/🌀/🛟) previews inside the picked row. With two at the table the other player gets a big row like yours (and the deck in the middle grows). The middle band: the deck with its count, the moment in words (it takes the room the cards leave; once your plain number has landed it goes quiet until the next turn), the 🔥 odds, the react button's spot. Your row: seven slots (the seventh shows +15), Xu / ×2 / Phao Cứu / the freeze card under it, your round score big, the total. Bottom bar: **Dừng** (red, pouch, wears the clock) and **Rút** (gold); otherwise the dashed wait slot, which says what the moment means for you (Chờ lượt bạn / Chờ vòng sau / Có thể là bạn… / 🌀 Bài tự lật) and never repeats the middle band. The deck trembles once the odds pass 25 % (harder past 40 %); at six different numbers the +15 slot glows and pulses (scene `blhot`: six high numbers, no Phao Cứu, odds over 40 %; shots bl05b, bl50b).
- **Every flip:** the card rises from the deck, turns over big in the middle of the table (phone: over the middle band; TV: by the deck), then flies to its slot or chip. Until it lands the row is drawn as it was (`pres()`), so a bust, a Bảy Lá or the new score never shows early (the wait slot too); the landing redraw is booked by whoever drew the screen (reload-safe). The row keeps its turn glow through its own flip. Each leg of the flight is eased on its own, so the hold in the middle really holds. Test hook: `window.__blHold = 0…1` pauses every flight at that point (shots bl07b, bl09b, bl51b).
- **Cháy:** the duplicate lands cracked (card-bust art with the number), smoke rises, the matching card rings red, the row greys; shake 1 (2 for a big row) for the table, 3 + red edge + long buzz for you. **Phao Cứu save:** a water ring, splash + saved. **Đóng Băng:** the card flies from the actor's row to the target, frost flash, the row frosts over. **Lật Ba:** the card flies, an orange swirl, shake 2 on the target. **Bảy Lá:** fx-seven splash "BẢY LÁ!", rocket, crackers, confetti. **Dừng:** the pouch pops on the row with +points and closes.
- **Phao Cứu save:** the duplicate lands struck through in blue with the buoy card on it, a water ring, the card it matched glows blue; then it sinks away. **Bảy Lá:** only the splash and a +15 floating up from the row's +15 slot (the score on a compact row).
- **Round end:** the rows stay; each total ticks up from the old value with a green +N (on 7+ tables the compact rows drop the +N: the round score beside it already says it); Vòng sau (ring) or the clock.
- **Big screen:** the felt (bg.webp, its painted rim kept, content inside it), every row big inside `.bl-tvin` (inset 13% 8% 9.5% 11.5%: clear of the rim and the four corner lotuses at 16:9). Up to 3 players the name above the cards; 4–6 the name, state word (Cháy / Đã dừng / Bảy Lá / Đang rút) and scores beside them; 7–12 two columns with a slim head. The rows split the box evenly (`grid-template-rows: repeat(rows, minmax(0,1fr))`, capped at a full-size row) and each row is a size container: the card height is `min(18vh, the row's height under its head, a seventh of the width beside its head and extras)` in container units, so nothing can run over the rim on any screen. The side column: round and goal, the deck, the moment, the odds and the clock (both slots reserved, so it never jumps) and, only at 7+ players, the top five totals. Totals, +N and the side list are sized for the sofa (about 2.5–2.9vh).
- **End (staged):** "Vòng N · vòng cuối", each row's last-round gain pops, then the totals climb, **last place first**: each bar is the score round by round (segments; gold = the last round; a red notch = a bust), the dashed line is the goal; the number ticks. Then the winner's stamp **Về đích** slams on their row, the pouch with rays and "X thắng!" with a story line, confetti; then the highlights (Vòng đậm nhất, Bảy Lá, Vua cháy, Được phao cứu, Tay đóng băng; up to 4 on a small table, fewer on a crowded or short phone). Each row's +N sits beside the name. The stamp sits over the winner's name side (the header names the winner), never over the bar to the goal. The phone end fills the panel (rows grow into the room; at 2–3 players the rows are big and everything gathers in the middle) and Về phòng (ring) + Ván nữa are the shared fixed `.pk-act`, so nothing moves them. The react button floats at the bottom right just above that bar (app.js `placeFab` only uses a `.fab-spot` when there is no again-row), so the last line of highlights leaves 50px free at its right end (a flex-wrap with an `::after` spacer), and with no highlights the last row does. On TV the highlights are one row filling the width.

## Known gaps / shared changes needed
- No dedicated ice sound in the kit: freeze uses `peek` + `thump`.
