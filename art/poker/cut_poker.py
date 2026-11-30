"""Cut the four ChatGPT sheets (art/poker/src/poker1..4.png, 3 x 2 grids on cream) into separate webp images.
The cream background is removed by flood-filling from each cell's edge (so cream *inside* a picture stays), then the
picture is cropped to its own outline. Pure PIL (numpy/scipy are blocked on this machine).
Run: python art/poker/cut_poker.py"""
import os
from PIL import Image, ImageDraw, ImageFilter, ImageChops

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src')
MARK = (255, 0, 255)

# sheet -> six (name, mode, size). mode: 'cut' = transparent background, 'rect' = keep the whole square tile
SHEETS = {
    1: [('court-K-r', 'cut', 360), ('court-Q-r', 'cut', 360), ('court-J-r', 'cut', 360),
        ('court-K-b', 'cut', 360), ('court-Q-b', 'cut', 360), ('court-J-b', 'cut', 360)],
    2: [('back', 'cut', 300), ('ace-s', 'cut', 300), ('ace-h', 'cut', 300),
        ('ace-d', 'cut', 300), ('ace-c', 'cut', 300), ('coin', 'cut', 160)],
    3: [('chip-t10', 'cut', 120), ('chip-t20', 'cut', 120), ('chip-t50', 'cut', 120),
        ('chip-t100', 'cut', 120), ('chip-t500', 'cut', 120), ('stack', 'cut', 260)],
    4: [('table', 'cut', 1400), ('felt', 'rect', 512), ('cover', 'rect', 600),
        ('win', 'cut', 360), ('bust', 'cut', 360), ('allin', 'cut', 360)],
}


def cut_cell(cell):
    w, h = cell.size
    bg = cell.copy()
    # flood the cream from points all round the edge of the cell
    for x in range(0, w, 16):
        for y in (0, h - 1):
            if bg.getpixel((x, y)) != MARK:
                ImageDraw.floodfill(bg, (x, y), MARK, thresh=38)
    for y in range(0, h, 16):
        for x in (0, w - 1):
            if bg.getpixel((x, y)) != MARK:
                ImageDraw.floodfill(bg, (x, y), MARK, thresh=38)
    # alpha: 0 where the flood reached (exact marker colour), 255 elsewhere
    px = bg.load()
    a = Image.new('L', (w, h), 255)
    ap = a.load()
    for y in range(h):
        for x in range(w):
            if px[x, y] == MARK:
                ap[x, y] = 0
    a = a.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.7))  # eat the cream fringe, soften
    out = cell.convert('RGBA')
    out.putalpha(a)
    box = a.point(lambda v: 255 if v > 40 else 0).getbbox()
    return out.crop(box) if box else out


def main():
    for n, items in SHEETS.items():
        sheet = Image.open(os.path.join(SRC, 'poker%d.png' % n)).convert('RGB')
        W, H = sheet.size
        cw, ch = W // 3, H // 2
        for k, (name, mode, size) in enumerate(items):
            c, r = k % 3, k // 3
            pad = 6
            cell = sheet.crop((c * cw + pad, r * ch + pad, (c + 1) * cw - pad, (r + 1) * ch - pad))
            if mode == 'rect':
                # the tile itself: trim the cream gutter, keep the square
                inv = ImageChops.difference(cell, Image.new('RGB', cell.size, cell.getpixel((2, 2)))).convert('L').point(lambda v: 255 if v > 40 else 0)
                box = inv.getbbox()
                img = cell.crop(box) if box else cell
                img = img.resize((size, round(img.height * size / img.width)), Image.LANCZOS)
                img.save(os.path.join(HERE, name + '.webp'), quality=84)
            else:
                img = cut_cell(cell)
                s = size / max(img.size)
                img = img.resize((max(1, round(img.width * s)), max(1, round(img.height * s))), Image.LANCZOS)
                img.save(os.path.join(HERE, name + '.webp'), quality=86, method=6)
            print(name, img.size)


def seamless_felt():
    """The felt tile has a faint outline: crop 6% in, then mirror it into a 2 x 2 block so it tiles without seams."""
    path = os.path.join(HERE, 'felt.webp')
    t = Image.open(path).convert('RGB')
    w, h = t.size
    m = int(w * 0.06)
    t = t.crop((m, m, w - m, h - m)).resize((400, 400), Image.LANCZOS)
    tile = Image.new('RGB', (800, 800))
    tile.paste(t, (0, 0)); tile.paste(t.transpose(Image.FLIP_LEFT_RIGHT), (400, 0))
    tile.paste(t.transpose(Image.FLIP_TOP_BOTTOM), (0, 400)); tile.paste(t.transpose(Image.ROTATE_180), (400, 400))
    tile.save(path, quality=82)


if __name__ == '__main__':
    main()
    seamless_felt()
