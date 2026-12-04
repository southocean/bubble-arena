# Tranh Kể — plan (Dixit, Vietnamese style)

## The game in one breath
Each round one player is **người kể chuyện** (the storyteller). They pick one of the 6 picture cards in their hand and say a clue out loud: a word, a line of ca dao, a tục ngữ, a song lyric, a sound, a movie quote. Everyone else picks the card from their own hand that best fits the clue. The cards are shuffled and shown together; everyone except the storyteller votes for the one they think is the storyteller's. The trick: a clue too obvious (everyone finds it) or too obscure (nobody does) scores the storyteller nothing.

## Scoring (official, 2021 edition)
- **Everyone or nobody** finds the storyteller's card: the storyteller 0, everyone else **2**.
- Otherwise: the storyteller and everyone who found it **3**.
- Every other player: **+1 for each vote on their card** (fooling people pays).
- First to **30** wins (see Built below). 3–8 players (2021); big tables (9–12) play the Odyssey rule: two votes each.

## Research notes
- Online versions are plentiful and all keep the same loop: dixit-online (Django + Angular), PiXiT (photo cards instead of paintings), EnvironmentalDixit (custom decks from photo albums), Gdixit (itch.io), and Board Game Arena's *Stella* (a related game: a common clue word, players mark cards on a board). Common to the good ones: a room code, the hand on your own screen, the shared reveal on a big screen.
- Vietnamese play: no Vietnamese rulebook or regional custom turned up (unlike Ma Sói's secret roles). The local flavour comes from **the cards** and **the clues**: ca dao, tục ngữ, nhạc Trịnh / bolero lyrics, Tết sayings, memes, the "Đuổi hình bắt chữ" picture-riddle habit every Vietnamese table already has.

## Making it Vietnamese
- **The deck:** dreamlike paintings with a Vietnamese soul: folktales (Chú Cuội, Tấm Cám, Thánh Gióng, Sơn Tinh Thủy Tinh, Ngưu Lang Chức Nữ, Mai An Tiêm), everyday life turned surreal (a motorbike carrying a house, a phở bowl with a galaxy, a vendor selling clouds), Tết, the countryside, the city. Painterly, soft, ambiguous: every card must fit many clues.
- **The score track: cá chép vượt Vũ Môn.** Every player is a carp swimming up a river; each point is a stroke upstream; at 30 the carp leaps the Dragon Gate (Long Môn) and **becomes a dragon**. The winner's moment is the transformation.
- **Votes:** each player's vote is a lucky coin (đồng xu) dropped on a card; on the big screen the coins pile on the cards at the reveal.
- **The storyteller:** an old grandma telling stories under the banyan tree (the "Bà kể" illustration), on the storyteller's phone and the big screen.
- **Words:** Vietnamese UI, English one tap away (like Ma Sói).

## Flow on the phones and the big screen
1. **Kể** (storyteller's turn): the storyteller's phone shows their 6 cards big; they tap one, then say the clue out loud. Typing the clue is optional (it then shows on the big screen — handy for remote players and for the replay). Everyone else sees "Bà kể đang chọn tranh…".
2. **Chọn** (everyone picks): the clue (if typed) at the top, your 6 cards; tap one, confirm. A "waiting for" row with faces, and a clock with a ring that picks a random card for you if you run out (never locks the table).
3. **Lật** (the reveal): the big screen shuffles the chosen cards face down, then flips them one by one, numbered. Phones show the same cards small and big on tap (pinch / swipe).
4. **Bầu** (vote): tap the card you think is the storyteller's (not your own: greyed). Votes hidden until everyone voted.
5. **Kết quả**: coins fly from each voter onto the cards; the storyteller's card glows; each card shows whose it was; carps swim up the river by the points (big moments: a perfect 3 for the storyteller; "everyone found it" / "nobody found it" gets its own sad splash). Next round: a Ready button with a ring (auto), storyteller moves to the next seat.
6. **The end**: the first carp to 30 leaps the Dragon Gate and turns into a dragon (the big juice moment), final ranking, and a **gallery of the game**: every round's clue with the storyteller's card and the decoys, so people can laugh at what they meant.

## Extensions (in order of fun per effort)
1. **Ảnh nhóm (our photos):** a deck made from the group's own photos (upload in the waiting room or from a shared album). The funniest version for a friends' group: inside jokes become clues. PiXiT and EnvironmentalDixit prove the idea.
2. **Odyssey (9–12 players):** two votes each, so big tables work.
3. **Ca dao mode (house rule):** the clue must be a ca dao, tục ngữ or song line; the storyteller gets +1 if they sing it. Pure Vietnamese table energy.
4. **Tết deck / seasonal decks:** 24 extra cards for Tết, Trung Thu, weddings; swapped in from the waiting room.
5. **Stella-like mode (later):** one shared clue word, everyone marks every card that fits, bonus for matching others and a risk ladder.
6. **Đuổi hình bắt chữ mini (later, separate):** the classic picture-riddle game on the same cards, a natural cousin for Vietnamese tables.

## Persona review (Nam Ngu, against NAM-NGU and DESIGN)
- **Faithful:** official 2021 scoring and flow; the storyteller does not vote; your own card is greyed in the vote. ✓
- **All information on the table:** the big screen shows the clue (if typed), the cards, the votes after the reveal, the river with every carp. Phones: your hand, the clue, whose turn. ✓
- **Never lock a player:** picking and voting have a ring clock that acts for you; the storyteller has a longer clock that offers "pick for me" (and the next storyteller takes over if they leave). ✓ (must build)
- **Same button, same slot:** the action row is [My hand · the step's button]; the vote and pick share the right slot. ✓
- **Juice, scaled:** the coins landing, the storyteller's perfect round, the "nobody found it" splash, the carp leaping and becoming a dragon at the end; ordinary picks only get a soft card sound. ✓
- **Sound:** card shuffle, flip, coin clinks, river splash, a gong for the reveal, a dragon roar for the winner. ✓
- **Copy:** minimal; the clue is the star. Vietnamese first. ✓
- **Risk:** the cards are everything. They must be ambiguous paintings, not illustrations of one obvious thing. The prompts below ask for dreamlike, layered scenes; review the first sheets for "fits many clues" before generating all 14.

## Art (art/tranhke/PROMPTS.md)
- 14 sheets × 6 = **84 picture cards** (the full base deck; 7 sheets = 42 cards is enough to start).
- UI sheet: cover, Bà kể, the dragon, the Dragon Gate, the card back, a coin.
- Carps sheet: 8 carps in player colours.
- The river background for the big screen (score track).

## Built (2 Dec 2026): what changed from the plan
- **Deck:** 84 cards. Card c76 used to show chopsticks standing upright in a rice bowl (the funeral offering sign); it was repainted (a girl rowing a lotus leaf through sky lanterns) from src/tk-c76.png. Hands of 6; a 3-player table holds 7 and gives 2 cards each (the official 3-player rule).
- **The game always reaches the Dragon Gate.** Each round's paintings go to a used pile, shuffled back in when the deck can't refill every hand (a 🔀 toast). Big tables (6–8) no longer stop early; every table plays to the target (10/20/30, default 30) and everyone gets to tell at least once. Measured: about 11–14 rounds a game at 3–8 players (`node test/tranhke-sim.js`).
- **Storyteller out of time:** the fan passes to the next player (no blind round with a card nobody described). Pickers and voters out of time: the machine gives/votes for them.
- **Ties:** everyone in first place wins together ("A và B cùng hoá rồng!"); tied scores share a rank on every board.
- **Clocks say what happens at zero** ("Hết giờ: lượt kể sang người sau", "Hết giờ: máy bầu hộ người chậm"…).
- **Big screen:** carps queue along the painted river a pill apart and swim after the coins land; the middle panel sits in the meadow; +N per carp, ready ✓ and a next-round clock on the result.
- **Phones while a TV watches** stay quiet at the big moments (the TV has the show); without a TV, soft ticks and the storyteller's confetti.

## QA rounds
Three passes, each: my own sweep against DESIGN.md and the game-UI checklist, then Nam Ngu from the seat (screens + a recorded game at human pace), backlog, fix. About 85 items fixed; the last pass also made votes wait until every card has turned over, and shortened the winning round to 9 s with a "X tới Long Môn!" banner.
Deferred (shared shell or needs a real phone):
- two-step animated result board (votes first, then the coins);
- a score-by-round chart on the end screen;
- English host controls and lobby on the big-screen shell; the "Not me — pick again" dash (shared lobby);
- iOS keyboard behaviour when the screen re-renders under the clue input (check on a real iPhone).

## Round 12–13 (2026-12-04, Nam's QA)
- **Voting**: your own picture looks like every other (no grey, no "Của bạn"), so a phone shown round gives nothing away. It stays tappable with the vote button; voting for it is refused with a toast, "Không bầu tranh của mình được".
- **Carp**: the phone's banner carp sit half under the water like the big screen's. Moves prefer to go under (dive); a jump never covers more than 1–2 points, and a longer move may open with one leap, then dives the rest (`leapdive`). Near the falls no carp sits higher than the bottom of the waterfall.
- **Ready**: no ✓ beside the name; the plate fills green like a loading bar, then a small pop.
- **Name stacks**: rows of two, an odd one alone on the side nearest the score (1 then 2, never a column of 3).
- **8 players**: the phone vote grid uses four columns; the big screen's two rows of cards are smaller (`--tvh` 20vh) so the panel ends near 80%. Score tags never overlap each other or the panel: after each render (and every 0.6 s while the panel grows in) a tag that collides moves to the nearest clear spot (`layoutTags`). Test with `&n=8` (shots `x01`–`x06`).

