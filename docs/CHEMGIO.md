# Chém Gió

A party writing game for 3–10 players, in the genre of Quiplash. Our own names, rules text, prompts and art.
Engine `games/chemgio/engine.js` (state `s.cg`, global `window.ChemGio`), UI `games/chemgio/ui.js` (`window.ChemGioUI`),
CSS `games/chemgio/chemgio.css`, sim `test/chemgio-sim.js`, scenes `test/scenes/chemgio.js` (recording scene `cgrec`),
rows `test/rows/chemgio.mjs` (`cg01…`, big screen `cg50…`).

## Research: the reference game and why it plays the way it does
- **The real flow (Quiplash 2 and 3, Jackbox):** two scoring rounds plus a final ("Last Lash"). In each round every player gets
  two prompts on the phone, and each prompt goes to exactly two players, so every prompt has two answers and nobody sees the
  other answer. Then the prompts go up on the TV one at a time as a head-to-head: the two answers, unsigned. Everyone except
  the two authors votes on the phone. The votes show as each voter's face landing on the answer; the authors are named
  only after the vote. Points scale with the share of votes, round 2 is worth double, and taking every vote is a
  "QUIPLASH" bonus. Identical answers are a "Jinx": no points for either. A player out of time gets a "Safety Quip" (a
  canned answer, worth less). The final: one prompt for everyone, everyone answers, everyone gives several votes spread
  over the answers (not their own), and the reveal climbs from the fewest votes to the most.
- **Why it works, and what we kept:**
  - *Two prompts each, each prompt shared by two:* everyone writes the same amount, everyone gets on stage twice a round,
    and every head-to-head is a fair duel. Kept exactly: the prompts go round a circle (prompt j to seats j and j+1), so
    the count works for any table size from 3 to 10 (n players, n prompts, 2n answers).
  - *Anonymity until the vote is in:* people vote for the line, not the friend, and the unmasking is the laugh. Kept, and
    staged as the big moment: the loser's name comes first, the winner's last, with the crown, a gold plate and the points
    (see "The show" below).
  - *Authors don't vote:* otherwise every duel is 1–1 before it starts. Kept.
  - *Votes as faces landing on the answer:* the room sees who liked what, which is half the fun. Kept as roses, each
    carrying the voter's face, flying onto the bubble one by one.
  - *Round 2 double:* keeps the leader from running away; late jokes matter. Kept (100 → 200 per vote).
  - *The sweep bonus:* rewards the line that kills the room. Kept as **Bão Gió** (+250, +500 in round 2). It needs at least
    two voters, so a 3-player table (one voter) can't farm it.
  - *Jinx:* two people writing the same obvious joke is its own laugh. Kept as **Trùng ý**: no vote, no points, the host
    is shocked. Compared after trimming, case and accents folded.
  - *Safety quip on time-out:* the game never stalls on one slow writer. Kept: an empty answer at zero gets a canned line,
    tagged ⏰ for the room. We added 🎲 **Bí quá**, which drops a canned line into the box for someone who is stuck but
    still lets them edit it.
  - *The final with spread votes:* everyone plays, and a big pile of points is still possible for anyone. Kept: one prompt
    for all, each player gives 3 roses (2 at 4 players, 1 at 3) to answers not their own, revealed from the fewest roses up.
- **Portrait adaptation:** the TV duel is side by side; on the phone the two answers are stacked speech bubbles (cream on
  top, saffron below) with the VS splash and the laugh meter between them, so each bubble is a big thumb target. The
  final is a grid (two columns from 6 answers up).

## Rules as built
- 3–10 players. Rounds 1 and 2: n prompts per round, each to two players, so everyone writes 2 answers (60 characters max).
  Round 2 avoids round 1's pairs when it can. A prompt may name a player at the table (`{ai}`), never one of its authors.
- Writing clock: 60 / 90 / 120 s (default 90). The final gets two thirds of it. At zero, every empty answer is filled with a
  canned line marked ⏰ (never identical to the other answer of that prompt, so a time-out can't cause a Trùng ý).
- Head-to-heads one at a time, the order shuffled so nobody plays twice in a row when the table allows. Each answer's
  side is random. Voters: everyone alive except the two authors. A vote can be changed until the clock (15 / 20 / 30 s,
  default 20) or the last vote.
- Points per head-to-head (round 1 / round 2): +100 / +200 per vote, +100 / +200 for more votes, Bão Gió (every vote, at
  least two voters) +250 / +500. A tie: no win bonus. Trùng ý: no vote, 0 to both. Nobody to vote (impossible above 2
  players): straight to the show with 0 votes.
- The final: everyone answers one prompt; each gives R roses (3, or 2 at 4 answers, 1 at 3) to answers not their own, then
  presses Tặng hoa. Roses can be moved until sent. Each rose +200; the answer(s) with the most roses +300. Clock:
  max(30, 2 × vote clock) s; at zero, unsent roses stay as placed.
- Most points wins; ties share the crown. The host can end the game early (Kết thúc) and the ranking stands.
- Leaving: a player who leaves gets canned lines for unwritten answers (their duels still play), stops being a voter, and
  the game ends when fewer than two remain.

## Stages and beats (engine)
`intro` (3.4 s round card) → `write` → beat (0.9 s, all ✓) → for each prompt: `vote` → beat → `show` (timed, below) →
`board` (7.2 s) → next round. Final: `intro` → `write` → beat → `fvote` → beat → `fshow` → end.
- **The show** (`showTimes(n, jinx)`): the votes land one every 420 ms from 0.8 s, alternating sides with the minority side
  first, so who leads stays open until the end; the counts pop; the tomatoes hit the loser; the loser's author plate turns
  over; 1.2 s later the winner's plate, the crown and the glow; hold 3 s. Trùng ý skips the votes: the stamp, both plates.
- **The final show** (`fshowTimes(n)`): the answers are unveiled from the fewest roses up (within a tie: ⏰ lines, then
  unedited 🎲 or canned lines, written lines last; a canned line tying with a written one is not crowned), one every 1.3 s, the last three
  slower (2.3 s); the top answer gets the crown; hold 3.4 s.
- Every timed moment is computed from `stageAt`, which the view sends as `stageAgo`, so a phone that reconnects mid-show
  lands at the same point of the animation.

## Bots
Bots write the prompt's own two canned answers (one per author, so they never collide); in the final each picks a free
one of the final's 10 lines, so a 10-player bot final has at most one canned answer. They wait a human-ish moment. They vote for the non-⏰, longer answer more often, and
spread their final roses over real answers at random.

## Screens
- **Phone write:** the prompt as a cream speech bubble (Câu 1/2), a big text box (22 px, 60-character counter that turns
  saffron in the last 10, clamped), 🎲 Bí quá, and below who is done (✓ beside the face). 🎲 drops in the prompt's own
  bot line for your slot (the engine hands it over in `v.mine[].dice`), a canned line only on a second tap; an answer
  sent unedited from 🎲 is tagged 🎲 like ⏰ and never counts as the best line. Gửi sits in the bar and wears the clock ring; an empty
  Gửi only shakes the box. Enter sends; at 0.9 s before zero a draft in the box is sent for you. While the keyboard is up
  (`body.cg-kb`, `--cg-kb` from visualViewport) the bar rides on it, the panel shrinks by the keyboard, the top strip, the
  Câu chip and the faces hide, the prompt drops to 15 px (2 lines), and 🎲 and the counter sit inside the box's bottom edge.
- **React button:** every phone screen ends in a foot row (spacer, content, `fab-spot`); the end has `fab-spot end-ok` in
  its head.
- **Phone vote:** the prompt, the two bubbles (tap one: a rose flies from the bottom onto it, the other dims; tap the
  other to change), the voters with ✓. Your own duel: your bubble tagged Câu của bạn, the bar says sit tight.
- **The show (phone and TV):** roses with faces fly on, the laugh meter fills from both ends one segment per vote, the
  tomatoes splat around the loser's edges (clear of the text) and a veil dims it, the stamp (Bão Gió / Hoà /
  Trùng ý) lands big over the middle, then settles at .75 onto the meter line, left of the winner's crown, dropping its small print, before the plates; the loser greys out; then the plates: loser first, winner last in gold with 👑. The TV host swaps to laughing at the winner's reveal
  (shocked at a Trùng ý). One vote = one rose with its face + one meter segment (no count badge); the phone's voter row
  gives way to an "Đối đầu k/n" label during the show.
- **Board:** gains pop, totals roll over, rows slide into the new order with ▲/▼; tied scores share a place. Phone rows
  grow to fill the band (42–64 px); the TV puts a spotlight behind the board and the leader in gold with 👑.
- **Final:** rose pips in the foot row (còn 3 bông), the grid of answers (yours greyed), Tặng hoa lights when all roses are placed. The
  reveal unveils cards with a rose count, the author plate and a small crown inside the card.
- **End:** trophy and crown over spinning rays, "X là Vua Chém Gió!", the ranking rolling in from last to first (two
  columns above 6), the best line of the night (most votes, a sweep counts extra), and highlights: most Bão Gió, most
  tomatoes (votes against), most final roses. On the phone it is one screen: 72 px trophy, 44 px rows, the best line clamped
  to 2 lines, the highlights folded into one "✨ Điểm nhấn" row that opens upward (listed outright from 800 px tall); under 700 px tall: 56 px trophy, 38 px rows, the best line on one line.
- Sounds (from the shared kit): gong at a round, chip per rose, splat at the tomatoes, crackers and shout at a sweep,
  flip at each plate, pow and laugh at the winner, win for your own win. Phones stay quiet when a TV is present except for their
  own moments (your duel, your win).

## Prompts
189 original round prompts and 18 finals (10 bot lines each), written for friends in their 20s and 30s (work, family
pressure, dating, Tết, money, phones, food, the group chat) plus a Stockholm-life block (dark at 15:00, Systembolaget,
fika, SFI, mẹ gọi video, gửi đồ, Swedish colleagues, Midsommar, snow). Round prompts carry two bot answers. Repeated
motifs are capped (cưới, trà sữa, lương, người yêu cũ, lagom, lateness, sleep, drunk, snow, karaoke about 2 each) and the obvious answers are twisted; 21 safe canned lines for time-outs and 🎲. No real people,
no slurs; `{ai}` teasing stays affectionate.

## QA notes
- `node test/chemgio-sim.js`: seats, the deal (every player twice, no pair repeated in round 2 when avoidable), `{ai}`,
  answers and refusals, beats, points for split / tie / changed votes, the 3-player rule, Trùng ý, clocks, the final roses,
  leaving, host end, reserved types, bot collisions, 400 bot games at 3–10 players with time-outs and leavers (all end, points
  add up). An 8-player game with quick players takes about 7 minutes.
- Shots: `SHOTS_PORT=9371 ONLY='^cg[0-9]' node test/shots.mjs <dir>` and `PHW=390 PHH=650` for the short phone.
  cg43 simulates the keyboard (body.cg-kb + --cg-kb + a grey block); cg44/45 and cg68/69 hold the all-✓ vote and fvote beats.

## Known gaps / next
- No audience mode (Quiplash lets spectators vote as a block); spectators only watch.
- Prompts are fixed in the engine; no custom-prompt pack yet.
