# Bầu Cua Tôm Cá (`baucua`)

The Tết dice game every Vietnamese family plays. Simple rules, so all the effort goes into making it beautiful and juicy: a painted Tết night, lacquered animal tiles, a porcelain bowl that shakes and lifts, coins that fly.

## Rules (ours)
- 2–12 players. The game is the banker (nhà cái), so everyone plays.
- Six animals: **Nai, Bầu, Gà, Cá, Cua, Tôm**. Three dice, each face one animal.
- Everyone starts with **100 xu** (ancient coins).
- A round: **Đặt cược** (bets, 20 s, ends early when everyone taps Xong) → **Lắc** (the bowl shakes, ~2 s) → **Mở bát** (the bowl lifts, dice show) → pay-out → next round.
- Bet on any animals, any amounts (chips 1 / 5 / 10 / 25 xu, tap a tile to add, long-press or the ↺ to take back). You can't bet more than you hold.
- Pay-out per animal you bet on: each die showing it pays your stake once (1 die = ×1, 2 = ×2, 3 = ×3) and you keep the stake; if none shows, the stake goes to the bank.
- Broke? You get a **lì xì** of 20 xu from Ông Địa (counted as a debt of 20 on the final board) so nobody sits out.
- The game ends after the set number of rounds (10 / 15 / 20 / no limit, host ends it), ranking by xu minus lì xì received.

## Screens
- **Phone**: the six tiles as a 3×2 mat filling the screen, my bets stacked on each as coins, the chip picker and my purse, Xong. During the roll: the bowl shakes on the phone too (and a buzz); on the reveal my net (+15 / −10) flies up, winning tiles glow.
- **Big screen**: the Tết courtyard, the mat on the table with everyone's bets as little coin stacks with avatars, the porcelain bowl on its plate shaking, lifting off to show three dice; winners' coins fly to their seats; a leaderboard strip.

## Juice
Bowl shake sound + rattling dice, the lift with a gasp, a gong for a triple, coin cascade sounds, Ông Địa laughing for a big win (×3), a sad cat for losing everything, firecrackers at the end.

## Round 1 (built 4 Dec 2026)
- Engine `games/baucua/engine.js` + `test/baucua-sim.js` (pay-out, triples, lì xì as debt, host end refunds, kick, bots, Ván sau).
- Art from ChatGPT, cut by `art/baucua/cut_bc.py` (tiles, bowl, plate, coins, lì xì, Ông Địa, Thần Tài, the cat, the lion; `cut_bc.py cover` composites the cover).
- Review passes (Nam Ngu, DESIGN, UX), fixed in one batch:
  - §0 agency: the 7 s result was a dead wait → **Ván sau** button (auto-pressed by the clock, wears its ring); everyone ready → next round once the coins have landed (3 s).
  - §0: Xong wears the betting clock's ring (the clock opens the bowl for you).
  - Fit: phone min-height trimmed so the result and end screens fit 390×760.
- Open: hear every sound on a real phone; a jackpot moment for triples on the phone (now TV crackers only).

## Round 2 (Nam's QA, 4 Dec 2026)
- **No Ván sau, no countdown after the reveal.** The result holds exactly as long as its animation (3.4 s; a double 3.9 s, a triple 4.6 s with the lightning), then the next round starts by itself and its betting clock starts fresh. The button bar is empty while the bowl shakes and lifts.
- After betting, the button is **↶ Đặt thêm** (an action); who is still betting is not written in a button any more.
- The timer bar drained twice as fast (empty at 10 s of 20): the redraw fix kept the bar element and every update re-applied the elapsed time. Fixed for every game in `Arena.tbar` / `Arena.ring` (keyed by their clock).
