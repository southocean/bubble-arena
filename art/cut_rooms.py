"""Cut art/icons-rooms.png (3x2 grid, 1536x1024, solid magenta) into art/icons/<name>.webp for the spectator feature.

python art/cut_rooms.py
Magenta is keyed by cut_cg.ready_alpha; soft edge pixels are un-mixed from the magenta so no pink fringe is left.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from cut_icons import fit, SIZE

HERE = os.path.dirname(os.path.abspath(__file__))
NAMES = ['watch', 'sit', 'remove', 'seats', 'tick', 'more']
KEY = (255, 0, 255)


# copied from cut_cg.py (that script runs on import)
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

def despill(img):
    px = img.load(); w, h = img.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a and b - g > 60 and r > 120:  # magenta mixed with the art's shade (the pocket under the stool): the palette has no blue, so it's key
                px[x, y] = (0, 0, 0, 0); continue
            if 0 < a < 255:
                f = a / 255
                un = [max(0, min(255, round((c - (1 - f) * k) / f))) for c, k in zip((r, g, b), KEY)]
                px[x, y] = (*un, a)
    return img

if __name__ == '__main__':
    sheet = Image.open(os.path.join(HERE, 'icons-rooms.png')).convert('RGB')
    cw, ch = sheet.width // 3, sheet.height // 2
    for i, n in enumerate(NAMES):
        c, r = i % 3, i // 3
        cell = sheet.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch))
        out = ready_alpha(cell)
        assert out is not None, n + ': no magenta key'
        fit(despill(out), SIZE).save(os.path.join(HERE, 'icons', n + '.webp'), quality=90, method=6)
        print('ok', n)
