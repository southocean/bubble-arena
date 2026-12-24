# Ván nháp (practice rounds)

`?trial=<game>` plays a guided practice game in the browser: the real engine, the real phone screen, bots in the other seats. A coach stops the game, lights one spot and says one thing. Nothing touches anyone's history.

**Who can open it:** everybody, on their own phone, whenever they like.
- Waiting room: "Chơi ván nháp" under Start (host) or "Đang đợi…" (the rest). Gold until this phone has finished one of that game, then an outline; always an outline for the host, whose main button is Start.
- It opens as a frame over the room (`openNhap` in `app.js`, `?trial=<id>&in=1`), so the seat and the connection stay. The others see "chơi nháp" under the name (`practice` message → `view.practice`, never stored). Start, Thoát or the phone's back button closes it.
- Somebody watching a game in play: room menu.
- Front page: the rules popup of each game (a page of its own; Thoát goes to the front page).

**Look:** the Namurai tour: a dark screen, the subject lit with a ring that pulses when it lands (gold = look, green = tap), Lùi / Tiếp / Thoát on the card. Lùi only appears between tips that are words alone: a move cannot be taken back.

- `trial/trial.js`: the private room, the coach, the end card. `trial/trial.css`: how they look.
- `trial/<id>.js`: one script per game. **`trial/oanquan.js` is the model.** Listed in `window.TRIALS` in `index.html`.
- `node test/trial.mjs <outDir> <id,id…> [vi|en]` plays it like a person, shoots every tip and reports faults. It must print ✓ in both languages.

## A script
```js
(function () {
  window.Trials.<id> = {
    bots: 3,                      // other seats (respect the game's minimum)
    opts: { turnSec: 0 },         // lobby options, only values the engine allows; turn clocks off, shorten the game
    before: (S, me, bots) => {},  // before the engine's start()
    setup: (S, me, bots) => {},   // right after start(): stack the deal, give `me` the first turn. S = the room, S.<state key> = the engine state
    bot: (S, name, me) => null,   // force a bot's move when a lesson needs one (a message for engine.act), or null = its own move
    pace: 1500, realtime: false,  // ms a bot thinks; realtime: true for games where everybody races on a clock
    won: (v, me) => bool,         // only if v.winner / v.winners / place 1 does not say it
    tips: [ … ],
    win: { vi, en }, lose: { vi, en }   // the end card: why you win, why you lose. One or two sentences
  };
})();
```
A tip: `{ vi, en, at, do, when, go, any, until, during, run, free, auto, id }`
- `vi`, `en`: the words. HTML `<b>` only.
- `at`: CSS selector of what to light (all matches, one frame round them). None = the words sit in the middle.
- `also`: CSS selector of what else the words mention; each gets a light of its own (`at` / `do` gets the main one). Cards already picked (`.hc.sel`) are lit by themselves while a button is asked for.
- no `do`: the player reads and taps Tiếp. `do: '<selector>'`: the player must tap the lit element (it is the real button); the tip ends on that tap.
- `when: (v, prev, R) => bool`: `v` = the view the phone gets (the engine's `view()`), `R.S` = the room. Tips come **in order**: a tip waits until its `when` is true and its element is on screen, and the ones after it wait too. In between the game runs normally, so write no `when` if the next moment is right there, and `when: v => v.myTurn` (or what the game calls it) to wait for the next turn.
- `any: true`: not in order; shows the first time its `when` is true (a rare event worth explaining). It may never show. Use at most 2.
- `go: (S, me, R) => {}`: runs when the tip closes. Use it to set the table for the next lesson. Keep the state legal (no card twice, totals right).
- For a move that is not one tap (drag, several cards, typing): `do: '<area>'`, `until: v => bool` (ends when true) and `auto: R => {}` (what the tester does instead: click elements, or `Trial.room()` + `Games.act`). `free: true` lets every tap through.
- `after: 1500`: wait this many ms once the tip could show. Use it on every tip that tells the result of a flip, roll or reveal: the player sees it first, then reads about it.
- `run: true`: the clock keeps running while the tip shows. `during: true`: may show during an animation beat (`v.beat`).

## What makes a good one
1. **Order:** the goal → what is mine on this screen → my first move, done by tapping → what the others do on their turn → each important rule at the moment it matters → how it ends. The player acts within the first 4 tips.
2. **Teach by doing.** Set the table so the lesson really happens (the capture, the bluff, the bust), and say what the result means right after it.
3. **Winning and losing** are both explained, one of them by playing it. The game must END: set it up so it finishes in about 1–3 minutes, 10–18 tips. Prefer that the player wins.
4. **Short.** One idea a tip, at most about 160 letters, words a friend would say. No fluff, no jokes that hide the rule. Vietnamese first: natural southern spoken Vietnamese, the same words as the game's screen. English equally short; use the English words of `i18n/<id>.js` for cards and buttons.
5. **True.** Everything said must match the engine as built (`games/<id>/engine.js`, `docs/<ID>.md`), numbers included.
6. **Every selector exists on the phone screen** in `games/<id>/ui.js` at that moment, and points at the thing the words are about. Never light the whole screen.

**No server calls.** Practice must never touch the live server (`app.js` skips `/api/club` when `Trial.game` is set). On 2026-12-22 the test runs did, and used up the free plan's rows read for the day: every room was down until 00:00 UTC. Since 24 Dec `app.js` also refuses the live club to any automated browser. What things cost: `test/cost.mjs`.
