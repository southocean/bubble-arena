"""Cut the Tá Lả, Sâm, Tiến Lên and Unô sheets (3 x 2 cells on cream, 1536 x 1024) into transparent webp pieces.
python art/cut_cg.py   (run from the repo root)"""
import os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from cut_icons import cutout, fit

SHEETS = {
    'art/tala/tala1.png': ['mat', 'u', 'mom', 'chot', 'gui', 'cover'],
    'art/sam/sam1.png': ['bao-sam', 'chat-heo', 'cong', 'toi-trang', 'bao-1', 'cover'],
    'art/tienlen/tl1.png': ['cover', 'chat', 'cong', 'toi-trang', 've-nhat', 'thoi-heo'],
    'art/uno/un1.png': ['cover', 'uno', 'caught', 'plus4', 'skipped', 'reverse'],
}
SQUARE = {'mat', 'cover'}  # kept as a rectangle (texture / scene), not cut out

for src, names in SHEETS.items():
    sheet = Image.open(src).convert('RGB')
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
        else:
            fit(cutout(cell, name), 420).save(os.path.join(out, name + '.webp'), 'WEBP', quality=88)
        print('ok', out, name)
