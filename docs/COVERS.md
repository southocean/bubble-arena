# Front page covers

`art/covers/<id>.webp` (16:9, shown as 4:3 tiles, 16:9 big cards, small thumbs). The busy paintings (`art/<id>/cover.webp`) stay on the rules pages and the chat background.

Nam, 17 Dec 2026: when every cover is rich in the same way, none stands out.

- **One idea per game**: its signature, not a scene. If the title is hidden, a player should still name the game.
- **One technique and one ground colour per game**, unlike its neighbours in the Popular order (2 columns on phones, 6 on desktop). Judge on the wall, never alone.
- **At least half the picture is plain ground.** Subject in the middle 60%: the rank badge (top left) and the heart (top right) sit on the art.
- It must read at 170 px. No text. Rules right: number of cards, board shape.

## Add or redo one
1. Add a line to `C` in `art/covers/make.py` (id, ground, idea, technique), run it: the prompt is in `prompts.json`.
2. Generate it (ChatGPT or Gemini), save as `art/covers/src/<id>.png` or `.jpg` (not in git), run `python art/covers/make.py cut`.
3. Subject too big, small or under the heart: `SMALLER` in make.py (scale, shift down). Subject off centre on purpose: `object-position` next to `.gc-art.cover` in style.css.
4. Bump the cover `?v=` in app.js, look at the wall: `node test/party-shots.mjs <tmp dir> '^k'`.
