"""Mật Mã art: cut the ChatGPT sheets in src/.
  mm1: six landscape agent cards on near-black -> red1 red2 blue1 blue2 civ kill .webp (rounded corners as alpha)
  mm2: the HQ map table                          -> bg.webp
  cover.webp: three agents on the map, for the game library
Run from the repo root: python art/matma/cut_mm.py"""
import os, sys
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(HERE, 'src')
sys.path.insert(0, os.path.join(HERE, '..', 'spy'))
from cut_spy import save as _save, grid, card
def save(im, name, maxw, q=86):
    if im.width > maxw: im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
    im.save(os.path.join(HERE, name + '.webp'), 'WEBP', quality=q, method=6); print(name, im.size); return im
if __name__ == '__main__':
    cards = {}
    for name, cell in zip(['red1', 'red2', 'blue1', 'blue2', 'civ', 'kill'], grid(Image.open(os.path.join(SRC, 'mm1.png')).convert('RGB'), 3, 2)):
        cards[name] = save(card(cell, 480, 336, 26), name, 480)
    bg = save(Image.open(os.path.join(SRC, 'mm2.png')).convert('RGB'), 'bg', 1600, 82)
    cv = bg.resize((960, 540), Image.LANCZOS).convert('RGBA')
    for n, x, y, r in [('red1', 300, 230, -8), ('blue1', 660, 230, 7), ('kill', 480, 330, -2)]:
        c = cards[n].resize((300, 210), Image.LANCZOS).rotate(-r, expand=True, resample=Image.BICUBIC)
        s2 = Image.new('RGBA', c.size, (0, 0, 0, 150)); s2.putalpha(c.getchannel('A').point(lambda a: a * 0.6)); s2 = s2.filter(ImageFilter.GaussianBlur(10))
        cv.alpha_composite(s2, (x - c.width // 2 + 8, y - c.height // 2 + 14)); cv.alpha_composite(c, (x - c.width // 2, y - c.height // 2))
    save(cv.convert('RGB'), 'cover', 960, 84)
