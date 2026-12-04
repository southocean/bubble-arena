# Nội Gián

Hidden-traitor team-mission voting game, 5–10 players, original theme: a band of **nghĩa quân** in old Việt Nam plans five **phi vụ** (raids) on the quan phủ; some of them are **nội gián** (moles). Vietnamese UI only.

Files: `games/noigian/engine.js` (rules, `window.NoiGian`), `games/noigian/ui.js` (`window.NoiGianUI`), `games/noigian/noigian.css` (`.ng-…`), `test/noigian-sim.js`, `test/scenes/noigian.js`, `test/rows/noigian.mjs` (shots `i01…`), art in `art/noigian/`.

## Rules as built

| Người | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|
| Nội gián | 2 | 2 | 3 | 3 | 3 | 4 |
| Đội (phi vụ 1–5) | 2 3 2 3 3 | 2 3 4 3 4 | 2 3 3 4* 4 | 3 4 4 5* 5 | 3 4 4 5* 5 | 3 4 4 5* 5 |

\* phi vụ 4 at 7+ players needs **2 Phá** to fail.

1. **Deal** (`deal`): everyone holds **Vai** to see their side; nội gián see each other on that card. Đã xem (30 s clock, the button wears it), then the first team.
2. **Team** (`team`): the **Chỉ Huy** (★ token; starts on a random seat, moves one seat after every proposal) taps faces to pick exactly the phi vụ's size, then **Chốt đội**. Optional clock `talkSec` (0/60/120): at zero the team is filled at random (Chỉ Huy first) and sent.
3. **Vote** (`vote`): everyone (team included) votes **Theo / Không**, secretly; a seal shows who has voted. Final once cast. Optional clock `voteSec` (0/30/60): missing votes count as Theo.
4. **Reveal** (`reveal`, 4.2 s): all tokens land at once. Strictly more Theo than Không → the team goes; otherwise (ties too) rejected, reject counter +1, next Chỉ Huy. **5 rejects in a row → Nội Gián win.** A team that goes resets the counter.
5. **Mission** (`mission`): team members secretly play **Thành** or **Phá**; Nghĩa Quân can only play Thành (the engine refuses Phá). Same clock as the vote (`voteSec`): missing cards are Thành.
6. **Flip** (`flip`, 1.3 s + 1.15 s per card + 2.9 s): the cards are shuffled and turned one by one; result stamp, the route node turns jade/red.
7. **3 Thành phi vụ → Nghĩa Quân win; 3 failed → Nội Gián win.**

### Original twist: Mật Thư (option `letter`, on by default)
After phi vụ 2 and phi vụ 3 resolve (and the game goes on), the Chỉ Huy of the next round receives a sealed **Mật Thư** and reads one other player's side. Only the reader sees it (on screen for 4.5 s, and kept on their held Vai card for the rest of the game); everyone sees who was read (a letter mark on that face). Nobody can be read twice; you cannot read yourself. 45 s clock: at zero a random player is read. Then the same Chỉ Huy picks the team. It gives the loyal side two hard facts in the second half, but the reader can lie about what they saw, and a nội gián can get the letter too.

### Leaving
A player who leaves keeps the seat but acts by themselves (Đã xem, Theo, Thành); the Chỉ Huy token skips them; if a whole side is gone, the other side wins.

## Screens
- **Phone** (390×760, no scroll): top = the route (five nodes with team size, ✓/✗ + Phá dots when done, "2 Phá" tag kept beside the dots, the current one glowing) + `?`; bar = brass coin + Chỉ Huy name + reject pips (Bác ●●○○○); the oval war-map table with faces in seat order (you at the bottom, next seat on your right), Chỉ Huy token, team banner + gold ring, ✓ seals, vote tokens, letter marks; the middle shows the moment (team slots, vote progress, stamp, the two cards to play, the flipping cards, the Mật Thư). Under the table, the **vote history strip**: one row per voted proposal, newest first (phi vụ number, Chỉ Huy with the coin, the team, ✗ + who said Không, then Bác / Đi / ✓ / ✗ + Phá), with the Mật Thư reads ("A → B") as rows in between; three rows show, and when there are more the earlier phi vụ fold to the team that went ("+N bác") and the rest scrolls. Bottom row: **Vai** (hold) always in the left slot; the moment's buttons (Đã xem · Chốt đội · Không/Theo · Nộp thẻ · Mở thư) or a one-line status that says what comes next; the clock bar above when there is one.
- **Big screen**: one 16:9 stage on `map-bg.webp`; the five phi vụ sit on the map's clearings; faces along the map's bottom and top edges in seat order; the moment in a paper panel under the route; the log top-left: the last three proposals, newest first, each on two lines (number, Chỉ Huy with coin, team, result; then ✗ and every face that said Không), older ones fold to "+N đề cử trước"; the Mật Thư reads in their own box under phi vụ 5; reject pips by the fortress. At 9–10 players the faces shrink so tokens and coins keep clear of the next face.
- **End** (phone and big screen alike): who won and why, both sides listed, the five phi vụ (leader with the coin, team with Phá players ringed red, the ✗ voters, ✓/✗ + Phá; every turned-down proposal as its own Bác row with its team and all its ✗ voters), highlights (most trusted, the mole never caught / kept hidden, most Phá, most Không, letters; a tie names everyone tied, a tie of more than three drops the line). Về phòng (30 s) + Ván nữa pinned to the bottom.

## Juice
Vote reveal: tokens pop on every face at once, stamp slams (Bác shakes harder on the 4th, the 5th rocks the table). Flip: each card turns with a flip sound; a Phá thumps, slams with a shock ring and shakes. Result stamp (solid paper; on the phone the card labels fade as it lands; phi vụ 4 at 7+ says "1 Phá · cần 2") + node fill; success coins/crackers, failure explosion + shake. Phones stay quiet when a TV is in the room (except your own moments: your turn to lead, your card to play, your letter).

## Design decisions
- Votes are final (like Ma Sói's Chốt) to keep the reveal honest and simple.
- Missing vote = Theo (keeps the game moving; Không would let an absent player drive rejects towards 5).
- Every phone looks the same: no role colour anywhere outside the held card.
- Bots: a loyal bot weighs every way the nội gián could be seated against the record (its own side, its letters, at least as many nội gián on a failed team as Phá; a nội gián on a team mostly plays Phá), picks the cleanest faces, and votes Không on a team that carries more risk than one it would pick itself. Nội gián leaders bring one nội gián and clean-looking loyal faces. 600 sims: Nghĩa Quân win ~43–50%.
- Nghĩa Quân tapping Phá: the card looks the same on every phone and just shakes (no words, no toast), so nothing leaks over a shoulder. The engine still refuses Phá from Nghĩa Quân.
- History on the phone (no TV needed): the vote history strip (every voted proposal with its ✗ voters, the Mật Thư reads), faces under each finished route node, Phá dots on the node, and the last voted proposal's Theo/Không token on every name tag. The TV log and both end screens draw the ✗ voters too; a team that went is coloured by its phi vụ (✓/✗ + Phá).

## Decided (were open questions)
- Votes stay final once cast: changing them would let the last voters read the table and makes the reveal less honest.
- The Mật Thư always goes to the next Chỉ Huy (not to the player who was read): simple to explain, and the reader is the one who must then pick a team with what they learned.
- No clock on Thành/Phá when `voteSec` is 0: a stuck player can be removed by the host (they then play Thành by themselves). Tables that want pace turn on a vote clock, which also times the cards.
