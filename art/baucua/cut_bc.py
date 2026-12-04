"""Bầu Cua art: cut the ChatGPT sheets in src/ into the game's pieces.
  bc1: six lacquer animal tiles on near-black   -> nai bau ga ca cua tom .webp (square, rounded corners kept as alpha)
  bc2: the Tết courtyard                         -> bg.webp (1600 wide) + bg-ph.webp (portrait crop for phones)
  bc3: props on flat magenta                     -> bowl plate lixi coins coin firecracker .webp
  bc4: luck spirits on flat magenta              -> ongdia thantai child cat carp lion .webp
Run from the repo root: python art/baucua/cut_bc.py"""
import os, sys
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
from keycut import keycut

SRC = os.path.join(HERE, 'src')
def save(im, name, maxw):
    if im.width > maxw: im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
    im.save(os.path.join(HERE, name + '.webp'), 'WEBP', quality=86, method=6); print(name, im.size)

def grid(im, c, r):
    W, H = im.size
    return [im.crop((round(W * i / c), round(H * j / r), round(W * (i + 1) / c), round(H * (j + 1) / r))) for j in range(r) for i in range(c)]

def bbox_alpha(im):
    b = im.getchannel('A').getbbox(); return im.crop(b) if b else im

# 1. animal tiles: bbox of everything brighter than the backdrop, then a rounded mask
for name, cell in zip(['nai', 'bau', 'ga', 'ca', 'cua', 'tom'], grid(Image.open(os.path.join(SRC, 'bc1.png')).convert('RGB'), 3, 2)):
    g = cell.convert('L').point(lambda v: 255 if v > 40 else 0).filter(ImageFilter.MedianFilter(5))
    t = cell.crop(g.getbbox()); w, h = t.size; s = min(w, h)
    t = t.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s)).resize((420, 420), Image.LANCZOS)
    m = Image.new('L', (420 * 4, 420 * 4), 0); ImageDraw.Draw(m).rounded_rectangle((6, 6, 420 * 4 - 7, 420 * 4 - 7), radius=150, fill=255)
    t = t.convert('RGBA'); t.putalpha(m.resize((420, 420), Image.LANCZOS)); save(t, name, 420)

# 2. background
bg = Image.open(os.path.join(SRC, 'bc2.png')).convert('RGB')
save(bg, 'bg', 1600)
W, H = bg.size; pw = round(H * 9 / 16)  # a portrait slice around the table for phones
save(bg.crop(((W - pw) // 2, 0, (W - pw) // 2 + pw, H)), 'bg-ph', 600)

# 3 + 4. magenta cut-outs (pockets: the coins' square holes and gaps between limbs)
for sheet, names, maxw in [('bc3.png', ['bowl', 'plate', 'lixi', 'coins', 'coin', 'firecracker'], 520), ('bc4.png', ['ongdia', 'thantai', 'child', 'cat', 'carp', 'lion'], 460)]:
    for name, cell in zip(names, grid(Image.open(os.path.join(SRC, sheet)).convert('RGB'), 3, 2)):
        save(bbox_alpha(keycut(cell, t=60, D=110, band=5, pockets=150)), name, maxw)

def make_cover():
    """cover.webp: the six animals fanned on the red lacquer, the bowl, the plate and coins — for the game library."""
    H = os.path.dirname(os.path.abspath(__file__)); L = lambda n: Image.open(os.path.join(H, n + '.webp')).convert('RGBA')
    from PIL import ImageFilter as F
    cv = L('bg').resize((960, 540), Image.LANCZOS)
    def put(im, cx, cy, w, rot=0, sh=True):
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        if rot: im = im.rotate(-rot, expand=True, resample=Image.BICUBIC)
        if sh:
            s = Image.new('RGBA', im.size, (0, 0, 0, 150)); s.putalpha(im.getchannel('A').point(lambda a: a * 0.55)); s = s.filter(F.GaussianBlur(9))
            cv.alpha_composite(s, (cx - im.width // 2 + 7, cy - im.height // 2 + 12))
        cv.alpha_composite(im, (cx - im.width // 2, cy - im.height // 2))
    for n, x, y, r in [('nai', 150, 175, -10), ('bau', 300, 150, -4), ('ga', 450, 140, 2), ('ca', 600, 150, 6), ('cua', 750, 170, 11), ('tom', 860, 215, 15)][:5] + [('tom', 820, 330, 12)]:
        put(L(n), x, y, 170, r)
    put(L('plate'), 330, 395, 300)
    put(L('bowl'), 560, 380, 280, -6)
    put(L('coins'), 140, 420, 190, 0)
    cv.convert('RGB').save(os.path.join(H, 'cover.webp'), 'WEBP', quality=84, method=6); print('cover', cv.size)

if __name__ == '__main__' and 'cover' in sys.argv: make_cover()
