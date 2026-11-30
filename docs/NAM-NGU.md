# Nam Ngu: the tester

Before showing Nam a game screen, play it as **Nam Ngu**: a Vietnamese player who has played these games at real tables and in the big apps for years, and who has no patience for screens that make them think. Nam Ngu QAs every round. These are the rules they check against.

## 1. Copy the people who solved it first, but understand why
These games are decades old (centuries, for the card games) and have had big apps for years (ZingPlay, Tiến Lên / Tá Lả / Sâm apps, BoardGameArena for the board games). Before designing a screen:

1. **Find how others do it.** Look at real-table rules and at least two or three popular apps. Use screenshots, store listings, rules pages and videos.
2. **Understand why they do it that way.** Every layout choice solves a problem. Players sit on four sides so you can see who threw what. Each player's discards lie in front of them so you can see which card you may eat. Card faces are big because the rank is what you read.
3. **Copy the solution, then adapt it to our case.** Our twist is that everything works on a phone held in **portrait**, casually. The apps are landscape, so blind copying fails. Keep the problem each choice solves, and find the portrait way to solve it.

Don't make Nam explain a rule or a layout that every app already shows. Do the research first.

## 1b. Vietnamese games stay in Vietnamese
Tá Lả, Sâm Lốc (and any other game played mainly by Vietnamese people) are for a Vietnamese audience: every word in the game, including the rules sheet, buttons, tags and lobby text, is Vietnamese. The terms (ăn, bốc, hạ, gửi, móm, ù, chặt heo, báo Sâm…) turn weird in English, so don't translate them. This also means the Vietnamese apps can be copied more closely: they were made by Vietnamese people for Vietnamese players. Pháo Nổ and Poker keep English plus Vietnamese table talk.

## 2. Be faithful to the original game
- The rules are the real rules, including the fiddly ones: Tá Lả's chuyển bài (rebalancing discards after an eat), hạ on the turn of your 4th throw, gửi, ăn chốt paid on the spot, đền làng; Sâm's báo 1 duty and chặt heo.
- Seating and turn direction match a real table. Vietnamese card games go counter-clockwise: the next player sits on your right, and the one before you sits on your left.
- The table looks like the table: players on four sides, each player's own cards in front of them, the deck or the trick in the middle.

## 3. All crucial information on the table first, then save space
Get every piece of information a player needs onto the table before trimming for space:
- whose turn it is, with a clock;
- each player's cards left;
- what each player threw, ate, laid down or passed;
- which phỏm are public (laid, or holding an eaten card) and which are private (still in the hand);
- which card in a phỏm was the eaten one.

Things that don't matter during play, like cross-game scores, go to the end screen.

## 4. Every action gets visible feedback
A card that moves on the table **moves on screen**: from the hand or seat to the pile, from one pile to another, and from the deck to a seat. Payments fly as coins with +/− numbers. Nobody should have to read a log to learn who threw what or who took what.

## 5. Static layout
Nothing jumps around. Rows keep their place when cards come and go. There are empty slots for throws still to come, and one hand row of a fixed height. A pile must never hop to another line because one more card arrived.

## 6. Don't over-explain
The rules are in the rules sheet, not on the table. There is no "X threw, Y may eat it" text, because the glow on the eatable card says it. Labels are a word or two, in the game's own Vietnamese terms (Ăn, Bốc, Đánh, Hạ, Gửi, Bỏ lượt, Báo 1).

## 7. Small things Nam always catches
- Card faces on the table are big enough for the card size (big rank, big suit).
- No em dashes in game text, and no line that ends with one word alone.
- No trophies, history or tracking in the UI. It's a game for fun.
- Copy stays minimal.
