# Giang Hồ (võ lâm loạn chiến)

A hidden-role card shootout with seat distance, set in a wuxia martial world of old Việt Nam. 4–7 players, phones (+ optional big screen).
Code: `games/giangho/engine.js` (rules, `s.gh`), `games/giangho/ui.js` (`GiangHoUI`), `games/giangho/giangho.css` (`.gh-…`), sim `test/giangho-sim.js`, rigs `test/scenes/giangho.js`, shots `test/rows/giangho.mjs` (h01…h51; every row waits for the game view first).

## Rules as built

**Roles** (dealt secretly; Minh Chủ is open from the start):
| Players | Roles |
|---|---|
| 4 | Minh Chủ, Phản Đồ ×2, Ma Đầu |
| 5 | + Hộ Pháp |
| 6 | + Phản Đồ |
| 7 | + Hộ Pháp |

- Minh Chủ: +1 máu, takes the first turn. Wins with Hộ Pháp when every Phản Đồ and Ma Đầu is dead.
- Phản Đồ: win when Minh Chủ dies (alive or dead, as a team).
- Ma Đầu: wins only if Minh Chủ dies while Ma Đầu is the only one left. If Minh Chủ dies earlier, Phản Đồ win.

**Heroes** (option on): each player is offered 2 and picks 1 (30 s clock, then the first offer). Never two of the same hero at a table: with 8 heroes, a table of 5+ gives some players a single offer (shown as one big tile). Option off: everyone is a plain Hiệp Khách (4 máu).
| Hero | Máu | Ability (tuned) |
|---|---|---|
| Kiếm Khách | 3 | Chém with no limit per turn (3 máu to pay for it) |
| Nữ Hiệp | 4 | When answering, Chém and Đỡ stand in for each other (Đỡ a Chém with a Chém; answer Loạn Chiến/Quyết Đấu with Đỡ) |
| Hòa Thượng | 4 | Discard any 2 cards to heal 1 (button Thiền on his turn; also automatic when at 0 máu) |
| Thần Y | 4 | May give Rượu Thuốc to another player, and draws 1 card each time she does (the spec's "heal others", with a draw so it is worth picking) |
| Cung Thủ | 4 | Range +1 |
| Đạo Tặc | 3 | At the start of the turn, the first card comes from another player's hand (tap a seat) or the deck |
| Tửu Quỷ | 4 | Rượu Thuốc heals 2 (also when it saves him at 0) |
| Võ Sư | 4 | In a Quyết Đấu with Võ Sư (either side), the opponent must play 2 Chém each time |

**Turn**: draw 2 → play any number of cards, only 1 Chém (unless Kiếm Khách or Đoản Đao) → Hết lượt → if the hand is bigger than máu, discard down (pick the cards; 20 s clock, then the worst cards go). Turn clock option: 0/30/45/60 s; at zero the turn ends by itself (excess cards auto-discarded). The turn clock pauses while someone answers.

**Distance**: alive seats round the table, the shorter way. Ngựa Ô: others see you 1 farther. Khinh Công: you see others 1 closer. Minimum 1. Range = weapon (tay không 1) + Cung Thủ bonus.

**Deck (80)**: Chém 25 · Đỡ 13 · Rượu Thuốc 7 · Ám Khí 2 · Loạn Chiến 2 · Trộm 4 · Phá 4 · Quyết Đấu 3 · Tiệc Rượu 2 · Tình Báo 3 · Đoản Đao 2 (tầm 1, Chém không giới hạn) · Kiếm 3 (2) · Thương 2 (3) · Cung 2 (4) · Nỏ Liên Châu 1 (5) · Ngựa Ô 3 · Khinh Công 2. The discard pile is reshuffled when the deck runs out.
- Chém: one player in range; they Đỡ or lose 1.
- Đỡ: only as an answer (to Chém or Ám Khí).
- Rượu Thuốc: heal 1 (not over max). At 0 máu, a Rượu in hand is drunk automatically (rescue).
- Ám Khí: every other player Đỡ or lose 1. Loạn Chiến: every other player plays Chém or loses 1. Everyone answers **at the same time** (snappier than one by one).
- Trộm: take a card (random from hand, or a chosen piece of equipment) from a player at distance 1. Phá: discard one, any player.
- Quyết Đấu: the target plays Chém first, then the challenger, alternating; the first who cannot (or gives up) loses 1.
- Tiệc Rượu: everyone alive heals 1. Tình Báo: draw 2.
- Equipment lies face up: one weapon (a new one replaces the old), one of each mount.

**Answers**: the target's phone shows Đỡ / Chịu đòn (or Ra Chém / Chịu thua) with a 10 s clock; the valid cards glow and can be tapped directly. Clock out = take the hit / lose the duel.

**Deaths**: role revealed, hand and equipment to the discard. Killing a Phản Đồ: the killer draws 3. Minh Chủ kills a Hộ Pháp: Minh Chủ discards hand and equipment. A player who leaves (kick) falls with no reward.

## Screens
- **Phone, play**: top strip (my hero portrait, name, máu hearts, ability, the face-down role card "Vai của bạn": hold to peek, one reveal panel; once I fall it lies face up with "bởi X"; rules "?"); the ring (me at the bottom, next player on my right, every seat: portrait, name, hearts, a card back + the hand count, gear as mini card faces with the weapon range / mount ±1 big, the distance from me as the only round badge, gold when in my range; Minh Chủ crown in a square tag; dead seats grey with a red X, the coloured role chip and "💀 lượt N"; a gold ring on the turn seat (no flag); red pulse on whoever must answer, a 🛡️ chip on whoever already answered; dashed attack lines that stop at the portraits); the centre (deck count, the pile, an opaque caption pill: the pending attack, or what put the top card on the pile (the engine records who and how: played, đỡ, bỏ bớt, uống Rượu Thuốc, bài của X rơi xuống, Minh Chủ mất hết bài, thay vũ khí, phá…), so the caption and the pile never disagree; the attacking card stays on the pile until it is resolved); a selection line; my hand as one row (dimmed when it is not my turn; room above so a lifted card never clips).
- Picking a card lights the seats it can reach; tap a seat to aim (marked red, the line names its hero and power, e.g. "Chém Linh · Nữ Hiệp: Chém thay Đỡ"), then one wide confirm fills the bar ("Chém Linh", "Cho Linh Rượu Thuốc", with the painted card as its icon; tapping the seat again also fires). Tapping any other seat shows its hero and distance. No-target cards: Dùng / Trang bị. There is no Hủy button: tapping the chosen card again lets it go, and a small ✕ on the selection line clears any choice (aim, Trộm, Thiền). Trộm/Phá on a player with gear: "Trộm lá nào của Mít?", the hand row turns into tiles, pick one, then Trộm.
- The bar has one geometry in every state: a clock line (or an empty twin) and one 64 px row (buttons, or the status with a hero portrait). My turn = Hết lượt (+ Dùng / Trang bị / Thiền); answering = Chịu đòn + Đỡ (duel: Chịu thua + Ra 2 Chém, clock "Hết giờ: chịu thua"). Đạo Tặc draw: tap a seat or Rút từ nọc. Discard: tap cards, Bỏ N lá.
- **Fallen players** guess the living players' roles (tap a seat to cycle Hộ Pháp / Phản Đồ / Ma Đầu / none; private; scored on the end screen, "Đoán vai giỏi nhất").
- **Phone, pick**: one or two heroes (tap to pick), the role card (hold the card itself), the ring with a ✓ for who has picked; one status ("Chạm một nhân vật để chọn", then "Chờ Linh, Mít"; clock "Hết giờ: chọn hộ người còn lại").
- **Big screen**: the arena background, the clock on top, the ring big with each hero's name and one-line power under the seat (6–7 players: portrait beside the stats), roles of Minh Chủ and the dead, attack lines, centre pile and the current move (also "Nam bỏ bớt 3 lá" while someone discards), a log ribbon bottom left, clear of the host controls.
- **Cards travel**: every play flies from the player's seat (my own: from where it sat in my hand) to the pile, and the pile card lands when it arrives; draws fly from the deck one by one, the deck count dropping and the seat count rising as each lands (into my hand on my phone); gear flies to its slot; Đỡ / duel Chém fly under the attack card; Trộm / Phá fly from the victim.
- **Moments** (self-removing overlays on the seat they concern, phones quiet when a TV is present: only the attacker / victim phone gets the big version, the rest a small nudge): Chém slash, −1 red flash + shake (red edge when it is you), Đỡ shield pop, +máu, "Thoát chết!" rescue, Ám Khí/Loạn Chiến ripple from the attacker + banner, Quyết Đấu: both portraits face off in a big moment + shake, steal/Phá card flights, equip pop, +3 lá reward, death: skull on the seat + an opaque role-card banner over a dimmed table + bigger shake for Minh Chủ; whatever follows (the +3 reward flying from the deck, Minh Chủ's penalty, the end) waits for the banner, and every running clock is extended by the banner's length. Minh Chủ killing his own Hộ Pháp: a big moment with the Minh Chủ card, shake, a groan and grey rain over the table. Every overlay is kept 8 px inside the screen. On the final blow the table stays up until the banner is gone, then the end screen (confetti for the winners; the losers get grey rain and a groan).
- **End**: the winning team (role art), how it ended (who killed Minh Chủ at which turn), every player's hero, role and fate (hearts left or 💀 lượt N, 🎯 guesses), best moments (most damage dealt, the winner who survived on 1 máu, best guesser or most blocks), "Ai hạ ai" kill timeline; Về phòng (30 s countdown) + Ván nữa in the bottom bar. Ma Đầu alone gets its own splash (the demon behind the title). TV: big title across the top, then three columns.

## Design decisions
- Reactions are always on a 10 s clock (even with the turn clock off) so area attacks never stall.
- Auto-rescue (Rượu / Hòa Thượng) instead of a prompt: it is always the right call, and it keeps the flow snappy.
- Bots read a public "heat" score (who attacked Minh Chủ, who attacked suspected enemies) to choose targets; Hộ Pháp never hits Minh Chủ; Ma Đầu leaves Minh Chủ for last; area attacks held while Minh Chủ is on 1 máu unless the bot wants him dead. 200-game sim: Minh Chủ side ~52 %, Phản Đồ ~38 %, Ma Đầu ~10 %, ~40 turns average.

- **Recording** (test/record.mjs GEN_AUTO, scene `ghrec`, 5 players): `GiangHoUI.recGapFor(S, m)` waits per move as long as the events it produced need on screen (the same chain offsets the UI uses: draws 160 ms a card, a death banner 3.2 s before the reward, the Quyết Đấu moment 1.8 s, plus the last flight / pop), with floors resp 900, end 600, pick 900, discard 900, otherwise 1250 ms. `recTap(m, S)` plays Nam's phone moves through the real buttons (card → target → Trộm tile → button, Bỏ lá, Thiền, Chịu đòn …), one tap every 280 ms; if a step is missing it hands the move to the engine so a recording never stalls. `recGap: 1000` makes the driver wait 1.6 s after Nam's tap.

## Open questions
- Should Hộ Pháp / Thần Y be able to save a dying Minh Chủ with Rượu out of turn? (Not built: only self-rescue.)
- The dying player's Rượu is used automatically; some tables prefer a choice.
- **End (phone)**: under "Ai hạ ai", a "Khoảnh khắc" list fills the spare room (up to 3, fewer when the kills list is long): the heaviest beating, the escapes (Rượu Thuốc / thiền), Quyết Đấu wins, Minh Chủ's lowest máu, the best guard when the highlights don't already name them. A Ma Đầu win puts the demon behind the title only (masked, never over the cast).
- **Room react button** (shared): moved by this game's CSS into the hand's reserved right gutter, 40 px, 8 px clear of the panel border.
- **Cards in flight** (draws, the +3 reward, steals): the render itself holds them back (a pending-incoming count per seat, plus my incoming card ids); the hand, the seat counts and the deck count only change as each card lands, so nothing shows before it is dealt. A thief's victim sees which card left their hand ("−Đỡ"; the engine shows the card only to the two players involved).
- **Hand**: one card size (46 px); the spare room becomes the gaps (overlap past 6 cards), so a draw or a play never resizes the hand.
- **Clocks for bystanders** name who answers ("Hết giờ: Linh chịu đòn"); the panel height never depends on the first measurement of the bar, so the first tap moves nothing.
- **Pile captions** use the log's verbs ("Mít trộm 1 lá của bạn", "Huy mở Tiệc Rượu", "Nam dùng Tình Báo"); my own discard shows no centre pill on my phone.
