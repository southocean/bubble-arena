# Chợ Ngọc: art wishlist

Everything asked for was delivered: bg.webp (1920×1080), bg-ph.webp (1080×1920), cover.webp (1280×720), gem-ruby (heart), gem-sapphire (teardrop), gem-emerald (step-cut rectangle), gem-amethyst (crystal point), gem-topaz (triangle) (256 square), coin-gold and coin-silver (192), fx-gavel (384), card-back and card-auction (360×504), scroll (512 wide), merchant-welcome / merchant-scheme / merchant-sold (448 square). Notes:

1. **Draw in CSS, not paint:** the VALUE CHART (a small grid: gem icon per row, columns 0–5 collected → value, the current column highlighted), the gems shown on an auction card (1–2 gem-*.webp placed in card-auction.webp's empty cream window), the auction type/price in its empty gold medallion, bid amounts and the coin purse (a coin-*.webp with a number pill), the mission TEXT/goal icons on scroll.webp, and hidden-hand gems (gem icons with a lock badge).
2. **Gems read in black and white:** five different silhouettes (heart, teardrop, rectangle, crystal point, triangle), so colour-blind players can tell them apart. Keep the silhouettes even at 32 px.
3. **Amethyst keying:** its pale violet facets pass the usual loose magenta test, so the cut script keys it with `key_tight()` (near-pure magenta only), and the row bands grow to keep its thin tips. It came out clean and whole.
4. **Coins** have square holes; the closed-pocket pass makes the holes transparent, so the table shows through.
5. **Nice to have:** a coin-stack sprite for the pot, a "gem reveal" sparkle, and an alternate merchant pose (counting coins) for the end-of-game tally.
