# Xuyên Việt: design notes

## The idea
A route-building train game on our own map of Việt Nam (plus Viêng Chăn and Phnôm Pênh). Collect coloured train cards, claim routes between cities, connect the cities on your secret tickets. Phones hold the hand, the tickets and a tappable map; the big screen is the board everyone watches fill up.

Files: `games/xuyenviet/engine.js` (rules, map data, bots), `ui.js` (phone, TV, end, juice), `xuyenviet.css`; `test/xuyenviet-sim.js`; shots `test/scenes/xuyenviet.js` + `test/rows/xuyenviet.mjs` (letter `v`).

## The map
- 34 cities placed from real latitude/longitude (x = (lon−102)·28.8, y = (23.6−lat)·30, a 360×456 board), a few nudged so labels don't collide. Viêng Chăn and Phnôm Pênh are drawn as diamonds (abroad).
- 63 links = 75 route sides: 12 doubles (mostly the north–south line: Hà Nội–Ninh Bình–Thanh Hóa–Vinh, Huế–Đà Nẵng, Quảng Ngãi–Quy Nhơn–Nha Trang, TP.HCM–Cần Thơ…), lengths 1–6, 8 colours + grey (xám = any one colour). 176 cars on the whole board.
- 36 tickets. Points = shortest path in cars when ≤ 12, else 12 + 0.7 per extra car; fixed: Hà Nội–TP.HCM 20, Lào Cai–Cà Mau 22, Đà Lạt–Huế 9.
- Hoàng Sa and Trường Sa are drawn as island dots with their names.

## Rules as built
- Cards: 8 colours × 12 + 14 Đầu Máy (wild) = 110. Five face up; whenever 3 face-up are Đầu Máy the row is discarded and redealt (up to 4 tries, so a deck full of Đầu Máy can't loop).
- Start: 4 cards and 3 tickets each, keep at least 2 (all at once, no turn order).
- A turn is one of:
  - **Draw 2 cards** (face up or from the deck). A face-up Đầu Máy is the whole turn; the second card may not be a face-up Đầu Máy.
  - **Claim a route**: pay its length in one colour (any colour on grey), Đầu Máy fill in. Doubles: one player can't own both sides; with 2–3 players only one side of a double can be used at all.
  - **Draw 3 tickets**, keep at least 1.
- Cars: 40 each (options 30 / 40 / 45). A turn that ends with ≤ 2 cars left starts the last round: everyone, that player included, gets exactly one more turn.
- Scoring: route 1/2/4/7/10/15 for length 1–6; each ticket + if connected, − if not; Đường dài nhất (longest continuous trail, edges counted once) +10, ties share.
- The game also ends if the table is stuck (no cards to draw, no ticket left and nobody can pay for anything) for a full round (every player passes in a row).
- Clock (turnSec 0 / 45 / 60 / 90, default off): a turn that runs out draws 2 from the deck; a ticket choice that runs out keeps the cheapest (at the start: the 2 cheapest).
- Leaving: the player's routes are freed; one player left ends the game.

## Decisions
- **Payment is auto-picked** (bestPay: the colour you have most of, fewest Đầu Máy) and shown as −n badges on the hand; tapping another colour or Đầu Máy cycles the payment. One tap on the map selects and zooms, Chiếm claims.
- **Ticket completion is private during play.** Only you see your ✓; the others learn at the end. The TV never says who finished a ticket.
- **Blocks are seen only by the victim** (a claim that makes one of your tickets dearer or impossible: a toast and a shake on your phone). Everyone sees all blocks in the end timeline.
- Feed lines: `🚆 X chiếm A – B · +N`, `⏰ X hết giờ: tự rút 2 thẻ`. Others' deck draws are hidden (the feed says "rút 2 thẻ"); face-up draws are public, as at a real table.
- **Default turnSec 0**: a train game turn is a think; the clock is for tables that want pace.
- With 176 cars on the board and up to 5×40 in hands, a 5-player game ends by the board filling or by the stuck rule; the sim checks every game ends (200 bot games, avg ~125 turns).
- Bots: keep cheap tickets that share cities, chase the cheapest missing link of their open tickets, draw colours they need, and take extra tickets only when everything is done and they have cars to spare.

## Screens
- **Phone (390×760, one screen):** player strip (name + score; cards · tickets · cars with icons; fits 5 players with 2-digit counts) → the map (paper art under an SVG; your tickets over the south-east sea, compacting at 5+ / 8+ / 13+ tickets; the last move pill top right) → a strip with ? (or ⤢ when zoomed) and the card row (deck tile counts the deck only; at the start the ticket offer takes this strip) → hand by colour (band in the route's exact colour + symbol, count in the corner) → the action bar. Not your turn: the last move in the feed's words ("Bạn…" for mine) above the pk-status line, no buttons. Routes are picked only when zoomed: the first tap zooms in where you tap (250ms viewBox tween, overlays fade), then a tap goes to the nearest free route by distance to its curve (hit stroke 14 units, about 29 px), so the right side of a double wins; ⤢ zooms out. Your tickets sit between Hoàng Sa and Trường Sa (49% to about 85% of the map): up to 4 show; past that the 3 that matter most (just hurt or done, tapped, open) plus "+N vé nữa", which opens every ticket in two columns over the map. A block or a finished ticket floats its word on the ticket itself (no toast). The action bar has one fixed height in every state (a 32 px line + a 64 px row), so the map never moves. Shots assert that both islands (names and dots) are in sight on every unzoomed map.
- **Colours:** card colours Đỏ, Cam, Vàng, Xanh lá, Xanh dương, Tím, Trắng, Đen. Player colours sit outside that palette (pink, cyan, lime, brown, lilac); owned routes are thicker, solid, dark-edged with windows.
- **Juice is queued:** paid cards fly to the route → cars drop → points pill → block toast / ticket done; a reshuffle of 3 Đầu Máy animates the old row out and the new in; the last-round banner waits its turn. A fresh route is hidden by CSS until its drop, so a later re-render never replays or blinks it.
- **TV:** players with score bars and cars left on the left, the big map centre, the card row, ticket deck and the "Vừa xong" feed on the right. Claims drop cars in one by one with a points pill; last round banner. The map is cropped to the routes plus Hoàng Sa and Trường Sa, labels about 18px.
- **End:** "X thắng!", rank rows whose chips count in one by one (cars, each ticket ±, the +10 star), the selected player's map (phone: tap a row; TV: cycles through each player's map) and "Những khoảnh khắc", a timeline of the big claims, blocks and finished tickets. Phone end: Chặng N chip per row, the selected player's tickets with ✓/✗ and the longest route, city names on the end map, a rain medal for last place; Về phòng (30s) and Ván nữa pinned at the bottom beside the reaction button.

## Message types
Moves are `draw`, `build`, `tickets`, `keep` (and `pass`, refused while you still have a move; turns with nothing to do pass by themselves). Not `claim`: the room server takes `claim` for "take a seat" before the game sees it (the sim now checks that the reserved types are refused by the engine).
- Feed draws: "Mít lấy 1 Vàng ngửa, 1 lá úp", "Mít rút 2 lá úp", "Mít lấy 1 Đầu Máy ngửa" (deck cards are only counted). The last round logs "🏁 Linh còn 2 toa"; the TV feed writes BMT for Buôn Ma Thuột.
- The zoom survives your turn starting. A tapped ticket pulses its two cities and lights their names. A finished ticket of 12+ gets confetti and the fanfare; a shorter one gets the chip and the float only. The TV last-round pill sits over the map's top-right sea, so the seats never move.
- Recording: `XuyenVietUI.recGapFor` paces GEN_AUTO (draw 700, keep 1000, tickets 1200, build 2200 to 2560 by length, so cards fly, cars drop and points pop before the next move). xvrec (4 players, 30 toa) takes about 200 s on the TV and 240 s on the phone (worst of 60 seeds: 216 / 266 s), well inside the 420 s limit.
