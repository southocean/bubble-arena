# Ma Sói — design notes

## The idea
A real person narrates (người dẫn truyện). The app never narrates for the table: it hands the narrator the script line by line, takes the bookkeeping off their hands, and gives every player a secret role card that explains exactly what will happen with them. Faithful to the physical game (Les Loups-garous de Thiercelieux and the Vietnamese group rules); phones replace the cards, the paper and the hand-count.

## Decisions (v1, basic set)
- **Setup:** pick the narrator in the waiting room (default: the host). Wolves scale with the table: 4–5 players → 1, 6–8 → 2, 9–11 → 3, 12+ → 4 (override 1–4). Specials on/off: Tiên Tri, Bảo Vệ, Phù Thủy, Thợ Săn. At least one plain villager stays in: specials drop from the end when the table is small.
- **Dealing:** each phone shows the role face down; tap to look, tap to hide. The card says the team, what you do at night, what you do by day, and the narrator's signs (seer: nod = wolf, shake = not). Wolves see their pack. The narrator sees every role and who has looked, and reorders the seats to match the real table.
- **Night order:** Bảo Vệ → Ma Sói → Phù Thủy → Tiên Tri → dawn. Night 1: the wolves look at each other. A dead role is still called (silently) when roles stay secret, so nobody can tell; skipped when roles are revealed.
- **Bảo Vệ:** one person a night, never the same two nights running; self-protection is a house rule (default on).
- **Phù Thủy:** one heal, one poison, each once per game; sees the wolves' victim only while the heal is left (23 Dec 2026; the narrator's script says not to point); self-heal is a house rule (default on). Guard + heal on the same person: they live.
- **Thợ Săn:** when he dies (night or vote) he shoots someone at once.
- **Morning:** deaths announced (roles revealed: house rule, default on). The comic strip never shows *how* someone died or that someone was saved (that would leak hidden roles): a wolf ending when someone died, "nobody died" otherwise. The replay at the end tells the truth.
- **Day:** discussion (optional talk timer), then votes on the phones, hidden until the narrator closes the vote; the narrator can enter a raised hand per player. Most votes is out; a tie is nobody. Then vote lines on the big screen.
- **Win:** the village when every wolf is dead; the wolves when they are as many as everyone else. Checked when the narrator moves on from the morning / the verdict.
- **Narrator safety nets:** Undo on every step (60 deep), override kill / revive, kick.
- **The dead:** keep quiet; seeing all roles is a house rule (default off: in a physical room they might whisper).
- **After the game:** who won, every role, and a replay of the whole game with what really happened at night.

## More roles, ranked (how much people love them × how much fun they add)
1. **Thần Tình Yêu (Cupid)** — night 1 links two lovers; if one dies the other dies of heartbreak. Lovers across teams become their own team. The most loved extra role: drama every game.
2. **Trưởng Làng / Thị Trưởng (Mayor, elected day 1)** — the village elects a mayor whose vote counts double and who names a successor when dying. Daytime politics, works with any role set.
3. **Già Làng (Elder)** — survives the first wolf attack; if the village votes him out, every village power is lost. Makes votes scary.
4. **Sói Nguyền (Accursed Wolf-Father)** — once per game turns the wolves' victim into a wolf instead of killing them. The big twist; the strip just shows "nobody died", which is the public truth.
5. **Thằng Ngốc (Village Idiot)** — voted out: revealed, survives, loses the vote. Comic relief, saves villagers from mob mistakes.
6. **Cô Bé (Little Girl)** — may peek during the wolves' turn; caught peeking = eaten. Pure physical fun; the app only needs a script line.
7. **Sói Con (Wolf Cub)** — when it dies, the wolves eat two the next night. Easy, punchy.
8. **Đứa Trẻ Hoang (Wild Child)** — picks a role model night 1; becomes a wolf if the model dies. Hidden team switch.
9. **Sói Trắng (White Werewolf)** — a wolf who can eat a wolf every other night and wins alone. For bigger, experienced tables.
10. **Kẻ Thổi Sáo (Pied Piper)** — charms two players a night; wins alone when everyone alive is charmed. A third side with its own pace.
11. **Con Cáo (Fox)** — sniffs three neighbours: any wolf among them? Loses the power on a "no". Uses the seating the narrator set.
12. **Kẻ Thế Mạng (Scapegoat)** — dies instead on a tied vote, then picks who may vote tomorrow.
13. **Thầy Đồng (Medium)** — learns the role of the last person voted out. A gentler seer.

Engine notes for later roles: night steps are a list (NIGHT + STEP_ROLE), picks go through `set`, the log carries `vis: god|pub`; new teams need `TEAM` + `checkWin`.

## Round 2 (2026-12-02, Nam's quick QA)
- **Quiet nights happen** (the guard or the witch saves the victim): the morning shows one of seven "nobody died" panels (end-nobody + quiet-1…6), never the cause.
- **The day:** the painted sun crosses the sky, the village fades into the sunset picture (bg-dusk) as the talk clock runs out; the vote happens at dusk.
- **Vote ribbons:** tapered gold ribbons with a dark edge, bent apart when two people vote for each other, the head stops clear of the avatar, a painted ballot flies along each one, the count pops on the seat.
- **Replay run by the narrator:** open / back / next / auto (3.5 s a step) / close; every phone and the big screen follow the same step, so the narrator can stop and tell the story. A player can still browse the whole game alone.
- **The deck builder:** wolves −/+ (Auto by table size, up to 6), specials as cards you tap in or out, villagers fill the rest, the 12 roles to come shown greyed with their art.

## Round 3 (2026-12-02, Nam's big QA)
- **The morning comic** (engine `story()`): the real outcome sets the arc — peaceful (0 deaths), bloody (1), massacre (2+) — told honestly or *masked* (a twist that seems to foil the wolves, or a "false alarm" after the chaos), so nobody can tell the ending from the first panels. 4–5 panels: opener → prowl → twist / chaos (a black panel full of action bubbles) → the reveal → sometimes more deaths or the aftermath. Every death is named on the last or second-to-last panel; it never says who did it (poison, wolves and the hunter look the same). 13 shapes; tested over 3000 stories.
- Big screen: full-screen comic page with slanted panels, captions, starburst sound bubbles, name banners. Phones: the same panels as a strip. The engine holds the narrator (and the bot narrator) on dawn until the strip has played; the narrator's script hides "X died" until then.
- **Vote: quá bán** is the default (more than half of everyone alive; a lobby option switches back to "most votes"). "X has 2 votes, needs 4: nobody is out." The splash uses the village's own picture, not the poker one.
- **Narrator**: the role being called glows on the narrator's phone ("📣 Đang gọi: Huy"), without limiting the pick (the guard may protect himself if the rule allows). The witch is two explicit questions, both must be answered ("Không dùng" for the poison); the replay shows her no's.
- **Nghi ngờ pins**: by day any living player taps someone to pin a suspicion; counts + who show on every phone and the big screen; the dead lose theirs.
- **The turning day**: one clock on the big screen (stage → time of day); the four village pictures cross-fade as it walks, and with the empty-sky backgrounds (bg2-*) the sun and moon ride an arc and set behind the hills.
- Vote arrows are one shape (shaft flaring into the head), revealed along the line.
- Art round 3: `art/masoi/PROMPTS.md`, cut with `art/masoi/cut_round3.py` (2×2 landscape sheets → strip/*.webp 768×512).

## Round 4 (2026-12-02, Nam's QA)
- **No role is ever shown** in play, not in the comic, the verdict, a TV seat or a dead player's view; only the end screen reveals roles. Every phone shows the same generic view. **Hold 🂠 Giữ để xem vai** to see your card (and, for a wolf, the other wolves); let go and it hides.
- **The dead** keep following the night, the comic, the votes and the verdict in the page, with a ghost strip ("đừng nói gì nhé") and no vote.
- **Role badges**: a tray of every special role in this game; drag a badge onto a player to note your guess, and drag again to move or remove it. Front end only (sessionStorage), never sent.
- **Verdict**: one line. "X bị dân làng loại, N phiếu." / "X, N phiếu, chưa quá bán. Không ai bị loại." The picture has no caption. No ballot travels on the arrows.
- **Comic pages** are generated per panel count (`makePage`/`pageFor`): two slanted rows on the big screen, a vertical stack on phones that fits one screen; tap the phone page to jump to the next panel. `FOCUS` sets each picture's object-position.
- **The brawl panel** is fast: bubbles every 150 ms, each with its own cartoon hit (pow, growl, crash, yelp, honk), with the panel shaking. A synthesized tense underscore (`Arena.score`: drone, heartbeat, creeping minor riff) plays under the comic until day.
- **The sky**: the four bg2 pictures (pixel-aligned; checked with SIFT) are stacked with `fg-*` copies that have the sky cut out (`art/masoi/sky_mask.py`, a shared hill line from the day and dusk masks). A soft, realistic sun and moon rise and set straight up and down *between* the two layers (sunrise .25, noon .5, sunset .75, midnight 0). No timer on the big screen. The old painted fallback was removed: its different framing made the village jump when the new pictures arrived.
- **Night phone** is rounded, with the night picture and the moon. **The end** is a moment: rays, a stamped title, and every role card flipping over in turn with sound.
- Recordings from now on: only the narrator, a wolf and the big screen. Other views are QA'd with screenshots.

## Round 6 (2026-12-02, Nam's QA + the online mode)
- **Narrator**: after the last role sleeps there is one more step, **☀️ Đánh thức cả làng** (stage `wake`), so everyone looks up before the comic starts. Lines that no longer apply (a used potion, the witch who may not save herself) still print in full, followed by *(đã dùng)* in amber. The step hint is Vietnamese (`ERR_VI`) and short.
- **One screen, no scrolling** on any phone view (checked by `test/shots.mjs`, which prints `OVERFLOW` for a phone page or panel taller than the screen). The village grid takes what is left; more than 12 players go 4 across.
- **Pins** sit in a fixed cluster at the top left of a card (no tap position). Your pins show in the tools bar as N pin icons (one per wolf), full = still to place; when they run out, pinning someone new moves your oldest pin. Tap a pinned player again to take your pin back.
- **Votes are scratches**: a villager draws two crossing strokes, a wolf three claw marks; both are tapered shapes revealed by a growing mask, with sound and shake (`voteJuice`; the wolf gets a growl and a buzz).
- **Đã bầu** is a stamp slapped on the voter's card (phone) and seat (TV), never a tick.
- **The result** (`board`): one row per target, its voters as small chips ("Erik: Nam, Mít"), the voted-out row scratched like the vote; blank votes are one count, not a list.
- **Comic pages** are fitted to the real sheet size (`fitPage`, measured after drawing): rows of 1–3 panels with each panel kept between 1.2:1 and 1.95:1, so the 3:2 pictures are barely cropped; spare space goes into wider slanted gutters.
- **Big screen**: more padding around the verdict line, no text shadow on initials, the vote arrows no longer replay (delays come from `verdictEl`).
- **Sound**: deal and undo got sounds; `test/comic-audio.mjs` renders the comic's sound (underscore + panel cues) to MP3 from the real page.

## Round 12 (2026-12-04, Nam's QA)
- **The sky residue, for good**: the big screen's frame still painted the old village (`bg-day` / `bg-night`, another framing) under the sky. Mid-fade the four sky pictures added up to less than a whole picture, so the old one showed through; it also flipped day to night at once (the split-second flash). Now the frame is plain dark, the sky pictures fade as a stack that always adds up to one whole picture (`skyOps`), and the sky node is kept across re-renders (`data-keep` in app.js), so nothing is re-decoded.
- **The sun catches up, it doesn't jump**: when the narrator skips ahead, the sky moves at up to 3× its own pace (`SKY_PACE`, dawn to sunset in about two minutes) and catches up over the vote. Only nightfall still hurries, so the village is dark when the first role wakes.
- **The night's dead keep the claw**: the mark lands when the comic ends (it used to play under the comic) and stays until the end screen.
- **Comic caption**: the "đã ra đi" bar fills the panel's whole bottom; the panel's own clip trims it to the slanted edges.
- **Picking roles**: the server dropped every expansion role (only the four basics were on its allow-list), so a tap did nothing and the list re-rendered folded. Now all 18 are accepted. The deck reads **Vai cơ bản** (Ma Sói and Dân Làng always in, the four basics toggle in place) and **Vai mở rộng** (toggle in place); the list stays open or shut as the host left it. A picked role the table is too small for shows an orange **!** and "bàn nhỏ: bỏ ra" instead of a + that would turn it off.
- **Cắn** (online): grey until the pack agrees, red and pressable while it does, grey **Đã cắn** once pressed; the timer bar no longer says "no agreement" after the bite. The first night was never broken: the recorder pressed Cắn for Nam on its next half-second tick. It now holds the lit button for 3.5 s and taps it for real, and bots leave Cắn to Nam.

## Round 13 (2026-12-04, Nam's QA)
- **The first night's bite really was broken** (round 12 got this wrong). The wolf phone's bite flash and shake were behind a guard meant to stop a replay after a reload (`ms.biteFx === undefined` → skip), so the first bite this phone ever saw, every night 1, played no effect: only the faint pack scratches. Now the phone arms when it sees the hunt open that night (`ms.biteArm`), and the bite plays whenever it was armed; only a reload mid-night stays quiet.
- **The bite gets its moment every night**: when the rest of the night was already done, night 2 cut to the moon screen 0.6 s after the bite, so the claw never showed. The wolf phone now holds the bitten card and claw for `BITE_HOLD` (2.6 s) before the moon screen. Checked by recording the online wolf through both nights and putting every moment side by side (5 frames a second around each bite, plus the openings).
- **Marks centred on the avatar**: the big screen's death mark used to sit in its own box over the seat, off the avatar (the seat is a column of avatar and plate). It now lives inside the seat, centred on the avatar (`.ms-avw`), with the seat's dimming moved to its other parts. The X uses an even blade (thickest at the middle, where the strokes cross) instead of the claw's tapered one.
- **Big villages**: the lobby refused a 9th player for every game, though Ma Sói says 5–19. It now seats 19 while the room is set to Ma Sói (18 players and the narrator), and switching to an 8-seat game with more people seated is refused. Phones fit 10 in three columns and 19 in four; the narrator's vote list at 19 scrolls in its panel. On the big screen seats are spaced evenly along the ring as it looks on 16:9 (equal angles bunched them on the steep sides) and shrink a little past 10 and 14 (`.ms-square.some` / `.many`). Test with `&n=10` / `&n=19` on any harness scene (shots `x10`–`x24`).

## The online mode: the game narrates (`auto: 1`)
For remote play (Discord), usually with no big screen. Picked in the lobby as **🤖 Máy dẫn (chơi online)**; everyone is a player.
- **Night is one stage (`act`)**: each role does its job on its own phone at the same time (bodyguard, wolves, seer); then the witch gets her own short step (only if she is alive, or roles are hidden, so her death is never given away by the timing). Nobody with nothing to do gets a tell: the night always lasts at least 12 s, the witch step at least 7 s plus a random 0–7 s.
- **Wolves see each other's picks** and must agree on one person; a split pack eats nobody (logged as `wolfsplit`). Agreement waits 3 s (`WOLF_SETTLE`) so a wolf can still change.
- **The seer** sees her answer at once, and her past results stay on the village cards.
- **Transitions, by kind**: checkpoints everyone readies for wear the clock as a ring (Đã xem at the deal, 🗳️ Bỏ phiếu ngay in the day, 🌙 Đi ngủ after the verdict; tapped, they turn into "Chờ …" with who is missing); fixed timers with the bar saying what happens at zero (night 45 s, witch 30 s, hunter 30 s, vote 75 s); the comic plays on every phone at once and the day starts when it ends.
- Day talk is 1–5 min (no "Tắt"). The clock is the engine's (`autoStep`/`autoDue` on the Worker alarm).

### Ideas for a richer player view (not built yet)
1. **Private notebook**: mark each player wolf / safe / ? only you see; the seer's results fill in by themselves.
2. **Role claims**: "I claim Tiên tri" — public, shown on the seat; liars get caught at the end screen.
3. **Vote history**: who voted whom each day, as a small matrix — the best clue in the game.
4. **"Đang nói"**: the narrator taps who has the floor; their seat glows on the big screen with a talk timer.
5. **Last words**: whoever dies gets 20 seconds and one line shown on the big screen.
6. ~~Night roles on their own phones~~: built as the online mode (round 6).
7. **Reactions to the comic** (😱 😂 🕯️) floating on the big screen.
8. **Ghost view**: the dead see all roles and a ghost chat that the living never see.

## 23 Dec 2026 (after a real game)
- **Night board** (machine narrator): everyone with nothing to do, the dead, spectators and the big screen follow the night: which role is up, what it is choosing, who is done. Never a name, a pick or whether a hidden dead role is alive: such a role "chooses" for a random 5–16 s and the night waits for it; a real one shows as done 0.5–2.5 s after the tap. Engine `t.feed`, UI `nightBoard`.
- **Comic:** no pause before a reveal, names land with the picture, the last panel is short; with a human narrator the day also starts by itself when the strip ends (undo goes back to before it).
