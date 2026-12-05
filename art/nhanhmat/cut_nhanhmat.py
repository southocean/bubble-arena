"""Nhanh Mắt art: cut the ChatGPT sheets in src/ into the game's pieces.
  The 31 symbols are the 24 Lật Hình stickers (art/lathinh/face-*.webp, reused as they are) + 12 new ones here
  (36 to choose from; the game picks 31).
  nm1.png  4x3 sticker symbols (magenta) -> sym-ga (rooster), sym-mattroi (sun), sym-mattrang (moon), sym-ot (chili),
                                            sym-o (umbrella), sym-dua (chopsticks + dumpling), sym-meo (cat), sym-co4la (clover),
                                            sym-bong (beach ball), sym-vit (rubber duck), sym-ngua (Dala horse), sym-duahau (watermelon)
                                            (512 square, transparent, centred, same as the lathinh faces)
  nm2.png  round card face (magenta) -> card.webp (768 square, transparent outside the disc)
  nm3.png  table, landscape -> bg.webp (1920x1080);  nm4.png portrait -> bg-ph.webp (1080x1920);  nm5.png -> cover.webp
Run: python art/nhanhmat/cut_nhanhmat.py   (add 'preview' to write src/_preview.png, pieces on green)
"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src')


# ---------- magenta sheet cutting (the handover's cutsheet.py spec) ----------
def is_mag(a):
    r, g, b = a[..., 0].astype(int), a[..., 1].astype(int), a[..., 2].astype(int)
    return (r > 170) & (b > 170) & (g < 110) & (np.abs(r - b) < 90)


def bands(frac, thr=0.04, min_len=24):
    on = frac > thr; out = []; i = 0; n = len(on)
    while i < n:
        if on[i]:
            j = i
            while j < n and on[j]: j += 1
            if j - i >= min_len: out.append((i, j))
            i = j
        else: i += 1
    return out


def split_sheet(path, expect=None, cols=None):
    """Rows = bands where >4% of a row is non-magenta; inside each row, columns the same way (or an even split)."""
    im = Image.open(path).convert('RGB'); a = np.asarray(im); fg = ~is_mag(a)
    pieces = []
    for y0, y1 in bands(fg.mean(axis=1)):
        sub = fg[y0:y1]
        if cols:
            xs = np.where(sub.mean(axis=0) > 0.04)[0]; x0, x1 = xs.min(), xs.max() + 1
            cb = [(round(x0 + (x1 - x0) * k / cols), round(x0 + (x1 - x0) * (k + 1) / cols)) for k in range(cols)]
        else:
            cb = bands(sub.mean(axis=0), thr=0.02, min_len=16)
        for x0, x1 in cb:
            # tighten vertically to this cell
            ys = np.where(fg[y0:y1, x0:x1].mean(axis=1) > 0.01)[0]
            cy0, cy1 = y0 + ys.min(), y0 + ys.max() + 1
            m = 8
            pieces.append(im.crop((max(0, x0 - m), max(0, cy0 - m), min(im.width, x1 + m), min(im.height, cy1 + m))))
    if expect and len(pieces) != expect:
        raise SystemExit(f'{os.path.basename(path)}: found {len(pieces)} pieces, expected {expect}')
    return pieces


def key_alpha(cell, keep='all', pockets=True, min_part=40):
    """Magenta -> transparent: flood from the border through magenta-ish pixels, drop closed pure-magenta pockets,
    unmix the pink fringe on the edge, drop specks. keep='largest' keeps only the main component."""
    a = np.asarray(cell.convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    loose = (r > 150) & (b > 150) & (g < 130)
    lab, n = ndi.label(loose)
    border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    bg = np.isin(lab, border[border > 0])
    if pockets:
        pure = (r > 215) & (b > 215) & (g < 60)
        pl, pn = ndi.label(pure)
        if pn:
            sizes = ndi.sum(pure, pl, range(1, pn + 1))
            big = np.where(sizes >= 60)[0] + 1
            bg |= np.isin(pl, big)
    alpha = np.where(bg, 0.0, 1.0)
    # fringe: pixels near the background that still carry magenta get unmixed
    near = ndi.maximum_filter(bg.astype(np.uint8), size=5).astype(bool) & ~bg
    spill = np.clip(np.minimum(r, b) - g, 0, None)  # how much magenta is mixed in
    k = np.clip(spill / 200.0, 0, 1)
    alpha = np.where(near, alpha * (1 - k), alpha)
    out = a.copy()
    sub = np.where(near, spill * 0.9, 0)
    out[..., 0] = np.clip(r - sub, 0, 255); out[..., 2] = np.clip(b - sub, 0, 255)
    # specks / largest
    solid = alpha > 0.5
    lab, n = ndi.label(solid)
    if n:
        sizes = ndi.sum(solid, lab, range(1, n + 1))
        if keep == 'largest':
            good = [int(np.argmax(sizes)) + 1]
        else:
            good = list(np.where(sizes >= min_part)[0] + 1)
        keepm = ndi.binary_dilation(np.isin(lab, good), iterations=2)
        alpha = np.where(keepm, alpha, 0)
    rgba = np.dstack([out, alpha * 255]).astype(np.uint8)
    im = Image.fromarray(rgba, 'RGBA')
    bb = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    return im.crop(bb) if bb else im


def unpink(im):
    """Pale lavender left in thin wisps (the phá»Ÿ steam picked up the magenta): turn it into warm white."""
    a = np.asarray(im).astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = (np.minimum(r, b) - g > 20) & (r > 150) & (b > 150)
    lum = np.clip(0.5 * r + 0.3 * g + 0.2 * b + 30, 0, 255)
    for i, k in enumerate((1.0, 0.98, 0.94)): a[..., i] = np.where(m, lum * k, a[..., i])
    return Image.fromarray(a.astype(np.uint8), 'RGBA')


def on_square(im, size=512, pad=0.04):
    s = round(size * (1 - 2 * pad)); w, h = im.size; f = min(s / w, s / h)
    im = im.resize((max(1, round(w * f)), max(1, round(h * f))), Image.LANCZOS)
    c = Image.new('RGBA', (size, size), (0, 0, 0, 0)); c.alpha_composite(im, ((size - im.width) // 2, (size - im.height) // 2))
    return c


def save(im, name, q=85):
    im.save(os.path.join(HERE, name + '.webp'), 'WEBP', quality=q, method=6); print(name, im.size)
    return name


def cover_fit(im, W, H):
    w, h = im.size; f = max(W / w, H / h)
    im = im.resize((round(w * f), round(h * f)), Image.LANCZOS)
    x, y = (im.width - W) // 2, (im.height - H) // 2
    return im.crop((x, y, x + W, y + H))




def preview(done, out):
    cols, cell = 6, 220
    rows = (len(done) + cols - 1) // cols
    sheet = Image.new('RGBA', (cols * cell, rows * cell), (40, 170, 60, 255))
    for i, n in enumerate(done):
        im = Image.open(os.path.join(HERE, n + '.webp')).convert('RGBA'); im.thumbnail((cell - 8, cell - 8), Image.LANCZOS)
        sheet.alpha_composite(im, ((i % cols) * cell + (cell - im.width) // 2, (i // cols) * cell + (cell - im.height) // 2))
    sheet.convert('RGB').save(out); print('preview', sheet.size)


def zap(im):
    """Small closed magenta pockets the flood fill can't reach (between hair strands, arm and crown): make them transparent."""
    a = np.asarray(im).copy(); r, g, b = (a[..., i].astype(int) for i in range(3))
    m = (r > 170) & (b > 140) & (g < 110) & (np.abs(r - b) < 90)
    m = ndi.binary_dilation(m, iterations=1)
    a[..., 3] = np.where(m, 0, a[..., 3])
    return Image.fromarray(a, 'RGBA')


done = []
SYMS = ['ga', 'mattroi', 'mattrang', 'ot', 'o', 'dua', 'meo', 'co4la', 'bong', 'vit', 'ngua', 'duahau']
if os.path.exists(os.path.join(SRC, 'nm1.png')):
    for name, cell in zip(SYMS, split_sheet(os.path.join(SRC, 'nm1.png'), expect=12)):
        done.append(save(on_square(zap(key_alpha(cell, keep='largest'))), 'sym-' + name))

if os.path.exists(os.path.join(SRC, 'nm2.png')):
    disc = split_sheet(os.path.join(SRC, 'nm2.png'), expect=1)[0]
    done.append(save(on_square(key_alpha(disc, keep='largest', pockets=False), 768, 0.0), 'card'))

for src, name, W, H in [('nm3.png', 'bg', 1920, 1080), ('nm4.png', 'bg-ph', 1080, 1920), ('nm5.png', 'cover', 1280, 720)]:
    if os.path.exists(os.path.join(SRC, src)):
        im = Image.open(os.path.join(SRC, src)).convert('RGB')
        t = 30  # the full-bleed images can come back with painted black rounded corners: trim the edge first
        save(cover_fit(im.crop((t, t, im.width - t, im.height - t)), W, H), name, 84 if name == 'cover' else 82)

if 'preview' in sys.argv: preview(done, os.path.join(SRC, '_preview.png'))
