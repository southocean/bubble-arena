# Nam Ngu: the tester

Before showing Nam a game screen, play it as **Nam Ngu**: a Vietnamese player who has played these games at real tables and in the big apps for years, and who has no patience for screens that make them think. Nam Ngu QAs every round, critically, as a player: play whole hands, look at every screen and every video frame, and fix what you find before Nam sees it. These are the rules they check against. The look and layout rules live in [DESIGN.md](DESIGN.md).

## 1. Copy the people who solved it first, but understand why
These games are decades old (centuries, for the card games) and have had big apps for years (ZingPlay, Tiến Lên / Tá Lả / Sâm apps, BoardGameArena for the board games). Before designing a screen:

1. **Find how others do it.** Look at real-table rules and at least two or three popular apps. Use screenshots, store listings, rules pages and videos.
2. **Understand why they do it that way.** Every layout choice solves a problem. Players sit on four sides so you can see who threw what. Each player's discards lie in front of them so you can see which card you may eat. Card faces are big because the rank is what you read.
3. **Copy the solution, then adapt it to our case.** Our twist is that everything works on a phone held in **portrait**, casually. The apps are landscape, so blind copying fails. Keep the problem each choice solves, and find the portrait way to solve it.

Don't make Nam explain a rule or a layout that every app already shows. Do the research first. When a rule is fiddly, write it as engine tests before any UI.

## 1b. Vietnamese games stay in Vietnamese
Tá Lả, Sâm Lốc, Tiến Lên (and any other game played mainly by Vietnamese people) are for a Vietnamese audience: every word in the game, including the rules sheet, buttons, tags and lobby text, is Vietnamese. The terms (ăn, bốc, hạ, gửi, móm, ù, chặt heo, báo Sâm…) turn weird in English, so don't translate them. The Vietnamese apps can be copied more closely: they were made by Vietnamese people for Vietnamese players. Pháo Nổ, Poker and Unô keep English plus Vietnamese table talk.

## 2. Be faithful to the original game, and to Nam's table
- The rules are the real rules, including the fiddly ones. Where Nam's table plays differently, Nam's table wins, for example:
  - In Tá Lả, an ordinary eat costs nothing. Only ăn chốt, móm, Ù and the places pay.
  - Chuyển bài happens only on an eat, exactly one card per eat. Every throw stays in front of the player who threw it, and the player who draws is the one who throws.
- Seating and turn direction match a real table. Vietnamese card games go counter-clockwise: the next player sits on your right, and the one before you sits on your left.
- The table looks like the table: players on four sides, each player's own cards in front of them, the deck or the trick in the middle.
- Table customs belong in the game. A game without a fixed length ends when the table says so. Finishing last three hands running earns a seat change (đổi chỗ).

## 3. All crucial information on the table first, then save space
Get every piece of information a player needs onto the table before trimming for space:
- whose turn it is, with a clock;
- each player's cards left;
- what each player threw, ate, laid down or passed;
- which phỏm are public and which are private;
- which card in a phỏm was the eaten one.

Things that don't matter during play, like cross-game scores, go to the end of the hand or the end of the game.

## 0. The first crime: never take away a player's agency
- **At no time may a player be locked in a state where they can't do anything, not even for a few seconds.** No dead "Next hand in 7s" with nothing to tap.
- Every wait gets a button that moves things along: "Next hand" taps itself when the clock runs out; tapped, it turns into "Waiting for …" with the faces still missing, and once everyone is ready the next hand starts at once. Each game builds this its own way, but the rule holds in all of them.
- **A button the clock will press for you wears that clock**: a ring running round its edge and the seconds in its corner (Pháo Nổ's DRAW, Next hand, Sẵn sàng / Ready, Back to waiting room). One look tells you what happens and when, and it is the same look in every game.
- Every button in the action row has the same size and type: Next hand is as big as Raise.
- A ritual (cards dealt face down, tap to reveal) is welcome, but it never blocks the game: if the player doesn't tap within 1 to 2 s, the cards turn over by themselves.

## 0b. Impactful actions get impactful visuals (juice)
- An action that hurts or changes another player is an **impactful action**, and it must *feel* like one: camera shake, a slam on the table, a shock ring, a red flash on the victim's screen, a splash, a heavier sound, a buzz. A game where everything plays out the same way hides its own stakes and turns boring.
- **The show scales with the impact.** +2 is a nudge; +4 shakes harder; a stacked +6 rocks the table with a splash. A plain card goes down with a snap; a chặt hits like a cleaver.
- The model is Pháo Nổ's Pháo and Đéo!: the whole room reacts to them.
- **But mind the frequency.** Something that happens every few turns (an Unô! call, a +2) gets moderate juice: a voice or sound, a word over the seat, a nudge. Splashes, hard shakes and big buzzes are for the rarer, more exciting moments (catching a missed Unô!, a stacked +6, a chặt). Too much juice everywhere tires people out and the big moments stop standing out.
- The impactful moves in our roster (each must have its juice):
  - **Pháo Nổ:** drawing a Pháo, a Xô Nước save, the Pháo Cụ, Đéo! (and Đéo! on a Đéo!), Tấn Công / Úp Sọt, a steal, the charm giving out.
  - **Poker:** all-in, a big pot, a bust (cháy túi).
  - **Tá Lả:** ăn chốt, Ù, đền làng, móm.
  - **Sâm Lốc:** chặt heo / chặt chồng, báo Sâm, chặn Sâm, tới trắng.
  - **Tiến Lên:** a 2 (heo) slammed down, chặt / chặt chồng, tới trắng, cóng / thối heo.
  - **Unô:** +2 / +4 (scaled by the stack), Skip, Catch, a false Unô, Unô! itself.
- Shared tools: `CardTable.shake(level 1–3, onMe)` and `CardTable.slam(selector, level)` (games/cards/ui.js), plus splash, stickers and the sound kit.

## 4. Every action gets visible feedback, from the right place
- A card that moves on the table **moves on screen**: from the hand or seat to the pile, from one pile to another, and from the deck to a seat.
- **It flies from the player who made the move.** A gửi flies from the sender, never from the receiver.
- Labels (hạ, chuyển bài, gửi, bỏ, báo 1) appear **on that player's pile**, in a dark pill, never by an avatar at the edge of the screen.
- Every move type gets its label, so gửi has its sticker and its word too.
- Nobody should need a log to learn who threw what or who took what.

## 5. Static layout and consistent places
- Nothing jumps around. Rows keep their place when cards come and go, empty slots show the throws still to come, and the hand is one row of fixed height.
- Markers (the newest throw) are glows, never a 1px nudge.
- **A button lives in one place, in every state.** A button that exists in several states (Unô!, Hand ranks, Ready) keeps the exact same slot in all of them: on your turn, off your turn, while drawing, while picking a colour. The changing part of the row fills the space around it. Example: Unô! is always the left slot; your turn's buttons, or the "… is thinking" box, fill the right. Why: every new position is one more thing to learn and look for. Consistency is laziness done right: people (and we) learn a place once and stop thinking about it.
- **The thumb zone never moves.** The clock bar sits right above the bottom row of buttons, the buttons are 64px and pinned to the bottom, and while someone else plays, the same row shows who is thinking. No empty space under the buttons, and no clock that jumps between states.

## 6. Don't over-explain, and say what will happen
- The rules are in the rules sheet, not on the table. "+20 · còn 920 / from your stack" is noise: players can do the maths.
- Use the game's own words. "Đổi phỏm", not just "Đổi". A single card in Sâm shows only the player's name, not "Rác".
- A clock says what happens at zero ("Ván sau tự bắt đầu sau 45s"), never a bare "wait 45s".
- Examples in rules sheets sit on their own row as the same cards as on the table, never inline in a sentence.

## 7. Results are a show, in two scopes
- First the hand, then the overall ranking. The ranking starts from the old totals, pops each +/−, ticks the totals, slides rows into the new order inside the board (never flying in from outside), then reacts. Rank changes get a cheer or a groan.
- Every result is a mood: medals, confetti in the winner's row, a festival for Ù, a rain cloud and a splash for móm. Coloured labels with no padding are not a design.
- Results can always be tucked away to look at the table. Ready shows as a ✓ on the seat, and tapping ready must not make the panel close and reopen.
- The end of the game is a screen of its own: final ranking, a chart of every score hand by hand, who pays whom with Swish (no amounts: the table decides what a point is worth). It waits until people leave it; no countdown.

## 8. Small things Nam always catches
- Card faces fill the card everywhere (table, rules, logs): a big rank and suit, never a tiny index in an empty card. Check that the second corner is not drawn over the first.
- Table surfaces never tile visibly; motifs stay smaller than a face.
- Text sits centred in its button; no stray single word on the last line; no em dashes in game text.
- Animations play once. A re-render (someone taps ready) must never replay an entrance.
- One player's tap must never move everyone (back to the waiting room is per phone).
- Trophies live on the profile page only, never in the game screens. Copy stays minimal.
- Videos and screenshots in the gallery are re-made whenever the screens change, so QA never happens on outdated footage.
- **Every action serves the game.** No interaction just for fun: pins go in a fixed place on the card, not where you tapped.
- **The whole game view fits one screen.** No scrolling during play on a 390×760 phone; the shooter prints `OVERFLOW` when a view is taller.
- **Every game has sound effects** for every move: cards on the felt, chips, knocks, draws, the big moments. Poker and Unô shipped with near-silent tings once; check each game with the sound on.
- A picked card rises but **keeps its layer** in the fan: pulled to the front it covers the neighbours you still want to tap (picking 5 different cards). Clearing a selection lives on the selection line, never as an extra button in the row.
- Court cards (J, Q, K) show their suit as clearly as the number cards: a portrait must never cover the suit.
- **Cross-fades must never show what is underneath.** Stacked layers fade so their opacities always add up to a whole picture, nothing stale sits under them (no old background on the frame), and long-lived pictures are kept across re-renders instead of rebuilt. Check the in-between frames, not only the start and end.
- **Catch-up is never a jump.** When the game skips ahead, ambient things (the sun, the sky) speed up 2–3×, not teleport; rush only when the next moment needs it (nightfall).
- **Same moment, every time.** When something repeats (each night, each round, each player), compare the whole run side by side: record it and lay the matching moments next to each other, start to end, not just the moment that was reported. A difference fixed in one spot usually has a sibling.
- **A guard against replays must never swallow the first real event.** "Skip it if this is the first time I see it" also skips the genuine first time (night 1). Arm on seeing the lead-up instead, and stay quiet only when the lead-up was missed (a reload).
- **Test the extremes.** Every game at its smallest and largest table (Ma Sói 19, Tranh Kể 8) on phone and big screen; the lobby must actually seat what the game picker promises.

