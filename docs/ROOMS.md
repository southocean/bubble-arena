# Rooms, Seats & Spectators

Rules as built across every game in Bubble Arena (`games/phao/engine.js`, `games/index.js`, `app.js`, `demo.js`).

## State
- `S.claims` (`{ name: clientId }`): seated players (humans and `bot:*` bots).
- `S.watch` (`{ name: clientId }`): named spectators, strictly disjoint from `S.claims`. Bots never watch.
- `S.sitNext` (`[name, ...]`): spectators queued to sit at the next waiting room or next game start.
- `S.away` (`{ name: true }`): active seats currently driven by the away-bot (including mid-game `watch` / `boot` fallback when a game's `kick` refuses).
- View additions on every broadcast (`Games.view`): `watchers` (names), `sitNext` (names), `watching` (`true` when the viewer is in `S.watch`), and `online` (includes online spectators). Spectators always receive the public view (`G.view(S, null, now)` style) — hidden cards and private roles are never sent.

## Joining (`claim`)
- **Waiting room (`lobby`):** humans always take a seat, even above the game's seat cap (`cap(game)`). Adding a bot still respects the cap.
- **During `play` or `over`:**
  - A name that is a player in the current game (or Ma Sói's narrator) and not in `S.watch` reclaims its seat (reconnect by name).
  - Any other name joins as a spectator (`S.watch`) with no error.
- **Name collisions:** a name held by an online seated player **or** an online spectator returns `"That name is already taken"`.

## Seat cap & Starting
- The lobby allows switching games (`setGame`) even when more humans are seated than the new game's cap; **Start** (`start` and over-screen auto-start / `more`) enforces the cap.
- `Games.start(S, online)` flushes `S.sitNext` into `S.claims` **before** checking `seatOrder(S).length > cap(game)`. If the cap check fails on `over`, `S.more` is cleared, `S.phase` stays `'over'`, the over-cap hint shows above the buttons, **Watch** is offered directly on the over screen (and in ☰), host controls (`spectate`/`boot`) stay available in `over`, and the over screen's auto return to the waiting room keeps running (no deadlock).
- When over the cap, Start is refused, the lobby dims Start, and a status line above Start says `Max N at this table · M must watch` (never inside the button).

## Seamless switching
- **`watch` (own phone, player → spectator):**
  - `lobby` / `over`: moves `S.claims[name]` → `S.watch[name]`, removes from `seats` and `more`.
  - `play`: calls `G.kick(S, name)`. If `kick` returns an error (a game that cannot drop an active player mid-game), sets `S.away[name] = true` so the away-bot finishes the seat until the game ends. Either way, `S.claims[name]` moves to `S.watch[name]` immediately so the phone switches to spectator view at once.
  - **Ma Sói human narrator:** cannot watch or be spectated/booted mid-game (`engine.js:watch` / `boot` refuse, and ☰ hides Watch and host controls for the narrator during `play`).
  - **Host role (`pickHost`):** never picks a bot (`isBotId`). If another seated human exists, host passes to the next online seated human (falling back to any seated human). Only when **no human is seated** does the host role stay with the human who left the seat (spectators hold the host role only in that case; once any human sits, host returns to a seated human).
- **`sit` (own phone, spectator → player):**
  - `lobby`: moves `S.watch[name]` → `S.claims[name]` immediately.
  - `play` / `over`: toggles `name` in `S.sitNext`. Seated automatically when returning to the waiting room (`again`) or before the next game's cap check (`start`).
- **Spectators cannot `takehost`** (`"Sit down first"`).

## Host powers
Host controls are available to the host phone (in `lobby`, `play`, and `over`) and any TV (same gate as other `admin` actions):
- `admin` `spectate` (`arg: name`): moves that player to spectator (same path as `watch`). The moved player's phone toasts `"The host made you a spectator"`.
- `admin` `sit` (`arg: name`): seats a spectator in the waiting room.
- `admin` `boot` (`arg: name`; `free` kept as an alias): removes a player or spectator from `claims`, `watch`, `seats`, `more`, and `sitNext` (using `G.kick` or the away-bot fallback if seated mid-game), and sends `{ type: 'kicked' }` to that socket so its phone clears `ba-seat`, returns to the name picker, and shows `"The host removed you from the room"`. There is no ban; they may rejoin.

## Reactions & Chat
- **Reactions (`react`):** allowed for both seated players and spectators (`Games.canReact(S, cid)`).
- **Chat (`chat`):** stays seated-only (`Engine.nameOf(S, cid)`); the `💬` button is hidden for spectators.

## UI summary
- **Waiting room (phone):** compact `👀 Watching` row under "In this room" (dashed outline, 👀 badge, `⋯` cue for host); own switch ghost button (`👀 Watch` / `🪑 Sit down`; `🪑 Đổi chỗ ngồi` hidden for spectators); over-cap hint above dimmed Start; host taps any non-bot player tile (online or offline) or spectator chip for `👀 Make spectator`, `🪑 Seat them` (lobby spectators), and `🚪 Remove from room`.
- **Mid-game spectator (phone):** public table view (full-phone Pháo Nổ felt with deck, discard top, recent play-by-play log, and turn + idle clock; public board/table with turn + clock in `.sp-banner` for mod games), emoji button, and a fixed bottom bar with a fixed, keyed hint slot + single `🪑 Sit next game` button (when on: `✓ You sit at the next game` + `Stay watching`).
- **Mid-game / over-screen seated player (phone):** `👀 Watch instead` in the room menu (☰, hidden for Ma Sói's human narrator mid-game); host controls (spectate/remove) available in `play` and `over`; over-cap `over` screen shows the cap hint and offers `👀 Watch` alongside Lobby.
- **TV:** compact `👀 N` badge (`≥ 1.1vw`) in the shared `.tv-head` (never over seats), spectator names panel in the TV waiting room, non-overlapping corner `👀`/`×` (`spectate`/`boot`) buttons on Pháo Nổ seats, and `👥 Seats` host controls in `.tv-controls` during `play`/`over` for all games.

## Messages
- Client → server: `watch`, `sit`, `admin` kinds `spectate`, `sit`, `boot` (and alias `free`).
- Server → client: `kicked`.

## Durable Object (`server/src/index.js`) wiring checklist
Because `server/src/index.js` contains raw control characters in its chat sanitizer and could not be read/edited directly by text-only tooling, the Durable Object only needs these thin hookups onto the already-exported `E` / `G` functions:
1. `online()`: include online sockets matched by `E.watchNameOf(S, cid)` as well as `E.nameOf(S, cid)`.
2. `broadcast()`: resolve each player socket's name via `E.whoOf(S, cid)` (instead of `E.nameOf`) before calling `G.view(S, name, now)`; pass `online` into `G.start(S, online)` / `G.again(S, online)`.
3. `react`: resolve sender via `G.canReact(S, cid)` (chat keeps `E.nameOf(S, cid)`).
4. Handle `m.type === 'watch'` (`G.watch(S, name, on)`) and `m.type === 'sit'` (`G.sit(S, E.watchNameOf(S, cid), on)`).
5. In `admin`: handle `spectate` (`G.watch(S, m.arg, on)`), `sit` (`G.sit(S, m.arg, on)`), and `boot` / `free` (`const r = G.boot(S, m.arg, on); if (!r.err && r.cid) sendToCid(r.cid, { type: 'kicked' })`).
6. Away-bot (`botStep` / `S.away`): check `S.away` in addition to disconnected `away` seats so kicked-error fallback seats keep being driven by `G.botMove`.
