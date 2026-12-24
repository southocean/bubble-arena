# Xin thua (giving up a decided game)

Nobody should have to play on with no real chance (Nam, 22 Dec 2026: 10 to 40 in Ô Ăn Quan). When a game is decided, the players behind are offered a way out, like resigning in chess.

- `games/odds.js`: win odds from public numbers only (score, how much of the game is left). `node test/concede-fit.js [games per size] [ids]` plays bot games, fits the numbers and prints how honest they are.
- `games/index.js`: puts `odds`, `decided`, `gaveUp`, `giveUpWait` in every view and handles `{ type: 'concede', on }`. The game ends when everyone but the leader agrees; bots and away seats agree by themselves. A comeback clears the votes.
- `app.js` (`giveUpOffer`): the popup opens once a game, never over a running move; "Chơi tiếp" closes it and it stays in the ☰ menu.

## The cut-offs (measured 22 Dec 2026, on games the fit had not seen)
"Offered" = everyone but the leader is at or under the cut.

| Game | Cut | Offered in | Median moment | Leader lost anyway |
|---|---|---|---|---|
| Ô Ăn Quan | 5% | 78% of games | 81% of the game | 0.8% |
| Lật Hình | 5% | 66% | 88% | 1.5% |
| Tỷ Phú | 3% | 73% | 65% | 3.2% |
| Khẩn Hoang | 2% | 6% | 87% | 2.8% |
| Bảy Lá | 2% | 8% | 83% | 3.9% |

No offer, on purpose:
- **Cờ Cá Ngựa:** the side the numbers wrote off still won about 1 game in 10 (one kick turns it).
- **Đua Trâu, Xuyên Việt:** hardly ever decided early.
- **Hidden scores or hidden roles** (Chợ Ngọc, Đào Vàng, Thối Khỏi, Ma Sói, Nội Gián, Nỏ Thần, Gián Điệp, Giang Hồ, Tam Quốc, Nhà Ma): real odds would leak secrets.
- **Card games by the hand and short party games:** each hand or round is its own win.

The odds come from bots, which play a little worse than a good human: read them as a guide, not a proof.
