# Nam Ngu: the tester and the UX rules

Before showing Nam a game screen, play it as **Nam Ngu**: a Vietnamese player who has played these games at real tables and in the big apps for years, and who has no patience for screens that make them think. Nam Ngu QAs every round, critically, as a player: play whole hands, look at every screen and every video frame, and fix what you find before Nam sees it. These are the rules they check against. Part 1 is how Nam Ngu plays and judges; Part 2 is the design language every screen is built with (it used to be DESIGN.md). One persona looks at everything UX.

# Part 1 · Playing and judging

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

## 3b. One screen, no extra panels
- **A game is designed to fit one phone screen (390×760), no scrolling.** If it doesn't fit, redesign the screen (smaller pieces, two columns, less chrome) before anything scrolls.
- **Never open a panel just to see status or information.** Teams, scores, earlier clues, who voted, the log: all on the play screen, compact if needed. Every popup is two extra taps (open, close) and hides the table while it is open. The rules sheet is the only info panel.
- **The one exception: enlarging cards** in card games. Swipe up on the hand to open the big view, swipe sideways through the cards, swipe down to go back to the table. No buttons for it.

## 0. The first crime: never take away a player's agency
- **At no time may a player be locked in a state where they can't do anything, not even for a few seconds.** No dead "Next hand in 7s" with nothing to tap.
- A long result (a card hand's scores) gets a button that moves things along: "Next hand" taps itself when the clock runs out; once tapped, the bar says "Waiting for …" as a status line (not a button), and once everyone is ready the next hand starts at once.
- A short reveal (Bầu Cua's bowl, a flipped card) is a moment to watch: it plays, then the game moves on by itself. No "next" button and no countdown over it (§D4a).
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
- **The thumb zone never moves.** The clock bar sits right above the bottom row of buttons, the buttons are 64px and pinned to the bottom, and while someone else plays, the same row shows who is thinking as a plain status line (`.pk-status`), never styled as a button. No empty space under the buttons, and no clock that jumps between states.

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

---

# Part 2 · The design language

Distilled from **Pháo Nổ**, the game we tuned longest. Use it for every new screen; when a screen breaks a rule here, either fix the screen or change the rule here on purpose.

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
- **Friends in one room.** Phones stay quiet when a big screen watches: sounds and splashes for others' moves play only on the TV.
- **Vietnamese games speak Vietnamese** (Tá Lả, Sâm). Pháo Nổ and Poker use English plus Vietnamese table talk.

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
│ ▬▬▬▬ clock bar ▬▬▬▬ 23s  │
│ [  BIG ACTION  ][ DRAW ] │  fixed bottom bar, safe-area padded
└─────────────────────────┘
```

- **Nothing jumps.** Every zone keeps its height while cards come and go; empty places show dashed slots. A row never wraps to a new line because one more card arrived.
- **The action bar is the thumb zone:** bottom, full width, 1–3 buttons, each **≥ 64px tall** with a 1.2–1.3em label. The primary action is gold; the action that ends your turn is red (Pháo's DRAW, Sâm's Bỏ lượt). Never offer more than 3 buttons at once.
- **Use `100dvh`, not `100vh`.** Pad the fixed bars with `env(safe-area-inset-bottom)`. Size the table with `clamp(min, calc(100dvh - fixed chrome), max)`.
- **Seats:** you at the bottom, the others in turn order round the table (Vietnamese games go counter-clockwise: the next player sits on your right).
- **Messages appear where the eye already is:** on the player's pile or in the middle of the table, never on an avatar at the screen edge.

## D4. Components (reuse them, don't restyle per game)

| Need | Use | Rule |
|---|---|---|
| A clock | `A.tbar(end, total, label)` (bar + seconds) above the buttons; `A.ring(end, total)` around one button | Always a draining bar or ring with the seconds. The label says **what happens at zero** ("Ván sau tự bắt đầu sau"), never a bare "wait 49s". Clocks never live inside a button's text. |
| Buttons | `.btn` (gold), `.btn.ghost`, red for turn-ending | Label = what happens, a verb (Đánh, Bốc, Hạ, Gửi, DRAW). Disabled buttons stay in place, dimmed. |
| Turn banner | `.ph-turn` (gold, pulsing for my turn) | One line big, one line small. |
| Toasts | `A.toast(html)` | One short line, top of the screen; never for something the table already shows. |
| Big moments | `PK().splash(kind, {title, sub, img})` with painted art | They queue, they don't stack. Size escalates with importance (mid < big). |
| Labels on the table | `floatAt(name, text)` | A dark pill on that player's pile; 1–2 words in the game's own vocabulary. |
| Stickers | `stickerAt(name, img)` | Painted reaction by the player's pile (móm, gửi, báo 1). |
| Results | the result panel | A hand result first, then the overall ranking animating into place. Never one table mixing both scopes. |
| Ready | ✓ badge on the player's seat | Never inside a panel that re-renders. |

## D4a. Buttons are for actions (Nam, 4 Dec 2026)

- **A button does one thing when tapped.** Never put status in a button ("Chờ Linh…", "Mỗi đội ≥ 2 người", "Bạn là Trùm", "Chạm thẻ") and never put a status box in the button bar. Status goes where the eye already is: the banner, the table, the hint line above the bar.
- **Not available → hidden, or dimmed only when it is a matter of timing** (Dừng before the first guess, Lật thẻ before a card is picked). If an action can never happen for this player, the button is not there.
- **Short labels: one icon + one or two words, one line.** Every button in a row has the same height and one line of text; a label that wraps is too long.
- **Touch the thing.** If the player acts by touching a card, a tile or a seat, there is no button that tells them to touch it.
- **No "board" buttons.** Information the player needs during play (teams, scores, earlier clues, the log of what happened) lives in the play view, compact if needed. Never behind a Bàn / Bảng / Điểm button that opens a modal.
- **Moments are watched, not clicked through.** A reveal or result animation plays, then the game moves on by itself: no "next" button and no countdown over a result. A clock for the next decision starts only when that decision is on screen.

## D4b. Cards and tables

- **One card face everywhere a card is small** (table piles, rules sheets, seats, logs): the rank and suit fill the card (`.pc.tc` / `.pc.xs`: rank ≈ 50% of the card width, suit ≈ 42%, a big suit bottom-right). Never a tiny index in an empty card. "10" gets a narrower setting so it never runs under the next card.
- Examples in rules sheets sit **on their own row** as the same cards as on the table, never inline in a sentence.
- Markers (the newest throw, an eatable card) are glows or outlines, never a `transform`, so nothing jumps when they come and go.
- Table surfaces are painted swatches (`art/tables/`) **stretched** over the table, never tiled; a texture that tiles visibly is replaced, not patched.

## D4c. Results

- Two scopes, two screens: the hand first, then the overall ranking, which starts from the previous totals, pops each +/−, ticks the totals, then slides rows (inside the board) into the new order and reacts to rank changes.
- **The result tells the story of the game**, not just who won: call back to how it went (every clue and what it found, the best move, who did best, the moment that decided it) next to the final state.
- Every result is a mood, not a coloured label: medals for places, confetti in the winner's row, a festival for Ù, rain for móm.
- Results can always be tucked away to look at the table.
- A game without a fixed length ends from the result screen (host, two taps) on a final screen: ranking, a chart of every score hand by hand, who pays whom (Swish, no amounts: the table decides what a point is worth).

## D5. Motion and feedback
- **Auto-pressed buttons wear their clock**: `class="btn timed"` + `Arena.ring(end, total)` (ring round the edge, seconds in the corner). Used by DRAW, Next hand, Sẵn sàng / Ready, Back to waiting room. Action-row buttons share one size (64 px, 1.2em).
- **Same button, same slot.** A button that appears in more than one state keeps its slot in all of them; the state-specific buttons fill the rest of the row (Unô!: left slot always, `un-row` = fixed slot + `un-right` grid).
- **Never lock the player.** Between hands there is always a button (Next hand → Waiting for …), auto-tapped by the clock; the hand starts once everyone is ready. A tap-to-reveal ritual auto-reveals after 1 to 2 s.
- **Impactful actions get impactful visuals, scaled to the impact.** `CardTable.shake(1–3, onMe)` shakes the table (a red edge flash when it hits you), `CardTable.slam(sel, level)` punches a card down with a shock ring. See NAM-NGU §0b for each game's list.
- **Every game has sound.** Shared table sounds live in the sound kit in app.js: `snap` (card on felt), `deal`, `flip`, `chip`, `chips`, `chipsWin`, `knock` (check), `fold`, `thump`, `wild`, `shout`.

- **Every action is seen.** A card that moves in the game moves on screen, from where it was to where it goes (FLIP on `data-k`; new cards fly in from their owner's seat via `data-from`). Payments fly as coins. A draw flies a card back from the deck. Nobody should need a log.
- **A move flies from the player who made it.** Cards slide from the actor's hand or seat, never from the receiver.
- **Heavy faces don't animate.** When a painted card becomes a plain one (hand → table), fly a copy of the painted face and fade it out over the plain card; only `transform` and `opacity` animate.
- **Plain surfaces are never flat.** Card backs, tiles and panels carry a faint texture or engraving in the game's own world (Mật Mã: an engraved rosette and hatching on the paper), quiet enough not to compete with the words on them.
- **Animations play once.** Re-renders happen all the time (timers, other players' taps). Anything with an entrance animation must survive a re-render: compute how long ago it started and continue (`animation-delay: -elapsed`), or drop the animation once it has landed. Test this by forcing a re-render mid-animation.
- **Never linear.** Use `cubic-bezier(.25,.9,.35,1)` for moves, a springy `cubic-bezier(.2,1.4,.5,1)` for pops, and `cubic-bezier(.3,1.6,.5,1)` for slaps. Durations are 0.2–0.3s for taps, 0.5–0.7s for card flights, 1–1.5s for celebrations.
- **Celebrations are layered and escalate.** A normal win gets a splash and a sound. Ù or tới trắng adds confetti and a crown. A humiliation (móm, cóng) gets a grey rain cloud, a sad sound and its own splash. It's for fun, and it's part of the game.
- **Rank changes get a reaction after they are shown:** a cheer for whoever climbs, a groan for whoever falls.
- **Degrade gracefully.** Honour `prefers-reduced-motion`. Effects must never block input (`pointer-events: none` on all overlays except modals).

## D6. Copy

- Minimal. The rules live in the rules sheet, not on the table. "X threw, Y may eat it" is noise when a glow says it.
- Use the game's own words (Ăn, Bốc, Đánh, Hạ, Gửi, Bỏ lượt, Báo 1). Don't translate the Vietnamese games.
- Never use an em dash in game text. Never leave a line ending in one word alone. No trophies, history or tracking in the UI.
- An action keeps its name everywhere: the button "Gửi" gives the label "gửi".

## D7. The harness (how we keep it consistent)

1. **Scenes** (`test/shots.html?scene=…`) run the real engine behind a fake WebSocket. Every state worth reviewing has a scene.
2. **Shots** (`node test/shots.mjs <dir>`) capture every scene on a 390×760 phone and a 1600×900 TV. Every UI change re-shoots its game, and the shots are **looked at** before shipping.
3. **Recordings** (`REC=talaphone node test/record.mjs out.mp4`) play a whole hand with real taps, for motion QA.
4. **Engine sims** (`test/*-sim.js`) assert the rules (e.g. Tá Lả: throws stay with the thrower, piles level, every pile ends at 4).
5. **The gallery artifact** shows every screen and video, numbered, so Nam can QA with references (#t07…).
6. **Nam Ngu** reviews against [NAM-NGU.md](NAM-NGU.md) before Nam sees it.

## D8. Known drift (flagged, not yet fixed)

- Poker keeps its own action panel (`.pk-btns`); bring it to the 64px Pháo standard when it is next touched.
- Pháo Nổ's turn list is one scrolling row; with 6+ players the last chips go off-screen.
- The big-screen sizes use `vw`; very wide or short screens are untested.

*When a rule here changes, update this file in the same commit as the code.*
