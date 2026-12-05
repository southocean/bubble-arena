# Ô Ăn Quan: art wishlist

Everything asked for was delivered: bg.webp (1920×1080), bg-ph.webp (1080×1920), cover.webp (1280×720), board.webp (1400×537, exactly 10 square pits + 2 half-moon quan pits, all empty), dan-1..dan-4 (192 square), quan-1 (basalt) and quan-2 (red) (256 square), hand (320), fx-capture (384), boy-think / boy-happy / boy-sad and girl-think / girl-happy / girl-sad (448 square). Notes:

1. **Draw in CSS, not paint:** the pit hit areas and highlights (a glowing ring on the pit you may pick, an arrow for the sowing direction), the per-pit stone COUNT badge (small dark pill in the pit corner), each side's captured pile and score, and the turn marker. Pebble layout inside a pit = a few dan-*.webp scattered by a seeded jitter, then the count badge once there are more than ~6.
2. **Board pit positions** (fractions of board.webp, measured from the cut): the square grid spans roughly x 0.16–0.84, y 0.09–0.87; each square is ~0.136 wide; the half-moons sit at x 0.03–0.15 and 0.85–0.97. Check against the image before wiring hit areas.
3. **Board vs background:** the board is honey-orange and the courtyard is terracotta, so the two are close in hue. Give the board a soft dark drop shadow (`filter: drop-shadow(0 8px 18px rgba(0,0,0,.45))`) on the TV so it lifts off the bricks.
4. **hand.webp** holds three grey pebbles; for the sowing animation, move it pit to pit and drop one dan-*.webp each step.
5. **Nice to have:** a "mất quan" (quan captured) splash with the big stone flying, and a chalk-drawn variant of the board (`board-chalk.webp`) for a street look.
