# Nỏ Thần

Hidden-loyalty team-mission game with special roles, 5–10 players. It plays like the hidden-role team-quest games (the family of The Resistance and its role-based successor), but everything here is our own: the theme, the names, the roles, the text and the art. **Never use the source games' names or role names** (no Merlin, Percival, Morgana, Mordred, Assassin, Avalon, Arthur, Lady of the Lake). Vietnamese UI only.

**Theme:** the Âu Lạc legend of King An Dương Vương, the spiral citadel **Cổ Loa** and the magic crossbow (**nỏ thần**) made with the Golden Turtle's claw. The walls kept collapsing every night until the Golden Turtle helped. Spies of nhà Triệu are among the builders.
- **Phe Âu Lạc** (loyal, jade/gold) vs **Phe Triệu** (spies, dark red/black).
- **Five vòng thành** (rings of the spiral citadel) are the five missions. A team goes to build one ring. Each member secretly plays **Xây** (build) or **Phá** (sabotage). Âu Lạc can only play Xây.
- **3 rings built:** Cổ Loa stands, but the Triệu side gets one last chance (below). **3 rings collapsed:** Triệu wins at once.

Files: `games/nothan/{engine.js, ui.js, nothan.css}` (`window.NoThan`, `window.NoThanUI`, classes `.nt-…`), `test/nothan-sim.js`, `test/scenes/nothan.js`, `test/rows/nothan.mjs` (shots `nt01…`, recording scene `ntrec`), art in `art/nothan/`.

## Start from Nội Gián
games/noigian is the same core loop, already built and polished through many reviews: team pick, the secret vote, the reveal, secret cards, the flip, the route, the vote-history strip, the end screen and bots. **Fork it** into games/nothan with new names and classes, then add what is new. Keep Nội Gián's hard-won decisions unless the new theme or the roles need something else:
- final votes;
- a missing vote counts as Theo;
- no role colour outside the held card;
- the history strip;
- the suspenseful reveal order.

Don't copy the Mật Thư; this game's twist is the roles.

| Người | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|
| Phe Triệu | 2 | 2 | 3 | 3 | 3 | 4 |
| Đội (vòng 1–5) | 2 3 2 3 3 | 2 3 4 3 4 | 2 3 3 4* 4 | 3 4 4 5* 5 | 3 4 4 5* 5 | 3 4 4 5* 5 |

\* At 7+ players, ring 4 only collapses with **2 Phá**.

The leader is the **Lạc Tướng** (token). It moves one seat after every proposal. **5 rejected teams in a row → Triệu wins.**

## The roles (what is new)
Always in the game:
- **Rùa Vàng** (Âu Lạc): the Golden Turtle's envoy. At the deal, sees every Triệu face. Must help without being found out.
- **Trọng Thủy** (Triệu): the spy prince. Knows his teammates like every Triệu, and makes the last-chance guess.

Added by default at 7+ players (lobby option "Mỵ Châu & Rùa Giả": tự động / bật / tắt):
- **Mỵ Châu** (Âu Lạc): sees two faces wearing the turtle's gold glow. One is the real Rùa Vàng, the other the **Rùa Giả**, and she can't tell which.
- **Rùa Giả** (Triệu): a sorcerer posing as the turtle's envoy. Shows up as a glowing face to Mỵ Châu.

Everyone else is **Quân Âu Lạc** or **Gián Điệp**. All Triệu see each other, and Rùa Vàng sees all of them.

## Last chance: Trọng Thủy tìm Rùa Vàng
When Âu Lạc builds 3 rings:
1. Every role on the Triệu side is revealed to everyone, so the table knows who is hunting.
2. Trọng Thủy taps one Âu Lạc face. The Triệu players can talk; the clock is 90 s, and if it runs out a random Âu Lạc face is picked.
3. The pick is staged slowly: the face is spotlit, then the drum, then the card turns.
   - **Hit:** Trọng Thủy steals the claw of the nỏ thần, and Triệu wins.
   - **Miss:** Âu Lạc wins, and Rùa Vàng is revealed with a cheer.

This turns the loyal win into a second game. Rùa Vàng must steer the table without being obvious, and everyone else can try to act like the turtle to protect them.

## Design notes for the builder
- The **held card** (Vai) shows the side, the role art, one line on what the role knows, and that knowledge itself:
  - Rùa Vàng: the Triệu faces;
  - Triệu: their teammates, with Trọng Thủy marked;
  - Mỵ Châu: the two glowing faces.
  The deal must make each role feel special on its first view, and keep it short.
- **Bots:**
  - A bot playing Rùa Vàng steers with its votes but sometimes votes "wrong" so it doesn't look perfect.
  - A bot playing Trọng Thủy guesses from the record, e.g. who voted against teams with spies.
  - Sim target: Âu Lạc wins about 45–55% before the last chance, and the last chance hits about 25–40%. Print both.
- **Rules screen:** short and in Nam's tone. Explain the five rings, voting, Xây/Phá, the four roles in one line each, and the last chance.
- **Art:** in art/nothan/ (WISHLIST.md, PROMPTS.md, cut .webp). It may still be arriving while you build: use CSS placeholders and wire the art in when the files appear.

## As built (Dec 2026)

### Research and why each choice
- **The family it comes from.** The Resistance (5 missions, team sizes per table, 5 rejects lose) and its Avalon variant (Merlin sees the spies; Percival sees Merlin and Morgana and can't tell them apart; the assassin gets one guess when the loyal side wins). Rùa Vàng = Merlin, Mỵ Châu = Percival, Rùa Giả = Morgana, Trọng Thủy = the assassin. The table sizes, Triệu counts and the "ring 4 at 7+ needs two Phá" rule are the published Resistance/Avalon numbers, unchanged, because they are balanced by years of play.
- **How the apps show it (ProAvalon, BGA Avalon).** Both make the assassination its own phase: the spies are revealed, the assassin picks with everyone watching, and there is a clear "the assassin is choosing" banner. Copied: the Triệu roles turn face up on the seats, the aim (crosshair) is public, and the reveal is staged. Not copied: their text log of the choice; the big screen tells it with the spotlight, the drum and the card instead.
- **Mỵ Châu only from 7 by default.** Avalon advice is to add Percival/Morgana at larger tables; at 5–6 a Triệu spent on Rùa Giả leaves too little Phá power. "Tự động" does that; Bật/Tắt override it.
- **Hunt clock takes the aim.** If the clock runs out, the face Trọng Thủy is aiming at is used; with no aim a random Âu Lạc face. A hunter who has made up his mind is never punished by the clock.
- **Role cards only on the held card** (Nội Gián's rule: no side colour outside Vai). The hunt plate shows the claw, the strike turns a parchment card to the shot face with the role pill, the end head shows seal-built (Âu Lạc), the claw (Triệu by the hunt) or seal-collapsed (Triệu by rings/rejects), and the rules use neutral emoji emblems.

### Rules as built
- 5–10 players; Triệu 2/2/3/3/3/4; Rùa Vàng and Trọng Thủy always; Mỵ Châu and Rùa Giả on Tự động (from 7), Bật or Tắt in the lobby. The rest are Quân Âu Lạc and Gián Điệp.
- What each role sees: Rùa Vàng sees every Triệu (not their roles); the Triệu see each other with roles; Mỵ Châu sees two glowing faces (Rùa Vàng and Rùa Giả); Quân and the TV see nobody.
- Deal → team (Lạc Tướng picks) → vote (hidden, tie = reject, 5 in a row = Triệu) → mission (Âu Lạc can only Xây; cards turn with the Phá last for suspense) → result. 3 collapsed = Triệu win at once.
- 3 standing = **Cơ hội cuối**: the Triệu roles pop onto their seats; Trọng Thủy (or another Triệu if he left) taps an Âu Lạc face to aim (tap again to drop), then Chỉ mặt. 90 s clock. Strike: spotlight 1.1 s, drum 2.2 s, card turn, stamp. Hit = Triệu, miss = Âu Lạc.
- Optional clocks: team 0/60/120 s, vote 0/30/60 s (off by default).

### Sim (test/nothan-sim.js, 1200 bot games)
- Âu Lạc build three rings: **54%** (target 45–55). Last chance hits Rùa Vàng: **32%** (target 25–40). Final Âu Lạc: 37%.
- By size (3 rings · final): 5: 60·39, 6: 59·38, 7: 57·37, 8: 52·34, 9: 51·40, 10: 44·34. Seats 44–50%.
- Bot Rùa Vàng votes "wrong" 35% of the time; bot Trọng Thủy scores faces from the record (votes against spy teams, picks of clean teams) with noise.

### QA notes
- The big screen's five rings sit on bg.webp's painted clearings; the top one drops by the cover crop so it stays on screen. The seat row skips the x bands under rings 1 and 5.
- style.css has global `.nt` and `.tr` classes that clash with this game's prefix and side class; nothan.css resets both where they bite.
- The record scene (ntrec) uses Nam + 6 bots: the game needs 5+.

### QA pass 1 (Nam Ngu): what changed
- **Phone table:** a size container. Seats sit in a band along the table's edge (per-count layouts, the bottom corners kept free for the reaction button), so the middle is one clear rectangle; the plate, the cards and the seats size from the box. A revealed role rides the face's lower edge. Checked with an overlap script at 390×760 and 390×650: no seat, tag, plate, card or stamp touches another.
- **The aim:** electric cyan (no side uses it), a bold crosshair on the face, a dashed line from the hunter's face (measured after each draw), the other faces dimmed. The plate shows only the stakes; the bar says who hunts; the status line says who is aimed at.
- **The strike:** the card waits face down from the start, a big drum beats beside it on the thumps, the plate is dark under the spotlight, the stamp lands on the card. Both draws and the event book a redraw at the stamp, so the status line moves on (and a reload mid-strike works).
- **One status each:** "Chờ N" lines dropped where the ticks say it; Theo, Nộp thẻ and Chốt đội wear the clock as a ring.
- **History:** coin on the leader's face, › before the team, no side stripe, 8 px under the last row, more ✗ faces when the team is small; two rows on a short phone.
- **End:** the unmasking stamp sits on the card's lower edge; highlights wrap to two lines; a short phone folds the turned-down teams earlier and tightens the rows.
- Missing scenes added: a plain Gián Điệp's Vai, Âu Lạc tapping Phá, the hunt after Trọng Thủy left, the hunt at 5 from Rùa Vàng's phone.
- Shared hazard found: bayla.css and oanquan.css register `@property --n` (integer, not inherited) globally, so any other game's `var(--n)` breaks; Nỏ Thần now uses `--ntn`.

### QA pass 2 (Nam Ngu): the climax, space, state
- **The strike is the peak.** Nothing clips: the dim is its own layer that reaches 16 px past the table and fades out, so seats near the edge stay whole. The turning spotlight is a ring behind the chosen face (no sunburst over it), and the crosshair leaves when the strike starts. The history strip hides and the plate grows: a bigger card, the drum beside it, and a final stamp ("Trúng rồi!" / "Trượt rồi!") far bigger than the vote stamps, under the card, never on the face. At the stamp the table reacts on phone and TV: a miss lifts the dark, washes the table jade and gold and rains confetti on every screen; a hit turns the table blood-dark with embers rising.
- **The hunt.** The bar names the hunter's real role (a Gián Điệp who took over is "Cơ hội cuối · Gián Điệp"), and the "Ba vòng đứng vững" pips are gone. The plate is small: the title plus the aim trail (the engine keeps `trail`, the last 8 aims; the plate shows the last 5, the current one ringed cyan, e.g. "Linh → Mít → Linh"). The hunter with no aim sees "Chạm một mặt để nhắm" in the plate. His button always reads "🏹 Chỉ mặt", dimmed until there is an aim. No status names the aim: Triệu see "Bàn nhau: ai là Rùa Vàng?", Âu Lạc see "Giữ mặt tỉnh bơ". The end subtitle uses the hunter's real role too.
- **Space.** The phone panel ends 8 px above the button row (the clock badge floats over its edge), so the table gains the band. The history is sized to what it holds, in whole rows clipped with 8 px under the last row: up to 4 rows on a 760-tall phone, 3 on a 650. When it is empty it shows a dashed slot instead of a sentence. The faces under each ring are gone.
- **The end** folds the turned-down teams only when the page really spills: it draws open, measures, and folds if needed. The highlight grid has as many columns as tiles.
- **State.** The flip books a redraw at its result on phone and TV, so the status, route node and log row follow the stamp. "N/7 đã bỏ phiếu" shows only at 9 or more players.
- **Big screen.** The plate is centred in the painted clearing. Role pills sit on the face's lower edge (as on the phone), larger at 9–10 players. The log faces are bigger. The strike light is aligned to the face.
- **Polish.** The picked mission card lifts inside the plate, clear of its top edge. On the end timeline the leader coin sits on the face's lower right, clear of the ring number.

### QA pass 3 (Nam Ngu, final): the miss reveal, fixed geometry, big screen
- **A miss reveals Rùa Vàng.** The view now carries `rua` during a missed strike and at the end. The shot is already locked by then, so the reveal changes nothing anyone can still do. At the stamp, a second, gold light lands on her seat and her seat rises above the dark. A "Rùa Vàng" pill pops on her face, the stamp's small line reads "Rùa Vàng: Mít", and a cheer plays with confetti. This happens on phone and TV. The end screen gives her a hero slot in the Âu Lạc box (face with rays, pill, name, "X chỉ nhầm, nỏ thần còn đây"). On the phone, the duplicate "Cơ hội cuối" tile is dropped.
- **Nothing jumps at the strike.** The history keeps its place, invisible, so the table and seats don't move. The plate grows only inside the table.
- **The hunt shows the whole record.** On the phone, every ring folds to the team that went plus "+N đéo", up to 5 rows (4 on a short phone). The big screen's log shows one row per ring ("Nhật ký · 5 vòng").
- **Big screen.** The plate sits in the clearing between the top ring and the seat row, centred and height-capped, with at least 8 px clear of every face. The flip cards size from that band. The strike lays out as a big card (about 1.8×) with the stamp beside it, and the drum beats on the right. Every role pill sits on the face's lower edge, and the names are pushed below as one row, at every player count.
- **Strike polish.**
  - The stamp sits at least 8 px above the plate's bottom.
  - A miss gets a clean gold glow with slow rays behind the card.
  - The first line stays lit while the plate is dark.
  - The aim is a thin ring with four short ticks, so the photo stays readable.
- **Copy.**
  - The strike status gives the next step ("Sắp lật bài cả bàn…").
  - In the team stage the phone plate says what is happening and the status says what we are waiting for ("Chờ Lạc Tướng chốt đội"). The bar names the leader, so no name appears twice.
  - "N/7 đã xem" shows only at 9 or more players.
  - The hunter's plate says what happens at zero.
  - The end timeline caps the ✗ faces at 9–10 players, so each row stays on one line.
  - The fifth Đéo gets the big stamp.
- **End fitting** is measured in two steps: first fold the turned-down teams, then show one highlight fewer.

