"""Cut the Ma Sói sheets (art/masoi/src/*.png) into the game's pieces.
NOTE (round 5): the role portraits, icons, narrator, win pictures, grave, ballot and point are now cut with TRUE
transparency by cut_alpha.py from the white-background *w.png sheets; run it after this script.

- Comic sheets (ms3, ms4, ms5): panels sit on white gutters, so each panel is found as a box of non-white pixels and cut square.
- Portrait / icon sheets (ms1, ms2, ms6): they came on a dark glowing backdrop (not transparent), so each cell becomes a
  square tile with soft rounded edges (alpha fades out over the last few percent): on the game's dark screens it reads as a
  framed portrait.
- Backgrounds: resized to 1600 px wide.
Run: python art/masoi/cut_masoi.py
"""
import os
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src')
os.makedirs(os.path.join(HERE, 'strip'), exist_ok=True)


def save(im, name, size):
    im = im.resize((size, size), Image.LANCZOS) if im.width != size else im
    im.save(os.path.join(HERE, name + '.webp'), 'WEBP', quality=84, method=6)


def panels(sheet):
    """Boxes of the 6 panels on a white-gutter sheet, row by row."""
    im = Image.open(os.path.join(SRC, sheet)).convert('RGB'); w, h = im.size
    g = im.convert('L').point(lambda v: 0 if v > 238 else 255)
    def runs(prof, n):
        out, on, s = [], False, 0
        for i, v in enumerate(prof):
            if v and not on: on, s = True, i
            if not v and on: on = False; out.append((s, i))
        if on: out.append((s, n))
        return [r for r in out if r[1] - r[0] > n * 0.15]
    px = g.load()
    cols = runs([sum(1 for y in range(0, h, 4) if px[x, y]) > h / 40 for x in range(w)], w)
    rows = runs([sum(1 for x in range(0, w, 4) if px[x, y]) > w / 40 for y in range(h)], h)
    boxes = []
    for (y0, y1) in rows:
        for (x0, x1) in cols:
            c = 3  # trim the thin light edge some panels have
            boxes.append(im.crop((x0 + c, y0 + c, x1 - c, y1 - c)))
    assert len(boxes) == 6, (sheet, len(boxes), cols, rows)
    return boxes


def tile(cell, size):
    """A square cell with soft rounded edges (alpha), for portraits and icons on a dark backdrop."""
    cell = cell.resize((size, size), Image.LANCZOS).convert('RGBA')
    m = Image.new('L', (size, size), 0); d = ImageDraw.Draw(m)
    pad = int(size * 0.035); d.rounded_rectangle((pad, pad, size - pad, size - pad), radius=int(size * 0.16), fill=255)
    m = m.filter(ImageFilter.GaussianBlur(size * 0.025))
    cell.putalpha(m)
    return cell


def grid(sheet):
    im = Image.open(os.path.join(SRC, sheet)).convert('RGB'); w, h = im.size
    cw, ch = w // 3, h // 2
    return [im.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch)) for r in range(2) for c in range(3)]


def square(im):
    s = min(im.size); x = (im.width - s) // 2; y = (im.height - s) // 2
    return im.crop((x, y, x + s, y + s))


for name, cell in zip(['role-wolf', 'role-villager', 'role-seer', 'role-guard', 'role-witch', 'role-hunter'], grid('ms1.png')):
    save(tile(square(cell), 420), name, 420)
for name, cell in zip(['cover', 'narrator', 'win-village', 'win-wolves', 'voted-out', 'back'], grid('ms2.png')):
    save(tile(square(cell), 480), name, 480)
for name, cell in zip(['icon-shield', 'icon-heal', 'icon-poison', 'icon-seer', 'icon-crossbow', 'icon-vote'], grid('ms6.png')):
    save(tile(square(cell), 160), name, 160)
for i, p in enumerate(panels('ms3.png')):
    save(square(p), 'strip/open-' + str(i + 1), 480)
for i, p in enumerate(panels('ms4.png')):
    save(square(p), 'strip/end-wolf-' + str(i + 1), 480)
for name, p in zip(['end-guard', 'end-witch', 'end-nobody', 'end-poison', 'end-hunter', 'grave'], panels('ms5.png')):
    save(square(p), 'strip/' + name if name != 'grave' else 'grave', 480)
for name in ['bg-night', 'bg-day']:
    im = Image.open(os.path.join(SRC, name + '.png')).convert('RGB')
    im.resize((1600, round(im.height * 1600 / im.width)), Image.LANCZOS).save(os.path.join(HERE, name + '.webp'), 'WEBP', quality=80, method=6)
print('cut', len(os.listdir(HERE)), 'files in art/masoi')

# the next roles (not in the game yet: docs/MASOI.md roadmap) and their morning panels
for name, cell in zip(['role-cupid', 'role-mayor', 'role-elder', 'role-cursed', 'role-idiot', 'role-girl'], grid('ms7.png')):
    save(tile(square(cell), 420), name, 420)
for name, cell in zip(['role-cub', 'role-wild', 'role-white', 'role-piper', 'role-fox', 'role-scapegoat'], grid('ms8.png')):
    save(tile(square(cell), 420), name, 420)
for name, p in zip(['end-lovers', 'end-mayor', 'end-elder', 'end-idiot', 'end-two', 'end-scapegoat'], panels('ms9.png')):
    save(square(p), 'strip/' + name, 480)
print('extra roles cut')

# round 2: the sky (sun, moon, setting sun), vote pieces (ballot, ballot stack, pointing hand), six quiet mornings, the dusk background
def roundtile(cell, size):
    """A soft round mask: the dark backdrop fades out; on the big screen these are drawn with mix-blend-mode: screen."""
    cell = cell.resize((size, size), Image.LANCZOS).convert('RGBA')
    m = Image.new('L', (size, size), 0); d = ImageDraw.Draw(m); pad = int(size * 0.06)
    d.ellipse((pad, pad, size - pad, size - pad), fill=255); m = m.filter(ImageFilter.GaussianBlur(size * 0.06))
    cell.putalpha(m); return cell
for name, cell in zip(['sky-sun', 'sky-moon', 'sky-sunset', 'ballot', 'ballots', 'point'], grid('ms10.png')):
    save(roundtile(square(cell), 320), name, 320)
for i, p in enumerate(panels('ms11.png')):
    save(square(p), 'strip/quiet-' + str(i + 1), 480)
im = Image.open(os.path.join(SRC, 'bg-dusk.png')).convert('RGB')
im.resize((1600, round(im.height * 1600 / im.width)), Image.LANCZOS).save(os.path.join(HERE, 'bg-dusk.webp'), 'WEBP', quality=80, method=6)
print('round 2 cut')
