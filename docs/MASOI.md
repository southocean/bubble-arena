# Ma Sói — design notes

## The idea
A real person narrates (người dẫn truyện). The app never narrates for the table: it hands the narrator the script line by line, takes the bookkeeping off their hands, and gives every player a secret role card that explains exactly what will happen with them. Faithful to the physical game (Les Loups-garous de Thiercelieux and the Vietnamese group rules); phones replace the cards, the paper and the hand-count.

## Decisions (v1, basic set)
- **Setup:** pick the narrator in the waiting room (default: the host). Wolves scale with the table: 4–5 players → 1, 6–8 → 2, 9–11 → 3, 12+ → 4 (override 1–4). Specials on/off: Tiên Tri, Bảo Vệ, Phù Thủy, Thợ Săn. At least one plain villager stays in: specials drop from the end when the table is small.
- **Dealing:** each phone shows the role face down; tap to look, tap to hide. The card says the team, what you do at night, what you do by day, and the narrator's signs (seer: nod = wolf, shake = not). Wolves see their pack. The narrator sees every role and who has looked, and reorders the seats to match the real table.
- **Night order:** Bảo Vệ → Ma Sói → Phù Thủy → Tiên Tri → dawn. Night 1: the wolves look at each other. A dead role is still called (silently) when roles stay secret, so nobody can tell; skipped when roles are revealed.
- **Bảo Vệ:** one person a night, never the same two nights running; self-protection is a house rule (default on).
- **Phù Thủy:** one heal, one poison, each once per game; sees the wolves' victim; self-heal is a house rule (default on). Guard + heal on the same person: they live.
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
