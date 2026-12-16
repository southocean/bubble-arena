# Party games (`party/`)

A standalone library of real, physical party games for Bubble Arena. It lives in `party/` (`index.html`, `party.css`, `party.js`) and shares nothing with `app.js` or `style.css`, aside from the two-tab switch in the main landing header.

- **Routes (URL hash):** `#` or no hash shows the library; `#?q=...&who=...` stores search and active filters; `#<id>` (or `#<id>?...`) opens a game sheet over the library so Back and shared links work.
- **No props filter:** matches games with no `need: true` prop other than chairs, table/long table, music/music player, or timer.

## Data files

Both files are fetched with `?v=` cache-busting (`VERSION` in `party/party.js`).

### `party/games.json` (array of game objects)
- `id`: unique kebab-case slug (used in URLs and image filenames).
- `name`, `also` (`string[]`), `line`: title, alternate/local names, one-line pitch.
- `players` (`[min, max]`), `best` (string), `minutes`, `setup`, `age` (`18` adds an `18+` badge).
- `crowd` (`kids` | `family` | `adults`), `energy` (`active` | `moving` | `seated`), `noise` (`loud` | `chatty` | `quiet`), `kind`, `where` (`inside` | `outside`), `space`.
- `props`: `[{ item, qty, need }]` (`need: false` is marked optional).
- `goal`, `steps` (4 strings, one action each, about 15 words: they are comic captions), `win` (about 20 words).
- `whatif`: `[{ q, a }]`, 2 to 4 edge cases (tie, odd number, big group). Never squeeze these into the steps.
- `table` (optional): `{ title, rows: [[name, meaning]] }`, e.g. the card rules of King's Cup.
- `tip`, `kidsVersion`, `safety`: host notes (`null` omits the note).
- `from`: `{ place, local, note }` or `null` (adds a corner place tag and enables the Traditional filter).
- `xmas`: boolean (enables the Christmas filter).
- `banner`, `art` (6 strings): art-generation briefs.

### `party/games.vi.json` (Vietnamese, object keyed by game `id`)
- Language: `?lang=en|vi`, else localStorage `ba-lang`, else Vietnamese (shared with the main site). The header burger menu has My stats and the language switch (stores `ba-lang` and `ms-lang`, drops `?lang`, keeps the hash, reloads).
- Holds every visible text: `name`, `also` (Vietnamese names plus the English ones, so search finds both), `line`, `props` (`item`, `qty`), `goal`, `steps`, `win`, `whatif`, `tip`, `kidsVersion`, `safety`, `from` (`place`, `local`, `note`), `table`. Same array lengths as `games.json`; `banner`, `art`, numbers and filter values are not repeated.
- Merged over `games.json` at load, only in Vietnamese (`mergeVi`, keeps the English game as `g._en`). Filters (`FREE_PROP`, hash values) and sorting use the English values; search covers both languages.
- Interface strings go through `T(vi, en)` in `party.js`; fixed page texts are set in `applyStatic()`. A new game needs a `games.vi.json` entry too.

### `party/videos.json` (object keyed by game `id`)
- Value is `{ id, title, by, short, start, end? }` or `null`.
- Thumbnails load from `https://i.ytimg.com/vi/<id>/hqdefault.jpg`; embeds load lazily from `youtube-nocookie.com` only on tap (`short: true` renders 9:16, max `60vh`). Missing or `null` entries omit the video section.

## How a game is shown

- **Comic page (default, `party/comic.js`):** the six pictures in slanted panels, the look of the Ma Sói morning comic. Each game gets one of three page layouts from its id (phone: 1-2-1-2 rows and so on; from 860 px: two rows of three). Rows grow with their text.
- **Slide show:** the same six pictures one by one. The switch above the page or a tap on a panel opens it.
- **Players filter:** Just 2, 3–5, 6–10, 11–20, 21+. With a size chosen, the games whose `best` fits it come first.

## Images

- **Card banner:** `party/art/banner/<id>.webp` — 3:2 landscape (e.g. 900×600 or 1200×800).
- **Step illustrations:** `party/art/steps/<id>-1.webp` through `<id>-6.webp` — 480 px square on pure white; the page multiplies them onto the panel colour, so no box shows:
  - `-1`: what you need (props)
  - `-2` to `-5`: steps 1 to 4
  - `-6`: who wins
- Missing images fail gracefully to a plain coloured tile showing the game name.

### How the art is made

- `party/art/prompts.json` holds every ChatGPT prompt (one 3×2 sheet per game, one 2×2 sheet per four covers); `banners.json` holds the cover ideas. Each cover is one simple image with its own colour and drawing style, so they stand apart.
- Save the results as `party/art/src/<id>.png` and `banners-XX.png` (kept out of git: heavy), then run `python party/art/cut.py`.
- Look at every sheet: right action, props the right way up, two hands each, nothing cut off at a panel edge.

### Checks

`python test/serve.py 5190 .` then `GAMES=flip-cup,limbo node test/party-shots.mjs out` shoots phone and desktop, and reports JS errors, sideways scroll, cut text and small buttons. QA rounds by Nam Ngu: `docs/PARTY-QA.md`.

## Adding a game

1. Add a new object to `party/games.json` with a unique `id`, metadata, props, and 4 `steps`.
2. Add an entry (or `null`) under the same `id` in `party/videos.json`.
3. Drop `party/art/banner/<id>.webp` and `party/art/steps/<id>-1.webp` … `-6.webp` into `party/art/`.
4. Bump `VERSION` in `party/party.js` (and `?v=` in `party/index.html` if styles or scripts changed).
