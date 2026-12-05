# Đua Trâu: art wishlist

Everything asked for was delivered: bg.webp (1920×1080), bg-ph.webp (1080×1920), cover.webp (1280×720), buffalo-red / -blue / -green / -yellow / -purple (side view facing right, flat backs, 256 square), crazy-black and crazy-white (facing left, 256), tower (384), die-red / -blue / -green / -yellow / -purple / -grey (192), spectator-plus and spectator-minus (256), bet-red / -blue / -green / -yellow / -purple (240×320), trophy (384). Notes:

1. **Draw in CSS, not paint:** the rolled VALUE (1–3) on a die (a flat face with pips, or a big numeral badge next to die-*.webp; the dice deliberately have a horn emblem and no pips), the bet value in the empty cream oval of bet-*.webp, the track spaces (16 numbered slots laid along the painted oval in bg.webp), stack offsets (each buffalo ~45% of its height above the one below), the leg/overall bet piles, and the coin purse/score.
2. **Stacking:** all five buffaloes share one silhouette and a flat back, so stacking by a fixed vertical offset works. The crazy pair face left; mirror them with `transform: scaleX(-1)` if one is ever needed facing right.
3. **The track in bg.webp is painted** (an oval just inside the edges) with the dice tower at the top centre. If the game's track geometry differs, put the spaces on top as CSS chips; the inner paddy is calm enough to hold tiles.
4. **Purple pieces** sit close to the magenta key colour, so the cut script skips zap() and the closed-pocket pass for them; they came out clean.
5. **Nice to have:** a "leg over" banner-free splash (mud burst `fx-leg.webp`), a pyramid-ticket/coin token for taking a die, and a finish-line ribbon.
