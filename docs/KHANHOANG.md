# Khẩn Hoang

A hex island in the Mekong delta. Players open up land, trade, and build. The first to reach the target score **on their own turn** wins. It takes 3–4 players (2 for testing).

- Engine: `games/khanhoang/engine.js` (`KhanHoang`, state `s.kh`, options `s.khOpts`)
- UI: `games/khanhoang/ui.js` (`KhanHoangUI`), `games/khanhoang/khanhoang.css` (`.kh-`)
- Tests:
  - `test/khanhoang-sim.js` (rules plus 200 bot games)
  - `test/scenes/khanhoang.js`
  - `test/rows/khanhoang.mjs` (shots `l01`–`l48`)

## Rules as built

**Island.** There are 19 tiles:

| Tiles | Terrain | Resource |
|---|---|---|
| 4 | Ruộng | Lúa |
| 4 | Rừng Tràm | Gỗ |
| 3 | Bãi Đất Sét | Đất |
| 4 | Đồng Cỏ | Trâu |
| 3 | Núi Đá | Đá |
| 1 | Đầm Lầy | nothing |

- Number tokens are 2–12 without 7. They are re-dealt until no 6 or 8 sit next to each other.
- There are 9 harbours on the coast: 4 Bến 3:1 and one Bến 2:1 per resource.
- The Ghe Cướp starts on the Đầm Lầy.

**Pieces and costs.**

| Piece | Supply | Cost | Points |
|---|---|---|---|
| Kênh (road) | 15 | Gỗ + Đất | — |
| Làng | 5 | Lúa + Gỗ + Đất + Trâu | 1 |
| Thị Trấn (upgrade of a Làng) | 4 | 2 Lúa + 3 Đá | 2 |
| Thẻ Vận May (card) | — | Lúa + Trâu + Đá | — |

- The bank holds 19 of each resource.
- If the bank cannot pay everyone for a resource, that resource pays nobody. The one exception: if only one player is owed it, they get what is left.

**Setup.** Players place in snake order (1-2-3-4-4-3-2-1). Each places a Làng and then a Kênh touching it. The second Làng pays one card for each tile around it. The distance rule holds: no Làng may stand next to another.

**Turn.**

1. Roll (a Dân Quân may be played first).
2. Every Làng / Thị Trấn on a tile with the rolled number gets 1 / 2 cards, unless the Ghe Cướp is on that tile.
3. Build, trade and play one card, in any order.
4. Hết lượt.

**Rolling 7.**

- Everyone holding more than 7 cards discards half, rounded down. They pick the cards themselves; on timeout the cards are picked at random.
- Then the roller moves the Ghe Cướp to another tile and steals one random card from a player with a building there.
- With **Ghe Cướp hiền** on (the default), players with ≤2 visible points cannot be robbed.

**Trading.**

- **Bank:** 4:1, or 3:1 / 2:1 with a matching Bến.
- **Offer to the table:**
  - The others answer Đồng ý or Từ chối. They can only agree if they hold what is wanted.
  - The offerer taps one player who agreed to make the deal.
  - The offer closes by itself when nobody is able to take it, when everyone refuses, or after 20 s.
  - While an offer is open, nothing else happens except cancel, deal, or ending the turn.

**Thẻ Vận May (25 cards).**

| Card | Count | Effect |
|---|---|---|
| Dân Quân | 14 | Move the Ghe Cướp and steal. Counts toward the army. |
| Điểm | 5 | 1 hidden point, revealed at the end. |
| Đào Kênh | 2 | Two free Kênh. |
| Được Mùa | 2 | Take any 2 resources from the bank. |
| Độc Quyền | 2 | Name a resource; everyone gives you all of theirs. |

- A card cannot be played on the turn it was bought.
- At most one card can be played per turn, before or after the roll.

**Bonuses (2 points each).**

- **Kênh Dài Nhất:** an unbroken path of at least 5 Kênh. Another player's building breaks the path. On a tie, the current holder keeps it.
- **Dân Quân Mạnh Nhất:** at least 3 Dân Quân played, and strictly more than the current holder.

**Options.**

| Option | Values | Default |
|---|---|---|
| Điểm thắng | 8 / 10 / 12 | 10 |
| Mỗi lượt | ∞ / 60 / 90 / 120 s | 90 s |
| Ghe Cướp hiền | Có / Không | Có |

**Clocks.** When a timer runs out, the engine acts for the player:

- Setup pieces are auto-placed.
- The roll happens by itself.
- Discards are picked at random.
- The Ghe Cướp goes to a bot choice.
- The steal is random.
- In the main stage, the turn ends.

`botMove` covers every decision: setup, roll, card, discard, robber, steal, Đào Kênh, building, bank trades, one offer per turn, and answering offers.

## Screens

**Phone.** Everything fits on one 390×760 screen, top to bottom:

- **Player chips:** points, card count, bonus badge. The current player glows.
- **Say row:** the dice, one line about what to do now, and `?` for the rules.
- **The island:** legal targets glow. A ghost piece shows your pick.
- **Hand:** the 5 resources. The same row is the picker for discard, Được Mùa and Độc Quyền.
- **Cost card:** Kênh / Làng / Thị Trấn / Thẻ. A build is lit only when you can afford it and place it. Otherwise the card stays a dim legend, not a button.
- **Card strip:** your Thẻ Vận May on the right. A gold edge means playable; "mới" means bought this turn.
- **Bottom bar:** actions only. A button that is not available is hidden. When nothing is yours to do, the bar shows a `pk-status` line.

**Trade sheet.**

- It opens over the island with two rows, Bạn đưa and Bạn muốn.
- Each give tile shows your rate.
- The button becomes **🏦 Đổi kho** when the pick matches a bank rate. Otherwise it is **📣 Mời đổi**.
- The hint names your actual harbours.

**Offer card.** It shows each player's answer live. The offerer taps a player who agreed.

**Juice.** Every effect plays only on its own event:

- dice tumble
- the rolled tiles glow, and cards fly from the tiles to their owners
- a 7 shakes the island
- the Ghe Cướp sails
- a steal flies a card to the thief, with a red flash and a buzz for the victim
- a piece drops in with a ring in its colour
- trades fly both ways
- bonuses get a label and confetti

**Big screen.**

- The island fills the left; the backdrop is water-bg.
- The side panel shows:
  - big dice and who is playing
  - a scoreboard: points out of the target, cards, cards bought, Kênh length, army, bonus badges
  - either the last 4 events or the open offer
  - one clock

**End screen.**

- The winner and the points table: Làng, Thị Trấn, the bonuses, and the revealed Điểm cards.
- Highlights:
  - the biggest roll payout
  - the most trades
  - who the Ghe Cướp robbed most
  - the best Độc Quyền
- The last 6 moments and a mini final island.
- Về phòng and Ván nữa are pinned at the bottom.
- The big screen shows the same story in three columns.

**Art.** It all lives in `art/khanhoang/`: tiles, resources, tinted pieces, the Ghe Cướp, cards, the water background, and the cover. Every image has a fallback:

- a pattern-filled hex for tiles
- an emoji for resources
- drawn SVG shapes for pieces and the boat
- an emoji card face for cards
- a gradient for the background

## Design decisions

- Piece art is white or grey and gets tinted through an SVG mask. A multiply-shaded copy of the image sits on top, so player colours stay exact.
- The phone shake moves only `.kh-isle`. `CardTable.shake` transforms the whole section, which re-parented the fixed `.pk-act` bar.
- On the phone, the dice slot is empty until the first roll. Blank dice would only be clutter.
- Stolen cards stay private: the view shows the stolen resource only to the thief and the victim. Card kinds that others buy stay hidden.

## Open questions

- Should Bến 2:1 be capped per turn? The bots already limit themselves to 4 bank trades per turn.
- Should "Ghe Cướp hiền" also cover the Dân Quân steal? Right now it applies to every steal.
- A 5–6 player expansion is not built.

## After Nam Ngu QA pass 1

- **Island:** the view box hugs the shore and harbours, and the section now runs down to the bottom bar, so the land is about 20% bigger. Corners and edges have invisible hit areas of 30 px or more, with the glow drawn inside them. Harbours are pills showing the resource icon and the rate.
- **Ghe Cướp:** it parks beside the number, never on it; the number slides left and dims. Robber targets lie under the canals and the houses. During a steal, the victims' houses get a pulsing red ring.
- **Player chips:** a second row shows cards, Kênh length and Dân Quân count. The icon turns gold for whoever holds that bonus. While players still have to discard, their chips show a red "bỏ n lá".
- **Cost tiles and cards:** cost tiles show resource icons with count badges, at most two per row. Each Thẻ Vận May shows a short name under the card, its ×n badge inside the card, and "mới" on cards just bought.
- **Offers:** an offer is written from my seat ("Bạn nhận 2 Trâu · Bạn đưa 1 Đất") and carries its own 20 s clock. While it is open, the turn clock is hidden.
- **Being robbed:** a red edge flash, a buzz, "−1 Đá" on the tile the card left, and the card flies to the thief's chip.
- **Cards landing:** incoming cards are held back, and each count ticks up (a keyed pop) as its card lands.
- **One message per thing:** the say row tells what is happening or what just happened (the newest log line on someone else's turn). The status line tells what to tap. On other players' turns the clock has no label.
- **End screen:**
  - Highlights: the winning move, the biggest roll ("Linh tung 4 · cả bàn nhận 7 lá"), how many 7s and who was robbed most, then Độc Quyền / Kênh Dài Nhất / trades.
  - Moments are varied: at most two robberies and two trades, and the winning move comes last.
  - Column headers are words. Equal points share a place ("Bằng điểm thì chung hạng"). Medals are gold, silver and bronze discs.
  - Về phòng (with the 30 s ring) and Ván nữa are pinned to the bottom.
- **Big screen:**
  - It keeps clear of the host controls.
  - Stats are in words ("12 lá · 1 thẻ · Kênh 3 · Quân 0") at 2.4vh, the clock at 2.2vh.
  - No blank dice before the first roll. It says "Vòng" everywhere.
- **Fairness:** the earlier seat-4 deficit was a counting artefact. The 200-game loop mixes 2-, 3- and 4-player tables, and seat 4 only exists at 4-player tables. Counted per table size, the seats are even. The sim now asserts that every seat is within ±25% of the average (400 four-player and 300 three-player games).

## After the design-principles audit (pass 2)

- Phone section is `100dvh - 66px - act-h` (xuyenviet pattern, `.phone` padding override), so the island is about 12% bigger. Harbour pills keep 8px or more of water from the island edge.
- (Superseded 4 Dec: the offer card no longer has a phone clock bar, so the `.kh-tspace` spacer is gone.)
- Confirm and Mời đổi buttons dim in place (`.dis` + disabled).
- Spacing is 8px throughout: panel padding and gaps, hand, builds, devs. Dev cards are 34px wide (32 when tight).
- Phone text is at least 10px; TV text is at least 2.2vh, including clocks, scores and the end screen.
- One clock wording `clockWord(v)` ("Hết giờ: …") on phone and TV, shown on every turn.
- End table uses full headers (Thị Trấn, Kênh Dài, Dân Quân, Điểm thẻ, Tổng). Moments and highlights go through `nb()`.
- Dev cards only glow or tap when one can really be played (never with the trade sheet open). The Thẻ buy tile is lit only in buy mode.
- Robber targets are stronger (fill .24, stroke .08). Kênh hit stroke is .92 and the edge mid circle r is .46. Label pills are clamped 8px inside the screen. (The react button moved to the island corner on 4 Dec.)

## Final pass (Nam Ngu pass 2 fixes)

- Engine: setup Kênh now counts toward Kênh length (`updateLongest` on the setup canal); the sim asserts it.
- Say row is written from my seat. `youLine()` turns my name into Bạn or bạn, a steal names the card for the thief and the robbed ("Nam cướp 1 Đá của bạn"), and Độc Quyền tells the robbed what they lost.
- Other say-row lines:
  - My open offer: "Mít đồng ý · chạm để đổi".
  - During a 7's discard: "Mít ra 7! Bạn bỏ 4 lá" / "Mít ra 7! Chờ … bỏ bài".
  - A robber move from Dân Quân reads "Dân Quân!", not "Ra 7!".
- Offer card: no header on the phone (the say row says it). Each side shows icon + words once. ✗ is a red badge. The TV offer text is 2.2vh.
- End table:
  - Thị Trấn shows "4 · 8đ"; the bonus columns show "+2đ"; Điểm thẻ shows "1đ".
  - On the TV, the highlights get their own full-width row, so every column fits.
  - The phone mini island is `.kh-mini` (style.css has a global `.mini` with opacity .35). It is bigger and brighter, with a tight viewBox.
- Labels on a chip sit under it, not over it. "Ghe chặn!" picks a spot clear of every house. The clock names the player on others' turns ("Hết giờ: Mít hết lượt").
- Trades: each card flies from its own tile and back, my counts tick in as they land, and "Đổi!" shows after the cards land.
- Spectators: no hand and no cost card; the status line reads "Bạn đang xem · …".

## Nam QA round (4 Dec 2026)

- **Beats (NAM-NGU §5b).** The engine holds `k.beat = { k, at, who }`; while it runs nobody owes a move (`needed` is empty), every move answers "Chờ chút", `due` returns `beat.at`, and `tick` ends it (the server alarm and the recorder's 200 ms tick both drive it; sims and scene rigs tick it when the bots stall).
  - `discard` (`DONE_MS` 900): the last discard (or the last discarder leaving) keeps the 'discard' stage with every chip on "✓ đã bỏ" and the say row "Mọi người đã bỏ bài", then the Ghe Cướp moves. `discardWho` (view) lists everyone who had to drop, so chips show red "bỏ N lá" or green "✓ đã bỏ".
  - `trade` (900): an offer everyone refused keeps its card with every ✗ drawn ("Không ai đồng ý đổi" on the say row), then closes. The toast is gone.
  - `win` (`WIN_MS` 1200): reaching the target (a build, a bought Điểm, a Dân Quân bonus, a turn start) emits `winning`; the piece drops with its ring, "Bạn / Mít đủ N điểm!" lands on the island, the winner's chip (TV: row) glows, a gong; then `finish`.
- **Clocks (§5).** Tung xúc xắc and Hết lượt are `.btn.timed` with `A.ring`; an open offer rings ✗ Huỷ lời mời (offerer) or ✗ Từ chối (answerer); once answered the corner badge reads "Lời mời hết hạn". The phone offer card has no bar any more and `.kh-tspace` is gone. Setup, discard, robber, steal and waiting keep the badge. The TV keeps its bars.
- **Wait slot.** Nothing mine to do: `.pk-wait-row` (dashed, 64 px) with the avatar of who we wait for; the badge sits on its corner.
- **React button.** `<i class="fab-spot">` in the island's bottom-left water (top-left while the trade sheet or an offer card covers the bottom); app.js `placeFab()` parks the full-size button there. The say-row override and its right padding are gone.
- **Lit corners and edges** (`tgDot`): a gold dot, a dark ink ring, a bright outer ring, breathing; edges get a dark line under the bright one. They read on rice fields.
- **Labels on the table.** My card plays, bonuses, "Không ai được gì" and "X cướp!" land on the island's middle (Dân Quân and the robbed label by the Ghe Cướp), never on the say row or the dice. Others' card plays read "Mít: Độc Quyền!". Another player's discard is their chip turning green (no label under the chip). The Độc Quyền victim gets "−N Lúa" on the tile instead of a toast.
- **Discard copy.** Say row "Mít ra 7!" or "Bạn đã bỏ 4 lá"; the button reads "✓ Bỏ bài".
- **The end is staged** (`revealPlan`): rows land (110 ms apart), then every hidden Điểm card turns over on its row (back → face, 700 ms apart, last place first and the winner last) with flip + thump, the Tổng ticks once per card; at `--t0` the island fades up, the moments roll in, the highlights pop, the winner's avatar glows on slow rays. Every delay is `X - var(--el)`, where `--el` is how far the show already is (from the view's `endAgo`), measured once per game so re-renders send the same value and a reload continues mid-show. TV end: bigger rows and cards fill the left column.
- Shots: l26 / l26b / l26c (end: rows, unveiling, settled), l46b, l51 (last discard), l52 (all ✗), l53 / l53b / l54 (winning Làng), l55.

## Nam QA round 2 (5 Dec 2026)

- **Thị Trấn is the top build.** As in the genre, a Làng upgrades once, to a Thị Trấn (2 điểm, 2 lá a roll); nothing goes above it.
- **Two steps on the board (NAM-NGU §5a).** Every corner, edge or tile tap only picks: a ghost piece shows, and another tap moves it (tapping the same spot again no longer confirms). The main slot names what becomes final: "✓ Lập Làng", "✓ Đặt Kênh", "✓ Lên Thị Trấn", "✓ Đặt Ghe Cướp". The left slot is "Huỷ" (clears the pick in setup, free Kênh and the Ghe Cướp; leaves the build mode in main), dimmed until there is a pick. Clocks unchanged: the badge stays (the clock doesn't press the confirm).
- **A new piece drops in its own corner.** The drop used to animate the positioned slot `<g transform="translate(…)">`; a WAAPI transform replaces that attribute, so the piece showed at the island's middle and then jumped. The animation now runs on the inner `.kh-pc` with `transform-box: fill-box`.
- **Points are impactful (§8).** A Thị Trấn grows out of its Làng (`growTown`): the old village swells, flashes and fades, the town grows from 35 % with an overshoot, two shock rings, sparks (`burst`), coin + chipsWin, "Thị Trấn! +1 điểm" on the piece, the score on the chip / scoreboard swells (`popPts`). A Làng gets "+1 điểm" and the pop; a bonus (+2) gets a bigger burst at the chip and a bigger pop; a bought Điểm shows "⭐ +1 điểm" with sparks to its buyer only.
- **Labels sit on what they name**, clamped inside the game view (never under the header); build labels sit just above their piece.
- **The big screen's dice tumble** like the phone's, from further away (`khTumbleBig`); the TV redraws as soon as the roll event arrives (it had drawn before the event, so its dice never got the rolling class).
- **Phone water** is the TV's painted lotus water (`water-bg.webp`, no painted border), turned river-blue with a `mix-blend-mode: color` wash so it stays quiet under the island.
- Shots: l56 / l56b (pick, moved pick), l57 / l57b / l57c (Thị Trấn grows, phone and TV), l58 (TV dice mid-roll).
