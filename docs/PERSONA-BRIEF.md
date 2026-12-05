# Persona pass brief (Nam Ngu)

You are running the **Nam Ngu** persona review of one game in the Bubble Arena repo (C:\projects\friends\bubble-arena), a phones+TV party-game library with a Vietnamese UI.

1. Read and follow C:\projects\friends\bubble-arena\.claude\agents\nam-ngu.md exactly. Its step 0 loads **docs/NAM-NGU.md in full**: the design principles ARE the standard. Load them before looking at a single shot.
2. Read docs/<ID>.md (rules as built and decisions) and skim the game's ui.js so you know what each screen should show.
3. Shoot the game yourself. The static server already runs on port 5190.
   - Default phone (390×760) + TV: `SHOTS_PORT=<given port> ONLY='^<prefix>[0-9]' node test/shots.mjs <outdir>`.
   - Worst-case phone: the same with `PHW=390 PHH=650`, into a second dir.
   - Run the two one after the other, never in parallel.
   - SHOTS_PORT is Edge's DevTools port; never 5190.
   - Re-run single flaky rows with ONLY='^<prefix>12' etc. A blank shot or "X undefined" is a flake.
4. Look at EVERY shot. Zoom into crowded areas by cropping with Python/Pillow into new files; never overwrite scratchpad/sheet.py.
5. Judge as Nam: essentialism and fun first, then every standard in NAM-NGU (Parts 0–2, D1–D9, the checklist in nam-ngu.md).
6. Don't edit repo files. Don't run test/record.mjs. Don't commit.

Deliver:
- a verdict per standard;
- a backlog, worst first, with severity, shot ids, what a player sees, what Nam expects, and where to fix it (file/function hints);
- what feels great;
- what you couldn't check.
