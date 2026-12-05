# Đồng Tâm (`dongtam`)

The silent rising-cards game for 2–4 players (genre: The Mind). Nobody talks. Everyone holds cards from 1 to 100 and the whole table lays them onto one pile, the lake, in rising order, in real time, with no turns. Cooperative: the table wins or loses together. Built 5 Dec 2026.

Files: `games/dongtam/{engine.js, ui.js, dongtam.css}`, `test/dongtam-sim.js`, `test/scenes/dongtam.js`, `test/rows/dongtam.mjs` (shots `dt01…dt60`, recording scene `dtrec`), art in `art/dongtam/`.

## Research: The Mind (Wolfgang Warsch, NSV 2018)
- 100 cards, 1–100. In level n each player is dealt n cards. Play in ascending order with no communication and no turns.
- **Levels:** 2 players 12, 3 players 10, 4 players 8.
- **Lives** start at the number of players, plus **1 throwing star**.
- **Rewards** for clearing a level: 2 → star, 3 → life, 5 → star, 6 → life, 8 → star, 9 → life. At most 5 lives and 3 stars.
- **Mistake:** a card played while someone holds a lower one costs a life. Every player discards all their cards lower than the played card, face up.
- **Throwing star:** anyone can raise a hand to propose it. If everyone agrees, each player discards their lowest card face up.
- **The ritual:** before each level everyone puts a hand on the table to "concentrate", and anyone can call a pause the same way.
- What makes it work is the shared silence and the counting in your head. It ends on a "we did it" or on a groan, never on a ranking.

## Our names
- **Lives** are *sen* (lotus flowers, `art/dongtam/life.webp`).
- **The star** is the *chuông* (a temple bell, `calm.webp`). Striking it is *Gõ chuông*.
- **The pile** is *mặt hồ*, the lake.
- **A mistake** is *Vỡ nhịp!* (the beat breaks). The thrown cards go *Ra hồ*.
- **A level** is a *màn*. A level with no mistake is *hoàn hảo*.
- The mascot is a lantern spirit whose mood follows the table: calm, sweating when a card is close, cracked on a mistake, cheering on a clear.

## Rules as built
- **Players:** 2–4. **Lobby option** *Số màn*: *Ngắn* (the default: 2p 8, 3p 6, 4p 6 màn) or *Đủ* (the real 12 / 10 / 8).
- **Start:** sen = number of players, 1 chuông.
- **Sync** (each màn): the cards are dealt; each phone shows its lowest card glowing with a ripple. *Touch it* to be ready (✓ on everyone's seat). When everyone has touched, or after 9 s, the table counts **3 · 2 · 1** (2.4 s, a beat with every ✓ shown) and play starts.
- **Play:** no clock. A phone can lay only its **lowest card**, shown as one big tap target; the rest of the hand is small beside it. The server orders plays by arrival.
  - A correct play lands on the lake. The engine records it as a close call, with its margin to the lowest card still held by anyone else.
  - **Vỡ nhịp:** a card laid while anyone holds a lower one costs 1 sen. Every lower card still held is thrown out face up (shown with whose it was), in a 3 s beat with a crack, a shake and a buzz. Play then resumes. At 0 sen the game is lost.
  - A play that is stale (the card is no longer yours, or it lands during a beat) is dropped quietly. Laying a card that isn't your lowest returns *Đặt lá nhỏ nhất trước*, but the UI never offers it.
- **Gõ chuông:** anyone holding cards can strike it while they have a chuông. Play pauses and everyone else answers *Đồng ý* or *Thôi*.
  - If all agree, a 0.9 s beat shows every ✓ and rings the bell (stage `agreed`; `due()` holds only its clock, `needed()` is empty). Then −1 chuông, and each player throws out their lowest card face up (a 2.8 s beat). The pile top does not change.
  - The vote clock cancels at zero, so its ring sits on **Thôi** (labelled *Hết giờ: huỷ chuông*).
  - One *Thôi*, the striker striking again, or 10 s with no answer cancels it. The `calmNo` event says why (`why: 'no' | 'back' | 'clock'`, plus `by`, the striker), so every cancel pops a reason: *Thôi* + the name, *Huỷ chuông* on the striker, or *Hết giờ* on the plate.
  - A player with no cards cannot strike it: the bell button is disabled, and the engine refuses (`Bạn hết lá rồi`).
- **Clear:** when every card has been laid, the màn clears (3.2 s). A perfect màn sends up lanterns. The reward lands unless the cap is reached or it was the last màn. Then the next màn is dealt.
- **Win:** clear the last màn. **Lose:** 0 sen. A game also ends if fewer than 2 players are left, or when the host ends it.
- **The AFK net:** silence is the game, so there is no turn clock.
  - After 25 s of silence the phones show a corner badge, *Hết giờ: lá nhỏ nhất tự đi*.
  - At 55 s the lowest card on the whole table plays itself, marked *tự đi*. That play is always correct, so the net never costs a life; it only unsticks the table.
  - In the bot sims nobody waits on it (it fires about 0.5 s per 3,600 games).
- **Away players:** an offline player gets a bot after 10 s (the server rule). `needed()` lists the players who are holding cards (play), haven't touched (sync), or haven't voted (vote).
- **Bots** lay their lowest card after 0.9 s + 0.23 s × (gap from the pile), times lognormal noise (σ 0.2).
  - So a gap of 3 comes almost at once and a gap of 50 waits about 12 s. A bot alone with cards plays after 0.5–1 s.
  - Bots answer the chuông with *Đồng ý* (92%). A bot strikes it at most once a màn, when the màn is big or only 1 sen is left.
- **End screen:** the màn reached, a track of every màn (hoàn hảo / cleared with N vỡ / broke here / not reached), the 3 **closest calls** (*Sát nút nhất*: X laid 17 while Y held 18), the **biggest blunder** (*Vỡ to nhất*: who laid what over whose card, and the gap), and **who laid the most** (*Đặt nhiều nhất*).

## Sim (300 bot games per seat count and run, `node test/dongtam-sim.js`)
| run | 2p | 3p | 4p |
|---|---|---|---|
| short (default) | win ≈ 50–53%, avg màn 6.9 / 8 | win ≈ 47–50% | win ≈ 41–46% (6 màn; was 69–72% at 5) |
| full | win ≈ 18–25% | win ≈ 9–12% | win ≈ 11–16% |

Re-run after the no-cards-no-chuông rule (pass 3): short 51 / 48 / 46%, full 19 / 10 / 15%, unchanged within noise.

- Cracks per game: 2.5–4.2 in short runs, 3.7–5.1 in full runs.
- Seats are even (cards laid and cracks per seat within noise).
- A 4p short game takes a median 3.8 min with bots only. A 4p full win takes a median 5.8 min.
- Invariants checked every step: the pile always rises, and held + laid + thrown out = players × màn.
- Bots are tuned "tense but winnable". Humans who read each other's pauses should do better than bots on short runs.

## Decisions
- **Only the lowest card is playable.** In The Mind you must always play your lowest anyway. One giant tap target keeps your eyes on the table, and nobody can misplay with a fat finger.
- **The calm power doesn't move the pile top.** The thrown cards are out of the game. The next card only has to beat the last laid card, as in the box game.
- **The AFK net plays the table's lowest card, not the idle player's.** Playing the idle player's card could crack the lake and punish a thinking pause. The table's lowest is always safe and keeps the tension.
- **Short runs by default.** At a party, 8 / 6 / 6 màn fit in 3–5 minutes. The full run is there for the real challenge. 4 players short was 5 màn at first, but bots won 69–72% of those (only 5 cards each in the last màn); persona pass 1 asked for 6, which gives 41%, in line with 2p and 3p.
- **Sounds:** `plop` (a water drop) when a card lands on the lake, `templeBell` for the chuông (struck, agreed, rung); both were added to the app.js kit for this game. The rest come from the shared kit (crash/megaBoom, thump, flip, crackers, win…).
- **Moments sit beside the pile, never on it.** The crack, the vote, the chuông and the clear move the pile to the left of the lake (still readable) and stand a solid plate beside it, sized by the lake's height. On a crack the cracked card stays in view, red, with the crack on it and the culprit's face; the lower cards fly out of their owners' seats (or your hand) into the plate, named ("Bạn" for yours). *Ra hồ* hides while a plate shows the same cards.
- **Who cracked it is loud:** the culprit's seat flashes red, the culprit gets the strongest jolt and buzz, those who lost cards a lighter one, everyone else a nudge.
- **The big screen** opens a lotus on each seat as it touches in, sends a ripple over the lake that comes slower and slower as the silence grows, and its spirit sweats when anybody's card is close (`view().hot`, big screen only: the phones only react to their own card).
- **Layout fixes from persona pass 3:**
  - The plate keeps 8 px from the lake frame (`max-height: calc(100cqh - 16px)`).
  - Plate captions are never under 11 px, and the voter faces are bigger.
  - The rest of the hand stays on one row up to 7 cards (a grid whose columns shrink).
  - All three action buttons share the icon-over-label layout (*Thôi* has ✋).
  - The phone end head uses the 74 px art at every height, so the win line fits one row. The biggest crack with "+N lá" stays on one line.
  - Big screen: seats have a fixed height and both columns are top-aligned, so a seat going *hết lá* moves nothing. The clock sits under the lake, 8 px clear, with a 2.3vh label. *Ra hồ* is scaled up with the owner's name under each card. The end hero is centred with a bigger spirit.
