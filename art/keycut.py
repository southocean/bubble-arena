"""Precise cut-out for the old cream sheets: the sheet's background is ONE flat colour (spread about 1 level), so instead of
guessing "light and washed out = paper" (which also eats skin, dust puffs and pale glows), key out exactly that colour.

  1. bg colour = median of the cell's border.
  2. background = what the cell edge reaches through pixels within T of that colour (a pale face or a beige dust puff is
     30+ away, so the flood stops at them even where the outline has a gap).
  3. anti-aliased edge: up to BAND px into the art, pixels still near the bg colour get alpha by distance and are unmixed
     from the cream, so no light fringe and no cream cast on glows.
  4. pockets: closed patches of the exact bg colour inside the art (e.g. between a finger and a card) go too, if >= pockets px.
  5. loose parts under 12 px go (specks); thin slivers touching the cell edge go (a neighbour cell leaking in shows up
     as a thin line on the edge); a hand reaching in from the edge stays.
"""
from collections import deque
from PIL import Image

N4 = ((1, 0), (-1, 0), (0, 1), (0, -1))


def keycut(cell, t=7, D=60, band=4, pockets=0, min_part=12, drop_edge=True):
    rgb = cell.convert('RGB'); w, h = rgb.size; px = rgb.load()
    border = [px[x, y] for x in range(w) for y in (0, 1, h - 2, h - 1)] + [px[x, y] for y in range(h) for x in (0, 1, w - 2, w - 1)]
    bg = tuple(sorted(c[i] for c in border)[len(border) // 2] for i in range(3))
    d = [0.0] * (w * h)
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            d[y * w + x] = ((r - bg[0]) ** 2 + (g - bg[1]) ** 2 + (b - bg[2]) ** 2) ** .5
    isbg = bytearray(w * h); q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if d[y * w + x] < t and not isbg[y * w + x]: isbg[y * w + x] = 1; q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if d[y * w + x] < t and not isbg[y * w + x]: isbg[y * w + x] = 1; q.append((x, y))
    while q:
        x, y = q.popleft()
        for dx, dy in N4:
            nx, ny = x + dx, y + dy
            if 0 <= nx < w and 0 <= ny < h and not isbg[ny * w + nx] and d[ny * w + nx] < t:
                isbg[ny * w + nx] = 1; q.append((nx, ny))
    if pockets:  # closed patches of the exact bg colour
        seen = bytearray(isbg)
        for i0 in range(w * h):
            if seen[i0] or d[i0] >= 3: continue
            comp = [i0]; seen[i0] = 1; k = 0
            while k < len(comp):
                i = comp[k]; k += 1; x, y = i % w, i // w
                for dx, dy in N4:
                    nx, ny = x + dx, y + dy
                    j = ny * w + nx
                    if 0 <= nx < w and 0 <= ny < h and not seen[j] and d[j] < t:
                        seen[j] = 1; comp.append(j)
            if len(comp) >= pockets:
                for i in comp: isbg[i] = 1
    alpha = bytearray([0 if isbg[i] else 255 for i in range(w * h)])
    out = rgb.convert('RGBA'); op = out.load()
    # soft edge: walk BAND px into the art from the background, through pixels still close to the bg colour
    step = {}
    q = deque()
    for i in range(w * h):
        if isbg[i]:
            x, y = i % w, i // w
            for dx, dy in N4:
                nx, ny = x + dx, y + dy
                j = ny * w + nx
                if 0 <= nx < w and 0 <= ny < h and not isbg[j] and j not in step and d[j] < D:
                    step[j] = 1; q.append(j)
    while q:
        i = q.popleft()
        if step[i] >= band: continue
        x, y = i % w, i // w
        for dx, dy in N4:
            nx, ny = x + dx, y + dy
            j = ny * w + nx
            if 0 <= nx < w and 0 <= ny < h and not isbg[j] and j not in step and d[j] < D:
                step[j] = step[i] + 1; q.append(j)
    for i in step:
        a = max(0.0, min(1.0, (d[i] - t) / (D - t)))
        alpha[i] = int(a * 255)
        if a > 0:
            x, y = i % w, i // w
            c = px[x, y]
            op[x, y] = tuple(max(0, min(255, round(bg[k] + (c[k] - bg[k]) / a))) for k in range(3)) + (255,)
    # loose parts
    seen = bytearray(w * h); comps = []
    for i0 in range(w * h):
        if seen[i0] or not alpha[i0]: continue
        comp = [i0]; seen[i0] = 1; k = 0; edge = False
        while k < len(comp):
            i = comp[k]; k += 1; x, y = i % w, i // w
            if x in (0, w - 1) or y in (0, h - 1): edge = True
            for dx, dy in N4:
                nx, ny = x + dx, y + dy
                j = ny * w + nx
                if 0 <= nx < w and 0 <= ny < h and not seen[j] and alpha[j]:
                    seen[j] = 1; comp.append(j)
        xs = [i % w for i in comp]; ys = [i // w for i in comp]
        sx, sy = max(xs) - min(xs), max(ys) - min(ys)
        thin = min(sx, sy) <= 20 and max(sx, sy) >= 4 * min(sx, sy)  # a sliver of the neighbour cell, not a hand reaching in
        comps.append((comp, edge and thin))
    big = max((len(c) for c, _ in comps), default=0)
    for comp, edge in comps:
        if len(comp) < min_part or (drop_edge and edge and len(comp) < big):
            for i in comp: alpha[i] = 0
    a_img = Image.frombytes('L', (w, h), bytes(alpha))
    out.putalpha(a_img)
    return out


CREAM = (253, 246, 229)  # the old sheets' background


def defringe(img, bg=CREAM, D=40, band=3):
    """Light cream fringe clinging to edges (e.g. around boom's cloud lines): within BAND px of the transparent area,
    pixels close to the cream get alpha by distance and are unmixed from it."""
    img = img.convert('RGBA'); w, h = img.size; px = img.load()
    dist = {}
    q = deque((x, y) for y in range(h) for x in range(w) if px[x, y][3] == 0)
    for p in q: dist[p] = 0
    while q:
        x, y = q.popleft()
        if dist[(x, y)] >= band: continue
        for dx, dy in N4:
            n = (x + dx, y + dy)
            if 0 <= n[0] < w and 0 <= n[1] < h and n not in dist:
                dist[n] = dist[(x, y)] + 1; q.append(n)
    for (x, y), k in dist.items():
        if k == 0: continue
        r, g, b, a = px[x, y]
        dd = ((r - bg[0]) ** 2 + (g - bg[1]) ** 2 + (b - bg[2]) ** 2) ** .5
        if dd < D:
            f = max(0.0, (dd - 7) / (D - 7))
            c = tuple(max(0, min(255, round(bg[i] + ((r, g, b)[i] - bg[i]) / f))) for i in range(3)) if f else (0, 0, 0)
            px[x, y] = c + (min(a, int(f * 255)),)
    return img


def clear_pockets(img, bg=CREAM, min_px=8, t=8):
    """Closed patches of the exact cream inside the art (e.g. between snatch's finger and the card) go transparent."""
    img = img.convert('RGBA'); w, h = img.size; px = img.load()
    d = lambda c: ((c[0] - bg[0]) ** 2 + (c[1] - bg[1]) ** 2 + (c[2] - bg[2]) ** 2) ** .5
    seen = set()
    for y0 in range(h):
        for x0 in range(w):
            if (x0, y0) in seen or not px[x0, y0][3] or d(px[x0, y0]) >= 3: continue
            comp = [(x0, y0)]; seen.add((x0, y0)); k = 0
            while k < len(comp):
                x, y = comp[k]; k += 1
                for dx, dy in N4:
                    n = (x + dx, y + dy)
                    if 0 <= n[0] < w and 0 <= n[1] < h and n not in seen and px[n][3] and d(px[n]) < t:
                        seen.add(n); comp.append(n)
            if len(comp) >= min_px:
                for p in comp: px[p] = (0, 0, 0, 0)
    return img


def drop_light_specks(img, bg=CREAM, D=60, max_px=12):
    """Tiny light specks left on an outline's outer edge (e.g. at snatch's fingertip and card corner): little patches of
    near-cream pixels that touch the transparent area go. Big light areas (a card's white border) are untouched."""
    img = img.convert('RGBA'); w, h = img.size; px = img.load()
    light = lambda c: c[3] and ((c[0] - bg[0]) ** 2 + (c[1] - bg[1]) ** 2 + (c[2] - bg[2]) ** 2) ** .5 < D
    seen = set()
    for y0 in range(h):
        for x0 in range(w):
            if (x0, y0) in seen or not light(px[x0, y0]): continue
            comp = [(x0, y0)]; seen.add((x0, y0)); k = 0; touches = False
            while k < len(comp) and len(comp) <= max_px:
                x, y = comp[k]; k += 1
                for dx, dy in N4:
                    n = (x + dx, y + dy)
                    if not (0 <= n[0] < w and 0 <= n[1] < h) or px[n][3] == 0: touches = True; continue
                    if n not in seen and light(px[n]): seen.add(n); comp.append(n)
            if touches and len(comp) <= max_px:
                for p in comp: px[p] = (0, 0, 0, 0)
    return img


def drop_patches(img, pred, max_px=600):
    """Small patches whose colour matches pred((r, g, b)) go transparent (e.g. the tan puff fill left inside boom's cloud
    lines). Patches bigger than max_px stay."""
    img = img.convert('RGBA'); w, h = img.size; px = img.load()
    seen = set()
    for y0 in range(h):
        for x0 in range(w):
            c = px[x0, y0]
            if (x0, y0) in seen or not c[3] or not pred(c[:3]): continue
            comp = [(x0, y0)]; seen.add((x0, y0)); k = 0
            while k < len(comp):
                x, y = comp[k]; k += 1
                for dx, dy in N4:
                    n = (x + dx, y + dy)
                    if 0 <= n[0] < w and 0 <= n[1] < h and n not in seen and px[n][3] and pred(px[n][:3]):
                        seen.add(n); comp.append(n)
            if len(comp) <= max_px:
                for p in comp: px[p] = (0, 0, 0, 0)
    return img
