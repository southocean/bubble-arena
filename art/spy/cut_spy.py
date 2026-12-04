"""Ai Là Gián Điệp art: cut the ChatGPT sheets in src/.
  spy1: six portrait cards on near-black -> back civ spy blank caught escape .webp (rounded corners as alpha)
  spy2: the Saigon café at night          -> bg.webp
  cover.webp: the spy card on the café, for the game library
Run from the repo root: python art/spy/cut_spy.py"""
import os
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(HERE, 'src')
def save(im, name, maxw, q=86):
    if im.width > maxw: im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
    im.save(os.path.join(HERE, name + '.webp'), 'WEBP', quality=q, method=6); print(name, im.size); return im
def grid(im, c, r):
    W, H = im.size
    return [im.crop((round(W * i / c), round(H * j / r), round(W * (i + 1) / c), round(H * (j + 1) / r))) for j in range(r) for i in range(c)]
def card(cell, w, h, rad):
    g = cell.convert('L').point(lambda v: 255 if v > 60 else 0).filter(ImageFilter.MedianFilter(7))
    b = g.getbbox(); t = cell.crop((b[0] + 2, b[1] + 2, b[2] - 2, b[3] - 2)).resize((w, h), Image.LANCZOS).convert('RGBA')
    m = Image.new('L', (w * 4, h * 4), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w * 4 - 1, h * 4 - 1), radius=rad * 4, fill=255)
    t.putalpha(m.resize((w, h), Image.LANCZOS)); return t
if __name__ == '__main__':
    cards = {}
    for name, cell in zip(['back', 'civ', 'spy', 'blank', 'caught', 'escape'], grid(Image.open(os.path.join(SRC, 'spy1.png')).convert('RGB'), 3, 2)):
        cards[name] = save(card(cell, 400, 600, 26), name, 400)
    bg = save(Image.open(os.path.join(SRC, 'spy2.png')).convert('RGB'), 'bg', 1600, 82)
    # cover: the café, darkened at the left, with the spy card tilted on it
    cv = bg.resize((960, 540), Image.LANCZOS).convert('RGBA')
    sh = Image.new('RGBA', cv.size, (0, 0, 0, 0)); d = ImageDraw.Draw(sh)
    for i, (n, x, r) in enumerate([('civ', 250, -9), ('spy', 470, 4), ('blank', 690, 11)]):
        c = cards[n].resize((230, 345), Image.LANCZOS).rotate(-r, expand=True, resample=Image.BICUBIC)
        s2 = Image.new('RGBA', c.size, (0, 0, 0, 140)); s2.putalpha(c.getchannel('A').point(lambda a: a * 0.55)); s2 = s2.filter(ImageFilter.GaussianBlur(10))
        cv.alpha_composite(s2, (x - c.width // 2 + 8, 290 - c.height // 2 + 14)); cv.alpha_composite(c, (x - c.width // 2, 290 - c.height // 2))
    save(cv.convert('RGB'), 'cover', 960, 84)
