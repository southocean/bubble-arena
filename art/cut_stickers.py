"""Cut the three emoji sheets into art/emoji/<name>.webp (square, transparent).

python art/cut_stickers.py
  emoji-standard.png  (4x3) -> the 12 free reactions (names = the keys the room server relays)
  emoji-symbols.png   (6x4) -> game symbols that replace system emoji in the UI
  emoji-exclusive.png (4x3) -> premium / unlockable reactions (not used yet), saved as x-<name>
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'emoji')
SHEETS = [
    ('emoji-standard.png', 4, 3, ['laugh', 'shock', 'sweat', 'rage', 'pray', 'clap', 'fire', 'skull', 'cry', 'love', 'cool', 'ghost']),
    ('emoji-symbols.png', 6, 4, ['firecracker', 'boom', 'fireworks', 'bucket', 'lixi', 'stop', 'shuffle', 'crystal', 'blind', 'eye', 'uturn', 'dice',
                                 'snatch', 'shh', 'roof', 'recycle', 'trash', 'charm', 'hourglass', 'chair', 'books', 'check', 'offline', 'handshake']),
    ('emoji-exclusive.png', 4, 3, ['x-dance', 'x-trasua', 'x-banhmi', 'x-durian', 'x-pho', 'x-dragon', 'x-lion', 'x-cat', 'x-smirk', 'x-ghostcash', 'x-lantern', 'x-confetti']),
]
from cut_icons import cutout, fit

os.makedirs(OUT, exist_ok=True)
for sheet, cols, rows, names in SHEETS:
    im = Image.open(os.path.join(HERE, sheet))
    cw, ch = im.width / cols, im.height / rows
    for i, name in enumerate(names):
        c, r = i % cols, i // cols
        cell = im.crop((round(c * cw), round(r * ch), round((c + 1) * cw), round((r + 1) * ch)))
        fit(cutout(cell, 'sticker'), 160, 0.03).save(os.path.join(OUT, name + '.webp'), quality=86)
    print('ok', sheet)
