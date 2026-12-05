"""Nỏ Thần art: cut the ChatGPT sheets in src/ into the game's pieces. (Role names, the side, the knowledge line, ring numbers,
the team sizes and every word are drawn in code; the art carries no text.)
  nt1.png  3 cards (magenta) -> role-ruavang (golden turtle envoy), role-mychau (princess, feather cloak), role-quan (builder-soldier)
                                 jade/gold frame, 400 wide
  nt2.png  3 cards (magenta) -> role-trongthuy (sly prince), role-ruagia (gilded turtle mask), role-giandiep (hooded spy)
                                 dark red/black frame, 400 wide
  nt3.png  3 cards (magenta) -> card-xay (wall + trowel, jade), card-pha (crumbling wall, red), card-back (Đông Sơn drum star), 400 wide
  nt4.png  4x2 (magenta)     -> token-theo (thumbs-up), token-khong (cross), seal-built (golden ring), seal-collapsed (broken ring), 256 square
  nt8.png  3x2 (magenta)     -> token-lactuong (crossbow medallion), claw (golden turtle claw), ring-empty (unplayed ring slot), drum (256),
                                 fx-spotlight, fx-glow (384 square, empty centre for a face)
  nt5b.png Cổ Loa at dusk, landscape -> bg.webp (1920x1080);  nt6b.png portrait -> bg-ph.webp (1080x1920);  nt7b.png -> cover.webp (1280x720)
           (nt5/nt6/nt7 are the first versions, kept as a fallback; their pennants carried glyph-like emblems)
Run: python art/nothan/cut_nothan.py   (add 'preview' to write src/_preview.png, pieces on green)
Helpers (is_mag, split_sheet, key_alpha, on_square, unmix, ...) are copied from art/tamquoc/cut_tamquoc.py.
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
    rows = fg.mean(axis=1)
    for y0, y1 in bands(rows):
        # grow the band while rows still hold a few piece pixels (thin tips: finials, sparkles, horns fall under the 4% test)
        while y0 > 0 and rows[y0 - 1] > 0.001: y0 -= 1
        while y1 < len(rows) and rows[y1] > 0.001: y1 += 1
        sub = fg[y0:y1]
        if cols:
            xs = np.where(sub.mean(axis=0) > 0.04)[0]; x0, x1 = xs.min(), xs.max() + 1
            cb = [(round(x0 + (x1 - x0) * k / cols), round(x0 + (x1 - x0) * (k + 1) / cols)) for k in range(cols)]
        else:
            cb = bands(sub.mean(axis=0), thr=0.02, min_len=16)
        for x0, x1 in cb:
            # tighten vertically to this cell
            ys = np.where(fg[y0:y1, x0:x1].mean(axis=1) > 0.002)[0]  # 0.002, not 0.01: keeps thin tips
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


def full_bleed(src, name, W, H, t=30, q=82):
    """Backgrounds and covers: trim t px off every edge first (ChatGPT can paint black rounded corners, and a faint
    pseudo-signature sometimes sits in the top-left corner), then fit."""
    im = Image.open(os.path.join(SRC, src)).convert('RGB')
    save(cover_fit(im.crop((t, t, im.width - t, im.height - t)), W, H), name, q)


def key_tight(cell):
    """The amethyst's pale violet facets pass key_alpha's loose magenta test, so its flood ate into the gem. Here the flood
    only runs through near-pure magenta, then the usual fringe unmix and largest-component pass."""
    a = np.asarray(cell.convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    loose = (r > 200) & (b > 200) & (g < 90) & (np.abs(r - b) < 45)
    lab, n = ndi.label(loose)
    border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    bg = np.isin(lab, border[border > 0])
    near = ndi.maximum_filter(bg.astype(np.uint8), size=3).astype(bool) & ~bg
    spill = np.clip(np.minimum(r, b) - g, 0, None)
    alpha = np.where(bg, 0.0, 1.0)
    alpha = np.where(near & (spill > 150), alpha * (1 - np.clip((spill - 150) / 105, 0, 1)), alpha)
    solid = alpha > 0.5
    lab, n = ndi.label(solid)
    if n:
        sizes = ndi.sum(solid, lab, range(1, n + 1))
        alpha = np.where(ndi.binary_dilation(lab == int(np.argmax(sizes)) + 1, iterations=1), alpha, 0)
    im = Image.fromarray(np.dstack([a, alpha * 255]).astype(np.uint8), 'RGBA')
    return im.crop(im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())


def piece(cell, keep='largest', purple=False, min_part=150, pockets=True):
    """purple=True: violet/purple pieces sit close to the magenta key, so key_tight() (near-pure magenta only, no zap)."""
    if purple: return key_tight(cell)
    return zap(key_alpha(cell, keep=keep, pockets=pockets, min_part=min_part))


def card(cell, W=360, H=504):
    return piece(cell, pockets=False).resize((W, H), Image.LANCZOS)


def unmix(im, thr=25):
    """Semi-transparent bits painted over the magenta (the dodge after-images, the horse's dust): treat each pinkish pixel as
    colour c over #FF00FF and solve for its alpha and true colour, so they become faint see-through ghosts, not purple blobs."""
    a = np.asarray(im).astype(np.float32); r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    spill = np.clip(np.minimum(r, b) - g, 0, None)
    m = (spill > thr) & (al > 0)
    k = np.clip(1 - spill / 255.0, 0.08, 1)  # opacity of the real paint
    for i, mc in ((0, 255.0), (1, 0.0), (2, 255.0)):
        a[..., i] = np.where(m, np.clip((a[..., i] - (1 - k) * mc) / k, 0, 255), a[..., i])
    a[..., 3] = np.where(m, al * k, al)
    return Image.fromarray(a.astype(np.uint8), 'RGBA')



def card_w(cell, W=400, H=684):
    """All nine cards come out the same size (they are ~478x818 in the sheets, ±3 px)."""
    return piece(cell, pockets=False).resize((W, H), Image.LANCZOS)


def sheet(name):
    p = os.path.join(SRC, name)
    return p if os.path.exists(p) else None


done = []
for src, names in [('nt1.png', ['role-ruavang', 'role-mychau', 'role-quan']),
                   ('nt2.png', ['role-trongthuy', 'role-ruagia', 'role-giandiep']),
                   ('nt3.png', ['card-xay', 'card-pha', 'card-back'])]:
    if sheet(src):
        for name, cell in zip(names, split_sheet(sheet(src), expect=3)):
            done.append(save(card_w(cell), name))

if sheet('nt4.png'):
    # nt4's tokens nearly touch, so its rows are split evenly into 4 columns. Its leader medallion (glyph-like scratches on the
    # stock), claw (read as a bird head) and the two medallion-framed fx were redone in nt8, so only four pieces are used.
    p = split_sheet(sheet('nt4.png'), expect=8, cols=4)
    for i, name in [(0, 'token-theo'), (1, 'token-khong'), (4, 'seal-built'), (5, 'seal-collapsed')]:
        done.append(save(on_square(piece(p[i], keep='largest'), 256, 0.03), name))

if sheet('nt8.png'):
    p = split_sheet(sheet('nt8.png'), expect=6)
    done.append(save(on_square(piece(p[0], keep='largest'), 256, 0.03), 'token-lactuong'))
    done.append(save(on_square(piece(p[1], keep='all', min_part=60), 256, 0.03), 'claw'))
    done.append(save(on_square(piece(p[2], keep='largest'), 256, 0.03), 'ring-empty'))
    done.append(save(on_square(unmix(piece(p[3], keep='all', min_part=30)), 384, 0.02), 'fx-spotlight'))
    done.append(save(on_square(unmix(piece(p[4], keep='all', min_part=30)), 384, 0.02), 'fx-glow'))
    done.append(save(on_square(piece(p[5], keep='all', min_part=60), 256, 0.03), 'drum'))

# nt5/nt6/nt7 came back with small gold emblems on the red pennants that could read as characters; nt5b/nt6b/nt7b are ChatGPT
# edits of the same images with plain red flags, so the 'b' version wins when it exists.
for src, name, W, H, t in [('nt5.png', 'bg', 1920, 1080, 30), ('nt6.png', 'bg-ph', 1080, 1920, 30), ('nt7.png', 'cover', 1280, 720, 30)]:
    if sheet(src.replace('.png', 'b.png')): src = src.replace('.png', 'b.png')
    if sheet(src):
        full_bleed(src, name, W, H, t, 84 if name == 'cover' else 82)
        done.append(name)

if 'preview' in sys.argv: preview(done, os.path.join(SRC, '_preview.png'))
