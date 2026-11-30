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


def cutout(cell, name_hint=''):
    rgb = cell.convert('RGB')
    m = rgb.copy()
    w, h = rgb.size
    seeds = [(x, 0) for x in range(0, w, 6)] + [(x, h - 1) for x in range(0, w, 6)] + \
            [(0, y) for y in range(0, h, 6)] + [(w - 1, y) for y in range(0, h, 6)]
    for s in seeds:
        if m.getpixel(s) != (255, 0, 255):
            ImageDraw.floodfill(m, s, (255, 0, 255), thresh=30)
    px = m.load()
    solid = [[px[x, y] != (255, 0, 255) for x in range(w)] for y in range(h)]
    # connected parts; keep the big ones
    seen = [[False] * w for _ in range(h)]
    parts = []
    for y in range(h):
        for x in range(w):
            if solid[y][x] and not seen[y][x]:
                q = deque([(x, y)]); seen[y][x] = True; pts = []
                while q:
                    a, b = q.popleft(); pts.append((a, b))
                    for da, db in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        c, d = a + da, b + db
                        if 0 <= c < w and 0 <= d < h and solid[d][c] and not seen[d][c]:
                            seen[d][c] = True; q.append((c, d))
                parts.append(pts)
    biggest = max(len(p) for p in parts)
    alpha = Image.new('L', (w, h), 0)
    ap = alpha.load()
    for p in parts:
        if len(p) >= biggest * (0.3 if name_hint == 'fullscreen' else 0.03 if name_hint == 'sticker' else 0.06):
            for a, b in p:
                ap[a, b] = 255
    alpha = alpha.filter(ImageFilter.GaussianBlur(0.7))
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
