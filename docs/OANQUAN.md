# Ô Ăn Quan (`oanquan`)

The pebble-and-chalk game of every Vietnamese schoolyard: ten squares, two half-moon "mandarin" pits, scoop a square and
sow it round the board, and eat what lies beyond an empty square. Exactly 2 players on phones; anyone else in the room
watches; the big screen shows the board for the room. Root `OAnQuan`, UI `window.OAnQuanUI`, state `s.oq`, shots `oq`.

## Research
Sources: vi/en Wikipedia (Ô ăn quan), the rule write-ups that come with Quangame (App Store id1468664097), skich.app and
ziap.itch.io/o-an-quan, and the usual school / parenting rule pages. Agreed by nearly everyone:
- 10 dân squares, 5 per side, 5 dân each; 2 quan pits, each holding one big quan stone.
- Sow from one of your own non-empty squares, either direction, one stone per pit, quan pits included.
- Next pit after the last stone: a filled dân square → pick it up and go on; empty then filled → eat the filled one, and
  keep eating while empty, filled repeats; two empties, or a quan pit to pick up from → the turn ends.
- Your five squares all empty at your turn → put one dân from your pile in each (borrow from the opponent if short, repaid
  at the end).
- **Hết quan, tàn dân, thu quân kéo về**: when both quan pits are empty the game ends and each side keeps the dân left on
  its own row. Quan = 10 (some say 5), dân = 1.

Argued between versions (our pick in bold):
- Quan worth **10** or 5. 10 is the common school value and makes 70 points in play.
- Dân in the quan pits at the start: **none** (some put 5 dân in each quan pit; it slows the opening and is less familiar).
- An empty quan pit counts as a gap for eating: **yes** (empty quan pit, then a filled square → eat it).
- **Quan non** (you may not eat a quan pit holding fewer than 5 dân while the quan is in it): common in some schoolyards,
  unknown in others, so it is a **lobby option, off by default**. With it on the turn ends instead ("Quan non" on the pit).
- Game ends on both quan pits **empty of quan and dân** (a stray dân in a quan pit keeps the game going until it is eaten).

## Rules as built
- Ring order: pits 0–4 are seat 0's squares, 5 the right quan, 6–10 seat 1's squares, 11 the left quan.
- Turn: choose a square and ⬅/➡; the engine sows step by step (`pick`, `drop`, `cap`, `stop` steps with times).
- Empty side at your turn: refill beat ("Rải lại quân"), borrowing the shortfall ("Vay N dân"); if the opponent
  cannot lend enough either, the rows are swept and the game ends (a quan pit still holding stones stays unclaimed).
- End: both quan pits empty → the dân on each row fly to their owner (sweep beat) → score = dân + 10 × quan − your loan +
  the opponent's loan. Highest score wins; ties are draws.
- Clock (lobby: off / 20 / 30 / 45 s, default 30): at zero the square you tapped is played in the bot's preferred direction
  (the `aim` message tells the engine what you selected), otherwise the bot's pick.
- Leaving mid-game: the other player wins (`why: 'empty'`); bots take seats like any other game.
- Bots: greedy on the turn's points, plus one ply of the opponent's best reply, plus small noise.

## Phone and TV
- The board is horizontal, full width, with your row at the bottom; seat 1 gets remapped pit positions instead of a
  rotated image. The art is drawn in five horizontal strips: the top and bottom frame and the middle band (the gold
  scrolls on the side edges) keep their shape, the two bands between stretch (up to about 2× the art's height on the
  phone) so the pits are deeper and the pebbles bigger (pebbles size by the pit's width and height). The strips above and below
  are compact: mascot (think / happy / sad), name, score (plus "vay N" when you owe), and the heap of what you ate.
  The mascot goes by seat on every screen (seat 0 the boy, seat 1 the girl); only the board positions turn.
- Two-step choice: tap a glowing square; where each way drops its last stone is dashed (blue = left, gold = right, split
  half and half when both land on the same pit). Then **⬅ Rải** or **Rải ➡** in the thumb zone (64 px, pinned; dim
  until a square is picked). With a clock, the clock's square is picked when the turn starts and its button wears the
  ring; with no clock nothing is picked.
- Sowing replays the engine's timed steps from `last.before`: the hand carries the count, one pebble per pit with a tick,
  one steady pace however long the chain (340 ms a stone, 700 ms to pick up again; it used to speed up, and nobody could follow: Nam, 22 Dec 2026). Captures fly to the pile with +N; a quan capture plays
  fx-capture, "ĂN QUAN!" on the board, shake and confetti; the player who lost it sees a grey "MẤT QUAN!" with the red edge and a long buzz. Count badges from 10 stones (up to 9 are drawn). Tappable squares have a dark ink ring inside a bright one and breathe; the fill label ("Rải lại quân" / "Vay N dân") holds for the whole refill. Reloads draw the right moment
  silently.
- TV: the big board in the middle, the two strips above and below with the turn block in the active one.
- End: the winner's kid on rays, the score as dân + quan stones ×N (a dim stone ×0 when none) ± loan, highlights (biggest haul, longest chain, who took which
  quan), Về phòng / Ván nữa.

## Lobby with more than two
The shell caps the table at 2 (games/index.js CAP), so a third person cannot claim a seat; that is shared shell
behaviour for every capped game and is left alone. The lobby options say it instead: someone without a seat reads
"Bàn đủ 2 người · bạn xem ván này"; the two players read who plays and that anyone who joins later watches.

## Mascot moods
think while waiting; an eager lean (the think art, bouncing) while your own hand sows; then happy if the sow ate,
sad for the one who lost a quan, think otherwise; sad during your refill; happy / sad at the end.

## Tests
- `node test/oanquan-sim.js` — rules unit checks and 600 bot games (all end, 70 points conserved, replay exact).
- Shots: `SHOTS_PORT=9376 ONLY='^oq[0-9]' node test/shots.mjs <dir>` (rows in test/rows/oanquan.mjs, rigs in
  test/scenes/oanquan.js; live moments are fired by `window.__oqGo()`).
