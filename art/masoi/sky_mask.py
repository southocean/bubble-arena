"""Cut the sky out of the four empty-sky villages (bg2-*.webp) → fg-*.webp: the same picture with a transparent sky.

The big screen stacks: sky picture · the sun / moon · this foreground, so the sun and moon really rise from behind the far
hills and set behind them again, inside the sky window between the palms.
How: a flood fill from the top edge through pixels that change slowly (sky gradients and soft clouds pass, the hard edges
of hills, roofs and leaves stop it), limited to the top of the picture; then a small feather.
Run: python art/masoi/sky_mask.py
"""
import os
from collections import deque
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
TOP = 0.30        # the sky never reaches below this share of the height
STEP = 14         # max colour change between neighbours inside the sky (sum of |dR|+|dG|+|dB|, at half size)
DRIFT = 120       # max distance from the colour of the sky right above, so a slow fade cannot walk into the hills


def mask_of(im):
    w, h = im.size
    sw, sh = w // 2, h // 2
    sm = im.resize((sw, sh), Image.BILINEAR).filter(ImageFilter.GaussianBlur(0.8))
    px = sm.load()
    lim = int(sh * TOP)
    sky = [[False] * sw for _ in range(lim)]
    q = deque()
    for x in range(sw):
        sky[0][x] = True
        q.append((x, 0))
    d = lambda a, b: abs(a[0] - b[0]) + abs(a[1] - b[1]) + abs(a[2] - b[2])
    while q:
        x, y = q.popleft()
        c = px[x, y]
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < sw and 0 <= ny < lim and not sky[ny][nx]:
                n = px[nx, ny]
                ref = px[nx, max(0, ny - 6)]
                if d(c, n) <= STEP and d(n, ref) <= DRIFT:
                    sky[ny][nx] = True
                    q.append((nx, ny))
    m = Image.new('L', (sw, sh), 255)
    mp = m.load()
    for y in range(lim):
        for x in range(sw):
            if sky[y][x]:
                mp[x, y] = 0
    # close pin-holes (stars, small cloud edges) inside the sky, then soften the edge a touch
    m = m.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(3))
    return m.resize((w, h), Image.BILINEAR).filter(ImageFilter.GaussianBlur(1.2))


ims = {k: Image.open(os.path.join(HERE, 'bg2-' + k + '.webp')).convert('RGB') for k in ['night', 'dawn', 'day', 'dusk']}
masks = {k: mask_of(im) for k, im in ims.items()}
# the hills: day and dusk show them crisply, dawn mist and the night hide them. Per column, the hill line is the lowest sky
# pixel of the day or dusk picture (whichever is higher); everything below it is foreground in all four.
w, h = ims['day'].size
line = []
for x in range(w):
    ys = []
    for k in ('day', 'dusk'):
        mp = masks[k].load()
        y = 0
        for yy in range(int(h * TOP)):
            if mp[x, yy] < 128:
                y = yy
        ys.append(y)
    line.append(min(ys))
# smooth the line a little so it follows the hills, not single leaves
sm = [int(sorted(line[max(0, x - 3):x + 4])[len(line[max(0, x - 3):x + 4]) // 2]) for x in range(w)]
hill = Image.new('L', (w, h), 0)
hp = hill.load()
for x in range(w):
    for y in range(sm[x] + 1, h):
        hp[x, y] = 255
hill = hill.filter(ImageFilter.GaussianBlur(1.2))
for k, im in ims.items():
    a = Image.fromarray(__import__('numpy').maximum(__import__('numpy').array(masks[k]), __import__('numpy').array(hill)))
    fg = im.convert('RGBA')
    fg.putalpha(a)
    fg.save(os.path.join(HERE, 'fg-' + k + '.webp'), 'WEBP', quality=82, method=6)
    print('fg-' + k)
# where the sun and moon may rise: the hill line under the sky window, for the UI
print('hill line % at x=60..90%:', [round(sm[int(w * f / 100)] / h * 100, 1) for f in range(60, 92, 3)])
