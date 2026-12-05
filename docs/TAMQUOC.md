# Tam Quốc (tướng quân đấu trí)

Hidden roles and generals in the Legends of the Three Kingdoms family. 4–8 players, phones (+ optional big screen). The same roles as Giang Hồ, but every player is a historical general with one skill, and the deck is a little bigger.
Code: `games/tamquoc/engine.js` (rules, `s.tq`), `games/tamquoc/ui.js` (`TamQuocUI`), `games/tamquoc/tamquoc.css` (`.tq-…`, keyframes `tq…`), sim `test/tamquoc-sim.js`, rigs `test/scenes/tamquoc.js` (`tqrec` = the recording, Nam c0 + 3 bots), shots `test/rows/tamquoc.mjs` (tq01…tq49). Art in `art/tamquoc/` (made before the build, none generated here).

## Rules as built

**Roles** (dealt secretly; Chúa Công is open from the start):
| Players | Roles |
|---|---|
| 4 | Chúa Công, Phản Tặc ×2, Nội Gián |
| 5 | + Trung Thần |
| 6 | + Phản Tặc |
| 7 | + Trung Thần |
| 8 | + Nội Gián (two Nội Gián) |

- Chúa Công goes first. Wins with the Trung Thần when every Phản Tặc and the Nội Gián are dead.
- Phản Tặc: win when Chúa Công dies (as a team, dead or alive).
- Nội Gián: wins only by being the last one standing with Chúa Công dead last. At 8 there are two; only the one still standing wins.
- Extra máu by table size, tuned with the sim:

  | Players | Chúa Công | Nội Gián |
  |---|---|---|
  | 4 | +2 | 0 |
  | 5 | 0 | 0 |
  | 6 | +2 | +1 |
  | 7 | +1 | +3 |
  | 8 | +1 | +1 |

- Killing a Phản Tặc draws 3. Chúa Công killing his own Trung Thần loses every card in hand and gear.

**Generals**: each player is offered 2 and picks 1 (never two the same at a table). There are 8 generals, so at 7–8 most players get one offer: that general is handed over at once (no fake choice). At 8 nobody picks; a 3.5 s beat shows everyone their general. A 900 ms beat after the last pick, then the deal: everyone draws as many cards as their máu.
| General | Máu | Skill | Effect |
|---|---|---|---|
| Quan Vũ | 4 | Uy Chấn | Dodging his Sát takes 2 Né (the skill shows only when the target held a dodge, i.e. when it changed the answer) |
| Triệu Vân | 4 | Long Thương | When answering, Sát and Né stand in for each other |
| Gia Cát Lượng | 3 | Thần Toán | Draws 3 at the start of the turn |
| Tào Tháo | 4 | Mưu Bá | Draws 1 every time he loses máu |
| Trương Phi | 4 | Gầm Thét | Unlimited Sát per turn |
| Tôn Thượng Hương | 3 | Thần Tiễn | Sát range +2 |
| Lưu Bị | 4 | Nhân Tâm | May give a Đào to someone else and draws 1 when he does |
| Hứa Chử | 4 | Cuồng Lực | His Sát that lands costs 2 máu |

**Turn**: Sấm Sét check (if one is in front of you) → draw 2 → play any number of cards, one Sát (unless Trương Phi or Liên Nỏ) → Hết lượt → discard down to máu. Turn clock option: Tắt/30/45/60 s (default 45).

**Distance**: living seats round the table, the shorter way. Range = weapon (bare hands 1, Cung 3), +2 for Tôn Thượng Hương. Distance badges show only while choosing a target.

**Deck (80)**: Sát 24 · Né 17 · Đào 12 · Rượu 4 · Quyết Đấu 3 · Mưa Tên 3 · Sấm Sét 1 · Trộm 4 · Phá 4 · Liên Nỏ 2 (range 1, unlimited Sát) · Cung 4 (range 3) · Giáp 2. Gear slots: one weapon, one Giáp.
- Sát: someone in range plays a Né or loses 1.
- Rượu: the next Sát this turn does +1 (once a turn). At 0 máu it is drunk automatically, like a Đào.
- Đào: heal 1. At 0 máu a Đào in hand is eaten automatically (the rescue).
- Mưa Tên: everyone else plays a Né or loses 1, all at once.
- Quyết Đấu: the two take turns playing Sát; whoever runs out first loses 1.
- Sấm Sét: placed in front of yourself. At the start of its holder's turn it strikes 1 time in 6 (3 máu); otherwise it moves to the next living player who doesn't have one.
- Trộm (distance 1) / Phá (anyone): take or break a card from someone's hand or gear.
- Giáp: absorbs 1 máu of the next blow, then breaks (a blow of 2 still costs 1).
- Answering moves (Sát, Mưa Tên, Quyết Đấu) rest on the table for a 900 ms beat when everyone has answered, then get swept away (as in Giang Hồ).

## Research decisions
- **The base is Giang Hồ, copied.** It already ran the roles, distance, the beats, the end screen and the bots. This build changes the theme, the deck, the generals, and adds three new mechanics (Rượu, Sấm Sét, Giáp).
- **The original game's skills, simplified to one sentence each.** Every skill fires by itself with no extra button (P1 essentialism; buttons are for actions). The only exception is Lưu Bị's Đào, which simply becomes a targeted card. Original skills that need a choice in the middle of someone else's turn (Gia Cát's deck look, Tào Tháo taking the card that hurt him) were turned into draws.
- **No suits or judgement cards.** Sấm Sét uses a plain 1-in-6 roll, close to the original's ≈1-in-6.5 (spades 2–9). Suits would have added a reading burden for one card.
- **Dealing max-máu cards** instead of 4 made the Chúa Công side viable (it was 30% with 4) and pushed games to the target length.
- **Sát 24 / Né 17 / Đào 12** (the original has 30/15/8 out of 108). With fewer Sát per player, a turn has fewer dead draws. The extra Đào keeps the Chúa Công alive in the middle game.
- **No horses, one bow** (persona pass 1). The two horses and three weapons with ranges 2/3/4 were too much to read on a phone seat. Kiếm, Đại Đao and Trường Cung became one "Cung" (range 3); Liên Nỏ stays. The 7 freed cards went to Sát/Né/Đào.
- **Nội Gián bot**: it never hits Chúa Công while a Phản Tặc lives or anyone else stands. Otherwise it sides with the weaker team by total máu (loyal side: Chúa Công plus those who hit rebels), so neither team wins before it is alone.
- **Two Nội Gián at 8** (one Phản Tặc fewer): with one, the Nội Gián was rarely the last one standing in the sim (under 10%).
- **Giáp is our own simple armour** (the original's Bát Quái needs a judgement). It also gives Phá a good target.
- **Big TV moments** follow the NAM-NGU juice ladder: −1 pow, −2 explode (Rượu, Hứa Chử), −3 megaBoom (the lightning). Deaths get the general's face with the role badge stamped on over a dimmed table. Skills get the golden fx-skill swirl and the skill name. The lightning gets a white screen flash, the bolt art and a shake.

## Screens
- Persona pass 2:
  - Compact seats (portrait, name, one row of hearts and gear, the count on the portrait) at 7–8, at 5–6 on a short screen (under 700 px), and on the fallen's guessing table from 6. Guess chips sit on the portrait.
  - Rings and glows go round the portrait only. My seat drops its hearts (they are in my strip).
  - The pick is one row of faces with ✓.
  - Mưa Tên's card waits on the pile, and each Né lies on the line back to the archer.
  - The skill swirl is kept for skills that changed the outcome (Uy Chấn, Long Thương, Nhân Tâm, Cuồng Lực), and swirls queue. The other skills float a small label.
  - The rescue is level 2. After a one-on-one Sát, the bar says what happened ("Bạn mất 3 máu", "Giáp đỡ").
  - Labels float above the portrait. Liên Nỏ has its own tinted look and an ∞ mark.
- Phone: my general, jade hearts and the role card on top (hold the card to peek); the ring of seats (hearts, card count, gear chips with range, the crackling Sấm Sét chip, the Rượu cup, the distance badge); the centre piles and caption; the hand; the action bar with the clock as a ring. The "Luật" pill opens the rules.
- TV: the same ring, with the general's name and skill under each seat. The 6–8 seat layout puts the portrait beside the stats.
- End: the stamp, the unmasking of hidden roles one by one, kills in order, highlights and moments (lightning strikes, skill counts, armour saves). It folds to fit the phone.

## Sim (`GAMES=8000 node test/tamquoc-sim.js`)
The rule checks pass, and the 80 cards are conserved in every game.
- Average ≈35 turns (median 31), about 24 minutes at 40 s a turn. About 0.83 lightning strikes a game.
- Overall wins: Chúa Công side 39%, Phản Tặc 44%, Nội Gián 17%.

| Players | Chúa Công | Phản Tặc | Nội Gián | Turns |
|---|---|---|---|---|
| 4 | 41% | 34% | 25% | 35 |
| 5 | 39% | 48% | 13% | 27 |
| 6 | 36% | 47% | 17% | 37 |
| 7 | 37% | 48% | 16% | 36 |
| 8 | 41% | 44% | 15% | 40 |

- General win rates range from 30% to 47%: Tào Tháo 47, Hứa Chử 44, Gia Cát Lượng 39, Quan Vũ 37, Lưu Bị 32, Triệu Vân 32, Trương Phi 31, Tôn Thượng Hương 30.
- Seat win rates at 5 players range from 35% to 39%.

## Known gaps
- The balance is bot balance. The bonus table (above) is the lever to retune after real games.
- Trộm and Phá have no painted art, so they show emoji on the cream frame.
