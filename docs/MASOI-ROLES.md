# Ma Sói — expansion roles (round 9, 2026-12-03)

All 12 expansion cards are built, in both modes (narrator and online). Turn them on in the deck under **Vai mở rộng**; ⓘ on any card opens it with a one-line verdict and a difficulty (1–5).

| Card | VN | What it does here | Difficulty |
|---|---|---|---|
| cupid | Thần Tình Yêu | Night 1: links two people. One dies → the other dies of grief. Lovers from both sides win as the last two (Cupid wins with them). | 1 |
| mayor | Trưởng Làng | Not dealt: elected on the first morning (tie or no votes = by lot). Vote counts ×2 and breaks ties. Dying, hands the sash on (online: 30 s, then random). | 2 |
| elder | Già Làng | Survives the first bite. Killed by vote, poison or the hunter → seer, guard, witch, fox and girl lose their powers. | 2 |
| cursed | Sói Nguyền | Bitten: does not die, turns wolf from the next night (seer and fox then see a wolf). | 2→3 |
| idiot | Thằng Ngốc | Voted out once: shown, spared, loses his vote (quá bán then counts without him). | 1 |
| girl | Cô Bé | Online: a **Hé mắt** button; sees one random wolf; 1 in 4 she is caught and dies in place of the victim (nothing saves her). Narrator mode: she peeks in real life, no app support. | 3 |
| cub | Sói Con | Dies → next night the pack bites **two** (two Cắn rounds online; a second picker for the narrator). | 2 |
| wild | Đứa Trẻ Hoang | Night 1: picks a model. Model dies → turns wolf. | 2 |
| white | Sói Trắng | Takes a wolf seat (needs 2+ wolves). Even nights may kill one wolf. Wins alone. While he lives the pack cannot win. | 5 |
| piper | Kẻ Thổi Sáo | Charms 2 a night (the charmed see each other). Wins when everyone alive is charmed. Dealt only at 8+ players. | 4 |
| fox | Con Cáo | Sniffs a person + both seat neighbours: wolf yes/no. A miss costs the power. | 3 |
| scapegoat | Kẻ Thế Mạng | A tied vote kills him instead of nobody. | 2 |

Deal order on a small table: seer, guard, witch, then the expansion cards in deck order, the hunter last; a card that does not fit shows "bàn nhỏ: bỏ ra". Sói Con / Sói Trắng replace wolves; the rest replace villagers; one plain villager always stays.

## Emergent cases found in simulation (1,100 random games) and how they are handled

- **Sói Trắng vs the last pack wolf**: the wolf cannot bite him and a 1–1 vote never ends → declared a Sói Trắng win.
- **Only wolves left with Sói Trắng alive**: the pack has nobody to eat; the wolves' step may pass with nobody.
- **Piper at small tables**: with 7 players he won ~half the bot games → dealt only at 8+.
- **Rage + the Cô Bé caught**: she replaces one of the two victims, not both.
- **Mayor dies with the hunter**: the hunter shoots first, then the sash passes.
- **Lover chains** count in the morning comic (the grieving lover shows as a death that night).
- **Elder poisoned**: counts as the village's fault (powers gone), per the official rule.

## Decisions to confirm (Nam)

1. **Cô Bé online** is a 1-in-4 gamble on a button. Alternative: a timed peek window during the wolves' picks.
2. **Elder penalty spares the Hunter** (he still shoots). Official rules vary.
3. **Kẻ Thế Mạng's** dying choice of who may vote tomorrow is not built.
4. **Cupid may link two wolves**, or himself (official). Say if you want that blocked.
5. **No dedicated end art** for Sói Trắng / Kẻ Thổi Sáo / Cặp đôi wins (they reuse the wolf and village art).
6. **Popular VN roles not covered yet** (no art): Ăn Trộm (Thief), Sói Tiên Tri (Wolf Seer), Bán Sói (Lycan), Hiệp Sĩ (Knight), Anh Em (Masons), Chán Đời (Tanner). Honourable mentions: Sói Đầu Đàn, Kẻ Phóng Hỏa, Thầy Đồng.
