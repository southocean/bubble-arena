# Builder brief: one new Bubble Arena game

You are building ONE new game for Bubble Arena (repo C:\projects\friends\bubble-arena), a phones + TV party-game library for Nam's Vietnamese friend group. Nam's two core principles are **essentialism** and **have fun**. The game must be immediately fun for a new player, with no rules to read first.

## Read first, in full
1. CLAUDE.md.
2. docs/NAM-NGU.md: THE standard (Parts 0–4). Every screen is judged by it.
3. .claude/skills/game-ui/SKILL.md.
4. A shipped game for structure: games/baucua/* (simple simultaneous play) and games/noigian/* (beats, phase completion, end screen). Also their test/*-sim.js, test/scenes/*.js and test/rows/*.mjs.
5. Your game's art: art/<id>/ (PROMPTS.md, WISHLIST.md, the cut .webp files). Use them. Where art is missing, draw it with CSS/SVG in the same spirit.

## Already done for you (don't redo)
- The game is registered in every shared file by test/plumb.py: games/index.js, server/src/index.js, index.html, app.js (GAMES entry, MODS, PREFIX, POPULAR, cover), test/shots.html, test/shots.mjs and test/record.mjs (REC=<id>tv / <id>phone use scene `<pre>rec` with GEN_REC).
- Stub files exist: games/<id>/{engine.js, ui.js, <id>.css}, test/scenes/<id>.js, test/rows/<id>.mjs. Replace them.

## Files you own (edit only these)
- games/<id>/*.
- test/<id>-sim.js.
- test/scenes/<id>.js.
- test/rows/<id>.mjs.
- docs/<ID>.md.
- art/<id>/*.
- Your own GAMES entry line in app.js (name, short, players, desc). Re-read app.js right before editing it; other builders edit their own lines at the same time.

Never edit another game's files, style.css, app.js beyond your entry line, or test infrastructure. If you truly need a shared change, describe it in your report instead.

## How to build
1. **Research first** (docs/NAM-NGU.md "copy prior art"):
   - the real rules of the reference game;
   - how 2–3 popular apps and the board game itself present it;
   - WHY each choice exists.
   Then adapt to phones in portrait plus an optional TV. Write the decisions into docs/<ID>.md.
2. **Original game:** our own name, rules text, card names and art, never the source game's names or text.
3. **Engine** (games/<id>/engine.js): a pure state machine on the room (s.<pre>), with the same API as the other games:
   - DEFAULTS, OPTS_OK, start, again, act, tick, needed, botMove, kick, due, view;
   - seeded randomness via Math.random only;
   - bots that play sensibly (botMove);
   - clocks via due/tick;
   - engine beats for phase completion (NAM-NGU §5b);
   - reserved message types can't be moves: claim, release, start, again, back, more, bot, admin, react, hold, ping.
4. **Sim** (test/<id>-sim.js): rules checks plus hundreds of bot games that all end, invariants conserved, and seat fairness printed. It must pass.
5. **UI** (games/<id>/ui.js + .css):
   - **Phone portrait:** must fit 390×760 AND the worst case 390×650 with nothing touching.
   - **TV:** fills the screen with no black bars; the fullscreen button is in the shell.
   - **Vietnamese UI.**
   - **Prefixed classes** `.<pre>-…`.
   - **Morph rendering** with data-key/data-keep, as the other games do (NAM-NGU Part 3). Nothing flashes or replays.
   - **Rules:** rulesHTML with short rules in Nam's tone.
   - **Lobby options** (lobbyOptsHTML) only if they matter.
   - **No clock bar on the phone:** the timer is the top-right badge or the ring on the default button (§5).
   - **Feedback:** every action gets animated feedback from where it happened; impactful moments get juice; every game has sound (the Arena sound kit, see other games); phases visibly finish (§5b); the suspenseful order in reveals (§5c).
   - **End screen:** memorable, staged and exciting (see Nội Gián's end, §7), with Về phòng (30 s countdown) + Ván nữa pinned at the bottom.
   - **Fab-spot** for the react button. Painted-frame inner borders count for the no-touch rule.
   - **End screen react button:** beside Về phòng / Ván nữa the button floats bottom-right over your content. Leave a free ~56 px spot on the end screen and mark it `<i class="fab-spot end-ok"></i>`; app.js parks the button there.
6. **Harness:**
   - scenes in test/scenes/<id>.js: a seeded game, with bots playing until each moment;
   - a recording scene `<pre>rec` that starts a fresh game with Nam (c0) plus 3 bots, for record.mjs GEN_AUTO;
   - optional UI hooks recGap, recGapFor and recTap on window.<UI>;
   - rows in test/rows/<id>.mjs: [file, group, title, note, scene, 'phone'|'tv', extra, steps]. Cover every stage, the end screen, the rules, the lobby, 650-tall variants of crowded screens, and TV views.
   - File prefix: the game's 2-letter prefix plus a number, e.g. `lh01-lobby`.
7. **Verify:**
   - Run `SHOTS_PORT=<your port> ONLY='^<prefix>[0-9]' node test/shots.mjs <scratch dir>`. SHOTS_PORT is Edge's DevTools port; never use 5190. The static server already runs on 5190.
   - Also run with `PHW=390 PHH=650` into a second dir.
   - Read the shots, fix and repeat until you are proud of them.
   - Never run test/record.mjs (the parent records, one at a time).
   - Never commit.
8. **Report:** what you built, the rules as built, sim results, the best shots (absolute paths), known gaps, and any shared change you need.

Scratch dirs go under C:/Users/Nam/AppData/Local/Temp/claude/d20fa1350808e191/67204117-950b-498d-a142-f6a88931335c/scratchpad/<id>/.
