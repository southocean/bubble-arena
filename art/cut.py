"""Cut the ChatGPT sheets (3x2 grids, 1536x1024) into card pictures.

python art/cut.py  ->  art/cards/<card>.webp (cropped tight to the art, transparent background) + back.webp + ghost.webp
The cream background is removed by flood-filling from each cell's edges, so cream inside the art stays.
"""
from PIL import Image, ImageDraw, ImageFilter
import os
from charm_cut import cut_charm

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'cards')
SHEETS = {
    'sheet1.png': ['bomb', 'mega', 'defuse', 'nope', 'charm', 'catomic'],
    'sheet2.png': ['attack', 'targeted', 'skip', 'superskip', 'reverse', 'bottom'],
    'sheet3.png': ['favor', 'shuffle', 'future', 'future5', 'alter', 'alter5'],
    'sheet4.png': ['swap', 'garbage', 'mark', 'blind', 'nuocmam', 'banhmi'],
    'sheet5.png': ['pho', 'trasua', 'chagio', 'saurieng', 'ghost', 'back'],
}
MAX = 440  # longest side; cropped tight so the art fills the card (no empty 5:4 margins)


def cutout(cell):
    """Make the background transparent: flood-fill from the border with a tolerance."""
    rgb = cell.convert('RGB')
    mask_src = rgb.copy()
    w, h = rgb.size
    seeds = [(x, 0) for x in range(0, w, 8)] + [(x, h - 1) for x in range(0, w, 8)] + \
            [(0, y) for y in range(0, h, 8)] + [(w - 1, y) for y in range(0, h, 8)]
    for s in seeds:
        if mask_src.getpixel(s) != (255, 0, 255):
            ImageDraw.floodfill(mask_src, s, (255, 0, 255), thresh=28)
    alpha = Image.new('L', (w, h), 255)
    a = alpha.load(); m = mask_src.load()
    for y in range(h):
        for x in range(w):
            if m[x, y] == (255, 0, 255):
                a[x, y] = 0
    alpha = alpha.filter(ImageFilter.GaussianBlur(0.8))  # soften the cut edge
    out = rgb.convert('RGBA'); out.putalpha(alpha)
    return out


def fit(img, w, h, pad=0.04):
    box = img.getbbox() or (0, 0, img.width, img.height)
    img = img.crop(box)
    s = min(w * (1 - 2 * pad) / img.width, h * (1 - 2 * pad) / img.height)
    img = img.resize((max(1, round(img.width * s)), max(1, round(img.height * s))), Image.LANCZOS)
    c = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    c.paste(img, ((w - img.width) // 2, (h - img.height) // 2), img)
    return c


def tight(img, pad=0.02):
    box = img.getbbox() or (0, 0, img.width, img.height)
    img = img.crop(box)
    s = MAX * (1 - 2 * pad) / max(img.width, img.height)
    img = img.resize((max(1, round(img.width * s)), max(1, round(img.height * s))), Image.LANCZOS)
    p = round(MAX * pad)
    c = Image.new('RGBA', (img.width + 2 * p, img.height + 2 * p), (0, 0, 0, 0))
    c.paste(img, (p, p), img)
    return c


os.makedirs(OUT, exist_ok=True)
for sheet, names in SHEETS.items():
    p = os.path.join(HERE, sheet)
    if not os.path.exists(p):
        print('missing', sheet); continue
    im = Image.open(p)
    cw, ch = im.width // 3, im.height // 2
    for i, name in enumerate(names):
        cell = im.crop(((i % 3) * cw, (i // 3) * ch, (i % 3 + 1) * cw, (i // 3 + 1) * ch))
        if name == 'back':  # round medallion: keep it square
            fit(cutout(cell), 400, 400, 0.02).save(os.path.join(OUT, 'back.webp'), quality=82)
        elif name == 'charm':  # glow + floor shadow cut away (see charm_cut.py)
            tight(cut_charm(cell)).save(os.path.join(OUT, name + '.webp'), quality=82)
        else:
            tight(cutout(cell)).save(os.path.join(OUT, name + '.webp'), quality=82)
        print('ok', name)
