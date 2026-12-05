---
name: game-ui
description: Workflow for building or changing any screen of a phone-first party/card game (Bubble Arena and similar). Use before designing a new game screen, porting a classic game, or QA-ing UI. Covers research of existing apps, the shared design rules, the screenshot/recording harness, and self-QA.
---

# Game UI workflow

Apply in this order. The rules live in `docs/NAM-NGU.md`. Read it first:
- Part 0: Nam's core principles (essentialism; fun at the right time);
- Part 1: the tester persona;
- Part 2: the design language, its shared conventions (D8) and the known drift (D9);
- Part 3: engineering (update only what changed);
- Part 4: the QA passes.

The tester is the `nam-ngu` subagent (`.claude/agents/nam-ngu.md`).

## 1. Research before designing (classic games)
- Find how the established apps do it (for Vietnamese games, the Vietnamese apps: they were made by and for that audience) and the real-table rules from at least two sources. If sources disagree, pick the most common rule and say so.
- For each layout choice in those apps, write down the problem it solves. Copy the solution and adapt it to portrait phones; never copy blindly.
- Rules first: write engine assertions for the fiddly rules (who moves when, what moves where, when the hand ends) before building UI on top.

## 2. Plan the screen against docs/NAM-NGU.md (Part 2)
- Fixed zones: header, sticky status, table (static geometry), hand row, clock bar, action bar of ≤3 buttons ≥64px.
- List every piece of information a player needs at each moment; it must be on the table before you trim for space.
- For every action, decide its feedback: what moves from where to where, what label appears on whose pile, what sound.
- Use the shared components (tbar, ring, splash, floatAt, stickerAt, result panel, ready badge); do not invent per-game variants.

## 3. Build
- Use tokens (`--gold`, `--red`, `--ink`, `--muted`, `--line`), Baloo 2, and the house easing curves.
- Every entrance animation must survive a re-render (continue with a negative `animation-delay`, or stop once landed).
- Moves fly from the actor. Messages land on the actor's pile. Clocks say what happens at zero.

## 4. Verify (do not skip)
- Add or update scenes in `test/shots.html` and the list in `test/shots.mjs`; run `node test/shots.mjs <dir>` and **look at** the images.
- Force a re-render mid-animation (e.g. `window.__fake.broadcast()`); nothing may replay.
- Record a hand: `REC=<game>phone node test/record.mjs out.mp4` (ffmpeg via `FFMPEG=`), and check frames.
- Run the engine sims; add assertions for anything Nam reported.
- Review as Nam Ngu (`docs/NAM-NGU.md`): faithful? everything visible? feedback for every action? static? minimal copy?
- **Per-game checklist (every game, every time):**
  - [ ] Sound effects for every move and every big moment, audible on a phone (not just faint tings). Test with sound on.
  - [ ] No locked states: every wait has a button (Next hand / Ready) that taps itself on the clock and starts as soon as everyone is ready.
  - [ ] Rituals never block: face-down cards turn over by themselves after 1 to 2 s.
  - [ ] Every card shows rank AND suit at every size, court cards included.
  - [ ] The DEMO room: bots are never the name you play as; bots can be added and removed from the waiting room.
  - [ ] Impactful actions (anything that hurts or changes another player) have juice: shake / slam / flash / splash / heavier sound, scaled to the impact (NAM-NGU §0b lists them per game).
  - [ ] Piles keep their shape: a card that lands stays where it landed; only the new card moves.
  - [ ] Anything that turns (direction rings, spinners) survives a re-render without restarting.
  - [ ] Any button the clock presses for you has the timer ring (btn timed + Arena.ring), same size as the other action buttons.
  - [ ] A button that appears in several states (on turn / off turn / drawing / picking) keeps the same slot in all of them.
  - [ ] Result screens read at table size: names and numbers as big as the Ready button text; rank changes as "#4 ▼".

## 5. Ship
- Publish the gallery artifact with the new shots and videos, numbered, so feedback can cite shots.
- When a design rule changed, update `docs/NAM-NGU.md` in the same commit.
