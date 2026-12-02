"""Round 3 of the Ma Sói art (art/masoi/PROMPTS.md, "Round 3"): the night comic + the turning day.

- ms12…ms21: 2 × 2 sheets of landscape panels on white gutters → strip/<name>.webp, 768 × 512 (the comic page shows
  them landscape, so they are no longer cut square).
- bg2-night/dawn/day/dusk: the village with an empty sky (the game moves its own sun and moon) → bg2-*.webp, 1600 wide.
Sheets that are not in src/ yet are skipped, so this can run as the art comes in.
Run: python art/masoi/cut_round3.py
"""
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src')
os.makedirs(os.path.join(HERE, 'strip'), exist_ok=True)

SHEETS = {
    'ms12.png': ['tw-geese', 'tw-banana', 'tw-rooster', 'tw-ghost'],
    'ms13.png': ['tw-broom', 'tw-scarecrow', 'tw-wine', 'tw-net'],
    'ms14.png': ['tw-durian', 'tw-karaoke', 'tw-buffalo', 'tw-dog'],
    'ms15.png': ['chaos-1', 'chaos-2', 'chaos-3', 'chaos-4'],
    'ms16.png': ['gone-1', 'gone-2', 'gone-3', 'gone-4'],
    'ms17.png': ['gone-5', 'gone-6', 'many-1', 'many-2'],
    'ms18.png': ['after-1', 'after-2', 'after-3', 'after-4'],
    'ms19.png': ['fa-1', 'fa-2', 'fa-3', 'fa-4'],
    'ms20.png': ['set-1', 'set-2', 'set-3', 'set-4'],
    'ms21.png': ['out-1', 'out-2', 'out-3', 'out-tie'],
}


def runs(prof, n):
    out, on, s = [], False, 0
    for i, v in enumerate(prof):
        if v and not on:
            on, s = True, i
        if not v and on:
            on = False
            out.append((s, i))
    if on:
        out.append((s, n))
    return [r for r in out if r[1] - r[0] > n * 0.2]


def panels(path, n=4):
    """The panels of a white-gutter sheet, row by row (found as runs of non-white columns / rows)."""
    im = Image.open(path).convert('RGB')
    w, h = im.size
    px = im.convert('L').point(lambda v: 0 if v > 236 else 255).load()
    cols = runs([sum(1 for y in range(0, h, 4) if px[x, y]) > h / 40 for x in range(w)], w)
    rows = runs([sum(1 for x in range(0, w, 4) if px[x, y]) > w / 40 for y in range(h)], h)
    if len(cols) * len(rows) != n:  # gutters not found cleanly: fall back to an even 2 × 2 split with a small inset
        cols = [(int(w * .01), int(w * .495)), (int(w * .505), int(w * .99))]
        rows = [(int(h * .01), int(h * .495)), (int(h * .505), int(h * .99))]
        print('  even split for', os.path.basename(path))
    c = 4  # trim the thin light edge some panels have
    return [im.crop((x0 + c, y0 + c, x1 - c, y1 - c)) for (y0, y1) in rows for (x0, x1) in cols]


def landscape(im, w=768, h=512):
    """Centre-crop to 3:2 and resize."""
    r = w / h
    if im.width / im.height > r:
        nw = round(im.height * r)
        im = im.crop(((im.width - nw) // 2, 0, (im.width - nw) // 2 + nw, im.height))
    else:
        nh = round(im.width / r)
        im = im.crop((0, (im.height - nh) // 2, im.width, (im.height - nh) // 2 + nh))
    return im.resize((w, h), Image.LANCZOS)


done = []
for sheet, names in SHEETS.items():
    p = os.path.join(SRC, sheet)
    if not os.path.exists(p):
        continue
    for name, cell in zip(names, panels(p)):
        landscape(cell).save(os.path.join(HERE, 'strip', name + '.webp'), 'WEBP', quality=84, method=6)
    done.append(sheet)
for k in ['night', 'dawn', 'day', 'dusk']:
    p = os.path.join(SRC, 'bg2-' + k + '.png')
    if not os.path.exists(p):
        continue
    im = Image.open(p).convert('RGB')
    im.resize((1600, round(im.height * 1600 / im.width)), Image.LANCZOS).save(os.path.join(HERE, 'bg2-' + k + '.webp'), 'WEBP', quality=80, method=6)
    done.append('bg2-' + k)
print('round 3 cut:', ', '.join(done) or 'nothing yet')
