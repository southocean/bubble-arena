# Handover from the work-PC session (5 Dec 2026)

This is the work-PC session's own handover. The work PC shut down at 21:12. HEAD at handover: 119a3b3; worker 47df91e1; live `?v=202612052300`.

## Not in git
- Raw recordings. The compressed copies are in admin/video.
- ChatGPT source sheets, on the work PC only (C:/Users/nam/Downloads): gh-*.png, ng-*.png, kh-*.png, kh-cover2.png, xv*.png. Every cut asset is in art/<id>/.
- Wishlist art: each art/<id>/WISHLIST.md lists art the builders would still like. None of it has been generated.
- Scratchpad tools: see "Tools" below (part 2 of the handover).

## Nam's requests this session
- **Four games:** "build Bang!, the resistance, catan and ticket to ride. Come up with a vietnamese name for these if possible…". Run the design principles and the Nam Ngu persona, fix after each pass in backlog batches, update the screenshots and recordings in admin, commit, push, deploy, then shut down in 10 min.
- **Three passes per game:** "run the Namgu persona twice … and the design principles … fix after each pass, so 3 in total". So: Nam Ngu → fix → D1–D8 audit → fix → Nam Ngu again → fix.
- **Build-next list:** add Carcassonne, Wingspan, Cờ Tỷ Phú and Cờ Cá Ngựa.
- **Art feedback:** "character on the left with fucked up hair behind the hat, and the dice on the left is completely fucked" (the Khẩn Hoang cover; it was regenerated). Eyeball generated covers for anatomy, hands and dice before wiring them in.
- **Weekend crunch:** "find the list of popular board games and add it… I plan to crunch out a lot of games this weekend". That became 45 games in docs/NEXT-GAMES.md. **Nam has not picked an order or a deadline yet; ask him.**
  - The builder's suggestion: quick party games first (Vẽ Đoán, Chém Gió, Bịa Chuyện, Đoán Qua Trán, Cấm Nói, Một Chữ), plus the Tết card games (Xì Dách, Ba Cây).

## Standing preferences
- Commit, push and deploy only when asked.
- Generate art in ChatGPT yourself, without asking first.
- Art on transparent or magenta backgrounds.
- Buttons are actions only.
- No Bàn/Bảng/Điểm info buttons.
- The phone fits 390×760 with no scroll.
- Nothing touches anything else (8 px gaps).
- One timer per screen.
- Animations play only on their own trigger.
- Results auto-advance.
- End screens tell the story.
- The TV is a show.

## Open items per game (all minor)

**Giang Hồ**
- The phone recording is about 7 min (5 players, about 185 moves).
- Ma Đầu wins about 14%.
- recTap falls back to the engine about once per game.
- At 4 players, Erik's distance badge is about 5 px from the me-strip, and the under-attack caption is about 5 px above my portrait.

**Nội Gián**
- Builder decisions (in docs/NOIGIAN.md): votes are final once cast; the Mật Thư always goes to the next Chỉ Huy; with no vote clock, the host removes a stuck player.
- Nghĩa Quân bots win about 45–50%.

**Khẩn Hoang**
- Seats are fair.
- **For Nam to decide:** the emoji button sits at the right end of the say row, about 145 px from the top, which is hard to reach with a thumb.
- The recording uses target 7; the real default is 10.

**Xuyên Việt**
- Hoàng Sa and Trường Sa can leave the view when a player zooms in.
- When zoomed out, a tap only zooms in; routes are picked when zoomed (hit area 14 units, nearest route).
- The TV map could be bigger.

## Gotchas
- **Parallel builders:** each builder agent owns only its own files. Shared files (app.js, style.css, games/index.js, test/shots.html, test/record.mjs, server) go through the lead.
- **Reserved message types** can't be game moves: claim, release, start, again, back, more, bot, admin, react, hold, ping. Xuyên Việt's claim move is called `build` for this reason.
- **Recording:** record.mjs GEN_REC drives bots via botMove. The UI hooks recTap(m, S) and recGapFor(S, m) set the pace; the cap is 600 s. Record ONE at a time.
- **CSS:** style.css has a global `.mini` (opacity .35), so prefix game classes. `body.phone-body .seats-box { padding-right: 68px }` keeps the lobby seat arrows clear of the emoji button.
- **Shots** flake under load (a blank shot or "X undefined"); re-run. Use a separate SHOTS_PORT per parallel run.
- **Windows shell:** write Python patch scripts to files, not heredocs that hold JS strings. Set PYTHONIOENCODING=utf-8.
- **Images from ChatGPT:** `__grab(name, ms)` is a helper injected into the ChatGPT tab. It canvas-downloads the newest image of 1000 px or more into Downloads. Use ms ≤ 40000 (CDP times out at 45 s).
- **Art chat:** generate art only in the ChatGPT "Art prompts" chat, never a new chat per image.
- **Nam Ngu agent:** it was defined at C:/Users/nam/.claude/agents/nam-ngu.md on the work PC. It is NOT on the home PC yet; see part 2.
- **Docs:** docs/DESIGN.md was merged into docs/NAM-NGU.md Part 2.

## Tools (scratchpad on the work PC, now gone; rebuild from this)

### cutsheet.py
Usage: `python cutsheet.py <sheet.png> <outdir> name1,name2,... [--alpha] [--keep] [--size N] [--cols N]`

1. **Magenta mask:** `r>170 & b>170 & g<110 & |r-b|<90`.
2. **Bands:** rows are where more than 4% of a row is non-magenta. Inside each row, columns are found the same way. `--cols N` instead splits the row's span evenly (for pieces that sit too close).
3. **Crop** each piece with an 8 px margin.
4. **`--alpha`:**
   - Build the mask (`r,b>150, g<130`) on a COPY of the image (a fromarray image is read-only).
   - Flood-fill from the border every 4 px. Only the filled pixels become transparent.
   - Stickers (no `--keep`) also drop pure-magenta pockets (`r,b>215, g<60`).
   - Fringe: pink pixels within MaxFilter(5) of the background get alpha ×0.35.
   - With `--keep`/`--cols`, keep only the largest component: ndi.label of the 2×-eroded alpha>200, dilate 3 px, and clear everything outside its bbox ±3.
5. **Size:** `--keep` resizes to width N. Otherwise the piece is pasted centred on an N×N square.

Tight card sheets: afterwards, trim edge columns where more than 60% of the middle-half pixels are pink (`r>200, b>150, g<b-10`).

### add_tabs.py
Usage: `python add_tabs.py <ver> giangho=<shotsdir> ...`

- **Rows:** read via node from `test/rows/<id>.mjs`, as `[file, group, title, note, kind]`.
- **Images:** saved as `admin/img/<gh|ng|kh|xv>/<file>.webp` (phone 640 wide, TV 1280, quality 82).
- **Placement:** the tab button and panel go before `id="t-pick"` / `id="p-pick"`. An old copy of the tab is replaced (found by regex).
- **Panel:** intro, then videos (`admin/video/<id>-phone|tv.mp4`), then phone grid, TV grid and art grid (`art/<id>/*.webp`).
- **Markup:** the same as the existing tabs: `figure.shot.phone|tv > button.frame[data-src] > img` plus a figcaption (`#num new`, `<b>title</b>`, `.note`).

Note: this home PC's equivalent for b/g/c/q is build_admin.py (session scratchpad).

### rec_one.sh
Usage: `rec_one.sh <game> [tv phone]`. For each view:

1. `REC=<game><view> REC_PORT=9460 FFMPEG=... node --max-old-space-size=12000 test/record.mjs raw.mp4`
2. `ffmpeg -i raw.mp4 -c:v libx264 -crf 27 -preset slow -pix_fmt yuv420p -movflags +faststart -an admin/video/<game>-<view>.mp4`

Run one recording at a time.

### sheet.py and next_tab.py
- **sheet.py:** `python sheet.py <dir> <regex> <out.jpg> [w=300] [cols=5]` makes a contact sheet with file names.
- **next_tab.py:** rebuilds the admin "Next games" list from the docs/NEXT-GAMES.md table rows (`| n | **Name** | kind | why | notes |`).

## Art workflow
- **Chat:** use ONLY the ChatGPT chat "Art prompts" (https://chatgpt.com/c/6b0f6d5d-41c4-83ed-80f5-a64eaf512968) in Nam's Chrome.
- **Sheet prompt:**
  - N pieces in a grid on flat magenta #FF00FF, with WIDE magenta gutters (narrow gutters cause slivers);
  - consistent chibi-painterly Vietnamese style matching the existing art;
  - no text;
  - covers are separate 16:9 images.
- **Getting files out:** inject `__grab` (canvas → download of the newest image of 1000 px or more; waits ≤ 40 s). Then run cutsheet.py, preview the pieces on green, and eyeball them before wiring them in.
- **Pending:** only the WISHLIST.md items.

## Nam Ngu agent
It was defined at C:/Users/nam/.claude/agents/nam-ngu.md on the work PC (9 KB); its full text was not transferred. Recreated on the home PC on 5 Dec 2026 at C:/Users/Nam/.claude/agents/nam-ngu.md (user level).

To recreate it: a subagent with Read/Glob/Grep/Bash that plays the game from the seat against docs/NAM-NGU.md. It returns:
- a numbered backlog (severity, shots, problem, what Nam expects);
- "what feels great";
- a verdict per standard.

It never edits code.
