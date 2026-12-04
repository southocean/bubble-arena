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
