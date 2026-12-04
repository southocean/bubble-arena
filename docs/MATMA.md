# Mật Mã (`matma`)

Two teams race to find their own agents on a 5×5 grid of words, guided by one-word clues from their spymaster (like Codenames).

## Rules (ours)
- 4–12 players in two teams, **Đỏ** and **Xanh** (auto-balanced; the host can swap people before the start). Each team has one **Trùm** (spymaster), picked at random or by tapping in the lobby.
- 25 words on the big screen. The key (only on the two Trùm phones): 9 agents for the starting team, 8 for the other, 7 **người qua đường**, 1 **sát thủ**.
- A turn: the Trùm types a clue: ONE word + a number (how many words it points to). Teammates discuss out loud, then any of them taps a word on their phone and confirms (**Mở**). Own agent: keep guessing (up to number + 1). Other team's agent or a passer-by: the turn ends. Sát thủ: that team loses at once. The team can **Dừng** any time after one guess.
- First team to uncover all its agents wins.
- Turn clock (optional): clue 90 s, guesses 120 s.
- Words: ~400 short Vietnamese words (one or two syllables, concrete and multi-meaning: *Bàn, Lá, Đầu, Cờ, Ngân hàng*…).

## Screens
- **Phone (Trùm)**: the grid with the key colours, the clue input (word + number), guesses so far.
- **Phone (guesser)**: the grid (words only), the current clue, tap → Mở, Dừng; teammates' proposals shown as their avatars on a card.
- **Big screen**: the table with the 25 cards; revealed cards flip to the painted agent; the clue banner; scores (agents left) for both teams; whose turn.

## Round 1 (built 4 Dec 2026)
- Engine `games/matma/engine.js` + `test/matma-sim.js` (key 9/8/7/1, clue checks: one word, max 2 syllables, not a face-down board word; n+1 guesses, 0 = no limit; Dừng; Sát thủ; finishing your agents wins even when the other team opened the last; clocks; a Trùm leaving hands over; 200 bot games).
- Teams are set up **inside the game** (stage `teams`): auto-balanced, anyone can swap side or claim Trùm, the host shuffles or starts (the clock starts it too). This keeps the shared lobby untouched.
- Art from ChatGPT, cut by `art/matma/cut_mm.py` (six painted agents, the HQ map table, the cover).
- Review passes (Nam Ngu, DESIGN, UX), fixed in one batch:
  - §5 same button same slot: guessing used to swap Bàn for Dừng → three slots: Bàn | Dừng | Mở.
  - §0b juice: hitting the Sát thủ shakes the phones of the team that hit it (level 3) and the TV; a wrong agent nudges (level 1).
  - §6 clocks say what happens at zero (“Hết giờ: đổi lượt”, “Hết giờ: đội Đỏ mất lượt”).
  - TV: grid sized by height so the clue banner always shows; avatars stay round.
- Open: bots give random clue words (fine for tests, silly in a demo); per-team chat is out of scope (the table talks).

## Round 2 (Nam's QA, 4 Dec 2026)
- **Pins.** A guesser taps a card to pin it; the whole room sees whose faces sit on which card (several pins per player). The card you tapped last is your pick (gold frame); **Lật thẻ** at the bottom opens it. Anyone on the team can flip; nobody has to agree. Tap your pick again to take the pin off. Pins clear when the turn ends.
- **What a flip meant**, on the card and over the board: ✓ Chuẩn! (own agent, green), Người qua đường (grey, turn over), Điệp viên Xanh/Đỏ! (the other team's colour, turn over), SÁT THỦ! (black, the team loses). Self-removing overlays, so no re-render replays them.
- **No Bàn button.** The play view carries what it held: both teams (agents left, crew, the Trùm crowned, your team marked, the team on turn glowing) and every earlier clue with coloured dots for what it opened. The host ends a game from the room menu.
- **Buttons are actions only** (DESIGN §4a): Đổi đội / Làm Trùm / Chia lại / Bắt đầu; Gửi; Dừng / Lật thẻ. Status lives in the banner and the hint line.
- **Big screen:** each team is a dossier (name band, agents left with card pips, the Trùm, the crew in a grid, that team's clues).
- **The end** tells the story: score, best clue, sharpest guesser, the Sát thủ, every clue in order with the cards it opened, the final board; Về phòng (30 s countdown, like Pháo Nổ) + Ván nữa stay pinned at the bottom.
- Card backs: an engraved rosette and fine hatching on the paper.

## Round 3 (Nam's QA, 5 Dec 2026)
- **Word packs**, multi-select in the lobby (`packs` option, comma list; at least one stays on): Cổ điển (397 words), Thành phố (58 cities Vietnamese people know and travel to), plus every Gián Điệp pack flattened from its pairs and filtered to short words (≤2 words, ≤11 letters, ≥12 per pack). Mixing packs is the point: one clue that spans two categories. Short packs are topped up from Cổ điển to fill the 25. No word counts on the tiles.
- **No seating order** in setup: teams are made inside the game, so the order means nothing (same for Bầu Cua).
- **Card backs:** the centred rosette is gone (it sat behind the word). Four faint corner flourishes and a thin frame, so the middle stays clean.
- **Flip verdict on the tile itself** (✓ Chuẩn! / – Hụt / ✗ Đỏ!/Xanh! / 💀 Sát thủ!) with two rings; nothing covers the board.
- **Clue log in two columns**, Đỏ | Xanh, newest first, filling the space between the grid and the buttons; the whole play view fits one phone screen.
- **Waiting = a plain status line** at the bottom (`.pk-status`, a dot and text, never button-shaped).
- **Result:** "Số lượt" counts only the winning team's clues.
