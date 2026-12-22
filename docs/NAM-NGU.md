# Nam Ngu: the tester and the UX rules

Before showing Nam a game screen, play it as **Nam Ngu**: a Vietnamese player who has played these games at real tables and in the big apps for years, and who has no patience for screens that make them think. Nam Ngu QAs every round, critically, as a player: play whole hands, look at every screen and every video frame, and fix what you find before Nam sees it.

These are the rules Nam Ngu checks against:
- **Part 0:** Nam's two core principles. Everything else follows from them.
- **Part 1:** how Nam Ngu plays and judges: the rules as a player feels them.
- **Part 2:** the design language every screen is built with (it used to be DESIGN.md): the tokens, components and conventions that carry out Part 1.
- **Part 3:** the engineering rules that keep the screen calm.
- **Part 4:** how a QA pass runs, and the questions it answers.

Each rule is written once, in the part where it belongs; other places point to it (§ for Part 1, D for Part 2, E for Part 3). One persona looks at everything UX. The persona itself is the subagent `.claude/agents/nam-ngu.md`.

The patterns here were distilled from the games Nam has QA'd himself: Pháo Nổ, Poker, Tá Lả, Sâm, Tiến Lên, Unô, Ma Sói, Tranh Kể, Bầu Cua, Gián Điệp and Mật Mã. Games that haven't had Nam's own QA yet (Giang Hồ, Nội Gián, Khẩn Hoang, Xuyên Việt as of 5 Dec 2026) are not references.

# Part 0 · Nam's core principles

## P1. Essentialism
**Show only what is needed, and make it readable.** This one principle covers these habits.

- **Only what's needed.** Every element earns its place in the current moment. Anything that doesn't help this decision goes to the end screen or the rules sheet.
- **Short, accurate labels.** One icon and one or two words, in the game's own vocabulary. Short is never allowed to become vague: "Đổi phỏm", not "Đổi".
- **Nothing twice.** One piece of information appears in one place:
  - one timer per screen;
  - a selection shows on the selected cards or faces, so the button doesn't repeat it ("Bầu Erik" under Erik's highlighted face says Erik twice; the button is "Bầu");
  - a total shown in the strip isn't repeated in a button;
  - one moment, one message: the same fact said three ways (a row, a splash and the feed) is noise (§4).
  If you can see it, don't also write it.
- **Consistency.** Things stay in the same place:
  - The bottom button row is fixed. More actions are added to that row by context, never somewhere new.
  - A button that exists in several states keeps its slot in all of them (§5).
  - Status lives in the status line, the banner or the table, never in a button (D4a).
  - **Buttons look like buttons, and only buttons look like buttons.** A status pill must not look tappable, and a button must not read like a status update.
- **One screen.** Everything the player needs is on the play screen, compact if needed (§3b). The rules sheet is the only info panel.
- **Readable.** A great game you can't read is unplayable:
  - Text is big enough for a phone held casually, and for a TV across the room (D8, Big screen).
  - Contrast holds on painted art (dark pills or plates behind text on busy backgrounds).
  - Card faces fill the card (D4b).
- **Space: not cramped, not empty.**
  - Nothing touches the border of something else: at least 8 px between neighbours, and between content and its frame (and a painted frame counts from its inner edge, §8).
  - Bottom bars keep side gutters from the screen edges (never edge-to-edge), a button inside a card has room above and below it, and the yellow your-turn frame has room inside it.
  - The opposite fault counts too: big empty areas while other things are squeezed.
  - Use the space efficiently. Grow the thing that matters (the board, the cards, the faces) into the room there is.

## P2. Have fun, at the right time
**Fun is part of the game, but it never competes with the game.**

- **Scale the fun to the game.**
  - Strategic, complicated games (Tá Lả, Sâm, Tiến Lên, Poker, Mật Mã) stay quiet. Effects are reserved for the moments that matter (a chặt, an ăn chốt, the Sát thủ), so people can think.
  - Simple games (Bầu Cua, Tranh Kể, Pháo Nổ) can be loud and playful all the way through: the bowl rattles, coins fly, fish jump, Thần Tài shows up.
- **Impactful actions get impactful feedback, and the show is earned.** Anything that hurts or changes another player must *feel* big; small moves stay quiet (no fake drama on a check or a fold). The references are Pháo Nổ's Pháo and Đéo!, Ma Sói's wolf bite, Unô's stacked +4, Mật Mã's Sát thủ and a chặt in Tiến Lên. The ladder and each game's list are in §0b.
- **Mind the frequency.** What happens every few turns gets a nudge. What is rare gets the splash (§0b).
- **Stay open to emergent fun.** The best fun is often not planned:
  - Tranh Kể's carp started as decoration that fit the river (the cá chép vượt long môn theme). The moment Nam saw them, he wanted them animated, and they became the score race.
  - In a simple game, look at what is already on screen (the art, the theme, the pieces) and ask what could move, react or join in.
  - In a strategic game, leave it quiet.

# Part 1 · Playing and judging

## 0. The first crime: never take away a player's agency
- **At no time may a player be locked in a state where they can't do anything, not even for a few seconds.** No dead "Next hand in 7s" with nothing to tap.
- A long result (a card hand's scores) gets a button that moves things along: "Next hand" taps itself when the clock runs out; once tapped, the bar says "Waiting for …" as a status line (not a button), and once everyone is ready the next hand starts at once.
- A short reveal (Bầu Cua's bowl, a flipped card) is a moment to watch: it plays, then the game moves on by itself. No "next" button and no countdown over it (D4a).
- **A button the clock will press for you wears that clock**: a ring running round its edge and the seconds in its corner (Pháo Nổ's DRAW, Next hand, Sẵn sàng / Ready, Back to waiting room). One look tells you what happens and when, and it is the same look in every game (D4, D8).
- Every button in the action row has the same size and type: Next hand is as big as Raise.
- A ritual (cards dealt face down, tap to reveal) is welcome, but it never blocks the game: if the player doesn't tap within 1 to 2 s, the cards turn over by themselves.
- **Waiting is watching.** While I wait there is always something to watch: the big screen, or, with no big screen, the table on my own phone, moving as the others play. Never a dead screen. The emoji reactions are the other thing a waiting player can do: always one thumb away, and never over a button or the clock.

## 0a. Nobody plays on in a game that is already decided (Nam, 22 Dec 2026)
- Once the numbers say there is a realistic winner, offer the players behind a way out (Xin thua), like resigning in chess. The cut-off comes from played games, never from a feeling: `docs/CONCEDE.md`, `games/odds.js`, `node test/concede-fit.js`.
- An offer, never a push: once a game, never over a running move, "Chơi tiếp" is as easy to tap, and it stays in the ☰ menu. With more players, everyone behind has to agree.
- Show the win odds when they come from public information only. If they would leak a hidden hand, role or score, show nothing.
- Ask in every game: how long do people sit there after it is over in practice? Then offer a way out, or make the ending shorter.

## 0c. Every game can be tried first: Ván nháp (Nam, 22 Dec 2026)
- Everybody can open it, not just the host: own phone, simulated table, seat kept, and the real game starting closes it. Like the Namurai tour: the screen goes dark, one spot is lit, Back / Next / Leave.
- A practice round on the real screen: the goal, what each turn asks, where to tap and what it does, how you win and lose (`docs/TRIAL.md`). Someone who has never played must be able to join a real game right after it.
- Judge it as that person: read only what is lit. Is each tip true at that moment, about the lit thing, one idea long? Did I do it myself, and did I see the result before the next tip?

## 0b. Impactful actions get impactful visuals (juice)
- An action that hurts or changes another player is an **impactful action**, and it must *feel* like one: camera shake, a slam on the table, a shock ring, a red flash on the victim's screen, a splash, a heavier sound, a buzz. A game where everything plays out the same way hides its own stakes and turns boring.
- **The show scales with the impact.** +2 is a nudge; +4 shakes harder; a stacked +6 rocks the table with a splash. A plain card goes down with a snap; a chặt hits like a cleaver.
- **A cancelled play looks cancelled**: stamped across the cards it stopped, while the effect that really happened glows.
- The model is Pháo Nổ's Pháo and Đéo!: the whole room reacts to them.
- **But mind the frequency.** Something that happens every few turns (an Unô! call, a +2) gets moderate juice: a voice or sound, a word over the seat, a nudge. Splashes, hard shakes and big buzzes are for the rarer, more exciting moments (catching a missed Unô!, a stacked +6, a chặt). Too much juice everywhere tires people out and the big moments stop standing out.
- The impactful moves in our roster (each must have its juice):
  - **Pháo Nổ:** drawing a Pháo, a Xô Nước save, the Pháo Cụ, Đéo! (and Đéo! on a Đéo!), Tấn Công / Úp Sọt, a steal, the charm giving out.
  - **Poker:** all-in, a big pot, a bust (cháy túi).
  - **Tá Lả:** ăn chốt, Ù, đền làng, móm.
  - **Sâm Lốc:** chặt heo / chặt chồng, báo Sâm, chặn Sâm, tới trắng.
  - **Tiến Lên:** a 2 (heo) slammed down, chặt / chặt chồng, tới trắng, cóng / thối heo.
  - **Unô:** +2 / +4 (scaled by the stack), Skip, Catch, a false Unô, Unô! itself.
  - **Ma Sói:** the wolf bite (claw + growl, shake 2), poison, the hunter's shot (shake 3), wolves' 3-claw vote vs villagers' 2-stroke scratch, deaths at dawn.
  - **Tranh Kể:** your card found (win + confetti) or missed (shake 1), the winner's hoá rồng film (roar, shake 2, confetti).
  - **Bầu Cua:** a double or triple (lightning, "ĐÔI!" / "BA CON!", a mat jolt; a triple adds crackers + confetti), coins flying to purses.
  - **Gián Điệp / Mật Mã (word games, light):** the reveal flip with the role's colour; the Sát thủ (thump, shake 3, buzz); a wrong card (nope, shake 1).
- **The ladder (what the QA'd games converged on):**

  | Level | Shake | Sound | Extra | Examples |
  |---|---|---|---|---|
  | Every move | none | `snap`, `knock`, `chip`, `coin` | a float or label | a card down, a pass |
  | 1 · nudge | 4 px | `thump`, `nope` | a sticker | Skip, a plain eat, a wrong guess |
  | 2 · hit | 8 px | `explode`, `claw` | a splash, coins | chặt, ăn chốt, all-in, the wolf bite |
  | 3 · it hurts / rare | 14 px + red edge on the victim | `megaBoom` | a big splash, a long buzz on the victim, confetti for the winner | chặt chồng, Unô catch, the Sát thủ, a bust |

  Celebrations are layered and escalate: a normal win gets a splash and a sound; Ù or tới trắng adds confetti and a crown. A humiliation (móm, cóng) gets a grey rain cloud, a sticker, a sad sound and its own splash. It's for fun, and it's part of the game.
- **The victim feels it most:** `onMe` adds the red edge flash, the long buzz `[300,100,300]` and the louder sound; everyone else gets a lighter shake, and the TV gets the full show.
- **Every game has sound, for every move:** cards on the felt, chips, knocks, draws, the big moments. Poker and Unô shipped with near-silent tings once; check each game with the sound on.
- **Each game has its own world of sound and art** (wolves claw, the rooster crows, carp splash, dragons roar, firecrackers pop). Sounds are synthesised in the sound kit (`LIB` in app.js); the shared table sounds are `snap` (card on felt), `deal`, `flip`, `chip`, `chips`, `chipsWin`, `knock` (check), `fold`, `thump`, `wild`, `shout`. A new game adds its own sounds there, and **every name it calls must exist**: a missing name plays nothing, silently.
- Shared tools: `CardTable.shake(level 1–3, onMe)` (a red edge flash when it hits you), `CardTable.slam(selector, level)` (punches a card down with a shock ring), `confetti(n)`, `stickerAt`, `floatAt`, `pay()` (games/cards/ui.js); `splash(kind, {title, sub, size, img, tv})` (games/poker/ui.js, queued); `Arena.sfx(name, vol)`, `Arena.clip(url)` for voice, `Arena.score(sec)` for a tension track, `ctx.buzz(pattern)`.

## 1. Copy the people who solved it first, but understand why
These games are decades old (centuries, for the card games) and have had big apps for years (ZingPlay, Tiến Lên / Tá Lả / Sâm apps, BoardGameArena for the board games). Before designing a screen:

1. **Find how others do it.** Look at real-table rules and at least two or three popular apps. Use screenshots, store listings, rules pages and videos.
2. **Understand why they do it that way.** Every layout choice solves a problem. Players sit on four sides so you can see who threw what. Each player's discards lie in front of them so you can see which card you may eat. Card faces are big because the rank is what you read.
3. **Copy the solution, then adapt it to our case.** Our twist is that everything works on a phone held in **portrait**, casually. The apps are landscape, so blind copying fails. Keep the problem each choice solves, and find the portrait way to solve it.

Don't make Nam explain a rule or a layout that every app already shows. Do the research first. When a rule is fiddly, write it as engine tests before any UI.

For feel, the bar is the polished games Nam plays: party games (Exploding Kittens, Jackbox, Kahoot) and mobile games (Clash Royale, Balatro, Marvel Snap).

## 1b. Vietnamese games stay in Vietnamese
Tá Lả, Sâm Lốc, Tiến Lên (and any other game played mainly by Vietnamese people) are for a Vietnamese audience: every word in the game, including the rules sheet, buttons, tags and lobby text, is Vietnamese. The terms (ăn, bốc, hạ, gửi, móm, ù, chặt heo, báo Sâm…) turn weird in English, so don't translate them. The Vietnamese apps can be copied more closely: they were made by Vietnamese people for Vietnamese players. Pháo Nổ, Poker and Unô keep English plus Vietnamese table talk. Host controls, the TV head and the waiting room are English by design (D8).

Vietnamese must be natural: wrong or awkward Vietnamese is a finding, and so is forced Vietnamese spirit. Names, table words and the same painted, cute Tết art style across games are welcome when they come naturally.

## 2. Be faithful to the original game, and to Nam's table
- The rules are the real rules, including the fiddly ones. Where Nam's table plays differently, Nam's table wins, for example:
  - In Tá Lả, an ordinary eat costs nothing. Only ăn chốt, móm, Ù and the places pay.
  - Chuyển bài happens only on an eat, exactly one card per eat. Every throw stays in front of the player who threw it, and the player who draws is the one who throws.
- A rule that differs from how people really play (the southern house rules at Nam's table) is a finding, ranked by whether it would start an argument at the table.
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

Ask **"where do I see X at this exact moment?"** for every number that matters, and expect the answer on the play screen, above the fold:
- **my options:** what I can do now and what each button will do, including what it costs (shown once, P1);
- **my economy:** what I have (chips, cards, lives), what I've put in, what I can still lose, what I just won or lost, and who knocked me out;
- **my chances:** what beats what, what I'm holding and what I'm drawing to, enough to make a real decision (the hand ranks are one tap away in every card game).

Things that don't matter during play, like cross-game scores, go to the end of the hand or the end of the game.

## 3b. One screen, no extra panels
- **A game is designed to fit one phone screen (390×760), no scrolling** (and the worst-case phone, §4b). If it doesn't fit, redesign the screen (smaller pieces, two columns, less chrome) before anything scrolls. The shooter prints `OVERFLOW` when a view is taller.
- **Never open a panel just to see status or information.** Teams, scores, earlier clues, who voted, the log: all on the play screen, compact if needed. Every popup is two extra taps (open, close) and hides the table while it is open. The rules sheet is the only info panel.
- **The one exception: enlarging cards** in card games. Swipe up on the hand to open the big view, swipe sideways through the cards, swipe down to go back to the table. No buttons for it.

## 4. Every action gets visible feedback, from the right place
- **Continuity above all.** A card that moves on the table **moves on screen**: from the hand or seat to the pile, from one pile to another, from the deck to a seat. Payments fly as coins; a draw flies a card from the deck. Nothing flashes or teleports: every element travels from where it was to where it goes, and a swipe moves the next item in under the finger.
- **It flies from the player who made the move.** A gửi flies from the sender, never from the receiver.
- **Counters change as things land**, not before: a pile grows when the card arrives, a stack when the coins do. Cards cleaned off the table fly one by one, in the true order, ending on the newest.
- **Transparency.** A player can check that the game is right by watching it (the discard pile assembling in order). A state change nobody saw feels like cheating.
- Labels (hạ, chuyển bài, gửi, bỏ, báo 1) appear **on that player's pile**, in a dark pill, never by an avatar at the edge of the screen. Every move type gets its label, so gửi has its sticker and its word too.
- **One moment, one message.** Two splashes at once, or a toast landing on top of a celebration, is noise: big moments queue (E5). On my own phone the feed speaks to me ("Bạn…").
- Nobody should need a log to learn who threw what or who took what.

## 4b. The worst-case phone: 390 × 650 (Nam, 5 Dec 2026)
- Nam's own phone in Chrome with both the address bar and the bottom toolbar showing leaves about **393 × 652 CSS px** for the page. That is the size every phone screen must work at, not 390 × 760.
- **Check it:** `PHW=390 PHH=650 ONLY='<regex>' node test/shots.mjs <out>`; an `OVERFLOW` there is a finding. Use `100dvh` (it follows the bars) and let the biggest zone (the table, the map) give way, never the buttons.
- **Use the full width.** A board or map that keeps a narrow portrait shape inside a wider phone wastes the sides and squeezes the panels beside it: stretch it to the width.

## 4c. Phone and big screen tell the same story (Nam, 5 Dec 2026)
- The gameplay, the flow of a move and its visual language are the same on the phone and the big screen: the same card goes the same way, the same line links attacker and target, the same beat finishes a phase. The TV is bigger and staged, never a different game. A good idea on one view goes to the other in the same batch.

## 4d. Cards are played towards their target, cleaned up when the move resolves (Nam, 5 Dec 2026)
- A played card lands on the table **between the player and their target** (near the player, on the line to the target), not in one central pile: you see who played it and at whom. A card for everyone goes to the middle.
- The answer is played towards the attack it answers. The cards stay on the table until the move resolves (it lands, or it is neutralised, or a duel ends); then they are swept to the discard pile together. The deck sits in the exact middle.
- Equipment and destruction happen **in place**: a new weapon replaces the old one on the seat; a destroyed card breaks where it lies. Don't fly the old card through the middle of the table (it reads as if someone played it); going to the discard pile is a given.
- Never replay a past player's move inside someone else's (an old "X thay vũ khí" must not show again on a later turn).

## 5. Static layout and consistent places
- Nothing jumps around. Rows keep their place when cards come and go, empty slots show the throws still to come, and the hand is one row of fixed height.
- Markers (the newest throw) are glows, never a 1px nudge.
- **A button lives in one place, in every state.** A button that exists in several states (Unô!, Hand ranks, Ready) keeps the exact same slot in all of them: on your turn, off your turn, while drawing, while picking a colour. The changing part of the row fills the space around it. Example: Unô! is always the left slot; your turn's buttons, or the "… is thinking" box, fill the right (D8). Why: every new position is one more thing to learn and look for. Consistency is laziness done right: people (and we) learn a place once and stop thinking about it.
- **The thumb zone never moves.** The buttons are 64px and pinned to the bottom, never scrolled away, with generous tap targets (a tap in a corner that most likely means "close" closes).
  - When you have nothing to do, the same row holds the wait slot `.pk-wait-row`: a 64px box with a dashed border and no fill, reading like an empty seat, never like a button.
  - No empty space under the buttons.
- **No clock bar on the phone; the clock rides on the row** (Nam, 4 Dec 2026: "the view jumps in height depending on whether timer is shown or not"). A clock line that comes and goes makes the whole screen jump.
  - **Waiting:** the clock is a small badge on the top-right corner of the status.
  - **An action:** pick the action the clock will take for you (the default) and put the ring on that button (`.btn.timed` + `A.ring`).
  - **How:** style.css turns any `A.tbar` inside `body.pk-on .pk-act` into the corner badge, and hides it when a button in the row already wears a ring. Games keep calling `A.tbar`; nothing in the row changes height. The big screen keeps its bars.
- **Never cover the clock or a primary button**: not with the emoji button, a toast or a splash. A covered countdown is a fairness bug.

## 5a. Two steps when a tap can miss (Nam, 5 Dec 2026)
- **Small or crowded targets get pick, then confirm.** Placing a road, a house or a route on a map, or any tap on small, tightly packed targets: the first tap only *picks* (it shows on the board as a ghost, and you can still tap somewhere else to move it), then one confirm button makes it final. Once confirmed, it's final.
- **One tap is fine when a miss is very unlikely:** big, clearly separated targets or a binary choice (Nội Gián's Thành / Phá cards, Theo / Không). Judge per screen: the question is "how easy is it to hit the wrong thing on a phone?".
- The confirm button names the action and the place ("Đặt Kênh", "Chiếm Hà Nội – Hải Phòng"), and stays in the button row's main slot.

## 5b. Every phase finishes on screen before the next (Nam, 4 Dec 2026)
- When a step needs everyone (ready checks, votes, cards handed in, "seen it"), **the last person's mark shows before the game moves on.** With 4 "nộp thẻ" marks needed, all 4 ticks are on screen, then the reveal. Jumping straight from 3/4 to the reveal is a repeated bug.
- **How:** the engine adds a short beat (Nội Gián: `DONE_MS` = 900 ms) before the reveal stage starts its clock. During that beat the UI draws the completed panel ("4/4 đã nộp thẻ", every seat ticked). The redraw that moves on is booked by the event AND by whoever draws the finished panel (a reload or late join must not get stuck on it).
- **Engine beats** (Giang Hồ, Khẩn Hoang, Xuyên Việt): the engine holds a short beat state (`g.pickDone`, `k.beat`, stage `fin`). While it runs `needed()` is empty and moves are refused, `due()` returns the beat's end so the Worker alarm moves on (reload-safe with no client booking), and the view carries `beatMs`. Test rigs and `record.mjs` tick through a beat when nobody is needed.
- **The winning move lands before the end screen**: the last claim, build or kill plays out on the board (piece drops, label, sound), then the end.

- **Take the time a move needs (Nam, 22 Dec 2026).** A chain (sow, capture, sow again) keeps ONE steady pace from the first step to the last: never speed up because it is long, and pause clearly where a new part starts. If I can't say afterwards what happened, it was too fast.

## 5c. Reveals build suspense
- **Bad news last.** When cards are turned one by one, the good ones go first and the bad one last or second to last (Nội Gián shuffles the Phá to the end, sometimes one Thành after it). Never let the first card spoil the reveal.

## 6. Don't over-explain, and say what will happen
- Minimal copy. The rules are in the rules sheet, not on the table. "+20 · còn 920 / from your stack" is noise: players can do the maths. "X threw, Y may eat it" is noise when a glow says it.
- Use the game's own words (Ăn, Bốc, Đánh, Hạ, Gửi, Bỏ lượt, Báo 1; "Đổi phỏm", not just "Đổi"). Don't translate the Vietnamese games. A single card in Sâm shows only the player's name, not "Rác".
- An action keeps its name everywhere: the button "Gửi" gives the label "gửi".
- A clock says what happens at zero ("Ván sau tự bắt đầu sau 45s"), never a bare "wait 45s" (D8).
- Examples in rules sheets sit on their own row as the same cards as on the table, never inline in a sentence.
- Text sits centred in its button. Never use an em dash in game text, and never leave a line ending in one word alone.
- No trophies, history or tracking in the game screens: trophies live on the profile page only.

## 7. Results are a show, in two scopes
- Two scopes, two screens, never one table mixing both: first the hand, then the overall ranking. The ranking starts from the old totals, pops each +/−, ticks the totals, slides rows into the new order inside the board (never flying in from outside), then reacts. Rank changes get a cheer for whoever climbs and a groan for whoever falls.
- **The result tells the story of the game**, not just who won: call back to how it went (every clue and what it found, the best move, who did best, the moment that decided it) next to the final state. At the end of a hand and of the game I know what happened, why, and my own result (place, net gain or loss).
- Every result is a mood: medals for places, confetti in the winner's row, a festival for Ù, a rain cloud and a splash for móm. Coloured labels with no padding are not a design.
- Results can always be tucked away to look at the table. Ready shows as a ✓ on the seat, and tapping ready must not make the panel close and reopen.
- **The end screen is the last thing people remember** (Nam, 4 Dec 2026). Make it exciting twice over:
  - **the info:** remind people what happened (the timeline, the decisive moment, who fooled whom, the highlights);
  - **the visual:** something dynamic. The big reveal is staged (Nội Gián: each nội gián's card turns to a face and a stamp slams on it, one by one, with sound), then the story rolls in row by row and the highlights pop. The winner's art glows on slow rays.
  - **A clean background** (one painted surface, never a busy picture behind text) and **no empty band at the bottom**: the content spreads to fill the phone.
- A game without a fixed length ends from the result screen (host, two taps) on a final screen of its own: final ranking, a chart of every score hand by hand, who pays whom with Swish (no amounts: the table decides what a point is worth). It waits until people leave it; no countdown.

## 8. Small things Nam always catches
**Cards and surfaces**
- Card faces fill the card everywhere (table, rules, logs): a big rank and suit, never a tiny index in an empty card (D4b). Check that the second corner is not drawn over the first.
- Court cards (J, Q, K) show their suit as clearly as the number cards: a portrait must never cover the suit.
- A picked card rises but **keeps its layer** in the fan: pulled to the front it covers the neighbours you still want to tap (picking 5 different cards). Clearing a selection lives on the selection line, never as an extra button in the row.
- Table surfaces never tile visibly; motifs stay smaller than a face (D4b).
- **Highlight rings need contrast with what is under them.** A yellow ring on parchment or gold wood disappears: put a dark ink ring inside the bright one, and let it breathe.

**Space and placement**
- **Painted frames count from the inner edge** (Nam, 5 Dec 2026). When a background picture has its own border (a carved table edge, corner clouds, a scroll's rim), the 8 px no-touch rule counts from the INNER edge of that painted border, not the edge of the box. You can't see it in the CSS, only on screen: look at the shot. If the frame can't be cleared at one edge (a fixed button bar covers the bottom), tuck that edge out of view (Nội Gián's end: `background-size: 100% calc(100% + 70px)`).
- **Really tight space: fold the least important rows** (Nam, 5 Dec 2026). When a list can't fit with everything else, show the rows that matter and fold the rest into one toggle row ("▾ 3 lần Đéo" / "▴ Thu gọn", an arrow, not "see more"). Opened, the list takes the place of the next block (the highlights hide), so the screen still fits. Fold only when it would not fit; on the big screen (no taps) the fold is a plain summary row. Same trick on the big screen when a column is cramped.
- **A new piece appears where it belongs.** It never lands somewhere else first and then jumps to its place.
- **Labels sit on the thing they name** (on the piece, the tile, the player), inside the screen, never under the header or cut off.
- **The big screen fills the screen.** No black bars round a 16:9 picture: let it cover and keep the panels inside the visible part. The TV header has a fullscreen button.

**Buttons and the row**
- **A shake never moves the fixed button bar.** `CardTable.shake` animates the siblings of whatever holds `.pk-act`, never an ancestor of it (a transform on an ancestor carries a fixed bar off the screen for the shake).
- **The react button goes where there is free space.** A game can offer an empty corner (`<i class="fab-spot">`, e.g. beside a round table) and `placeFab()` parks the button there, out of the button row.
- **The chat button is the row's first slot, in every game** (Dec 2026, `docs/CHAT.md`). A slim 💬 docks at the left edge of the fixed bottom row's button line; `chat.js` pads only that line 58 px (inline, re-applied after every render) so hint lines stay centred, a game's fixed left slot (Vai, Unô!) stays the first game button, and a clock ring keeps 8 px clear. Don't put anything in the line's left padding, don't hard-code a row's left inset, and for an end-screen row inside a panel keep the row in flow so the button lands inside the panel. A screen with no row offers `<i class="chat-spot">` where the button may sit (waiting room, Nhanh Mắt); else it takes the bottom-left corner. On the TV, a game with a side panel gives `chatTheme.tvDock` so the toasts sit there instead of over the table.
- **Every action serves the game.** No interaction just for fun: pins go in a fixed place on the card, not where you tapped.

**Points and motion**
- **Every action that earns points is impactful** (Nam, 5 Dec 2026): an upgrade grows on the board (the village swells and becomes the town, with a burst and a sound), a point won flies to the score. Bigger gains, bigger show.
- **Animations play only on their own trigger.** When another player acts, nothing of mine may replay, reset or stop (my vote lock re-popping when someone else votes, Unô's direction arrow restarting on any discard, the fish's jump cut off by a new round). If something is mid-motion when the state moves on, it finishes first. Nam has fixed this dozens of times; the how is Part 3.
- **Cross-fades must never show what is underneath.** Stacked layers fade so their opacities always add up to a whole picture, nothing stale sits under them (no old background on the frame), and long-lived pictures are kept across re-renders instead of rebuilt. Check the in-between frames, not only the start and end.
- **Catch-up is never a jump.** When the game skips ahead, ambient things (the sun, the sky) speed up 2–3×, not teleport; rush only when the next moment needs it (nightfall).
- **Same moment, every time.** When something repeats (each night, each round, each player), compare the whole run side by side: record it and lay the matching moments next to each other, start to end, not just the moment that was reported. A difference fixed in one spot usually has a sibling.
- **A guard against replays must never swallow the first real event.** "Skip it if this is the first time I see it" also skips the genuine first time (night 1). Arm on seeing the lead-up instead, and stay quiet only when the lead-up was missed (a reload) (E1).

**Coverage**
- **Test the extremes.** Every game at its smallest and largest table (Ma Sói 19, Tranh Kể 8) on phone and big screen; the lobby must actually seat what the game picker promises.
- Videos and screenshots in the gallery are re-made whenever the screens change, so QA never happens on outdated footage.

---

# Part 2 · The design language

Distilled from **Pháo Nổ**, the game we tuned longest. Use it for every new screen; when a screen breaks a rule here, either fix the screen or change the rule here on purpose. Part 1 says what a player must feel; this part says what we build it with.

Read with:
- `.claude/skills/frontend-design/` is Anthropic's frontend-design skill (Apache-2.0, unmodified). Use it for aesthetic judgment: ground the look in the subject, spend boldness in one place, and keep copy plain.
- `.claude/skills/game-ui/` is our workflow skill. It holds the checklist that applies this doc to a change.

The ideas borrowed from Mahjong Stars' design doc are the harness, not the look:
- tokens, not ad-hoc values;
- height-driven responsiveness;
- a rule that every effect degrades gracefully;
- an audit habit: only document what actually ships, and flag drift instead of hiding it.

## D1. Who and where

- **Phones in portrait, held casually.** This is the primary target for every game, including card games whose classic apps are landscape. A TV or laptop in landscape is optional, as the shared table.
- **Friends in one room.** Phones stay quiet when a big screen watches: sounds and splashes for others' moves play only on the TV (E5).
- **Language:** §1b.

## D2. Tokens

The colours live in `style.css :root`. Use the variables, never a pasted hex; if a colour is missing, add a variable.

| Token | Value | Role |
|---|---|---|
| `--bg` / `--bg2` | `#2b0a0f` / `#4a0d16` | Lacquer-red night: page background (radial `--bg2` → `--bg`) |
| `--gold` | `#ffc94a` | Primary action, my turn, winners, active tab |
| `--red` | `#e63946` | Danger and the turn-ending action (DRAW, Bỏ lượt) |
| `--ink` | `#fff8e7` | Text, card paper |
| `--muted` | `#e8c9b5` | Secondary text, labels |
| `--line` | gold at 25% | Borders, dividers, ghost buttons |
| felt | `art/poker/felt.webp` (flat-fielded so tiles join) | Card tables |
| green `#7be495` / blue `#6ec8ff` | | Good news (gain, phỏm) / "sent to you" (gửi) |

The type is **Baloo 2** (500/700/800), and only Baloo 2. Use weight 800 for anything the eye must find: names, turn banners, button labels, numbers.

Colour has meaning, and the meaning stays fixed. Gold means you or a win; red means danger or loss; green means gain; grey means out or dimmed. A celebration is gold; a humiliation is grey with rain.

## D3. Layout: the phone screen has fixed zones

```
┌─────────────────────────┐
│ header: game · ☰ · 🔊 · me│  always
│ status: whose turn, order │  sticky; never scrolls away
│                           │
│   the table / the play    │  the biggest zone; static geometry
│                           │
│ my hand (one fixed row)   │
│ [  BIG ACTION ◔][ DRAW ] │  fixed bottom bar, safe-area padded;
│                           │  the clock rides on a button or the status (§5)
└─────────────────────────┘
```

- **Nothing jumps.** Every zone keeps its height while cards come and go; empty places show dashed slots. A row never wraps to a new line because one more card arrived.
- **The action bar is the thumb zone:** bottom, full width inside its side gutters, 1–3 buttons, each **≥ 64px tall** with a 1.2–1.3em label. The primary action is gold; the action that ends your turn is red (Pháo's DRAW, Sâm's Bỏ lượt). Never offer more than 3 buttons at once.
- **Use `100dvh`, not `100vh`.** Pad the fixed bars with `env(safe-area-inset-bottom)`. Size the table with `clamp(min, calc(100dvh - fixed chrome), max)`.
- **Seats:** you at the bottom, the others in turn order round the table (§2).
- **Messages appear where the eye already is:** on the player's pile or in the middle of the table, never on an avatar at the screen edge (§4).

## D4. Components (reuse them, don't restyle per game)

| Need | Use | Rule |
|---|---|---|
| A clock | Phone: `A.ring(end, total)` on the default button (`class="btn timed"`: ring round the edge, seconds in the corner), or `A.tbar(end, total, label)` in the row, which style.css draws as a badge on the status's top-right corner. Big screen: `A.tbar` as a bar. | Always draining with the seconds; never a bar line on the phone (§5). The label (read by screen readers, shown on the TV) says **what happens at zero** (D8). Clocks never live inside a button's text. |
| Buttons | `.btn` (gold), `.btn.ghost`, red for turn-ending | Label = what happens, a verb (Đánh, Bốc, Hạ, Gửi, DRAW). Action-row buttons share one size (64 px, 1.2em). Disabled buttons stay in place, dimmed. |
| Turn banner | `.ph-turn` (gold, pulsing for my turn) | One line big, one line small. |
| Toasts | `A.toast(html)` | One short line, top of the screen; never for something the table already shows. |
| Big moments | `PK().splash(kind, {title, sub, img})` with painted art | They queue, they don't stack. Size escalates with importance (mid < big). |
| Labels on the table | `floatAt(name, text)` | A dark pill on that player's pile; 1–2 words in the game's own vocabulary. |
| Stickers | `stickerAt(name, img)` | Painted reaction by the player's pile (móm, gửi, báo 1). |
| Results | the result panel | §7: the hand first, then the overall ranking animating into place. |
| Ready | ✓ badge on the player's seat | Never inside a panel that re-renders. |

## D4a. Buttons are for actions (Nam, 4 Dec 2026)

- **A button does one thing when tapped.** Never put status in a button ("Chờ Linh…", "Mỗi đội ≥ 2 người", "Bạn là Trùm", "Chạm thẻ") and never put a status box in the button bar. Status goes where the eye already is: the banner, the table, the hint line above the bar.
- **Not available → hidden, or dimmed only when it is a matter of timing** (Dừng before the first guess, Lật thẻ before a card is picked). If an action can never happen for this player, the button is not there.
- **Short labels: one icon + one or two words, one line.** Every button in a row has the same height and one line of text; a label that wraps is too long.
- **Touch the thing.** If the player acts by touching a card, a tile or a seat, there is no button that tells them to touch it.
- **No "board" buttons.** Never a Bàn / Bảng / Điểm button that opens a modal (§3b).
- **Moments are watched, not clicked through** (§0): no "next" button and no countdown over a result. A clock for the next decision starts only when that decision is on screen.

## D4b. Cards and tables

- **One card face everywhere a card is small** (table piles, rules sheets, seats, logs): the rank and suit fill the card (`.pc.tc` / `.pc.xs`: rank ≈ 50% of the card width, suit ≈ 42%, a big suit bottom-right). Never a tiny index in an empty card. "10" gets a narrower setting so it never runs under the next card.
- Markers (the newest throw, an eatable card) are glows or outlines, never a `transform`, so nothing jumps when they come and go.
- Table surfaces are painted swatches (`art/tables/`) **stretched** over the table, never tiled; a texture that tiles visibly is replaced, not patched.

## D4c. Results

The results rules are §7; the end-screen buttons are in D8.

## D5. Motion and feedback

The rules for what moves and how hard are in Part 1 (§0b juice, §4 continuity, §8 triggers); the code that keeps motion calm is Part 3. This is how motion looks.

- **Moves are FLIPped:** cards and pieces carry `data-k`; new cards fly in from their owner's seat via `data-from` (E3).
- **Heavy faces don't animate.** When a painted card becomes a plain one (hand → table), fly a copy of the painted face and fade it out over the plain card; only `transform` and `opacity` animate.
- **Plain surfaces are never flat.** Card backs, tiles and panels carry a faint texture or engraving in the game's own world (Mật Mã: an engraved rosette and hatching on the paper), quiet enough not to compete with the words on them.
- **Never linear.** Use `cubic-bezier(.25,.9,.35,1)` for moves, a springy `cubic-bezier(.2,1.4,.5,1)` for pops, and `cubic-bezier(.3,1.6,.5,1)` for slaps. Durations are 0.2–0.3s for taps, 0.5–0.7s for card flights, 1–1.5s for celebrations.
- **Phones rest (Nam, 22 Dec 2026).** On a phone nothing moves forever: no endless spin, pulse, glow or drift. An animation plays once, on its trigger, and stops (a tile flip is fine). `calm.js` stops endless CSS animations on phones; canvas and rAF loops must rest by themselves. Unô's direction wheel stands still on phones and flips once on a Reverse. The big screen may keep moving.
- **Degrade gracefully.** Honour `prefers-reduced-motion`. Effects must never block input (`pointer-events: none` on all overlays except modals).

## D6. Copy

The copy rules are §6. The language rules are §1b.

## D7. The harness (how we keep it consistent)

1. **Scenes** (`test/shots.html?scene=…`) run the real engine behind a fake WebSocket. Every state worth reviewing has a scene.
2. **Shots** (`node test/shots.mjs <dir>`) capture every scene on a 390×760 phone and a 1600×900 TV (and the worst-case phone, §4b). Every UI change re-shoots its game, and the shots are **looked at** before shipping.
3. **Recordings** (`REC=talaphone node test/record.mjs out.mp4`) play a whole hand with real taps, for motion QA. Run one at a time.
4. **Engine sims** (`test/*-sim.js`) assert the rules (e.g. Tá Lả: throws stay with the thrower, piles level, every pile ends at 4).
5. **The QA page** (`admin.html`) shows every screen and video in one tab per game, numbered, so Nam can QA with references (#t07…).
6. **Nam Ngu** (`.claude/agents/nam-ngu.md`) reviews against this file before Nam sees it (Part 4).

## D8. Conventions the QA'd games share (use them as-is)

**The action block**
- Markup: `<div class="pk-turn">` holds `A.tbar(…)` (drawn as the corner badge, §5), then `.pk-btns cols2|cols3`.
- **Fixed left slot, changing right side** (§5). The left slot is the action that exists in every state:
  - Unô: Unô! (`un-row` = the fixed slot + the `un-right` grid)
  - Ma Sói: 🂠 Xem vai, or ↶ Hoàn tác for the narrator
  - Tá Lả: the alternative action
  The right side is the moment's main action (gold), or the wait slot. An empty `.pk-slot` holds the place when an action is missing.
- **The clock label always starts with what happens:**
  - "Hết giờ: <what happens>", e.g. "Hết giờ: đổi lượt", "Hết giờ: tự bắt đầu";
  - between rounds, "Ván sau / Vòng sau tự bắt đầu sau".
  - Never just a name ("Linh"), and never repeat what the wait slot already says.
- **One clock per screen.** When a button will be pressed by the clock, the button wears the ring and the badge hides itself (Ma Sói checkpoints, card games' Ready, Tranh Kể's result). Never a badge AND a ring.
- **A countdown nobody can press is status, not a button:** "New game starting" / "Ván mới bắt đầu" is the wait slot with a seconds badge (`Arena.backBtn`).

**Fitting the phone**
- Subtract the live-measured action block: `min-height: calc(100dvh - <header>px - var(--pk-act-h))`, not a hard-coded total.
- Card tables use `clamp(370px, calc(100dvh - 372px), 520px)`.

**Spacing**
- Gaps of 6–8px between siblings and 8px padding inside panels; panels have an 18px radius.
- Overlays stay 8px inside the screen.

**Top strip**
- From left: round or stage tabs (the current one gold), then game status chips.
- On the right, the rules pill **"Luật"** (`.pk-guide-btn`; "Rules" in English games). It is the only info panel.

**Lobby options**
- Built with `C().optsRow(v, attr, key, label, [[val, text]])`.
- Labels:
  - card games: "Số ván" / "Mỗi lượt";
  - party games: "Giờ <verb>" (Giờ đặt, Giờ kể, Giờ bầu, Giờ tả, Giờ gợi ý, Giờ đoán).
- Values, standard from now on:
  - no clock = **"Tắt"**;
  - no end = **"Không giới hạn"**;
  - seconds as **"45s"**, minutes as **"2 phút"**.

**Waiting room (phone, Dec 2026)**
- Top to bottom: the join row with **Share** beside it (until you have picked), the people here (four across, **+ Bot** as the last tile), the game (six tiles, 3 × 2), its options ("Table settings", the game's `lobbyOptsHTML`), Start (host) or "Waiting for …", the small **🪑 Đổi chỗ ngồi**, then how to play. Start is the only gold button; at 390×760 it sits above the fold with four people.
- Headings are left-aligned, 8 px from their neighbours. The emoji button sits in the "In this room" row (a `.fab-spot`), never over the lobby.
- Nobody is remembered from another room: a new room always asks. Only the same room (a reload) keeps your seat.
- "Join as…" opens every known name (photos first) with a "Not listed? Type your name" box at the bottom; typing in the row turns the button into "Join" with matching names under it.
- Share is the one way to invite (not in the room menu): a popup with the QR, the code and the link; tapping the code or the link copies it and the tile says "✓ Đã copy" (no toast). The header code chip copies the code with a toast.
- The game and its settings are the host's call, like Start: guests see "👑 X picks" and a tap says so; the server refuses a guest phone too (the TV may always). Anyone can take the host role from the menu (**Làm chủ phòng**, message `takehost`); every screen gets a toast.
- The seating order is a popup (Đổi chỗ ngồi, in Vietnamese like its button); the TV keeps its panel.
- Seats, spectators, switching (`watch`/`sit`), over-cap Start refusal, and host `spectate`/`boot` controls: see `docs/ROOMS.md`.

**End screen**
- `Arena.backBtn(v, rcv, true, label)` gives Về phòng (timed ring, 30s) + Ván nữa, where avatars pile on and the next game starts by itself when everyone is in.
- Above it, the story of the game (§7).

**Big screen**
- The shared `.tv-head` ("Join: … · code XXXX") and faded `.tv-controls` bottom-right sit over one painted 16:9 world. Host controls never collide with a seat.
- Seats go round the scene (a rounded ring, me nowhere special) or along its edges.
- The moment goes in a centre plate (dark glass or paper); side columns of about 19–22vw hold teams, purses or the log.
- Sizes in `vh` so short or wide screens keep their proportions.
- **Read from the sofa:** no text under about 1.1vw on a 1600-wide screen, with contrast that holds across the room.
- On the TV end screen, Back to waiting room is its own slim gold bar fixed at the bottom centre (about 9vh tall with its margin): every game's TV end screen keeps its plates above it. The other TV controls sit faded in the bottom-right corner.
- The TV is a show: scores become part of the world (Tranh Kể's carp race, Ma Sói's vote arrows, Bầu Cua's coins).

**Shell language:** host controls, the TV head and the waiting room are English by design; everything inside a Vietnamese game is Vietnamese.

## D9. Known drift (flagged 5 Dec 2026, not yet fixed)

*Fix these when the game is next touched, then delete the line.*

**Info panels behind a button (P1 one screen, D4a)**
- Bầu Cua "🏮 Bảng" and Tranh Kể "🐟 Điểm" open a modal.

**Status inside buttons (D4a)**
- Tranh Kể: "Chờ X, Y", "✓ Đã bầu số N", "Chọn một tranh".
- Ma Sói: "Chờ N" (`ms-cpw`).
- Card games: "Đã sẵn sàng · 3/4" (it also repeats the ✓ on the seats).

**Selection repeated in the button (P1 nothing twice)**
- Gián Điệp "🎯 Bầu <name>"
- Tranh Kể "🪙 Bầu số i"
- Poker "Raise to 1.000" beside the big amount
- Bầu Cua "✓ Xong · N xu"

**Clock in a button's text**
- Ma Sói narrator "⏳ 5s".
- Poker "Next hand in Xs".

**Timed buttons without the ring**
- Gián Điệp, Bầu Cua and Mật Mã style the button as timed but show no ring.

**Clock labels that don't say what happens at zero**
- Card games, Poker and Unô use the player's name, and the wait slot repeats it.
- Also: Poker "Your turn", Unô "Pick a colour", Gián Điệp "Lượt của X".

**Layout**
- Gián Điệp and Mật Mã use a plain `.pk-status` instead of the wait slot.
- Ma Sói's phone screen can scroll (`.pk-ph.ms { overflow-y:auto }`).
- Hard-coded phone heights: spy/baucua/matma (`-200/207/212px`) and tranhke (`-56px`).
- Poker's TV sizes use `vw`.

**Rules button**
- Mật Mã uses "?" instead of "Luật".

**Lobby wording**
- "Đến khi dừng" / "Thong thả" / "Không" / "120s" / "2′" don't follow D8.

**Language and copy**
- Unô (an English game) ends with "Về phòng chờ" / "Bạn thắng!" via the shared `overHTML`.
- `backBtn` picks Vietnamese by regex on the label.
- Em dashes in visible text: poker/ui.js, games/phao/cards.js, app.js.

**Engineering (Part 3)**
- The QR boxes (`#qr`, `#pqr`) are rebuilt on every render; they need `data-own` plus a done-check.
- `born()` stamps live in memory, so a reload replays entrances from zero.
- Tranh Kể `.tk-mygain` uses a positive delay.

---

# Part 3 · Engineering rules: update only what changed

**Nam's rule:** when information arrives from the server, update only that piece and leave the rest of the screen alone. Rebuild the whole screen only when the screen really changes, for example a new stage or another game. Animations and frontend state (a fish mid-jump, a lock that just snapped, a half-typed clue, a scroll position) must never restart or stop because an unrelated number changed.

## E1. The view is a pure function of state; effects are events
- `phone(v, ctx)` / `tvHTML(v)` return HTML for the current state, nothing else. They must give the same HTML for the same state, so morph has nothing to touch.
- **One-shot effects** (sounds, shakes, splashes, flying coins, stickers) run from `onEvents(evs, v, ctx, first)` and `tvEvents(evs, v, first, rerender)`, never from the render.
- **Watermarks:** each event fires once. The phone uses the shell's `lastEvent`; on the TV each module keeps its own `seen` seq.
- **`first` is the reload / late-join guard:** on the first state message the watermark jumps to the newest seq and nothing replays. Arm on the lead-up, not on "first time I see it", or the genuine first event (night 1) is swallowed (§8).
- The TV draws a placeholder before any state arrives. Skip event bookkeeping for that draw, or a screen that joins mid-game replays the last ~30 events.

## E2. morph, never innerHTML, for anything that updates
- `morph(el, html)` (app.js) walks the new HTML against the live DOM **by index**. It replaces a node only when its tag or key (`id` / `data-key`) differs, and otherwise patches the attributes and text that differ.
- Plain `innerHTML` is only for screens that are built once: the connecting screen, the landing page, one-off overlays.
- **To restart something on purpose, change its key** (`data-key`). That makes it a new element, so its entrance plays.
- **To freeze a subtree, use `data-keep="<id>"`.** morph leaves it entirely alone while the id stays the same. Uses: clocks, the Ma Sói sky, dice that just rolled, stamps.
- **`data-own`:** the children are drawn by script (a QR code, a canvas), so morph doesn't clear them.
- **Index matching can't reorder.** Inserting or removing an earlier sibling replaces every later keyed sibling, which restarts their animations. Give lists that change length a stable container per item, or append at the end; don't insert at the front.

## E3. Animations continue, never restart
- **Entrances start "elapsed ago":** stamp the first time the element appears (`born(key)`), and on later renders emit `animation-delay:-<ago>ms`. Drop the animation once it has landed (`animation:none` after its duration).
- **Positive delays** (start 1.4 s from now) must still be counted from the stamp, not from the render.
- **Clocks:** `A.tbar` / `A.ring` key the element by its clock (`data-key` = end + total) and freeze it (`data-keep`), so the bar drains once, smoothly.
- **Continuous motion** (big screen only, D5: Unô's spinner, Tranh Kể's carp, Ma Sói's sky) is computed from time: the angle or position is `f(now)`, driven by rAF or a canvas. A re-render resumes it mid-motion; it never jumps.
- **Moves are FLIPped by key:** cards and pieces carry `data-k`. `CardTable.withMotion` records positions before the morph and animates every moved element after it. New pieces fly in from `data-from`; leaving ones fade as `data-leave` ghosts.
- **Test it:** force a re-render mid-animation (`window.__fake.broadcast()`, or another player tapping). Nothing may replay, jump or blink.

## E4. Never disturb what the player is doing
- morph never overwrites the value of the focused input. Inputs that re-render (Mật Mã's clue, Tranh Kể's story) restore the caret.
- While a gesture is running (a zoom drag, an alter drag), `renderNow` defers the render and marks it `stale`.
- Scroll survives only because the scroller element is kept. Don't rebuild scrollers.
- One player's tap never moves anyone else's screen (back to the waiting room is per phone).

## E5. Effects are self-contained
- **Overlays don't block, don't break, don't linger.** They remove themselves, ignore taps (`pointer-events:none`), are kept 8 px inside the screen, and honour `prefers-reduced-motion`.
- **An effect never breaks the layout.** If a screen shake pushes the button bar off screen, use a local jolt instead (Bầu Cua shakes the mat, not the screen).
- **Effects queue; they don't stack.** Splashes queue. A sequence is staggered (bowl lifts → dice thud → lightning → shout → coins), and any clock that runs during a long effect is extended by its length.
- **Who hears it:** with a TV in the room (`quiet = !tvMode && v.tvs`), phones stay silent for other people's moves and sound only for your own move or a hit on you. The TV gets the show.

---

# Part 4 · How a QA pass runs

Every new game gets exactly this sequence (Nam's rule). Each pass ends with a batch of fix tickets that are done before the next pass starts.

0. **Functional QA.** The engine sim (`test/<id>-sim.js`) proves the rules: legal and illegal moves, scoring, every way to win, clocks, leaving, and hundreds of bot games that all end.
1. **Nam Ngu pass 1:** play it from the seat against Part 0 and Part 1.
2. **Design audit:** every screen against Part 0 and Part 2 (D1–D9), and the code against Part 3.
3. **Nam Ngu pass 2:** play it again, fresh, as if the earlier passes never happened.

**How to play it**
- Walk the game **in order**, like a real evening: landing → create or join → lobby → first hand or turn → every kind of moment (your turn, waiting, the big plays, the showdown or resolution, being out, game over) → back to the lobby.
- Do it twice: as a phone with a big screen in the room, and again with no big screen.
- **Measure, don't guess.** Pixel measurements, shots and recordings beat claims. When something can't be checked from what you have, say so.

**What a pass looks at**
- Every scene shot on a 390×760 phone, the worst-case 390×650 phone (§4b) and a 1600×900 TV, at the smallest and the largest table.
- Every state is shot, including the waiting states after other players act. A missing state is a finding.
- One phone recording and one TV recording of a whole game.
- A forced re-render mid-animation, and other players acting while I watch every running or finished animation on my screen (§8).
- The edges of a real evening: spectators, busted players, late joiners, reconnects and reloads.

**The assessment, question by question** (a pass answers each):
- **Essential?**
  - Is anything on screen that doesn't help this moment?
  - Is any information shown twice?
  - Is any label longer than an icon and two words?
- **Readable?**
  - Can I read every word on a phone held casually, and on the TV from the sofa?
  - Does text hold its contrast on the art?
- **One screen?**
  - Does it fit 390×760, and 390×650, without scrolling?
  - Is anything I need hidden behind a panel?
- **Consistent?**
  - Is the bottom row fixed, with each button in its slot in every state?
  - Do the buttons look like buttons and the status like status?
  - Is the clock where it always is, saying what happens at zero?
- **Space?**
  - Does anything touch something else?
  - Is anything cramped, or is space wasted?
  - Does the important thing get the room?
- **Agency?**
  - Am I ever stuck with nothing to do and no clock?
  - While I wait, is there always something to watch (§0)?
- **Informed?** (§3)
  - Do I always know what I can do, what each button will do and what it costs?
  - Do I know what the others just did, and what it means for me?
  - Can I track my economy: what I have, have put in, can lose, just won or lost?
  - Do I know my chances well enough to make a real decision?
- **Fair?**
  - Does anything feel rigged, unclear, or like the UI works against me (a covered clock, hidden info, bots, being skipped, misclicks)?
- **Feedback?**
  - Does every action answer visibly, from the actor, and does every element travel from where it was to where it goes (§4)?
  - Do impactful actions get impact on the right level of the ladder (§0b)?
  - Is there a sound for every move?
- **Fun at the right time?**
  - Strategic game: is it calm enough to think?
  - Simple game: is it playful enough? What on screen could come alive (P2, emergent fun)?
- **Is it over?**
  - Is there a point where the winner is realistically known? Can the others end it there (§0a)?
- **Learnable?**
  - Does the practice round teach enough to join a real game (§0c)?
- **Calm?**
  - On a phone, does anything still move when nobody does anything (D5)?
  - Does any animation replay, jump or blink when something unrelated updates?
  - Does a reload replay effects?
- **Faithful and original?**
  - Real rules, Nam's table customs, our own names and art.
- **The show?**
  - Is the TV staged for the room?
  - Do results tell the story and move on by themselves?

**The report:**
- a verdict per standard;
- a numbered backlog, worst first: P0 blocks play, P1 Nam would complain at the table, P2 polish; each ticket with its shots, the problem as a player sees it, and what Nam expects (quote the rule);
- what feels great (keep it);
- what couldn't be checked.

Group the tickets into fix batches.

*When a rule here changes, update this file in the same commit as the code.*
