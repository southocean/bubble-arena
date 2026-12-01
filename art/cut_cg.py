"""Cut the Tá Lả, Sâm, Tiến Lên and Unô sheets (3 x 2 cells on cream, 1536 x 1024) into transparent webp pieces.
python art/cut_cg.py   (run from the repo root)"""
import os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from cut_icons import cutout, fit
from keycut import keycut  # exact key of the flat cream: keeps faces, dust puffs and glows

SHEETS = {
    'art/tala/tala1.png': ['mat', 'u', 'mom', 'chot', 'gui', 'cover'],
    'art/sam/sam1.png': ['bao-sam', 'chat-heo', 'cong', 'toi-trang', 'bao-1', 'cover'],
    'art/tienlen/tl1.png': ['cover', 'chat', 'cong', 'toi-trang', 've-nhat', 'thoi-heo'],
    'art/uno/un1.png': ['cover', 'uno', 'caught', 'plus4', 'skipped', 'reverse'],
}
SQUARE = {'mat', 'cover'}
# stickers with cream trapped inside the outline (cell pixels): only compact pockets (filling at least min_fill of their box)
# lying between min_y and max_y, between min_area and max_area go (the green card's white bottom border has two
# thin cream strips under 100 px: they stay) — on +4 that is exactly the gaps between the sticks under the
# cards; the cards' thin white borders (rings, fill < .3), the ovals (big) and the eyes/teeth (lower down) stay
POCKETS = {'plus4': {'min_area': 300, 'max_area': 2500, 'min_y': 140, 'max_y': 260, 'min_fill': 0.4}}


def ready_alpha(cell):
    """Sheets made the new way need no guessing: a real transparent PNG is used as is, a solid magenta (#FF00FF) background
    is keyed out exactly (soft edges kept). Returns None for the old cream sheets, which go through cutout()."""
    if cell.mode == 'RGBA' and cell.getchannel('A').getextrema()[0] < 250:
        return cell
    rgb = cell.convert('RGB'); w, h = rgb.size; px = rgb.load()
    corners = [px[2, 2], px[w - 3, 2], px[2, h - 3], px[w - 3, h - 3]]
    if all(r > 200 and g < 70 and b > 200 for r, g, b in corners):
        out = rgb.convert('RGBA'); op = out.load()
        for y in range(h):
            for x in range(w):
                r, g, b = px[x, y]
                m = min(r, b) - g  # how magenta: 255 on the key, ~0 on art
                if m > 120:
                    a = max(0, min(255, int((235 - m) * 255 / 115)))  # soft edge between key and art
                    op[x, y] = (r if a else 0, g, b if a else 0, a)
        return out
    return None


def clear_enclosed(img, min_area=60, max_area=10 ** 9, min_y=0, max_y=10 ** 9, min_fill=0):
    """Cream pockets the edge flood never reaches (e.g. between the +4 cards and the cushion): any connected patch of the
    sheet's cream (#FFF8E7, tight match, so white card ovals stay) bigger than min_area goes transparent."""
    from collections import deque
    img = img.convert('RGBA'); w, h = img.size; px = img.load()
    cream = lambda r, g, b: abs(r - 255) <= 10 and abs(g - 248) <= 12 and abs(b - 231) <= 14 and b < 246
    seen = bytearray(w * h)
    for y0 in range(h):
        for x0 in range(w):
            i0 = y0 * w + x0
            if seen[i0]: continue
            r, g, b, a = px[x0, y0]
            if a == 0 or not cream(r, g, b): seen[i0] = 1; continue
            comp, q = [], deque([(x0, y0)]); seen[i0] = 1
            while q:
                x, y = q.popleft(); comp.append((x, y))
                for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if 0 <= nx < w and 0 <= ny < h and not seen[ny * w + nx]:
                        rr, gg, bb, aa = px[nx, ny]
                        if aa and cream(rr, gg, bb): seen[ny * w + nx] = 1; q.append((nx, ny))
            xs = [p[0] for p in comp]; ys = [p[1] for p in comp]
            fill = len(comp) / ((max(xs) - min(xs) + 1) * (max(ys) - min(ys) + 1))
            if min_area <= len(comp) <= max_area and min(ys) >= min_y and max(ys) <= max_y and fill >= min_fill:
                for x, y in comp: px[x, y] = (0, 0, 0, 0)
    return img  # kept as a rectangle (texture / scene), not cut out

for src, names in SHEETS.items():
    sheet = Image.open(src)
    sheet = sheet.convert('RGBA') if sheet.mode in ('RGBA', 'LA', 'P') else sheet.convert('RGB')
    cw, ch = sheet.width // 3, sheet.height // 2
    out = os.path.dirname(src)
    for i, name in enumerate(names):
        cell = sheet.crop(((i % 3) * cw, (i // 3) * ch, (i % 3 + 1) * cw, (i // 3 + 1) * ch))
        if name == 'mat':  # the plain woven middle, between the patterned bands: a tile for the table
            w, h = cell.size
            band = cell.crop((int(w * .12), int(h * .36), int(w * .88), int(h * .62)))
            band.save(os.path.join(out, 'mat.webp'), 'WEBP', quality=86)
            full = cell.crop((int(w * .1), int(h * .07), int(w * .9), int(h * .91)))
            full.save(os.path.join(out, 'mat-full.webp'), 'WEBP', quality=86)
        elif name in SQUARE:
            bbox = cutout(cell).getbbox()
            cell.crop(bbox).resize((480, round(480 * (bbox[3] - bbox[1]) / (bbox[2] - bbox[0]))), Image.LANCZOS).save(os.path.join(out, name + '.webp'), 'WEBP', quality=86)
        elif ready_alpha(cell) is not None:  # a transparent or magenta sheet: just trim and fit
            fit(ready_alpha(cell), 420).save(os.path.join(out, name + '.webp'), 'WEBP', quality=88)
        else:
            cut = keycut(cell, D=70, band=60)
            fit(clear_enclosed(cut, **POCKETS[name]) if name in POCKETS else cut, 420).save(os.path.join(out, name + '.webp'), 'WEBP', quality=88)
        print('ok', out, name)
