# Ma Sói art

**Round 3 (new, still to make) is at the top. Everything already made is folded away at the bottom (✅).**

> **Background: transparent** for the sticker sheets (1, 2, 6): a real PNG alpha channel. Check the download on a dark background: a grey-and-white **checkerboard** is fake transparency, reply "redo with real transparency, not a checkerboard". If it still won't, reply: "same image, but on a solid pure magenta background #FF00FF instead (nothing in the art may be magenta)".
> The comic sheets (3, 4, 5) and the two backgrounds are full scenes (no transparency needed).

Paste each block into ChatGPT as is (one chat per sheet), save as the file named above it in `art/masoi/`, and tell Claude: it gets cut and wired in. Until then the game draws stand-ins.

Where each piece goes:
- **ms1** → `role-wolf`, `role-villager`, `role-seer`, `role-guard`, `role-witch`, `role-hunter` (role cards, narrator chips, end screen)
- **ms2** → `cover`, `narrator`, `win-village`, `win-wolves`, `voted-out`, `back` (card back)
- **ms3** → `strip/open-1` … `strip/open-6` (the first two panels each morning, picked at random)
- **ms4** → `strip/end-wolf-1` … `strip/end-wolf-6` (the punchline panel when someone died; a name banner covers the bottom fifth)
- **ms5** → `strip/end-guard`, `strip/end-witch`, `strip/end-nobody`, `strip/end-poison`, `strip/end-hunter`, `grave` (the replay uses the true causes; mornings only ever show "nobody died" or a wolf ending, so the strip never leaks who saved whom)
- **ms6** → `icon-shield`, `icon-heal`, `icon-poison`, `icon-seer`, `icon-crossbow`, `icon-vote`
- **bg-night**, **bg-day** → the big screen's village square

## Round 3 (2026-12-02): the night comic + the turning day

How the strip uses these (games/masoi/engine.js → `story`): every morning tells one of three arcs set by the real outcome (peaceful: 0 deaths, bloody: 1, massacre: 2+), told honestly or masked. Panels: a night opener → the wolves prowl → **a twist** (the attack seems to fail) or **chaos** (a dark panel the game fills with action bubbles) → the reveal (nobody died / who is gone) → sometimes a 5th panel: another death, or the aftermath. The death panels never say who did it.

The new sheets are **2 × 2 landscape panels** (4 per image, each 3:2), so they fill the wide comic page without cropping. Save each as `art/masoi/src/<name>.png` and tell Claude.

### Twists I (the attack fails) → `src/ms12.png`
```
Generate the image now, no questions. One landscape image (1536×1024) containing a 2 columns × 2 rows grid of 4 separate comic-strip panels for a Vietnamese village werewolf party game called Ma Sói. Each panel is a landscape scene (3:2) with its own full background (not a sticker), separated by wide plain white gutters, with nothing crossing from one panel to another and no borders drawn inside the panels.

Style for every panel: cute, polished vector illustration with soft shading and clean bold outlines, like a premium mobile game comic; chibi characters (big heads), funny and expressive; a Vietnamese countryside village (thatched houses, bamboo fences, banana and coconut trees, rice paddies, oil lanterns); night palette of deep indigo, moonlight silver and warm lantern orange. Never gory: no blood, no wounds, no bones, nobody gets hit by a weapon. Absolutely no text, letters, numbers, speech bubbles, sound-effect words or logos anywhere (the game adds its own). Keep the top-left corner of every panel simple, because a caption box goes there.

Top row, left to right:
1. A flock of furious white geese chasing a panicking chibi werewolf out of a moonlit farmyard, feathers flying, the wolf's tail puffed up in fright.
2. A chibi werewolf slipping on a banana peel in the middle of sneaking, legs flying up, a basket of bananas toppling over beside a bamboo fence.

Bottom row, left to right:
3. A rooster crowing at the full moon far too early from a fence post, a startled werewolf leaping back into the bushes, lights coming on in the windows.
4. A chibi werewolf frozen in terror under a huge banyan tree with hanging roots, facing a tall white billowing shape that is really just a white áo dài drying on a clothesline.
```

### Twists II → `src/ms13.png`
```
Generate the image now, no questions. One landscape image (1536×1024) containing a 2 columns × 2 rows grid of 4 separate comic-strip panels for a Vietnamese village werewolf party game called Ma Sói. Each panel is a landscape scene (3:2) with its own full background (not a sticker), separated by wide plain white gutters, with nothing crossing from one panel to another and no borders drawn inside the panels.

Style for every panel: cute, polished vector illustration with soft shading and clean bold outlines, like a premium mobile game comic; chibi characters (big heads), funny and expressive; a Vietnamese countryside village (thatched houses, bamboo fences, banana and coconut trees, rice paddies, oil lanterns); night palette of deep indigo, moonlight silver and warm lantern orange. Never gory: no blood, no wounds, no bones, nobody gets hit by a weapon. Absolutely no text, letters, numbers, speech bubbles, sound-effect words or logos anywhere (the game adds its own). Keep the top-left corner of every panel simple, because a caption box goes there.

Top row, left to right:
1. A tiny fierce grandma in pyjamas chasing a werewolf with a straw broom, the wolf running with its paws over its head, chickens scattering.
2. A werewolf pouncing proudly on a scarecrow in a moonlit rice paddy, straw exploding everywhere, the scarecrow's nón lá flying off, the wolf suddenly confused.

Bottom row, left to right:
3. A werewolf passed out happily against a big clay jar of rice wine, cheeks bright red, a tiny cup still in its paw, little bubbles floating above its head.
4. A werewolf tangled upside down in a fishing net hanging from a bamboo pole by the pond, flailing, small fish flopping around it.
```

### Twists III → `src/ms14.png`
```
Generate the image now, no questions. One landscape image (1536×1024) containing a 2 columns × 2 rows grid of 4 separate comic-strip panels for a Vietnamese village werewolf party game called Ma Sói. Each panel is a landscape scene (3:2) with its own full background (not a sticker), separated by wide plain white gutters, with nothing crossing from one panel to another and no borders drawn inside the panels.

Style for every panel: cute, polished vector illustration with soft shading and clean bold outlines, like a premium mobile game comic; chibi characters (big heads), funny and expressive; a Vietnamese countryside village (thatched houses, bamboo fences, banana and coconut trees, rice paddies, oil lanterns); night palette of deep indigo, moonlight silver and warm lantern orange. Never gory: no blood, no wounds, no bones, nobody gets hit by a weapon. Absolutely no text, letters, numbers, speech bubbles, sound-effect words or logos anywhere (the game adds its own). Keep the top-left corner of every panel simple, because a caption box goes there.

Top row, left to right:
1. A werewolf reeling back with watering eyes from a pile of opened durians on a porch, wobbly green stink lines in the air, pinching its nose.
2. A werewolf covering its ears outside a house where a neighbour sings karaoke into a microphone in front of a huge glowing speaker, music-note shapes (no letters) blasting the wolf's fur back.

Bottom row, left to right:
3. A big grumpy water buffalo blocking a narrow path and nudging a tiny werewolf backwards into a muddy rice paddy with a big splash.
4. A small village dog barking furiously at a werewolf stuck halfway through a gap in a bamboo fence, the wolf's rear end wiggling, lantern light coming from the house.
```

### Chaos in the dark (the game draws action bubbles on these) → `src/ms15.png`
```
Generate the image now, no questions. One landscape image (1536×1024) containing a 2 columns × 2 rows grid of 4 separate comic-strip panels for a Vietnamese village werewolf party game called Ma Sói. Each panel is a landscape scene (3:2) with its own full background (not a sticker), separated by wide plain white gutters, with nothing crossing from one panel to another and no borders drawn inside the panels.

Style for every panel: cute, polished vector illustration with soft shading and clean bold outlines, like a premium mobile game comic; chibi characters (big heads), funny and expressive; a Vietnamese countryside village (thatched houses, bamboo fences, banana and coconut trees, rice paddies, oil lanterns); almost entirely pitch black with only small touches of moonlight silver and lantern orange. Never gory: no blood, no wounds, no bones, nobody gets hit by a weapon. Absolutely no text, letters, numbers, speech bubbles, sound-effect words or logos anywhere (the game adds its own). Keep the top-left corner of every panel simple, because a caption box goes there. Each panel is at least 70% plain black, so big comic action bubbles fit on top.

Top row, left to right:
1. Pitch black, only two pairs of glowing yellow eyes and a nón lá spinning through a thin sliver of moonlight.
2. Pitch black with an oil lantern swinging and toppling, its light throwing long frantic shadows of claws and a broom across a bamboo wall.

Bottom row, left to right:
3. Pitch black with white comic speed lines bursting from the centre, silhouettes of flying chickens, a cooking pot and a sandal tumbling through the air.
4. A dark doorway with the door blown wide open, a sudden burst of dust and feathers in silhouette, one diagonal beam of moonlight cutting through.
```

### Gone I (one death; how is never shown) → `src/ms16.png`
```
Generate the image now, no questions. One landscape image (1536×1024) containing a 2 columns × 2 rows grid of 4 separate comic-strip panels for a Vietnamese village werewolf party game called Ma Sói. Each panel is a landscape scene (3:2) with its own full background (not a sticker), separated by wide plain white gutters, with nothing crossing from one panel to another and no borders drawn inside the panels.

Style for every panel: cute, polished vector illustration with soft shading and clean bold outlines, like a premium mobile game comic; chibi characters (big heads), funny and expressive; a Vietnamese countryside village (thatched houses, bamboo fences, banana and coconut trees, rice paddies, oil lanterns); dawn palette of soft pink, misty blue and pale gold. Never gory: no blood, no wounds, no bones, nobody gets hit by a weapon. Absolutely no text, letters, numbers, speech bubbles, sound-effect words or logos anywhere (the game adds its own). Keep the top-left corner of every panel simple, because a caption box goes there. Leave the bottom fifth of every panel calm and simple (plain ground, water or sky), because a name banner goes there. Nobody who died is ever shown: only what they left behind, or a cute ghost with a simple blank face. No werewolf appears in these panels, and nothing hints at how anyone died.

Top row, left to right:
1. Villagers in the misty morning gathered silently in front of a house with its door ajar, seen from behind, one of them taking off their nón lá in respect.
2. An empty hammock gently swinging between two coconut palms at dawn, a nón lá lying on the ground below it, a crow watching from a branch.

Bottom row, left to right:
3. A breakfast table outside a house with bowls of steaming rice, one bowl untouched with its chopsticks laid across the top, an empty stool beside it.
4. A single sandal left at the edge of the village well at dawn, a bucket tipped over, ripples on the water, morning mist.
```

### Gone II + several gone → `src/ms17.png`
```
Generate the image now, no questions. One landscape image (1536×1024) containing a 2 columns × 2 rows grid of 4 separate comic-strip panels for a Vietnamese village werewolf party game called Ma Sói. Each panel is a landscape scene (3:2) with its own full background (not a sticker), separated by wide plain white gutters, with nothing crossing from one panel to another and no borders drawn inside the panels.

Style for every panel: cute, polished vector illustration with soft shading and clean bold outlines, like a premium mobile game comic; chibi characters (big heads), funny and expressive; a Vietnamese countryside village (thatched houses, bamboo fences, banana and coconut trees, rice paddies, oil lanterns); dawn palette of soft pink, misty blue and pale gold. Never gory: no blood, no wounds, no bones, nobody gets hit by a weapon. Absolutely no text, letters, numbers, speech bubbles, sound-effect words or logos anywhere (the game adds its own). Keep the top-left corner of every panel simple, because a caption box goes there. Leave the bottom fifth of every panel calm and simple (plain ground, water or sky), because a name banner goes there. Nobody who died is ever shown: only what they left behind, or a cute ghost with a simple blank face. No werewolf appears in these panels, and nothing hints at how anyone died.

Top row, left to right:
1. A small oil lamp on a windowsill just blown out, a thin curl of smoke rising, an empty sleeping mat visible through the window in pale morning light.
2. A little wooden boat drifting empty on the misty river at dawn, a paddle floating beside it, a nón lá resting in the boat.

Bottom row, left to right:
3. Two cute ghosts with simple blank faces floating up together over the village rooftops, holding hands and waving goodbye, the sun rising behind them.
4. A row of three small fresh grave mounds with plain wooden markers and incense smoking, villagers in white headbands standing in a line seen from behind, soft morning light.
```

### Aftermath (after a death; no new death) → `src/ms18.png`
```
Generate the image now, no questions. One landscape image (1536×1024) containing a 2 columns × 2 rows grid of 4 separate comic-strip panels for a Vietnamese village werewolf party game called Ma Sói. Each panel is a landscape scene (3:2) with its own full background (not a sticker), separated by wide plain white gutters, with nothing crossing from one panel to another and no borders drawn inside the panels.

Style for every panel: cute, polished vector illustration with soft shading and clean bold outlines, like a premium mobile game comic; chibi characters (big heads), funny and expressive; a Vietnamese countryside village (thatched houses, bamboo fences, banana and coconut trees, rice paddies, oil lanterns); morning palette of soft gold, fresh green and misty blue. Never gory: no blood, no wounds, no bones, nobody gets hit by a weapon. Absolutely no text, letters, numbers, speech bubbles, sound-effect words or logos anywhere (the game adds its own). Keep the top-left corner of every panel simple, because a caption box goes there. No werewolf appears and nobody is shown dead.

Top row, left to right:
1. The village chief beating a big wooden drum under the banyan tree at dawn, villagers hurrying in from every side for a meeting.
2. Worried villagers whispering in small groups at the morning market, side-eyeing each other suspiciously over baskets of vegetables.

Bottom row, left to right:
3. Children peeking around a corner at a house with a white cloth hung over its door, a dog lying sadly on the doorstep.
4. An old villager kneeling to study a muddy footprint through a magnifying glass, others crowding behind him, one of them secretly sweating.
```

### False alarm (what the noise really was; nobody died) → `src/ms19.png`
```
Generate the image now, no questions. One landscape image (1536×1024) containing a 2 columns × 2 rows grid of 4 separate comic-strip panels for a Vietnamese village werewolf party game called Ma Sói. Each panel is a landscape scene (3:2) with its own full background (not a sticker), separated by wide plain white gutters, with nothing crossing from one panel to another and no borders drawn inside the panels.

Style for every panel: cute, polished vector illustration with soft shading and clean bold outlines, like a premium mobile game comic; chibi characters (big heads), funny and expressive; a Vietnamese countryside village (thatched houses, bamboo fences, banana and coconut trees, rice paddies, oil lanterns); dawn palette of soft pink, misty blue and pale gold. Never gory: no blood, no wounds, no bones, nobody gets hit by a weapon. Absolutely no text, letters, numbers, speech bubbles, sound-effect words or logos anywhere (the game adds its own). Keep the top-left corner of every panel simple, because a caption box goes there. Leave the bottom fifth calm (a banner goes there). No werewolf appears.

Top row, left to right:
1. An old man fallen out of his hammock in a tangle of rope, his wife laughing in the doorway at dawn, chickens staring at him.
2. A kitchen in chaos at dawn: a tower of pots and pans collapsed all over the floor, a guilty cat sitting on top of the pile licking its paw.

Bottom row, left to right:
3. Two roosters glaring at each other after a fight in a yard full of feathers, villagers in pyjamas peeking out of their doors and laughing with relief.
4. A water buffalo with its head stuck through a kitchen window, happily chewing a stolen bunch of bananas, the family in pyjamas laughing.
```

### Night openers (the village before the wolves come) → `src/ms20.png`
```
Generate the image now, no questions. One landscape image (1536×1024) containing a 2 columns × 2 rows grid of 4 separate comic-strip panels for a Vietnamese village werewolf party game called Ma Sói. Each panel is a landscape scene (3:2) with its own full background (not a sticker), separated by wide plain white gutters, with nothing crossing from one panel to another and no borders drawn inside the panels.

Style for every panel: cute, polished vector illustration with soft shading and clean bold outlines, like a premium mobile game comic; chibi characters (big heads), funny and expressive; a Vietnamese countryside village (thatched houses, bamboo fences, banana and coconut trees, rice paddies, oil lanterns); night palette of deep indigo, moonlight silver and warm lantern orange. Never gory: no blood, no wounds, no bones, nobody gets hit by a weapon. Absolutely no text, letters, numbers, speech bubbles, sound-effect words or logos anywhere (the game adds its own). Keep the top-left corner of every panel simple, because a caption box goes there. No werewolf is visible yet.

Top row, left to right:
1. Fireflies over moonlit rice paddies, the village small in the distance, one lantern going out in a window.
2. An owl on a banyan branch slowly turning its head toward the village, the moon half hidden behind drifting clouds.

Bottom row, left to right:
3. A family asleep in a row under a big mosquito net inside a thatched house, moonlight striping through the bamboo walls.
4. A dog asleep by a bamboo gate suddenly lifting one ear and opening one eye in the moonlight, as if it heard something.
```

### Voted out by the village + a tie → `src/ms21.png`
```
Generate the image now, no questions. One landscape image (1536×1024) containing a 2 columns × 2 rows grid of 4 separate comic-strip panels for a Vietnamese village werewolf party game called Ma Sói. Each panel is a landscape scene (3:2) with its own full background (not a sticker), separated by wide plain white gutters, with nothing crossing from one panel to another and no borders drawn inside the panels.

Style for every panel: cute, polished vector illustration with soft shading and clean bold outlines, like a premium mobile game comic; chibi characters (big heads), funny and expressive; a Vietnamese countryside village (thatched houses, bamboo fences, banana and coconut trees, rice paddies, oil lanterns); sunset palette of warm orange, rose and deep purple. Never gory: no blood, no wounds, no bones, nobody gets hit by a weapon. Absolutely no text, letters, numbers, speech bubbles, sound-effect words or logos anywhere (the game adds its own). Keep the top-left corner of every panel simple, because a caption box goes there. The person voted out is always seen from behind or as a blank silhouette, so any player could be them. Comic, never violent.

Top row, left to right:
1. Villagers with flaming torches marching a lone figure out through the bamboo village gate at sunset.
2. A lone figure rowed away across the river on a small boat by a stern ferryman at dusk, villagers watching from the bank with torches.

Bottom row, left to right:
3. The village elder pointing dramatically at a lone figure under the banyan tree, the crowd behind gasping, sunset rays streaming through.
4. A tie vote: two groups of villagers in a tug-of-war over a woven ballot basket at dusk, both falling over, paper ballots flying everywhere.
```

### Empty-sky backgrounds (the game moves its own sun and moon now) — attach `bg-night.png` in ChatGPT for each
The four must match the attached image exactly, because the big screen cross-fades between them as the day turns.

`src/bg2-night.png`
```
Generate the image now, no questions. Recreate the attached image exactly — same composition, same camera angle, the same houses, fences, trees, lanterns and empty village square in the same places, the same art style — but with NO moon in the sky: a clear deep-indigo night sky with soft stars and a few thin clouds, lit as if by moonlight from the upper right. Change nothing else: no new buildings, nothing removed or moved. Absolutely no text, letters, numbers or logos anywhere. Same size (1536×1024).
```

`src/bg2-dawn.png`
```
Generate the image now, no questions. Recreate the attached image exactly — same composition, same camera angle, the same houses, fences, trees, lanterns and empty village square in the same places, the same art style — but at dawn just before sunrise, with NO sun or moon visible: a sky fading from soft pink and peach at the horizon to pale lilac above, light morning mist over the river and the square, lanterns still faintly lit, cool soft light. Change nothing else: no new buildings, nothing removed or moved. Absolutely no text, letters, numbers or logos anywhere. Same size (1536×1024).
```

`src/bg2-day.png`
```
Generate the image now, no questions. Recreate the attached image exactly — same composition, same camera angle, the same houses, fences, trees, lanterns and empty village square in the same places, the same art style — but at midday, with NO sun or moon visible in the sky: a clear bright blue sky with a few white clouds, warm sunlight from above, short soft shadows, lanterns unlit. Change nothing else: no new buildings, nothing removed or moved. Absolutely no text, letters, numbers or logos anywhere. Same size (1536×1024).
```

`src/bg2-dusk.png`
```
Generate the image now, no questions. Recreate the attached image exactly — same composition, same camera angle, the same houses, fences, trees, lanterns and empty village square in the same places, the same art style — but at sunset, with NO sun or moon visible: a sky fading from warm orange at the horizon to deep purple at the top, long soft shadows across the square, golden-pink light on the thatched roofs, lanterns just being lit. Change nothing else: no new buildings, nothing removed or moved. Absolutely no text, letters, numbers or logos anywhere. Same size (1536×1024).
```

<details>
<summary>✅ Already made (rounds 1–2): ms1–ms11, bg-night, bg-day, bg-dusk — open to see the old prompts</summary>

#### ✅ Sheet 1 → ms1.png: the six basic roles
```
Generate the image now, no questions. One landscape image (1536×1024) containing a 3 columns × 2 rows grid of 6 separate illustrations for a Vietnamese village werewolf party game called Ma Sói. Each illustration sits in its own square cell on a fully transparent background (a real PNG alpha channel: no background colour, no checkerboard pattern, no floor shadow), with wide empty gutters between cells and nothing crossing from one cell to another. Keep each subject centred, filling about 70% of its cell, as a character portrait (head and upper body, a little of the hands).

Style for every cell: cute, polished vector illustration with soft shading and clean bold outlines, like a premium mobile game; chibi characters (big heads), cheeky and warm; a Vietnamese countryside village feel (áo bà ba, nón lá, bamboo, oil lanterns), night-time palette of deep indigo, moonlight silver and warm lantern orange. Absolutely no text, letters, numbers or logos anywhere.

Top row, left to right:
1. Ma Sói (the werewolf): a chibi grey werewolf with glowing yellow eyes and a toothy mischievous grin, wearing a torn brown áo bà ba, claws raised playfully, a full moon glow behind its ears.
2. Dân Làng (villager): a chibi Vietnamese farmer in a blue áo bà ba and nón lá, holding a bamboo basket of rice, friendly worried smile.
3. Tiên Tri (seer): a chibi old fortune-teller woman in a purple áo dài with a headscarf, gazing into a glowing crystal ball, sparkles around it.

Bottom row, left to right:
4. Bảo Vệ (bodyguard): a chibi village guard in a red-and-gold uniform holding a big round bamboo shield in front of him, determined face.
5. Phù Thủy (witch): a chibi young witch in a dark green áo bà ba with a conical hat, holding a glowing green potion in one hand and a pink healing potion in the other, sly smile.
6. Thợ Săn (hunter): a chibi hunter in a brown vest and headband with a wooden crossbow (nỏ) on his shoulder, one eye squinting as if aiming.
```

#### ✅ Sheet 2 → ms2.png: cover, narrator, endings, card back
```
Generate the image now, no questions. One landscape image (1536×1024) containing a 3 columns × 2 rows grid of 6 separate illustrations for a Vietnamese village werewolf party game called Ma Sói. Each illustration sits in its own square cell on a fully transparent background (a real PNG alpha channel: no background colour, no checkerboard pattern, no floor shadow), with wide empty gutters between cells and nothing crossing from one cell to another. Keep each subject centred, filling about 70% of its cell.

Style for every cell: cute, polished vector illustration with soft shading and clean bold outlines, like a premium mobile game; chibi characters (big heads), cheeky and warm; a Vietnamese countryside village feel (áo bà ba, nón lá, bamboo, thatched roofs, oil lanterns), night palette of deep indigo, moonlight silver and warm lantern orange. Absolutely no text, letters, numbers or logos anywhere.

Top row, left to right:
1. Cover: a small Vietnamese village of thatched houses under a huge full moon, villagers peeking nervously out of windows, and two pairs of glowing yellow wolf eyes in the bamboo grove in front.
2. The narrator (Người Dẫn Truyện): a chibi old storyteller with a long white beard in a brown áo dài, holding an open glowing book in one hand and an oil lantern in the other, theatrical expression.
3. The village wins: happy chibi villagers cheering and throwing their nón lá in the air at sunrise, one holding a broom triumphantly, a defeated cartoon wolf tail sticking out of a haystack.

Bottom row, left to right:
4. The wolves win: three chibi werewolves howling together on a rooftop under the full moon, one wearing a villager's nón lá as a trophy, empty village below.
5. Voted out: a chibi villager (seen from behind, face not visible) being carried out of the bamboo village gate on a wooden cart by a crowd holding torches and pitchforks, comedic and not violent.
6. Card back: an ornate round emblem of a howling wolf head inside a crescent moon, deep indigo with gold filigree, designed as the back of a playing card.
```

#### ✅ Sheet 3 → ms3.png: comic-strip openers
```
Generate the image now, no questions. One landscape image (1536×1024) containing a 3 columns × 2 rows grid of 6 separate comic-strip panels for a Vietnamese village werewolf party game called Ma Sói. Each panel is a square scene with its own night-time background (a full scene, not a sticker), with wide empty gutters between panels and nothing crossing from one panel to another.

Style for every panel: cute, polished vector illustration with soft shading and clean bold outlines, like a premium mobile game comic; chibi characters (big heads); a Vietnamese countryside village (thatched houses, bamboo fences, banana trees, oil lanterns), night palette of deep indigo, moonlight silver and warm lantern orange. Spooky but funny, never gory. Absolutely no text, letters, numbers, speech bubbles or logos anywhere.

Top row, left to right:
1. The village asleep: thatched houses with dark windows under a full moon, a cat asleep on a fence, little "z" shapes drawn as curly smoke from a chimney.
2. Werewolves sneaking: two chibi werewolves tiptoeing between banana trees in exaggerated cartoon sneaking poses, eyes glowing.
3. A werewolf howling on a hill at the full moon, silhouette with glowing eyes, the village small below.

Bottom row, left to right:
4. A werewolf peeking through a window of a thatched house with a huge grin, moonlight on its face.
5. A werewolf knocking politely on a wooden door while hiding a napkin and chopsticks behind its back.
6. Paw prints in the mud leading to a house door, a dropped lantern still glowing on the path.
```

#### ✅ Sheet 4 → ms4.png: how the wolf victim "went" (funny, never gory)
```
Generate the image now, no questions. One landscape image (1536×1024) containing a 3 columns × 2 rows grid of 6 separate comic-strip panels for a Vietnamese village werewolf party game called Ma Sói. Each panel is a square scene with its own early-morning background (a full scene, not a sticker), with wide empty gutters between panels and nothing crossing from one panel to another. Leave the bottom fifth of every panel calm and simple (plain ground or sky), because a name banner will be placed over it.

Style for every panel: cute, polished vector illustration with soft shading and clean bold outlines, like a premium mobile game comic; chibi characters (big heads); a Vietnamese countryside village, dawn palette of soft pink, misty blue and warm gold. Darkly funny but never gory: no blood, no wounds, no bones. The victim is always a generic villager in an áo bà ba seen from behind, as a silhouette, or as a ghost with a simple blank face, so any player could be them. Absolutely no text, letters, numbers, speech bubbles or logos anywhere.

Top row, left to right:
1. Only the victim's nón lá and a pair of sandals left on the doorstep, a wisp of smoke rising, a single wolf paw print beside them.
2. A chibi werewolf strolling away into the bamboo with a big rice sack over its shoulder, two little feet sticking out of the sack.
3. A cute ghost villager floating up out of a thatched roof, waving goodbye cheerfully, a small halo above its head.

Bottom row, left to right:
4. A werewolf lying on its back with a round full belly, patting it happily, a napkin still tucked into its collar, an empty sleeping mat beside it.
5. An empty bed with the blanket shredded into ribbons by claw marks, a pillow feather floating in the morning light.
6. A small fresh grave mound with a wooden marker, incense sticks smoking and a bowl of rice in front of it, a crow sitting on top looking smug.
```

#### ✅ Sheet 5 → ms5.png: the other mornings + other deaths
```
Generate the image now, no questions. One landscape image (1536×1024) containing a 3 columns × 2 rows grid of 6 separate comic-strip panels for a Vietnamese village werewolf party game called Ma Sói. Each panel is a square scene with its own background (a full scene, not a sticker), with wide empty gutters between panels and nothing crossing from one panel to another. Leave the bottom fifth of every panel calm and simple, because a name banner will be placed over it.

Style for every panel: cute, polished vector illustration with soft shading and clean bold outlines, like a premium mobile game comic; chibi characters (big heads); a Vietnamese countryside village. Funny, never gory: no blood, no wounds. Any victim is a generic villager in an áo bà ba seen from behind or as a ghost with a simple blank face. Absolutely no text, letters, numbers, speech bubbles or logos anywhere.

Top row, left to right:
1. Saved by the bodyguard: a chibi werewolf bonking its head on a big round bamboo shield held up in a doorway, stars circling its head, night scene.
2. Saved by the witch: a pink healing potion glowing over a sleeping villager, sparkles lifting them gently back into bed, a frustrated werewolf shaking its fist at the window.
3. Nobody died: a proud rooster crowing on a fence at sunrise, the whole village stretching and yawning in their doorways, a confused werewolf scratching its head behind a haystack.

Bottom row, left to right:
4. Poisoned by the witch: a villager ghost with a greenish tint floating out of a teacup of bubbling green tea, a tiny skull-shaped steam puff above (cartoon, not scary).
5. Shot by the hunter: a crossbow bolt pinning a nón lá to a tree trunk, the villager ghost floating beside it looking surprised, the hunter in the background lowering his crossbow.
6. A tombstone marker for the village map: a small cute wooden grave marker with a little nón lá hanging on it and a candle, as a standalone icon.
```

#### ✅ Sheet 6 → ms6.png: action icons
```
Generate the image now, no questions. One landscape image (1536×1024) containing a 3 columns × 2 rows grid of 6 separate icons for a Vietnamese village werewolf party game called Ma Sói. Each icon sits in its own square cell on a fully transparent background (a real PNG alpha channel: no background colour, no checkerboard pattern, no floor shadow), with wide empty gutters between cells and nothing crossing from one cell to another. Keep each icon centred, filling about 65% of its cell, readable when shown small (48 px).

Style for every icon: cute, polished vector game icon with soft shading and a clean bold dark outline, like a premium mobile game; night palette of deep indigo, moonlight silver and warm lantern orange. Absolutely no text, letters, numbers or logos anywhere.

Top row, left to right:
1. A round bamboo shield with a red-and-gold rim (protect).
2. A rounded glass bottle of glowing pink potion with a heart-shaped stopper (heal).
3. A crooked glass bottle of bubbling green potion with a tiny cartoon skull label drawn as a shape (poison).

Bottom row, left to right:
4. A glowing crystal ball on a small wooden stand with a single eye shape reflected inside (seer check).
5. A wooden crossbow (nỏ) with a bolt loaded, angled diagonally (hunter's shot).
6. A hand dropping a folded paper ballot into a small woven bamboo basket (vote).
```

#### ✅ bg-night.png: the big screen at night
```
Generate the image now, no questions. One wide landscape image (1536×1024), a full background scene with no characters in the middle: a Vietnamese countryside village at night seen from slightly above, a ring of thatched houses and bamboo fences around an empty dirt village square in the centre (the centre must stay empty and calm, because the players' names will be placed around it), a big full moon in the top corner, banana trees and a bamboo grove at the edges, a few warm oil lanterns. Cute, polished vector illustration with soft shading and clean outlines, like a premium mobile game; deep indigo, moonlight silver and warm lantern orange. Absolutely no text, letters, numbers or logos anywhere.
```

#### ✅ bg-day.png: the big screen by day
```
Generate the image now, no questions. One wide landscape image (1536×1024), a full background scene with no characters in the middle: the same kind of Vietnamese countryside village by day, seen from slightly above, a ring of thatched houses and bamboo fences around an empty dirt village square in the centre (the centre must stay empty and calm, because the players' names will be placed around it), soft morning sun, rice paddies at the edges, a banyan tree with a small shrine. Cute, polished vector illustration with soft shading and clean outlines, like a premium mobile game; soft gold, fresh green and sky blue. Absolutely no text, letters, numbers or logos anywhere.
```

#### ✅ Round 2 (2026-12-02): dusk, sky + vote pieces, more quiet mornings

### bg-dusk.png — attach bg-night.png in ChatGPT, then:
```
Generate the image now, no questions. Recreate the attached image exactly — same composition, same camera angle, the same houses, fences, trees, lanterns and empty village square in the same places, the same art style — but at sunset: a low orange-red sun just above the distant hills on the right where the moon was, a sky fading from warm orange near the horizon to deep purple at the top, long soft shadows across the square, golden-pink light on the thatched roofs, lanterns just being lit (soft glow). Change nothing else: no new buildings, nothing removed or moved. Absolutely no text, letters, numbers or logos anywhere. Same size (1536×1024).
```

### ms10.png — sun, moon, sunset, ballot, ballot stack, pointing hand (transparent)
See the chat of 2026-12-02 (same wording): 1 round sun · 2 full moon · 3 setting sun behind hills · 4 flying folded ballot with red seal · 5 tied stack of ballots · 6 chibi pointing hand in an áo bà ba sleeve.

### ms11.png — six "nobody died" mornings (comic panels, bottom fifth calm)
1 villagers counting each other, relieved · 2 grumpy wolf with an empty bowl at dawn · 3 morning tai chi, wolf copying from a bush · 4 wolf overslept against a haystack, rooster pecking · 5 grandma sweeping, wolf prints that turn back · 6 children to the market, wolf in a bad disguise.

</details>
