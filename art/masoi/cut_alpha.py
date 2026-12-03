"""Round 5: portraits and icons with TRUE transparency.

The *w.png sheets (art/masoi/src) were painted on flat white. Each 3x2 cell is keyed: the white that touches the cell's
border (flood fill, so whites inside a character, like eyes, stay) becomes transparent, the edge is pulled in a pixel and
softened, and the light fringe left on the outline is darkened back towards the outline colour. Then the character is
cropped to its own bounds and centred on a square.
Run: python art/masoi/cut_alpha.py [--preview out.png]
"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
from collections import deque

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src')


def key(cell):
    a = np.asarray(cell.convert('RGB')).astype(np.int16)
    mn, mx = a.min(2), a.max(2)
    white = (mn > 226) & (mx - mn < 26)
    h, w = white.shape
    bg = np.zeros_like(white)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if white[y, x] and not bg[y, x]: bg[y, x] = True; q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if white[y, x] and not bg[y, x]: bg[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and white[ny, nx] and not bg[ny, nx]:
                bg[ny, nx] = True; q.append((ny, nx))
    # bits of the next cell's character that reach over the line: small pieces touching the cell's side go
    from scipy import ndimage
    lab, n = ndimage.label(~bg)
    if n > 1:
        sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1)); big = sizes.max()
        side = set(np.unique(np.concatenate([lab[:, :3].ravel(), lab[:, -3:].ravel(), lab[:3, :].ravel(), lab[-3:, :].ravel()]))) - {0}
        for k in side:
            if sizes[k - 1] < big * 0.05: bg[lab == k] = True
    alpha = Image.fromarray(np.where(bg, 0, 255).astype(np.uint8))
    alpha = alpha.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.7))
    rgba = cell.convert('RGBA'); rgba.putalpha(alpha)
    # defringe: semi-transparent edge pixels are mostly white; pull them towards dark (the outline is dark everywhere)
    arr = np.asarray(rgba).astype(np.float32)
    al = arr[..., 3:4] / 255.0
    edge = (al > 0) & (al < 1)
    arr[..., :3] = np.where(edge, arr[..., :3] * al + 30 * (1 - al), arr[..., :3])
    return Image.fromarray(arr.clip(0, 255).astype(np.uint8), 'RGBA')


def grid(sheet):
    im = Image.open(os.path.join(SRC, sheet)).convert('RGB'); w, h = im.size
    cw, ch = w // 3, h // 2
    return [im.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch)) for r in range(2) for c in range(3)]


def fit(im, size, pad=0.04):
    bb = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    im = im.crop(bb)
    s = max(im.size); s2 = int(s * (1 + 2 * pad))
    out = Image.new('RGBA', (s2, s2), (0, 0, 0, 0))
    out.paste(im, ((s2 - im.width) // 2, (s2 - im.height) // 2), im)
    return out.resize((size, size), Image.LANCZOS)


SHEETS = [
    ('ms1w.png', ['role-wolf', 'role-villager', 'role-seer', 'role-guard', 'role-witch', 'role-hunter'], 420),
    ('ms7w.png', ['role-cupid', 'role-mayor', 'role-elder', 'role-cursed', 'role-idiot', 'role-girl'], 420),
    ('ms8w.png', ['role-cub', 'role-wild', 'role-white', 'role-piper', 'role-fox', 'role-scapegoat'], 420),
    ('ms6w.png', ['icon-shield', 'icon-heal', 'icon-poison', 'icon-seer', 'icon-crossbow', 'icon-vote'], 160),
    ('ms2w.png', ['narrator', 'win-village', 'win-wolves', 'grave', 'ballot', 'point'], None),
    ('ms9w.png', ['role-thief', 'role-wseer', 'role-lycan', 'role-knight', 'role-twins', 'role-tanner'], 420),
    ('ms22w.png', ['win-white', 'win-piper', 'win-lovers', 'win-tanner', 'win-nobody', 'icon-thief'], None),
]
SIZE2 = {'narrator': 480, 'win-village': 600, 'win-wolves': 600, 'grave': 240, 'ballot': 320, 'point': 160, 'win-white': 600, 'win-piper': 600, 'win-lovers': 600, 'win-tanner': 600, 'win-nobody': 600, 'icon-thief': 240}

if __name__ == '__main__':
    preview = sys.argv[2] if len(sys.argv) > 2 and sys.argv[1] == '--preview' else None
    outs = []
    for sheet, names, size in SHEETS:
        for name, cell in zip(names, grid(sheet)):
            im = fit(key(cell), size or SIZE2[name])
            outs.append((name, im))
            if not preview: im.save(os.path.join(HERE, name + '.webp'), 'WEBP', quality=86, method=6)
    if preview:
        T = 200; cols = 6; rows = (len(outs) + cols - 1) // cols
        sh = Image.new('RGB', (cols * T * 2, rows * T), (40, 12, 20))
        for k, (n, im) in enumerate(outs):
            t = im.resize((T, T), Image.LANCZOS)
            x, y = (k % cols) * T * 2, (k // cols) * T
            sh.paste(t, (x, y), t)
            light = Image.new('RGB', (T, T), (250, 246, 236)); light.paste(t, (0, 0), t); sh.paste(light, (x + T, y))
        sh.save(preview)
    print('cut', len(outs))
