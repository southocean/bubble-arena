"""Nhà Ma art: cut the ChatGPT sheets in src/ into the game's pieces. (Stats, card text, the haunt rules and the dice dots are drawn in code.)
  nm1.png  4x2 (magenta) -> room-hall, room-kitchen, room-altar, room-library, room-bedroom, room-attic, room-garden, room-well
                            (square top-down room tiles, a door gap at each edge midpoint, 384 square)
  nm2.png  4x3 (magenta) -> room-bathroom, room-stairs (384), card-omen, card-item, card-event (card backs, 360x504),
                            omen-mirror, omen-doll, omen-bell, item-flashlight, item-talisman, item-key (256 square), mask (traitor, 320)
  nm3.png  3x2 (magenta) -> hero-student, hero-grandma, hero-monk, hero-kid, hero-photographer, hero-doctor (busts, 320 square)
  nm4.png  3x2 (magenta) -> ghost-lurk, ghost-attack (448 square), fx-haunt (384), (stat track: 6 slots, not used),
                            dice-set (3 blank dice, 384), die-blank (flat blank face, 192)
  nm8.png  2 pieces (magenta) -> stat-track (empty track with 8 slots, 512 tall); (the round dial beside it has 7 slots, not cut)
  nm5.png  foggy villa, landscape -> bg.webp (1920x1080);  nm6.png portrait -> bg-ph.webp (1080x1920);  nm7.png -> cover.webp
  (nm1-old.png is the first room sheet, rejected: 3/4 view with back walls, not square.)
Run: python art/nhama/cut_nhama.py   (add 'preview' to write src/_preview.png, pieces on green)
The event card back is indigo-violet, close to the magenta key, so it is keyed by key_tight() (near-pure magenta only).
Pale pieces (ghost, spirit wisps) can pick up a lavender cast from the magenta; they get unpink().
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


done = []
def tile(cell, size=384):
    """Room tiles: keep the whole square, stretch the slightly-off aspect back to 1:1."""
    return piece(cell, pockets=False).resize((size, size), Image.LANCZOS)


ROOMS1 = ['hall', 'kitchen', 'altar', 'library', 'bedroom', 'attic', 'garden', 'well']
if os.path.exists(os.path.join(SRC, 'nm1.png')):
    for name, cell in zip(ROOMS1, split_sheet(os.path.join(SRC, 'nm1.png'), expect=8)):
        done.append(save(tile(cell), 'room-' + name))

if os.path.exists(os.path.join(SRC, 'nm2.png')):
    p = split_sheet(os.path.join(SRC, 'nm2.png'), expect=12)
    done.append(save(tile(p[0]), 'room-bathroom'))
    done.append(save(tile(p[1]), 'room-stairs'))
    done.append(save(card(p[2]), 'card-omen'))
    done.append(save(card(p[3]), 'card-item'))
    done.append(save(key_tight(p[4]).resize((360, 504), Image.LANCZOS), 'card-event'))  # indigo-violet: key_tight
    for name, cell in zip(['omen-mirror', 'omen-doll', 'omen-bell', 'item-flashlight', 'item-talisman', 'item-key'], p[5:11]):
        done.append(save(on_square(piece(cell, keep='all'), 256, 0.03), name))
    done.append(save(on_square(piece(p[11], keep='all'), 320, 0.03), 'mask'))

if os.path.exists(os.path.join(SRC, 'nm3.png')):
    for name, cell in zip(['student', 'grandma', 'monk', 'kid', 'photographer', 'doctor'], split_sheet(os.path.join(SRC, 'nm3.png'), expect=6)):
        done.append(save(on_square(piece(cell, keep='all'), 320, 0.03), 'hero-' + name))

if os.path.exists(os.path.join(SRC, 'nm4.png')):
    p = split_sheet(os.path.join(SRC, 'nm4.png'), expect=6)
    for name, cell in zip(['lurk', 'attack'], p[:2]):
        done.append(save(on_square(unpink(piece(cell, keep='all')), 448, 0.03), 'ghost-' + name))
    done.append(save(on_square(unpink(piece(p[2], keep='all', min_part=40)), 384, 0.02), 'fx-haunt'))
    # p[3] is nm4's stat track: it came back with 6 slots, not 8, so stat-track is cut from the nm8 redo below
    done.append(save(on_square(piece(p[4], keep='all'), 384, 0.03), 'dice-set'))
    done.append(save(on_square(piece(p[5], pockets=False), 192, 0.02), 'die-blank'))

if os.path.exists(os.path.join(SRC, 'nm8.png')):
    p = split_sheet(os.path.join(SRC, 'nm8.png'), expect=2)
    s = piece(p[0])  # p[1] is a round dial that came back with 7 slots instead of 8: not cut
    done.append(save(s.resize((round(s.width * 512 / s.height), 512), Image.LANCZOS), 'stat-track'))

for src, name, W, H, t in [('nm5.png', 'bg', 1920, 1080, 30), ('nm6.png', 'bg-ph', 1080, 1920, 30), ('nm7.png', 'cover', 1280, 720, 30)]:
    if os.path.exists(os.path.join(SRC, src)):
        full_bleed(src, name, W, H, t, 84 if name == 'cover' else 82)

if 'preview' in sys.argv: preview(done, os.path.join(SRC, '_preview.png'))
