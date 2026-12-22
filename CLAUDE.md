# Bubble Arena: working notes for Claude

Bubble Arena is a phones + TV party-game library for Nam's Vietnamese friend group in Stockholm:
- Live site: southocean.github.io/bubble-arena (GitHub Pages from `master`).
- Rooms run on the Cloudflare Worker `phao-party` (`server/`).

## Read first
- **`docs/NAM-NGU.md`** is THE standard every screen is judged by. It has five parts:
  - Part 0: Nam's core principles;
  - Part 1: how Nam plays and judges;
  - Part 2: the design language, its shared conventions (D8) and the known drift list (D9);
  - Part 3: engineering rules;
  - Part 4: how a QA pass runs, and the questions it answers.
  When a rule changes, update it in the same commit as the code.
- **`docs/<GAME>.md`**: rules as built, decisions and QA notes for each game.
- **`docs/NEXT-GAMES.md`**: the build-next list.
- **`docs/PARTY.md`**: the Party games tab (`party/`): real-life games with comic-page rules, separate from the online games. QA notes in `docs/PARTY-QA.md`.

## The tester: Nam Ngu
- **The agent:** `.claude/agents/nam-ngu.md` is a subagent (`subagent_type: "nam-ngu"`). It plays a game from the seat against docs/NAM-NGU.md and returns a numbered backlog, what feels great, and a verdict per rule. It never edits code.
- **QA per game, exactly three passes, each followed by a batch of fixes** (Nam's rule):
  1. Nam Ngu pass;
  2. design-principles audit (Part 0 + Part 2, D1–D9);
  3. Nam Ngu pass 2.
- **Functional QA comes first:** the engine sim proves the game follows the rules.
- **Show Nam fresh footage:** screenshots and recordings go into `admin.html` (the QA page, one tab per game; local only: admin.html and admin/ are git-ignored, never published) and are re-made whenever screens change.

## Build and test
- **Preview:** `python test/serve.py 5190 <repo>`. It supports Range requests so videos seek; never use `python -m http.server`.
- **Engine sims:** `node test/<id>-sim.js`.
- **Screenshots:** `ONLY='<regex>' node test/shots.mjs <outdir>`.
  - Scenes live in `test/shots.html` (`?scene=`) and `test/scenes/<id>.js`; rows in `test/shots.mjs` and `test/rows/<id>.mjs`.
  - A phone view taller than 390×760 prints `OVERFLOW`.
  - Shots flake under load (a blank shot, "X undefined"): re-run, and give each parallel run its own `SHOTS_PORT`.
- **Recordings:** `REC=<game>phone|tv REC_PORT=93xx FFMPEG=<ffmpeg.exe> node --max-old-space-size=12000 test/record.mjs out.mp4`.
  - Run **ONE AT A TIME**: parallel runs produce one-frame videos.
  - Compress for admin with `-c:v libx264 -crf 27..30 -preset slow -an`.
- **Deploy the Worker:** `cd server && npx wrangler deploy`. It bundles every engine.
- **Smoke test:** `node test/server-smoke.mjs wss://phao-party.hainam2511.workers.dev`.
- **Asset versions:** bump `?v=` in `index.html` on every ship.
- **Commit, push, deploy only when Nam asks.** Commits end with the Co-Authored-By line.

## A new game
- **Files:**
  - `games/<id>/{engine.js, ui.js, <id>.css}`, registered in `games/index.js` and `index.html`;
  - `test/<id>-sim.js`, `test/scenes/<id>.js`, `test/rows/<id>.mjs`;
  - `docs/<ID>.md`;
  - `trial/<id>.js`, the practice round (docs/TRIAL.md), listed in `window.TRIALS` in `index.html`; `node test/trial.mjs <out> <id>` must pass in vi and en;
  - win odds in `games/odds.js` if a game can be decided long before it ends (docs/CONCEDE.md);
  - `art/<id>/` (cut by a script, with a WISHLIST.md).
- **Original games only:** our own names, rules text and art in the genre, never the source game's. One exception, Nam's call: the English titles are the well-known names (docs/I18N.md).
- **Language:** every screen in Vietnamese by default, English optional (docs/I18N.md). When you add or change text: Vietnamese text needs its English in `i18n/<id>.js`; English text (shell, Pháo Nổ, Câu Chốt) needs its Vietnamese in `i18n/vi.js`.
- **Reserved message types can't be game moves:** claim, release, takehost, watch, sit, start, again, back, more, bot, admin, react, hold, ping, chat, concede (and chatlog, kicked, server to phone).
- **Chat** is shared by every game (`chat/chat.js` + `chat/chat.css`, `docs/CHAT.md`): never copy it into a game. A game may export `chatTheme` from its UI module.
- **CSS:** prefix every class with the game (`.xx-…`). style.css has globals that bite, e.g. `.mini` (opacity .35).
- **Art:** made in ChatGPT, only in the existing "Art prompts" chat. Ask for sheets on flat magenta #FF00FF with WIDE gutters and no text; covers are separate 16:9 images. Eyeball every image for hands, hair, dice and anatomy before wiring it in. More detail in `docs/HANDOVER-WORKPC.md`.

## Windows gotchas
- **Python:** `python`, with `PYTHONIOENCODING=utf-8`, or Vietnamese text crashes.
- **Patch scripts:** write them to files; heredocs with JS strings or non-ASCII text break.
- **ffmpeg:** it is not on PATH (see the user's memory for the full path).
