"""Cut art/icons.png (6x4 grid, 1536x1024) into art/icons/<name>.webp (square, transparent).

python art/cut_icons.py
Background is removed by flood-filling from the cell edges; small loose bits (the sparkle ticks) are dropped
so every icon is centred and reads at 24-40 px.
"""
from PIL import Image, ImageDraw, ImageFilter
from collections import deque
import os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'icons')
NAMES = [
    'menu', 'soundOn', 'soundOff', 'close', 'leave', 'share',
    'settings', 'fullscreen', 'play', 'tutorial', 'guide', 'profile',
    'trophy', 'crown', 'bot', 'timer', 'join', 'tv',
    'chips', 'cards', 'dice', 'again', 'chat', 'medal',
]
SIZE = 160
# Icons with a soft drop shadow on the cream sheet need a looser background match, or a cream smudge stays under them.
THRESH = {}  # per-icon override
DEFAULT_THRESH = 60


N4 = ((1, 0), (-1, 0), (0, 1), (0, -1))
N8 = N4 + ((1, 1), (1, -1), (-1, 1), (-1, -1))


def dilate(mask, w, h, nb=N8):
    out = set(mask)
    for x, y in mask:
        for dx, dy in nb:
            c, d = x + dx, y + dy
            if 0 <= c < w and 0 <= d < h:
                out.add((c, d))
    return out


def parts(mask, w, h):
    seen, out = set(), []
    for p in mask:
        if p in seen:
            continue
        q, pts = deque([p]), [p]; seen.add(p)
        while q:
            a, b = q.popleft()
            for dx, dy in N4:
                n = (a + dx, b + dy)
                if n in mask and n not in seen:
                    seen.add(n); q.append(n); pts.append(n)
        out.append(pts)
    return out


def cutout(cell, name_hint='', keep_effects=False):
    """Everything outside the icon's own outline goes: the cream sheet, its soft peach drop shadows, loose sparkle ticks.
    The outline (and every strong colour) is a wall; background is whatever light, washed-out area reaches the cell edge."""
    rgb = cell.convert('RGB')
    w, h = rgb.size
    px = rgb.load()
    allp = [(x, y) for y in range(h) for x in range(w)]

    def is_paper(c):  # cream sheet + its shadows: light and washed out
        return sum(c) / 3 > 135 and max(c) - min(c) < 110
    paper = {p for p in allp if is_paper(px[p])}
    wall = dilate(set(allp) - paper, w, h)  # close hairline gaps in thin outlines
    # background = the open area reachable from the cell edge without crossing the wall
    bg, q = set(), deque()
    for p in allp:
        if (p[0] in (0, w - 1) or p[1] in (0, h - 1)) and p not in wall:
            bg.add(p); q.append(p)
    while q:
        a, b = q.popleft()
        for dx, dy in N4:
            n = (a + dx, b + dy)
            if 0 <= n[0] < w and 0 <= n[1] < h and n not in bg and n not in wall:
                bg.add(n); q.append(n)
    for _ in range(2):  # give the band the dilation added back to the background where it is paper
        bg |= {n for n in dilate(bg, w, h, N4) if n in paper}
    keep = set(allp) - bg
    # drop small loose parts (sparkle ticks) — for UI icons only. Stickers keep their effects (dust puffs, sparks,
    # motion lines, sweat drops): every detached piece of 12 px or more stays, only specks go.
    ps = parts(keep, w, h)
    if ps and keep_effects:
        keep = {p for part in ps if len(part) >= 12 for p in part}
    elif ps:
        big = max(len(p) for p in ps)
        frac = 0.3 if name_hint in ('fullscreen', 'menu') else 0.03 if name_hint == 'sticker' else 0.06
        keep = {p for part in ps if len(part) >= big * frac for p in part}
    # soft edge that sits on the outline, never outside it (no light rim): erode 1px, then a light blur
    edge = dilate(set(allp) - keep, w, h, N4)
    keep -= edge
    alpha = Image.new('L', (w, h), 0)
    ap = alpha.load()
    for p in keep:
        ap[p] = 255
    alpha = alpha.filter(ImageFilter.GaussianBlur(0.6))
    out = rgb.convert('RGBA'); out.putalpha(alpha)
    return out


def fit(img, size, pad=0.04):
    box = img.getbbox()
    img = img.crop(box)
    s = size * (1 - 2 * pad) / max(img.width, img.height)
    img = img.resize((max(1, round(img.width * s)), max(1, round(img.height * s))), Image.LANCZOS)
    c = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    c.paste(img, ((size - img.width) // 2, (size - img.height) // 2), img)
    return c


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    im = Image.open(os.path.join(HERE, 'icons.png'))
    cw, ch = im.width // 6, im.height // 4
    for i, name in enumerate(NAMES):
        cell = im.crop(((i % 6) * cw, (i // 6) * ch, (i % 6 + 1) * cw, (i // 6 + 1) * ch))
        fit(cutout(cell, name), SIZE).save(os.path.join(OUT, name + '.webp'), quality=88)
        print('ok', name)
