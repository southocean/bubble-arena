"""Cut the Tranh Kể ChatGPT sheets into game art.
   src/tk1..tk14.png : 3x2 paintings on a dark ground  -> cards/c1..c84.webp (480x720, inside the cream frame)
   tkui.png       : transparent 3x2: cover, Bà kể, dragon, Dragon Gate, card back, coin
   tkcarps.png    : transparent 4x2 carps            -> carp-1..8.webp
   tk-river.png   : the big-screen river             -> river.webp
   Run from anywhere: python art/tranhke/cut_tk.py"""
import os
from PIL import Image
import numpy as np

D = os.path.dirname(os.path.abspath(__file__))
os.makedirs(os.path.join(D, 'cards'), exist_ok=True)


def runs(mask1d, minlen):
    """[start, end) spans where mask1d is true, at least minlen long"""
    out, s = [], None
    for i, v in enumerate(list(mask1d) + [False]):
        if v and s is None:
            s = i
        elif not v and s is not None:
            if i - s >= minlen:
                out.append((s, i))
            s = None
    return out


def cards(sheet, first):
    im = Image.open(sheet).convert('RGB')
    a = np.asarray(im).astype(int)
    bg = np.median(np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3)]), axis=0)
    diff = np.abs(a - bg).sum(axis=2) > 60
    rows = runs(diff.mean(axis=1) > 0.15, 200)
    n = first
    for (y0, y1) in rows:
        cols = runs(diff[y0:y1].mean(axis=0) > 0.3, 150)
        for (x0, x1) in cols:
            # step inside the cream frame: walk in from each edge until the pixels stop being cream
            card = a[y0:y1, x0:x1]
            cream = (card.min(axis=2) > 185) & (np.abs(card[:, :, 0] - card[:, :, 2]) < 70)
            h, w = cream.shape
            def inset(line_frac):
                return line_frac
            t = 0
            while t < h // 6 and cream[t, w // 4: 3 * w // 4].mean() > 0.5: t += 1
            b = h - 1
            while b > h - h // 6 and cream[b, w // 4: 3 * w // 4].mean() > 0.5: b -= 1
            l = 0
            while l < w // 6 and cream[h // 4: 3 * h // 4, l].mean() > 0.5: l += 1
            r = w - 1
            while r > w - w // 6 and cream[h // 4: 3 * h // 4, r].mean() > 0.5: r -= 1
            m = max(4, int(w * 0.012))  # clear the rounded inner corners
            box = (x0 + l + m, y0 + t + m, x0 + r - m, y0 + b - m)
            c = im.crop(box)
            # fit 2:3 by trimming the long side evenly
            cw, ch = c.size
            if ch / cw > 1.5:
                k = int((ch - cw * 1.5) / 2); c = c.crop((0, k, cw, ch - k))
            else:
                k = int((cw - ch / 1.5) / 2); c = c.crop((k, 0, cw - k, ch))
            c.resize((480, 720), Image.LANCZOS).save(os.path.join(D, 'cards', 'c%d.webp' % n), quality=82)
            n += 1
    return n - first


def cells(sheet, cols, rows_):
    im = Image.open(sheet).convert('RGBA')
    W, H = im.size
    out = []
    for r in range(rows_):
        for c in range(cols):
            cell = im.crop((c * W // cols, r * H // rows_, (c + 1) * W // cols, (r + 1) * H // rows_))
            al = np.asarray(cell)[:, :, 3]
            ys, xs = np.where(al > 24)
            out.append(cell.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)) if len(xs) else cell)
    return out


def fit(im, w):
    return im.resize((w, round(im.size[1] * w / im.size[0])), Image.LANCZOS)


if __name__ == '__main__':
    total = 0
    for i in range(1, 15):
        p = os.path.join(D, 'src', 'tk%d.png' % i)
        if os.path.exists(p):
            k = cards(p, (i - 1) * 6 + 1)
            print('tk%d: %d cards' % (i, k)); total += k
    print('cards:', total)
    p = os.path.join(D, 'src', 'tkui.png')
    if os.path.exists(p):
        names = ['cover', 'ba-ke', 'dragon', 'gate', 'back', 'coin']
        widths = [640, 360, 520, 420, 360, 160]
        for im, n, w in zip(cells(p, 3, 2), names, widths):
            fit(im, w).save(os.path.join(D, n + '.webp'), quality=85)
        print('ui:', names)
    p = os.path.join(D, 'src', 'tkcarps.png')
    if os.path.exists(p):
        for i, im in enumerate(cells(p, 4, 2)):
            fit(im, 160).save(os.path.join(D, 'carp-%d.webp' % (i + 1)), quality=85)
        print('carps: 8')
    p = os.path.join(D, 'src', 'tk-river.png')
    if os.path.exists(p):
        Image.open(p).convert('RGB').resize((1920, 1280), Image.LANCZOS).save(os.path.join(D, 'river.webp'), quality=80)
        print('river')

# c76 repainted (the old one showed chopsticks standing in rice, the offering for the dead)
if os.path.exists(os.path.join(D, 'src', 'tk-c76.png')):
    cards(os.path.join(D, 'src', 'tk-c76.png'), 76)
    _c = Image.open(os.path.join(D, 'cards', 'c76.webp')).convert('RGB'); _c.crop((14, 21, 466, 699)).resize((480, 720), Image.LANCZOS).save(os.path.join(D, 'cards', 'c76.webp'), quality=82)
