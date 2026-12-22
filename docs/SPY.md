# Ai Là Gián Điệp (`spy`)

Odd-one-out word game (like the TV show "Ai là gián điệp" / Who is the Undercover). Simple, social, the talking happens out loud; the phones keep the secret words and the votes.

## Rules (ours)
- 4–12 players.
- Most players are **Dân thường** and get the same word (e.g. *Phở*). The **Gián điệp** (1 for 4–6 players, 2 for 7+) get a close but different word (*Bún bò*). The Gián điệp is told so (option **Gián điệp: Biết vai mình**, the default since 22 Dec 2026); with **Không biết** nobody is told which they are, so the spy bluffs in good faith.
- Optional **Mũ Trắng** (6+ players): gets no word at all, only "Bạn là Mũ Trắng", and must bluff.
- **Mô tả** (describe): in turn order, each player says ONE short phrase about their word, out loud. The phones show whose turn it is with a short clock (20 s); the speaker taps Xong (or the clock moves on).
- After everyone has spoken once, **Bỏ phiếu** (vote, 45 s): everyone votes on their phone for who to put out. Most votes is out; a tie = a quick revote between the tied players, a second tie = nobody out.
- The one put out is revealed: Dân thường / Gián điệp / Mũ Trắng. A Mũ Trắng who is put out may guess the Dân thường word: right = Mũ Trắng wins alone.
- **Dân thường win** when all Gián điệp and Mũ Trắng are out. **Gián điệp win** (with the Mũ Trắng) once only one Dân thường is left (Undercover's rule; the first draft said "as many as the Dân thường", which ended 8-player games after two wrong votes).
- At the end every word and role is shown.
- Word pairs: ~150 Vietnamese pairs in themes (đồ ăn, nơi chốn, đồ vật, nghề, con vật, Tết…), never the same pair twice in a session.

## Screens
- **Phone**: my secret card (tap to see, like Ma Sói's "Xem vai"), whose turn, my vote grid, the result.
- **Big screen**: the café, the players in a ring with who is speaking lit, round number, the vote reveal (votes fly in), the reveal card (role art), the final words.

## Round 1 (built 4 Dec 2026)
- Engine `games/spy/engine.js` + `test/spy-sim.js`; words in `games/spy/words.js` (themed pairs, never repeated in a session). Win rule as in Undercover: Dân thường win when no Gián điệp / Mũ Trắng is left; the hidden side wins at one Dân thường.
- Art from ChatGPT, cut by `art/spy/cut_spy.py` (card back, three role cards, caught / escape, the café, the cover).
- Review passes (Nam Ngu, DESIGN, UX), fixed in one batch:
  - §0 agency: the 7 s reveal was a dead wait → **Vòng sau** button (ring, auto-pressed); everyone ready (the voted-out too) → next round after the card has turned (2.5 s).
  - §0: Đã xem and the speaker's Xong wear their clock's ring.
  - TV: seats on a rounded rectangle instead of an ellipse, so the centre panel never covers a name; smaller centre panel.
  - Phone end: the art sits beside the verdict, the whole table fits; no em dash for the Mũ Trắng's word (“không có từ”).
- Open: a spoken “tới lượt bạn” for the speaker; bots vote at random, so recorded bot games end fast.

## Round 3 (Nam's QA, 5 Dec 2026)
- Pack tiles show no word counts (the mixed tile reads "Trộn (bí mật)"); rows are compact.
- Vote and wait screens fit one phone screen: waiting states are a plain status line (`.pk-status`), the "Bỏ bầu" button is gone (tap another face to change your vote).
