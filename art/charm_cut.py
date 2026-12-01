"""The charm card (sheet1, cell 5) is painted on a big pale-yellow glow plus a floor shadow. Cut to the plain flood, the
glow's ragged edge looks like torn paper, so this cut follows the art's outline instead:
  - flood from the cell edge through the glow's pale yellows (and the tan floor shadow below y=395),
  - clear the cream wedge boxed in between the rope and the cracker,
  - give the fuse spark's white-hot core (as pale as the glow) back as a soft round core.
"""
from collections import deque
from PIL import Image, ImageFilter, ImageChops


def cut_charm(cell):
    cell = cell.convert('RGB'); w, h = cell.size; px = cell.load()
    def glow(x, y):
        r, g, b = px[x, y]
        if y > 395: return r >= 210 and g >= 110 and b >= 55   # floor shadow
        return r >= 230 and g >= 200 and b >= 95
    bg = bytearray(w * h); q = deque()
    for x in range(w):
        for y in range(h):
            if (x in (0, w - 1) or y in (0, h - 1)) and glow(x, y): bg[y * w + x] = 1; q.append((x, y))
    while q:
        x, y = q.popleft()
        for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < w and 0 <= ny < h and not bg[ny * w + nx] and glow(nx, ny):
                bg[ny * w + nx] = 1; q.append((nx, ny))
    # pockets of glow boxed in by the art (between the cracker and the tassels)
    seen = bytearray(bg)
    for i0 in range(w * h):
        if seen[i0] or not glow(i0 % w, i0 // w): continue
        comp = [i0]; seen[i0] = 1; k = 0
        while k < len(comp):
            i = comp[k]; k += 1; x, y = i % w, i // w
            for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
                nx, ny = x + dx, y + dy; j = ny * w + nx
                if 0 <= nx < w and 0 <= ny < h and not seen[j] and glow(nx, ny): seen[j] = 1; comp.append(j)
        if 390 * w + 140 in comp:  # the cream wedge between the rope and the cracker
            for i in comp: bg[i] = 1
    a = Image.frombytes('L', (w, h), bytes(0 if v else 255 for v in bg))
    # spark: its white-hot core is as pale as the glow, so give it back as a soft round core
    cx, cy = 362, 73
    ap = a.load()
    for y in range(cy - 20, cy + 21):
        for x in range(cx - 20, cx + 21):
            d = ((x - cx) ** 2 + (y - cy) ** 2) ** .5
            f = 1 if d <= 9 else max(0, 1 - (d - 9) / 9)
            ap[x, y] = max(ap[x, y], int(255 * f))
    core = a.crop((cx - 20, cy - 20, cx + 21, cy + 21))
    a = a.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    a.paste(ImageChops.lighter(a.crop((cx - 20, cy - 20, cx + 21, cy + 21)), core), (cx - 20, cy - 20))
    out = cell.convert('RGBA'); out.putalpha(a)
    return out
