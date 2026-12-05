# Nhà Ma (`nhama`)

The haunted-house exploration game for 3–6 players (genre: Betrayal at House on the Hill), a lean party version. Heroes explore an old Vietnamese villa room by room, pick up items and omens, and an omen wakes the ghost: whoever found it is possessed and plays the ghost, alone against everyone else. Built 5 Dec 2026.

Files: `games/nhama/{engine.js, ui.js, nhama.css}`, `test/nhama-sim.js`, `test/scenes/nhama.js`, `test/rows/nhama.mjs` (shots `nh01…nh61`, recording scene `nhrec`), art in `art/nhama/` (see its WISHLIST.md and PROMPTS.md).

## Research: Betrayal at House on the Hill (Avalon Hill, 2004; 3rd ed. 2022)
- **Explore:** players move through a house built tile by tile. Stepping through a door into the unknown draws a room tile and ends movement; the room's symbol draws an Item, an Omen or an Event card.
- **Stats:** four traits (Speed, Might, Sanity, Knowledge) on a dial per character, with a skull at the bottom. Before the haunt nobody can die. Tests roll special dice with faces 0, 0, 1, 1, 2, 2, as many as the trait.
- **The haunt roll:** after each omen, roll 6 dice; below the number of omens found, the haunt begins. A scenario book then names a traitor (often the one who revealed it) and each side reads its own secret goal.
- **The haunt:** traitor vs heroes, both with a goal; the traitor gets monsters.
- **Why it works:** the house is a different map each time, the slow dread of omens piling up, and the twist that a friend turns on the table. **Why it is long:** 50 haunt scenarios with separate rule books, four stats, lots of reading (60–90 min).
- **Apps / digital versions:** the official app is a companion (haunt texts, timers), Tabletop Simulator copies the board as is. Neither solves a portrait phone.

## What we kept, what we cut (essentialism)
- **Kept:** tile-by-tile exploration (the new room lands where you step, its card), the 0/1/2 dice, a stat track with a skull, omens raising the haunt chance, the traitor from the revealing omen, a race to an end.
- **Two stats, not four:** 💪 **Sức** (duels with the ghost) and 🙏 **Tâm** (events, the prayer). Speed is a fixed reach of 2 rooms (the kid 3, the key +1); Knowledge folded into Tâm.
- **One haunt, no books:** the possessed one is the ghost; the heroes light incense at the altar. Everyone knows both goals, shown as one race on top: nhang vs hồn.
- **A fixed house plan:** 10 cells (4×3 minus the two top corners), the Sảnh fixed at the bottom; the other nine rooms are shuffled and land where somebody steps. It fits a phone without scrolling or zooming, and every tile has four door gaps (the art), so doors only close at the outer walls.
- **No death:** a caught hero wakes in the Sảnh with half their Sức (the ghost gets a soul). Nobody sits out (NAM-NGU §0).
- **The ghost moves after every hero** so the ghost's player is always busy and the threat is real at any table size.
- **Phones:** one tap on a big tile moves (§5a: the tiles are ~90 px and well apart). Status lives in the top strip, the seats and the house; the moment plays in a plate over the house; the TV shows the same, bigger.

## Our names
Heroes: **Bác sĩ, Bà nội, Nhóc, Sư thầy, Thợ ảnh, Học sinh**. Rooms: Sảnh, Bàn thờ, Phòng ngủ, Phòng tắm, Bếp, Thư phòng, Gác xép, Sân vườn, Giếng, Cầu thang. Items: Đèn pin, Lá bùa, Chìa khoá. Omens (điềm gở): Chuông đồng, Búp bê, Gương vỡ. The haunt is **Ma ám!**, the possessed one **bị nhập**; incense **nhang**, souls **hồn**; dawn **Gà gáy**.
The omens lean on Vietnamese folk belief: the doll is a *hình nhân thế mạng* (an effigy that dies in your place), the mirror a *gương bát quái* (turns evil back), the bell a temple bell.

## Rules as built
- **Players:** 3–6, each dealt a distinct hero. **Lobby option** *Giờ đi*: 30s (default) / 60s / Tắt. At zero the turn plays itself (the bot move).
- **Heroes** (Sức / Tâm, knack): Bác sĩ 4/4, at the start of his turn +1 Sức to everyone in his room (up to their start); Bà nội 2/6, +1 die praying; Nhóc 4/3, reach 3; Sư thầy 3/6, duels with Tâm; Thợ ảnh 3/4, +1 die in duels; Học sinh 4/4, loses at most 1 Sức per duel. Stats run 0–8 on the track.
- **Rooms and cards:** Bàn thờ, Phòng ngủ, Phòng tắm hold an omen; Bếp, Thư phòng, Gác xép an item; Sân vườn, Giếng, Cầu thang an event. One of each item and omen exists; 3 of the 8 events come up.
  - Items: Đèn pin +1 die in duels; Lá bùa +1 die praying; Chìa khoá +1 reach.
  - Omens: Chuông đồng +1 die praying; Búp bê: once, when you would be caught, Sức stays 1; Gương vỡ: once, when the ghost duels you, you win and it is stunned.
  - Events: a test (roll the stat, need 3 or 4: +1 / 0 on success, −1 on failure), a gift (+1), or the cold wind (everyone −1 Tâm). Outside duels nothing goes below 1.
- **A turn (exploring):** tap a lit room within reach to walk there (ends the turn), or a lit dark cell next to one (with a step to spare) to open a new room: it lands there, its card resolves (a 3.2 s beat), the turn ends. ✋ Xong ends the turn without moving.
- **The haunt dice:** each omen before the haunt rolls 6 dice. First omen: ≤ 4 wakes it (≈ 23%); second: ≤ 6; the third always does. The finder is possessed: their hero vanishes with their items, the ghost rises in that room.
- **The haunt:** the turn goes hero, ghost, next hero, ghost…
  - **Ghost turn:** fly up to 2 open rooms. Landing on heroes (or 👻 **Vồ** where it is) duels each hero there: the ghost rolls 4 dice, the hero rolls Sức (+ items). A hero who loses drops the gap in Sức (at most 2). At 0 the hero is caught: +1 hồn, they wake in the Sảnh at half Sức. A hero who wins stuns the ghost: it loses its next turn. Ties do nothing.
  - **Hero turn:** walk (or open a room), then at the altar 🙏 **Cúng** (roll Tâm + items: 4+ lights one nhang, 8+ two), or with the ghost ⚔️ **Đánh** (the same duel, to stun it). The ghost standing on the altar blocks prayers unless it is stunned. Acting ends the turn; you can act without walking.
- **Win:** the heroes at the target nhang, or at dawn (10 rounds into the haunt, a round being every hero once); the ghost at the target hồn. Targets by number of heroes: 2 → 5 nhang / 4 hồn, 3 → 6 / 6, 4 → 6 / 7, 5 → 6 / 8 (tuned by the sim). The last prayer or catch plays out before the end screen.
- **Leaving:** a leaving hero is skipped (targets shrink but never below what is already won); the traitor leaving hands the heroes the game; the host can end it.
- **Beats:** every moment (a room and card, the haunt dice, Ma ám!, a duel or a pounce, a prayer, a stunned ghost, dawn) is an engine beat: `needed()` is empty, moves are refused, `due()` holds its end, the view carries the moment and `moAgo`.

## Sim (600 bot games per table, `node test/nhama-sim.js`)
| table | heroes win | (of which dawn) | ghost wins | turns (median) | haunt starts at turn | est. length* |
|---|---|---|---|---|---|---|
| 3p | 54% | 19% | 46% | 31 | 6 | 8 min |
| 4p | 54% | 4% | 46% | 37 | 7 | 9 min |
| 5p | 53% | 1% | 47% | 38 | 7 | 9 min |
| 6p | 58% | 0% | 42% | 38 | 6 | 10 min |

\* 12 s per human turn plus every beat. With a real table talking it over, expect 15–20 minutes.
- The haunt usually comes after 7–8 of the 10 rooms are open.
- Early seats become the traitor a little more often (they open more rooms before the haunt); the traitor is still spread over every seat.

## UI
- **Phone:** top strip: before the haunt the dread meter (omens found glow, the missing ones are dashed slots, then what the next omen's dice must beat: 🎲≤4 / ≤6 / chắc chắn; the chip reddens and pulses at two) + dark rooms left; at the haunt the race, 🕯️ nhang sticks in a gold chip vs 👻 hồn wisps in a red chip, and 🐓 rounds to dawn all through the haunt; Luật (a ? at the haunt) · the others (hero, name, 💪 / 🙏, items at 22 px beside the stats; the possessed shows the mask; up to 4 in a row, 5 others in two rows of 3) · the house (tiles, walls on the outer edges, tokens with a 💪 badge at the haunt and a mirror/doll mark, the ghost; lit targets, the open rooms out of reach dimmed; red on the ghost's turn; the altar burns its sticks; the react button in the empty top-right corner) · my hero with the two stat tracks, knack and items (the ghost's player sees the goal and the tactic: *Bắt N hồn · Đứng ở Bàn thờ: chặn cúng*) · the row: ✋ Xong fixed left, one short status line or 🙏 Cúng / ⚔️ Đánh / 👻 Vồ on the right. The turn clock is the corner badge.
- **The table holds until the dice land:** the engine applies a moment at its start and keeps `mo.before` (incense, souls, omens, the ghost, every hero's Sức/Tâm/place/items). The screens draw those until each result shows (the card, the prayer total, each duel's verdict), then switch on a timer: chips, altar sticks, tracks, seats and tokens change on the beat.
- **Moments** play in an opaque plate over the house: the new room and its card (an omen before the haunt has a red footer, *Gieo xúc xắc ma ám…*); the haunt dice with whose roll; Ma ám! is the possessed player's own (their face shakes, cracks and turns into the mask, then *Bắt N hồn* in the first person; the others read *X bị nhập* and the heroes' goal, and see X's seat face turn into the mask), and the ghost pulses on its tile when the plate goes; an attack waits 600 ms so the swoop shows first; duels one row per hero, dice shrinking to stay on one row.
- **Juice (§0b):** footsteps for a walk, a whoosh for the ghost; a card: draw + flip, an omen adds a gong and a white flash (shake 1); the haunt: megaBoom + ghost + howl, red flash, shake 3, a long buzz on the possessed one; a hurt hero: claw, shake 2 on the victim; caught: megaBoom, shake 3 + buzz on the victim; a stunned ghost: pow + boing; a prayer: temple bell, +2 adds confetti; dawn: the rooster.
- **TV:** the house big in the middle (tiles up to 23.5vh), heroes down both sides with big 💪/🙏 numbers, vertical tracks and big items, the race on top, the turn and clock at the bottom; the same moments staged bigger.
- **End:** title by outcome (no orphan word) with who lit the last nhang or caught the last soul; the race fills in stick by stick; the bars fill in the order the night went; then the story: who woke the ghost, most nhang, best ghost fighter, most caught, most rooms opened. Về phòng + Ván nữa.

- **Pass 2 (persona):** the ghost is a presence: drawn inside its tile at ~1.4× a hero token with its 🎲4, pulsing on its turn; on the ghost's own phone the rooms with heroes in reach glow red with a claw mark, empty reachable rooms keep a thin outline. The ghost's seat shows the ghost, hồn caught vs the target (wisps), its room and 💫 when stunned; on the TV it is a big portrait panel. From the haunt on the house stays haunted: a cold tint on the rooms, red fog in the dark, a slow mist. The dread meter waits for the haunt roll to land. The ghost's winning phone reads gold *Bạn thắng!* with confetti; losers get a grey/red head. After walking, the button the clock will press wears the ring (Cúng / Đánh / Xong); otherwise the corner badge. The react button hides while a plate is up. TV plates are ~80% of the house; the TV top chips are bigger. The end's race bars fill in the order the night went (one row, nothing twice).

- **Pass 3 (final):** the ghost's seat is just the ghost, the name and 💫 (the race chip carries the souls); the ghost floats above the heroes it haunts, who step to the lower left of its room; the claw sits behind them in a corner; empty soul slots are faint dashed ghosts; on the phone the rows grow with the stage height (tiles up to 1.3× tall); TV: the ghost's portrait from the haunt on, centred; token badges are big numbers; each stat shows once (big numbers, no tracks on the TV seats). nh23 is a spectator's view of a ghost win.

## Known gaps
- The TV end race lost a stick to compositing while the drop animation held its end state (`both`); the drops now fill `backwards` only.
- The track slots use `--nhp`, not `--p`: style.css registers `@property --p` as a percentage (the turn clock), which turns any `--p` into 100%.
- Not QA'd by Nam Ngu yet (the three passes are next).
- No dedicated sounds (uses the shared kit: ghost, howl, gong, templeBell, rattle, claw, rooster…).
- Art nice-to-haves from the wishlist (fog puff, event icons) are drawn in CSS or left out.
