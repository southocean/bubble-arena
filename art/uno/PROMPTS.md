# Unô art

> **Background: transparent (since 2026-12-01).** Every prompt asks for a real transparent PNG, so nothing gets cut away — dust puffs, sparks and soft glows all survive.
> Check the download on a dark background: if you see a grey-and-white **checkerboard**, that's fake transparency — reply "redo with real transparency, not a checkerboard".
> If it still won't, reply: "same image, but on a solid pure magenta background #FF00FF instead (nothing in the art may be magenta)". The cutter keys magenta out exactly.


Paste into ChatGPT as is (one chat), save the result as `art/uno/un1.png` and tell Claude: it gets cut into the stickers and the cover. The cards themselves are drawn in CSS (games/uno/uno.css), so they stay sharp at every size; the sheet came in 2026-12-01: cut by art/cut_cg.py into cover, uno, caught, plus4, skipped, reverse (stickers next to the floating words).

## Sheet 1: cover, Unô!, caught, +4, skipped, reverse

```
Generate the image now, no questions. One landscape image (1536×1024) containing a 3 columns × 2 rows grid of 6 separate illustrations for a colour-matching party card game called Unô. Each illustration sits in its own square cell on a fully transparent background (a real PNG alpha channel: no background colour, no checkerboard pattern, no floor shadow), with wide empty gutters between cells and nothing crossing from one cell to another. Keep each subject centred, filling about 65% of its cell.

Style for every cell: cute, polished vector illustration with soft shading and clean bold outlines, like a premium mobile game; chibi characters (big heads), cheeky and bright. The cards in the pictures are plain rounded rectangles in four bright colours (red #E63946, yellow #F5B700, green #2BB24C, blue #2F80ED) with a tilted white oval in the middle and nothing printed on them. The recurring character is a chibi Vietnamese friend in a purple hoodie with a yellow headband (the same character in every cell). Absolutely no text, letters, numbers or logos anywhere.

Top row, left to right:
1. Cover: four chibi friends on cushions round a low dark-purple table at night, fanning bright red, yellow, green and blue cards, one slapping down a black card with a four-colour oval while the others gasp, fairy lights behind.
2. "Unô!": the character holding up a single last card and shouting with a huge open mouth, shock waves round their head, eyes squeezed shut.
3. "Caught!": a pointing hand from the edge of the cell catching the character, who freezes mid-sneak with one card behind their back, sweat drops, two extra cards dropping onto them.

Bottom row, left to right:
4. "+4": four cards raining down on the character like falling bricks, the character holding a cushion over their head, comic dust puffs.
5. "Skipped": the character asleep upright with a sleep bubble from the nose, a card slipping from their fingers, a red "no entry" circle sign floating above.
6. "Reverse": the character dizzy in the middle of two big curved arrows chasing each other round them, spiral eyes.
```
