"""Cut the party-game sheets in party/art/src into web images. Safe to re-run; only existing sheets are cut.

python party/art/cut.py
  src/<id>.png       3x2 instruction sheet -> steps/<id>-1..6.webp (480 px square; the white divider lines are trimmed off)
  src/banners-XX.png 2x2 cover sheet       -> banner/<id>.webp (720x480), ids from banners.json
"""
import json, os
import numpy as np
from PIL import Image
H = os.path.dirname(os.path.abspath(__file__))
for d in ('steps', 'banner'): os.makedirs(os.path.join(H, d), exist_ok=True)

def lines(im, axis, n):
    """n+1 cut positions: each inner one snapped to the whitest line near the even split."""
    g = im.convert('L'); size = im.width if axis == 0 else im.height
    prof = np.asarray(g.resize((im.width, 1) if axis == 0 else (1, im.height), Image.BOX)).ravel().tolist()
    out = [0]
    for k in range(1, n):
        c = size * k // n
        out.append(max(range(c - 14, c + 15), key=lambda p: (prof[p], -abs(p - c))))
    return out + [size]

def paper(im):
    """Turn the sheet's cream into pure white; the page multiplies the picture onto its own panel colour, so no box shows."""
    a = np.asarray(im).astype(float); e = np.concatenate([a[:12].reshape(-1, 3), a[-12:].reshape(-1, 3), a[:, :12].reshape(-1, 3), a[:, -12:].reshape(-1, 3)])
    e = e[e.sum(1) > 640]; bg = np.median(e, 0) if len(e) else np.array([251., 243., 228.])
    a = a / bg * 255; near = (np.abs(a - 255).max(2) < 14); a[near] = 255  # paper grain off
    return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))

def cut(path, cols, rows, trim, size, name):
    im = Image.open(path).convert('RGB'); xs = lines(im, 0, cols) if trim else [im.width * i // cols for i in range(cols + 1)]
    ys = lines(im, 1, rows) if trim else [im.height * i // rows for i in range(rows + 1)]
    for r in range(rows):
        for c in range(cols):
            k = r * cols + c
            p = im.crop((xs[c] + trim, ys[r] + trim, xs[c + 1] - trim, ys[r + 1] - trim)).resize(size, Image.LANCZOS)
            p = paper(p)
            if os.path.basename(name(k))[:-5] in MIRROR: p = p.transpose(Image.FLIP_LEFT_RIGHT)
            w = WIPE.get(os.path.basename(name(k))[:-5])
            if w: p.paste((255, 255, 255), (int(size[0] * (1 - w)), 0, size[0], size[1]))
            p.save(os.path.join(H, name(k)), quality=82, method=6)

def seam(im, axis):
    """Where two covers meet: the line near the middle with the biggest jump in colour (sheets are rarely split exactly)."""
    size = im.width if axis == 0 else im.height
    a = im.resize((size, 200) if axis == 0 else (200, size), Image.BOX).load()
    at = (lambda p, q: a[p, q]) if axis == 0 else (lambda p, q: a[q, p])
    jump = lambda p: sum(abs(at(p, q)[i] - at(p - 2, q)[i]) for q in range(200) for i in range(3))
    return max(range(size // 2 - 60, size // 2 + 61), key=jump) - 1

def covers(path, names):
    im = Image.open(path).convert('RGB'); y = seam(im, 1)
    for r, (t, b) in enumerate(((0, y), (y, im.height))):
        half = im.crop((0, t, im.width, b)); x = seam(half, 0)
        for c, (l, rr) in enumerate(((0, x), (x, im.width))):
            p = half.crop((l + 5, 5, rr - 5, half.height - 5)); w, h = p.size  # then centre-crop to 3:2
            if w > h * 1.5: d = (w - h * 1.5) / 2; p = p.crop((int(d), 0, int(w - d), h))
            else: d = (h - w / 1.5) / 2; p = p.crop((0, int(d), w, int(h - d)))
            p.resize((720, 480), Image.LANCZOS).save(os.path.join(H, 'banner', names[r * 2 + c] + '.webp'), quality=82, method=6)

MIRROR = {'spoons-3'}  # drawn the wrong way round: the dealer must pass to the LEFT
WIPE = {'dragon-snake-1': .07, 'dragon-snake-4': .07}  # share of the right edge where the next picture leaks in
ids = [g['id'] for g in json.load(open(os.path.join(H, '..', 'games.json'), encoding='utf8'))]
n = 0
for i in ids:
    p = os.path.join(H, 'src', i + '.png')
    if os.path.exists(p): cut(p, 3, 2, 9, (480, 480), lambda k: 'steps/%s-%d.webp' % (i, k + 1)); n += 1
for k, s in enumerate(json.load(open(os.path.join(H, 'banners.json'), encoding='utf8'))):
    p = os.path.join(H, 'src', 'banners-%02d.png' % (k + 1))
    if os.path.exists(p): covers(p, s['ids']); n += 1
for i in ids:  # a cover drawn alone (src/banner-<id>.png) wins over the one in its 2x2 sheet
    p = os.path.join(H, 'src', 'banner-%s.png' % i)
    if os.path.exists(p): Image.open(p).convert('RGB').resize((720, 480), Image.LANCZOS).save(os.path.join(H, 'banner', i + '.webp'), quality=82, method=6); n += 1
print('sheets cut:', n)
