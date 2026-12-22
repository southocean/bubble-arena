# Cướp Quà (White Elephant)

A real gift swap: everyone brings one real present. 3 to 16 people, phones, TV optional.

- **Wrap:** each writes one hint about their present (optional).
- **Turn, random order:** open a wrapped box, or steal an opened present. Whoever is robbed goes next. Steals per present: 0, 1 (default) or 2.
- **End:** everybody sees who takes whose present. The list stays up until each phone leaves it (`pauses()` in server/src/index.js).

**Promises, checked before every move** (`why()` / `solve()` in the engine): one present each, never your own, no straight swap (A has B's while B has A's). A move that would leave the rest of the table without a valid finish is not offered.

**Leaving:** while wrapping, the player and their present drop out. Later they stay in, because the present is on the table: a box opens for them. The host ending early deals out the rest by the same rules.

**Bots** bring no present: only for trying it out.

**Checks:** `node test/cuopqua-sim.js`; real rooms: `node test/cuopqua-room.mjs [ws://…]`.

**Later:** practice round, a proper cover (the current one is a drawn placeholder), full three-pass QA.
