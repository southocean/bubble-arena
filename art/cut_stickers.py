"""Cut the three emoji sheets into art/emoji/<name>.webp (square, transparent).

python art/cut_stickers.py
  emoji-standard.png  (4x3) -> the 12 free reactions (names = the keys the room server relays)
  emoji-symbols.png   (6x4) -> game symbols that replace system emoji in the UI
  emoji-exclusive.png (4x3) -> premium / unlockable reactions (not used yet), saved as x-<name>
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'emoji')
SHEETS = [
    ('emoji-standard.png', 4, 3, ['laugh', 'shock', 'sweat', 'rage', 'pray', 'clap', 'fire', 'skull', 'cry', 'love', 'cool', 'ghost']),
    ('emoji-symbols.png', 6, 4, ['firecracker', 'boom', 'fireworks', 'bucket', 'lixi', 'stop', 'shuffle', 'crystal', 'blind', 'eye', 'uturn', 'dice',
                                 'snatch', 'shh', 'roof', 'recycle', 'trash', 'charm', 'hourglass', 'chair', 'books', 'check', 'offline', 'handshake']),
    ('emoji-exclusive.png', 4, 3, ['x-dance', 'x-trasua', 'x-banhmi', 'x-durian', 'x-pho', 'x-dragon', 'x-lion', 'x-cat', 'x-smirk', 'x-ghostcash', 'x-lantern', 'x-confetti']),
]
from cut_icons import cutout, fit, parts
from keycut import keycut, defringe, drop_light_specks, drop_patches
TAN = lambda c: c[0] >= 225 and 185 <= c[1] <= 232 and c[2] >= 118  # boom's puff fill; the star's yellow has b < 118 or g > 232

# per-sticker touch-ups (2026-12-01 review): boom had cream clinging to its cloud lines, snatch a cream gap between
# finger and card. Only these two: the generic passes would also eat white subjects (ghost, skull) elsewhere.
KEYED = set()  # stickers cut by an exact key of the flat cream instead (none yet: white subjects like the ghost don't survive it)
TOUCH = {'boom': lambda im: defringe(drop_patches(drop_light_specks(im, D=45, max_px=600), TAN, max_px=3000)), 'snatch': drop_light_specks}
PAD = 0.22  # stickers sometimes cross their grid cell (the ghost's hat does), so cut from a padded window


def ink_spot(box, min_r=140):
    """Paint the light pixels inside BOX (on the final 160px sticker) the dark outline colour, keeping their alpha."""
    def go(im):
        px = im.load(); x0, y0, x1, y1 = box
        for y in range(y0, y1):
            for x in range(x0, x1):
                r, g, b, a = px[x, y]
                if a and r >= min_r: px[x, y] = (70, 6, 6, a)
        return im
    return go


# after the 160px fit: snatch keeps a few cream specks in the outline where the fingertip meets the card corner
POST = {'snatch': ink_spot((90, 59, 98, 66), min_r=100)}


def cut_cell(im, box, name=''):
    """Cut the sticker whose shapes are centred in this cell, from a window padded around it."""
    x0, y0, x1, y1 = box
    px, py = (x1 - x0) * PAD, (y1 - y0) * PAD
    win = (max(0, round(x0 - px)), max(0, round(y0 - py)), min(im.width, round(x1 + px)), min(im.height, round(y1 + py)))
    out = keycut(im.crop(win), D=70, band=60, drop_edge=False) if name in KEYED else cutout(im.crop(win), 'sticker', keep_effects=True)
    alpha = out.getchannel('A')
    a = alpha.load()
    w, h = out.size
    solid = {(x, y) for y in range(h) for x in range(w) if a[x, y] > 0}
    ix0, iy0, ix1, iy1 = x0 - win[0], y0 - win[1], x1 - win[0], y1 - win[1]
    inside = []
    for part in parts(solid, w, h):
        cx = sum(p[0] for p in part) / len(part); cy = sum(p[1] for p in part) / len(part)
        if ix0 <= cx < ix1 and iy0 <= cy < iy1:
            inside.append(part)
    keep = {p for part in inside if len(part) >= 12 for p in part}  # every effect centred in this cell, only specks go
    for y in range(h):
        for x in range(w):
            if (x, y) not in keep:
                a[x, y] = 0
    out.putalpha(alpha)
    return out

os.makedirs(OUT, exist_ok=True)
for sheet, cols, rows, names in SHEETS:
    im = Image.open(os.path.join(HERE, sheet))
    cw, ch = im.width / cols, im.height / rows
    for i, name in enumerate(names):
        c, r = i % cols, i // cols
        box = (round(c * cw), round(r * ch), round((c + 1) * cw), round((r + 1) * ch))
        cut = cut_cell(im, box, name)
        out = fit(TOUCH[name](cut) if name in TOUCH else cut, 160, 0.03)
        if name in POST: out = POST[name](out)
        out.save(os.path.join(OUT, name + '.webp'), quality=86)
    print('ok', sheet)
