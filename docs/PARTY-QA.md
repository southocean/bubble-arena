# Party Games QA

## Round 1: each game

| id | verdict | what was wrong | what changed |
|---|---|---|---|
| cup-grab | fixed | Odd player count unhandled; stiff words (`disqualifies`, `showdown`). | Added odd-player free pass; simplified wording. |
| flip-cup | fixed | Odd teams and dropped cups unhandled; stiff words (`forbidden`, `anchor pair`). | Added short-team double turn, drop retry, and simpler wording. |
| cookie-face | fixed | Only 1 spare cookie; no touch penalty; vague "closest to mouth" tie-break. | Bumped to 3 cookies each, added touch restart, changed tie-break to 1-minute replay. |
| shake-it-out | fixed | Missing scissors/tape to attach boxes; prop count assumed 16 boxes; no foul penalty. | Added scissors/tape prop, heat quantities (2 to 4), and 1-ball-back foul rule. |
| wrap-ball | fixed | Unclear who starts and who gets the ball on doubles; no tear penalty; "biggest haul" invites arguments. | Named starter, clarified ball/dice hand-off, added tear penalty, made centre prize the jackpot. |
| colour-call | fixed | 16 players cannot fit hands on 4 sheets; mid-game all-out unhandled. | Capped max players at 12, sized squares up, and made any all-out call replay. |
| bottle-fishing | fixed | Hair ties collapse and cannot hook bottles; no heats for 12 players; `forbidden` with no foul penalty. | Changed to stiff rings, heat quantities (2 to 4), and foul lays bottle back down. |
| candle-words | fixed | Missing touching-row spacing and clockwise turn order; no leaning penalty; seated/standing clash. | Spaced candles touching, used "lean" at the table, added clockwise order and foul rule. |
| hand-foot-hop | fixed | Random 3-print rows can be impossible; unclear if clock runs on reset; slippery paper hazard; "head-to-head" on 1 track. | Required mixed hand/foot rows, kept clock running, added slip safety note and solo tie-break. |
| paper-pass | fixed | Odd lines unhandled; "who dropped it" causes arguments; unclear how last player wins; no comfort note. | Added short-team extra pass, restart from passer, catch-on-lips win, and comfort safety note. |
| back-drawing | fixed | Paper qty (2/team) only covers 1 round; 4-player play and prompt maker/judge missing. | Fixed paper/marker qtys, added host role and 1-line small-group mode, clarified judging. |
| item-dash | fixed | Chair math bug (1 fewer than total players leaves 0 out with a host); no wrong-item rule or safety note. | Fixed to 1 fewer than runners, added wrong-item/tie rules, and added running safety note. |
| snowball-scoop | fixed | 12 players around 1 table needs heats; no foul penalty; stiff word (`playoff`). | Updated props/steps for heats of 2 to 4, added return-to-pile penalty, simplified `playoff` to `rematch`. |
| cup-catch | fixed | Odd player unhandled; unclear if thrower chases misses; `forbidden` with no penalty; stiff win phrasing. | Odd player runs timer, clarified chasing misses, invalid catch on lift, simplified tie-break. |
| musical-chairs | fixed | Same chair math bug (1 fewer than total players with a host); no mid-game tie rule or safety note; `briskly`. | Fixed to 1 fewer than walkers, added tie replay, added sturdy-chair safety note, simplified wording. |
| freeze-dance | fixed | Putting 3-year-olds out for giggling is not real play; no all-out rule or standing-still penalty. | Removed giggling rule, added standing-still penalty and all-out replay, simplified wording. |
| limbo | fixed | Contradiction between `line` ("without touching") and Step 3 ("knocking"); stiff word (`eliminated`). | Changed Step 3 to "touching the pole" and replaced `eliminated` with `out`. |
| balloon-stomp | fixed | Em dashes in `tip`; `forbidden` with no penalty; self-pop and leaving zone unhandled. | Removed em dashes, made fouls/leaving zone put you out, covered any pop. |
| egg-spoon | fixed | 20 racers need heats; `banned` with no penalty. | Updated prop qtys and steps for heats, made touching the egg restart you at start. |
| sack-race | fixed | `forbidden` with no penalty; relay heats disconnected from solo win; `burlap` less clear for ESL. | Added 3-second pause penalty, tied heats to a final, added "potato" sacks. |
| tug-of-war | fixed | Broken UNESCO note ("these four nations" when `place` only named two); `forbidden` and `heave` with no penalty. | Named all four UNESCO nations accurately, added round-loss foul rule, replaced stiff words. |
| blind-mans-buff | fixed | Wrong name guess unhandled; running penalty missing; `forbid` in safety; edge case if all caught. | Added wrong-guess rule (keep seeking), running penalty, last-caught win fallback, removed `forbid`. |
| flag-steal | fixed | Odd teams unhandled; impossible "tied at five" win; `banned` with no penalty. | Added extra numbers for short team, runner-scores foul rule, fixed tie-call win text. |
| pinata | fixed | Prop said "Stuffed piñata" while Step 1 says to stuff it; indoor play lacked clearance warning. | Changed prop to "Empty piñata" and added indoor wall/ceiling clearance note to safety. |
| kubb | fixed | Missing kubb-toss retry and field-kubb forward throw line; stiff words (`topple`, `forbidden`). | Added out-of-bounds retry and moving throw line, replaced `topple` and `forbidden`. |
| red-light | fixed | Step 2 referenced unexplained Korean chant; misspelled romanization; no tie rule. | Simplified Step 2 to Green light, fixed `Mugunghwa kkochi pieosseumnida`, added tie replay. |
| pass-the-parcel | fixed | 10 layers too few for 20 players; "touched last" invites mid-pass arguments; stiff word (`forfeit`). | Raised sheets to 8 to 15, gave mid-pass unwrap to receiver, changed `forfeit` to `dare`. |
| mummy-wrap | fixed | Em dashes and two clashing win rules in `win`; odd teams unhandled; no neck/trip safety note. | Unified to judged runway win without em dashes, extra player judges, added safety note. |
| rps-train | fixed | Em dash in `tip`; `"Evolution Train"` in `also` is a different game; `undefeated`. | Removed em dash, changed `also` to `"RPS Conga"`, simplified to `unbeaten`. |
| charades | fixed | Uneven teams got unequal turns; no foul penalty or unguessed-slip rule; `lip-syncing`, `sudden-death`. | Equalised team turns, added foul/return-slip rules, raised slip qty, simplified wording. |
| fishbowl | fixed | Unclear alternating turns and foul rule; tie-break mimed from an empty bowl; `tally`. | Clarified alternating turns and foul slip return, put 3 slips back for tie-break, replaced `tally`. |
| who-am-i | fixed | Missing who starts; stiff word (`identity`). | Added starter pick and simplified `identity` to `name`. |
| wink-murder | fixed | Unclear host sits out; em dash and broken accuse-aloud/guess-together flow in Step 4. | Clarified non-playing host, fixed accuse/second/count-of-three rule, removed em dash. |
| two-truths | fixed | 20-player scoring with no props; simultaneous hand-raise voting unclear; no turn order; em dash in `tip`. | Added optional score paper/pen, clockwise order, 1-2-3 finger vote, tie-break rule, removed em dash. |
| spoons | fixed | 13 players × 4 cards = 52 leaves 0 deck cards; missing discard reshuffle and false-grab rule; em dashes. | Capped max players at 10, added discard reuse, false-grab out, tie redeal, removed em dashes. |
| exquisite-corpse | fixed | Missing waist marks over second fold; em dash in `win`; stiff words (`Collaborate`, `torso`). | Added waist marks over fold, removed em dash, simplified wording. |
| spaghetti-tower | fixed | Solo/2-player setup unclear; `forbidden` with no penalty; no rule if all towers fall; em dash in `tip`. | Allowed solo teams, added foul/zero-score/all-fall rules, kept ruler in Step 4, removed em dash. |
| fukuwarai | fixed | Watching "quietly" clashes with Lucky Laugh; missing stay-put rule; applause vote breaks at 2 players. | Changed to "without shouting directions", added stay-put rule, fixed 2-player pick. |
| kings-cup | fixed | Breaking the ring had no penalty; missing who starts; em dashes in `win`. | Added starter pick and breaking-ring sip penalty, removed em dashes. |
| beer-pong | fixed | Full vs quarter-filled cups clash; no elbow-foul penalty; "count double" unclear; `rebuttal`, `hygienic`, em dash. | Matched quarter-filled cups, added elbow foul, clarified 2-cup bounce, replaced stiff words and em dash. |
| heads-or-tails | fixed | No late-switch foul, dropped-coin rule, or seated option for guests who cannot stand. | Added lock-hands rule, coin-drop re-flip, and seated hand/lap option in `whatif`. |
| people-bingo | fixed | Step 1 described prep instead of matching `art[1]`; self-signing, false square, and simultaneous Bingo unhandled. | Matched Step 1 to handout art; added no-self-sign, false-square resume, and dual-Bingo check in `whatif`. |
| birthday-line | fixed | Birth-year confusion, identical birthdays, and talking/phone fouls unhandled. | Clarified month-and-day only, same-birthday rule, and silent foul freeze in `whatif`. |
| sleeping-lions | fixed | Hunter touching/tickling foul and big-group hunter count unhandled. | Added no-touch/tickle/blow foul and 2–3 starting hunters for big crowds in `whatif`. |
| telephone | fixed | Origin error: `Tam sao thất bản` uses *thất* (失, lose), not seven; circle order and silence/deliberate changes unhandled. | Fixed `from.note` to "copied three times, the original is lost"; added clockwise pass and `whatif` rules. |
| dragon-snake | fixed | Broken-chain win named "caught player" as next doctor (nobody was caught); doctor stalling and head-grabbing fouls unhandled; indoor tag unsafe. | Assigned chain-breaker as next doctor, added stall/grab fouls and 2-dragon split; set `where` to `outside`, `crowd` to `kids, family`. |
| thumb-war | fixed | Left-handed mismatch, elbow/finger fouls, hand-slip restart, and odd knockout pass missing; tagged `loud`. | Added foul, left-hand, slip, and odd-pass rules in `whatif`; changed `noise` to `chatty`. |
| dots-and-boxes | fixed | Missing starter/clockwise order, double-box extra-turn rule, and 3–4 player grid size; Step 4 was a tip instead of matching `art[4]`. | Rewrote Step 4 to match play, added clockwise turns, 1-extra-turn cap, 7×7 grid for 3–4, and 6×6 no-tie tip in `whatif`. |

## Round 2: the collection

### Group size vs energy and noise (48 games, post-fix)

| Group size | Total | Active | Moving | Seated | Loud | Chatty | Quiet |
|---|---:|---:|---:|---:|---:|---:|---:|
| **2** | 15 | 4 | 4 | 7 | 6 | 8 | 1 |
| **3–5** | 38 | 12 | 11 | 15 | 23 | 12 | 3 |
| **6–10** | 47 | 14 | 16 | 17 | 29 | 13 | 5 |
| **11–20** | 45 | 14 | 15 | 16 | 27 | 13 | 5 |
| **21–40** | 13 | 6 | 4 | 3 | 8 | 2 | 3 |
| **40+** (`41+`) | 4 | 0 | 4 | 0 | 2 | 1 | 1 |

*Totals across all 48: Active 14, Moving 16, Seated 18; Loud 29, Chatty 13, Quiet 6. (`sleeping-lions` tops out at 40.)*

### Who and where we cover

- **Small children 3–6:** 33 games at `age <= 6`, **thin for 3–4** — only 2 at age 3 (`freeze-dance`, `sleeping-lions`) and 8 more at age 4 (`colour-call`, `snowball-scoop`, `musical-chairs`, `egg-spoon`, `red-light`, `pass-the-parcel`, `fukuwarai`, `heads-or-tails`).
- **Children 7–12:** Well covered (46 games at `age <= 10`, plus `kidsVersion` on `kings-cup` and `beer-pong`).
- **Teens:** Good action/party mix (`flip-cup`, `spoons`, `fishbowl`, `charades`, `wink-murder`, `two-truths`, `who-am-i`, `paper-pass`, `spaghetti-tower`, `kubb`, `flag-steal`, `rps-train`, `people-bingo`), **thin on thinking/social-deduction talk games**.
- **Adults only:** **Thin** — only 2 strictly adult games (`kings-cup`, `beer-pong`), both drinking games; non-drinking adult nights rely on mixed games (`fishbowl`, `two-truths`, `wink-murder`, `kubb`, `spaghetti-tower`, `people-bingo`, `candle-words`, `who-am-i`).
- **Grandparents in a chair:** Decent (13 chair-safe: `pass-the-parcel`, `who-am-i`, `two-truths`, `wink-murder`, `exquisite-corpse`, `fukuwarai`, `telephone`, `dots-and-boxes`, `thumb-war`, `candle-words`, `back-drawing`, `spaghetti-tower`, `heads-or-tails` seated); **thin on seated word/trivia classics**.
- **Mixed ages:** Strongest strength (25+ cross-age games: `cookie-face`, `wrap-ball`, `charades`, `pass-the-parcel`, `tug-of-war`, `egg-spoon`, `pinata`, `heads-or-tails`, `rps-train`, `exquisite-corpse`, `fukuwarai`, `telephone`, `dots-and-boxes`, `thumb-war`, etc.).
- **No shared language:** Very strong (39 of 48 work by demo or fingers: `cup-grab`, `flip-cup`, `cookie-face`, `shake-it-out`, `wrap-ball`, `bottle-fishing`, `hand-foot-hop`, `back-drawing`, `snowball-scoop`, `cup-catch`, `musical-chairs`, `freeze-dance`, `limbo`, `balloon-stomp`, `egg-spoon`, `sack-race`, `tug-of-war`, `flag-steal`, `pinata`, `kubb`, `red-light`, `pass-the-parcel`, `mummy-wrap`, `rps-train`, `wink-murder`, `spoons`, `exquisite-corpse`, `spaghetti-tower`, `fukuwarai`, `beer-pong`, `heads-or-tails`, `birthday-line`, `sleeping-lions`, `dragon-snake`, `thumb-war`, `dots-and-boxes`, `colour-call`, `paper-pass`, `blind-mans-buff`).
- **Office party:** Solid for 10–30 (`heads-or-tails`, `people-bingo`, `birthday-line`, `rps-train`, `spaghetti-tower`, `two-truths`, `charades`, `fishbowl`, `who-am-i`, `wink-murder`, `cup-grab`, `bottle-fishing`), **thin for 40+ seated all-hands**.
- **Wedding:** **Thin** — only `heads-or-tails` works for 100+ guests staying at dinner tables; `people-bingo`, `rps-train`, `birthday-line`, `freeze-dance`, `limbo` need floor space.
- **Small flat (neighbours below):** 17 inside, non-active, non-loud games (`cookie-face`, `bottle-fishing`, `candle-words`, `back-drawing`, `pass-the-parcel`, `who-am-i`, `wink-murder`, `two-truths`, `exquisite-corpse`, `spaghetti-tower`, `fukuwarai`, `people-bingo`, `birthday-line`, `sleeping-lions`, `telephone`, `thumb-war`, `dots-and-boxes`), but **only 6 truly quiet**.
- **Garden:** Very strong (43 work outside; 9 dedicated yard stars: `egg-spoon`, `sack-race`, `tug-of-war`, `flag-steal`, `pinata`, `kubb`, `red-light`, `dragon-snake`, `balloon-stomp`).
- **No props at all:** **Thin** — 9 games (`red-light`, `rps-train`, `wink-murder`, `two-truths`, `birthday-line`, `sleeping-lions`, `telephone`, `dragon-snake`, `thumb-war`), and **zero** quiet/thinking word games for 2–5 players.
- **Restaurant table:** **Thin** — only 4 work cleanly for 2–5 at a tight table (`two-truths`, `thumb-war`, `dots-and-boxes`, `exquisite-corpse`; plus `who-am-i`, `telephone`, `wink-murder` for larger tables or with notes).

### Tags corrected in `party/games.json`

- `cookie-face`: `noise` `loud` → `chatty` (seated silent wiggling with giggles, flat-safe).
- `back-drawing`: `noise` `chatty` → `quiet` (no talking during play, matches `telephone`).
- `flag-steal`: `where` removed `inside` (20-pace sprint + run-off does not fit a normal room).
- `mummy-wrap`: `energy` `active` → `moving` (walking round a standing teammate, not jumping/running).
- `rps-train`: `players` `6–40` → `6–100`, `best` `10–25` → `10–40`, `energy` `active` → `moving`.
- `who-am-i`: `players` `3–14` → `2–14` (plays cleanly head to head).
- `dragon-snake`: `where` removed `inside` (whipping chain needs open ground); `crowd` removed `adults`.
- `thumb-war`: `noise` `loud` → `chatty` (quiet table duel, not loud).
- `telephone`: `from.note` corrected *thất* (失, lose) instead of "seven versions".

### Too alike

- **`charades` and `fishbowl`:** Same props (bowl, slips, timer), same team format, and Fishbowl's Round 3 literally *is* Charades. Keep `charades` only as the shorter, age-6+ gateway; otherwise they overlap directly.
- *Close cousins (worth keeping for different moods):* `telephone` vs `back-drawing` (whisper vs touch distortion) and `musical-chairs` vs `item-dash` (same chair-shortage elimination loop).

### Up to 4 games worth adding (not yet in JSON)

1. **Pub Quiz (Table Trivia):** Seated team thinking game for 4–100+; fills the empty `40+` seated slot, weddings, office events, and non-drinking adult nights.
2. **Twenty Questions:** Zero-prop quiet thinking game for 2–12; fills restaurant tables, quiet 2-player play, flats, and grandparents in chairs.
3. **Simon Says:** Zero-prop game for ages 3+ and 3–40 players; fills the thin 3–4 toddler shelf and scales to big rooms with no gear.
4. **Mafia:** Zero-prop seated bluffing and debate for 7–20 teens/adults; fills the thin thinking/bluffing adult-evening gap in flats.

## Round 3: the whole site, last look (2026-12-16)

Nam Ngu (on Gemini) read the code, all screenshots and every picture next to its caption. 28 findings; all fixed except the two below.

**Flow:** the grab bar closes a scrolled sheet · a wrong link says so and shows the library · arrow keys do nothing in the comic · filters and search no longer fill the Back history · Shift+Tab stays in the dialog · the empty state names what to clear.
**Look:** comic pictures stay inside the slanted frames · the tab row sits in the same place on both pages · Clear looks disabled when there is nothing to clear · all filters fit on a 390×650 phone · notes say "With young children" for games without alcohol · no "(1)" after single props · tall/wide frame of 7 videos corrected (checked against the thumbnails).
**Pictures redrawn:** flip-cup, shake-it-out, hand-foot-hop, beer-pong, dragon-snake (found while cutting), candle-words, musical-chairs, cookie-face, kubb, kings-cup, cover of Don't Touch That Colour. Spoons step 2 is mirrored in `cut.py`.
**Rules:** Table Quiz (four players, phones, ties), Simon Says (missing a real order puts you out), Mafia (host does not play, agree in silence, point at once, flip your card).
**Not a fault:** Dots and Boxes step 4 has no diagonal lines; the arrows in Spoons step 3 already run clockwise.

Added on the way: games.json is tried three times before the page gives up.
