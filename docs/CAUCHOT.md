# Câu Chốt

A fill-in-the-blank party card game with a rotating judge, for 3–10 players (genre: Apples to Apples and the like). Our own name, rules text, cards and look.
Engine `games/cauchot/engine.js` (state `s.cc`, `window.CauChot`), UI `games/cauchot/ui.js` (`window.CauChotUI`), CSS `games/cauchot/cauchot.css`,
sim `test/cauchot-sim.js`, scenes `test/scenes/cauchot.js` (ccpick, ccjudge, ccjudgeme, ccshow, ccend).

## Rules as built
- 7 answer cards each. Each round one player is the judge (Giám khảo) and shows a prompt with one or two blanks.
- Everyone else picks card(s), in order for two blanks, and locks in (Chốt). At the clock, missing players get random cards.
- The plays show anonymous and shuffled as full sentences. The judge taps one (the finger shows on the TV) and crowns it: +1 point.
  Then every author is unmasked. At the clock, the judge's highlighted play wins, or a random one if none is highlighted.
- Hands refill to 7, and the judge seat moves to the next player. First to the target (5, 7 or 10) wins.
- Each player can swap the whole hand once a game.
- If the judge leaves, the round restarts with the next judge and played cards go back to their owners.

## Language and decks
The game plays in English (Nam's friends asked for it on 2026-12-11). All cards were written fresh for this group: Vietnamese family, Tết, Stockholm life. Gemini wrote the family decks, Codex the after-midnight ones.
- `safe` "Family": 80 prompts and 260 answers.
- `late` "After Midnight" 🔞: 70 prompts and 240 answers.
- `both`: Family and After Midnight together (the default).
- `vi` "Tiếng Việt": the Vietnamese decks `viSafe` (80/260) and `viLate` (70/240).
- The decks are inlined in engine.js between `/*DECK*/` and `/*END*/`.
- Mid-sentence, a card loses its capital ("A dick pic" → "a dick pic"); acronyms and "I" keep theirs.

## Not done yet (first version, shipped fast for a live game night)
- No cover art: the game card falls back to 🃏 (art/cauchot/cover.webp is missing).
- No Nam Ngu QA passes yet, and no recordings.
