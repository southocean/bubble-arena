"""Cut the round pieces out of a magenta ChatGPT sheet: python art/noigian/cut_seals.py <sheet.png> name1,name2 [size]
Magenta (r,b high, g low) connected to the border becomes transparent; the pink fringe is softened; each piece is
cropped to its bounding box and saved as a square webp of the given size (default 256)."""
import sys, os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi
src, names = sys.argv[1], sys.argv[2].split(','); size = int(sys.argv[3]) if len(sys.argv) > 3 else 256
im = np.array(Image.open(src).convert('RGB')).astype(int)
r, g, b = im[..., 0], im[..., 1], im[..., 2]
mag = (r > 150) & (b > 150) & (g < 130)
lab, n = ndi.label(mag)
edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
bg = np.isin(lab, list(edge))
alpha = np.where(bg, 0, 255).astype(np.uint8)
# soften pink fringe next to the background
near = ndi.binary_dilation(bg, iterations=3) & ~bg
pink = (r > 170) & (b > 140) & (g < 150)
alpha[near & pink] = 70
rgba = np.dstack([im.astype(np.uint8), alpha])
fg = alpha > 200
lab2, n2 = ndi.label(ndi.binary_opening(fg, iterations=2))
sizes = ndi.sum(np.ones_like(lab2), lab2, range(1, n2 + 1))
big = [i + 1 for i in np.argsort(-sizes)[:len(names)]]
boxes = sorted([ndi.find_objects((lab2 == k).astype(int))[0] for k in big], key=lambda s: s[1].start)
out = os.path.dirname(os.path.abspath(__file__))
for nm, (ys, xs) in zip(names, boxes):
    p = 6; y0, y1, x0, x1 = max(0, ys.start - p), ys.stop + p, max(0, xs.start - p), xs.stop + p
    piece = Image.fromarray(rgba[y0:y1, x0:x1])
    w, h = piece.size; s = max(w, h); sq = Image.new('RGBA', (s, s), (0, 0, 0, 0)); sq.paste(piece, ((s - w) // 2, (s - h) // 2))
    sq = sq.resize((size, size), Image.LANCZOS); sq.save(os.path.join(out, nm + '.webp'), 'WEBP', quality=90, method=6)
    print(nm, piece.size)
