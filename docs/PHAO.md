# Pháo Nổ (`phao`)

The first game on the site and the one the shell grew out of: a firecracker party game for 2–8 phones, with an optional big screen. Draw from one deck; whoever draws a Pháo without a Xô Nước explodes. Last one standing wins. Engine `games/phao/engine.js`, cards `games/phao/cards.js`, phone and TV UI in `app.js`, sim `test/sim.js`.

## Rules (ours)
- On your turn, play as many cards as you like (or none), then DRAW to end it.
- Drawing a Pháo with a Xô Nước in hand: the bucket is used, you hide the Pháo back in the deck anywhere you like. Without one: you are out and become a ghost (four one-time powers).
- Combos: a pair steals a face-down card (the victim arranges, the thief lifts then takes), three names a card, five different take one from the discard pile.
- Packs: Classic is always in; Gói Pháo Cụ (the face-up great-grandpa Pháo, Quay Xe, Úp Sọt, Nước Mắm) and Gói Bùa Chú (charm, blindfold, snitch, an extra Pháo) are opt-in.

## Đéo! (Nope)
- Every played card opens a 4 s window (`NOPE_MS`) in which anyone holding Đéo! can block it. A Đéo! can be blocked by another Đéo!; an odd count means blocked, an even count means it goes through. Each accepted Đéo! restarts the window.
- You can't block your own card, and you can't block your own Đéo! (`nopeBlocked`).
- Instant cards (Trốn Tiết, Tấn Công, Úp Sọt, Quay Xe…) work at once; a Đéo! rewinds them, a second one re-applies them.

### Who gets the loud button
- **The player it lands on** sees the banner lead with "[avatar] Mít → BẠN" plus a short line of what it does to them, a red glowing box, and the flashing red ĐÉO! button.
  - "Lands on" is `pending.target` for targeted cards (pair, three, Lì Xì, Úp Sọt, Chỉ Điểm, Bịt Mắt), and `pending.hits` for Tấn Công, which has no chosen target but hits the next player ("Mít → BẠN · Tấn Công → bạn đi 2 lượt"). Everyone else reads "Mít plays Tấn Công → Erik takes 2 turns".
  - Once the card is blocked (odd count) it is no longer against them: their button turns calm.
- **The player who played the card** gets the loud button when their card is being blocked (odd count), so they can bring it back.
- **Everyone else** who could Đéo! gets a calm button in the same slot: dark red, no flashing.
- Both buttons are one line and the same height; the loud one is loud by its flash. After a Đéo! the button reads "ĐÉO! LẠI?".
- One clock: the button wears the ring. A phone with no button (no Đéo! card, or its own Đéo! already blocking) shows the seconds in the window's top-right corner.
- The window floats over the top of the hand, so nothing below it jumps, and the emoji button hides while it is open.

### Two Đéo! at the same moment
- Each phone sends the count it saw: `{ type: 'nope', at: pending.nopes }`.
- If the count has changed since (someone got in first), the engine refuses the move with "Chậm tay! Erik Đéo! trước rồi". This stops the second Đéo! from blocking the first one's block, which neither player meant. The refused card stays in hand, and the timer is not restarted.
- `nopeBlocked` is checked first, so a double tap on your own Đéo! still gets "Your Đéo! is already blocking it".
- Bots, demo.js and old phones send no `at`: they act on the current count.
- The phone that lost the race: its Đéo! card shakes, a buzz, and one toast line "Chậm tay! Erik Đéo! trước rồi". The usual "Erik played Đéo!" toast is skipped on that phone. The button comes back for the new state ("ĐÉO! LẠI?").

## The turn strip (phone)
- One row that always fits 390 px for 2–8 players: no scrolling, nothing cut off. Players sit in seat order, with arrows between them.
- Hand counts are a badge on each avatar (👻 for a ghost). Your own avatar has a white ring and an "in N" badge saying when your turn comes.
- Names: up to 4 players every chip has its name. With 5–6 players only who is on turn and who is next keep their names; with 7–8 only the next player does, because the turn box already names who is on turn.
- Who is on turn: a strong gold ring and glow on the avatar (a gold pill when named). Who is next: a quieter dashed outline.
- The arrow from who is on turn towards who is next is big, solid and glowing; after Quay Xe all the arrows point left.

## Tests
- `node test/sim.js`: 6000 random games (half the Đéo! moves send `at`, some stale) plus rule tests, including the simultaneous-Đéo! cases (targeted and instant).
- Shots: rows `08b`–`08f` (strip with 2/6/8 players, your turn, after Quay Xe), `20b`/`20c` (target vs bystander), `20d` (lost race), `20e` (Erik's phone during Tấn Công).
