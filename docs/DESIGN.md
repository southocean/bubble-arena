# Bubble Arena: design principles

This is the design language for every Bubble Arena game, distilled from **Pháo Nổ**, the game we tuned longest. Use it for every new screen; when a screen breaks a rule here, either fix the screen or change the rule here on purpose.

Read with:
- [NAM-NGU.md](NAM-NGU.md), the tester persona: research and copy the classic apps, understand why, be faithful to the rules.
- `.claude/skills/frontend-design/` is Anthropic's frontend-design skill (Apache-2.0, unmodified). Use it for aesthetic judgment: ground the look in the subject, spend boldness in one place, and keep copy plain.
- `.claude/skills/game-ui/` is our workflow skill. It holds the checklist that applies this doc to a change.

The ideas borrowed from Mahjong Stars' design doc are the harness, not the look:
- tokens, not ad-hoc values;
- height-driven responsiveness;
- a rule that every effect degrades gracefully;
- an audit habit: only document what actually ships, and flag drift instead of hiding it.

---

## 1. Who and where

- **Phones in portrait, held casually.** This is the primary target for every game, including card games whose classic apps are landscape. A TV or laptop in landscape is optional, as the shared table.
- **Friends in one room.** Phones stay quiet when a big screen watches: sounds and splashes for others' moves play only on the TV.
- **Vietnamese games speak Vietnamese** (Tá Lả, Sâm). Pháo Nổ and Poker use English plus Vietnamese table talk.

## 2. Tokens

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

## 3. Layout: the phone screen has fixed zones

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

## 4. Components (reuse them, don't restyle per game)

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

## 4b. Cards and tables

- **One card face everywhere a card is small** (table piles, rules sheets, seats, logs): the rank and suit fill the card (`.pc.tc` / `.pc.xs`: rank ≈ 50% of the card width, suit ≈ 42%, a big suit bottom-right). Never a tiny index in an empty card. "10" gets a narrower setting so it never runs under the next card.
- Examples in rules sheets sit **on their own row** as the same cards as on the table, never inline in a sentence.
- Markers (the newest throw, an eatable card) are glows or outlines, never a `transform`, so nothing jumps when they come and go.
- Table surfaces are painted swatches (`art/tables/`) **stretched** over the table, never tiled; a texture that tiles visibly is replaced, not patched.

## 4c. Results

- Two scopes, two screens: the hand first, then the overall ranking, which starts from the previous totals, pops each +/−, ticks the totals, then slides rows (inside the board) into the new order and reacts to rank changes.
- Every result is a mood, not a coloured label: medals for places, confetti in the winner's row, a festival for Ù, rain for móm.
- Results can always be tucked away to look at the table.
- A game without a fixed length ends from the result screen (host, two taps) on a final screen: ranking, a chart of every score hand by hand, who pays whom (Swish, no amounts: the table decides what a point is worth).

## 5. Motion and feedback
- **Auto-pressed buttons wear their clock**: `class="btn timed"` + `Arena.ring(end, total)` (ring round the edge, seconds in the corner). Used by DRAW, Next hand, Sẵn sàng / Ready, Back to waiting room. Action-row buttons share one size (64 px, 1.2em).
- **Same button, same slot.** A button that appears in more than one state keeps its slot in all of them; the state-specific buttons fill the rest of the row (Unô!: left slot always, `un-row` = fixed slot + `un-right` grid).
- **Never lock the player.** Between hands there is always a button (Next hand → Waiting for …), auto-tapped by the clock; the hand starts once everyone is ready. A tap-to-reveal ritual auto-reveals after 1 to 2 s.
- **Impactful actions get impactful visuals, scaled to the impact.** `CardTable.shake(1–3, onMe)` shakes the table (a red edge flash when it hits you), `CardTable.slam(sel, level)` punches a card down with a shock ring. See NAM-NGU §0b for each game's list.
- **Every game has sound.** Shared table sounds live in the sound kit in app.js: `snap` (card on felt), `deal`, `flip`, `chip`, `chips`, `chipsWin`, `knock` (check), `fold`, `thump`, `wild`, `shout`.

- **Every action is seen.** A card that moves in the game moves on screen, from where it was to where it goes (FLIP on `data-k`; new cards fly in from their owner's seat via `data-from`). Payments fly as coins. A draw flies a card back from the deck. Nobody should need a log.
- **A move flies from the player who made it.** Cards slide from the actor's hand or seat, never from the receiver.
- **Heavy faces don't animate.** When a painted card becomes a plain one (hand → table), fly a copy of the painted face and fade it out over the plain card; only `transform` and `opacity` animate.
- **Animations play once.** Re-renders happen all the time (timers, other players' taps). Anything with an entrance animation must survive a re-render: compute how long ago it started and continue (`animation-delay: -elapsed`), or drop the animation once it has landed. Test this by forcing a re-render mid-animation.
- **Never linear.** Use `cubic-bezier(.25,.9,.35,1)` for moves, a springy `cubic-bezier(.2,1.4,.5,1)` for pops, and `cubic-bezier(.3,1.6,.5,1)` for slaps. Durations are 0.2–0.3s for taps, 0.5–0.7s for card flights, 1–1.5s for celebrations.
- **Celebrations are layered and escalate.** A normal win gets a splash and a sound. Ù or tới trắng adds confetti and a crown. A humiliation (móm, cóng) gets a grey rain cloud, a sad sound and its own splash. It's for fun, and it's part of the game.
- **Rank changes get a reaction after they are shown:** a cheer for whoever climbs, a groan for whoever falls.
- **Degrade gracefully.** Honour `prefers-reduced-motion`. Effects must never block input (`pointer-events: none` on all overlays except modals).

## 6. Copy

- Minimal. The rules live in the rules sheet, not on the table. "X threw, Y may eat it" is noise when a glow says it.
- Use the game's own words (Ăn, Bốc, Đánh, Hạ, Gửi, Bỏ lượt, Báo 1). Don't translate the Vietnamese games.
- Never use an em dash in game text. Never leave a line ending in one word alone. No trophies, history or tracking in the UI.
- An action keeps its name everywhere: the button "Gửi" gives the label "gửi".

## 7. The harness (how we keep it consistent)

1. **Scenes** (`test/shots.html?scene=…`) run the real engine behind a fake WebSocket. Every state worth reviewing has a scene.
2. **Shots** (`node test/shots.mjs <dir>`) capture every scene on a 390×760 phone and a 1600×900 TV. Every UI change re-shoots its game, and the shots are **looked at** before shipping.
3. **Recordings** (`REC=talaphone node test/record.mjs out.mp4`) play a whole hand with real taps, for motion QA.
4. **Engine sims** (`test/*-sim.js`) assert the rules (e.g. Tá Lả: throws stay with the thrower, piles level, every pile ends at 4).
5. **The gallery artifact** shows every screen and video, numbered, so Nam can QA with references (#t07…).
6. **Nam Ngu** reviews against [NAM-NGU.md](NAM-NGU.md) before Nam sees it.

## 8. Known drift (flagged, not yet fixed)

- Poker keeps its own action panel (`.pk-btns`); bring it to the 64px Pháo standard when it is next touched.
- Pháo Nổ's turn list is one scrolling row; with 6+ players the last chips go off-screen.
- The big-screen sizes use `vw`; very wide or short screens are untested.

*When a rule here changes, update this file in the same commit as the code.*
