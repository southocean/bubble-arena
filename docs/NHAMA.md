# Nhà Ma (`nhama`)

Betrayal at House on the Hill (2nd edition) for phones, 3–6 players. Rebuilt on 24 Dec 2026 to follow the original; the lean version before it (one ghost, incense at the altar) is in git before that date.

| File | Holds |
|---|---|
| `games/nhama/data.js` | rooms, items, omens, events, tokens, monsters, heroes and their trait tracks |
| `games/nhama/stories.js` | the 50 haunts as data, and the omen × room chart that picks one |
| `games/nhama/tales.js` | each haunt's text: title, intro, the traitor's whisper, both endings |
| `games/nhama/engine.js` | the rules; needs data.js and stories.js loaded first |
| `games/nhama/ui.js`, `nhama.css` | phone and big screen |
| `test/nhama-sim.js` | bot games: `node test/nhama-sim.js [games per story] [story]` |
| `test/scenes/nhama.js`, `test/rows/nhama.mjs` | screenshots `nh00…nh71`; scenes are found by letting bots play a real game until the moment comes |
| `trial/nhama.js` | the practice round: story 1 with stacked dice (`g.rig`, used nowhere else) |

Every text is `[vi, en]` in these files, so the screens are `data-raw`; `i18n/nhama.js` holds only names, lobby words and refusals. All prose is our own; the original's scenario books are copyrighted. Rules and numbers follow the original.

## Rules as built
- **House:** three floors of 5×4 cells. Start: Sảnh, Hành lang chính, Cầu thang lớn (ground), Đầu cầu thang (up), Đáy hầm (basement). Other rooms are drawn from a pile when somebody steps through a door, turned so the door fits. The Grand staircase leads up. The basement opens through the Basement stairs, or by falling.
- **Traits:** Tốc độ (steps), Sức mạnh (fights), Tinh thần, Trí tuệ. Dice show 0, 1, 2. The player throws them, one at a time or all at once. At most 8 dice.
- **Before the haunt:** nobody dies. A room with a card ends the walk: item, omen or event. Each omen: roll 6 dice; under the number of omens found, the haunt starts.
- **The haunt:** omen × room picks the story. The story sets who turns traitor (or nobody, or in secret, or everyone for themselves), each side's steps, the monsters and what the house does each round. Each side sees only its own mission; the big screen shows neither.
- **Fights:** same trait on both sides, higher total wins, the difference is the damage. A beaten monster is **stunned** and loses its next turn, unless this story lets it be killed. The attack button says which ("hạ được" / "chỉ choáng").
- **Why not:** `view.block` lists what cannot be done here and the reason (needs an item, already tried this turn, wrong room). The room panel shows the first with 🔒, the ⋯ sheet shows all.

## Where it differs from the original
- 15 rounds after the haunt starts (some stories fewer), then the story says who wins.
- The house always leaves a door to open. Rooms a mission needs come up early, or open by themselves after three rounds.
- No haunt by round 13: midnight strikes and it starts.
- The dead stay as spirits: each turn, +2 dice for a friend.
- A floor stops at 20 rooms.

## Balance
`node test/nhama-sim.js 150` on all 50 stories (7,500 bot games, 24 Dec): no crash; no hang; explorers win between 15% and 89% depending on the story (story 8 is the easy one). Story 50, everyone for themselves: no seat is favoured. `node test/nhama-leave.js 1500` plays with people leaving: no crash. Bots do not talk or plan together, so real tables will differ.

## Known gaps
- In story 41 the invisible traitor can still give the room away by opening a new one: the map shows it.
- Haunt objectives and numbers are simplified to fit one engine; the scenario book has many one-off rules.
- Not played on real phones yet.
- No sounds of its own (the shared kit).
