"""Make the table swatches tile without seams: blend each with a copy shifted by half its size, using a mask that is
1 in the middle and 0 at the edges (so the shifted copy, whose seams sit in the middle, only shows near the edges,
where its own content is continuous). Writes art/tables/<name>-tile.webp.  python art/seamless.py"""
import numpy as np
from PIL import Image
for name in ['jade', 'lotus', 'indigo', 'lacquer', 'teal', 'bamboo']:
    a = np.asarray(Image.open('art/tables/' + name + '.webp').convert('RGB')).astype(np.float32)
    h, w, _ = a.shape
    sh = np.roll(np.roll(a, h // 2, 0), w // 2, 1)
    y = np.minimum(np.arange(h), h - 1 - np.arange(h)) / (h / 2)  # 0 at the edges, 1 in the middle
    x = np.minimum(np.arange(w), w - 1 - np.arange(w)) / (w / 2)
    m = np.clip(np.minimum.outer(y, x) * 2.2, 0, 1)[..., None]   # quick ramp near the edges
    m = m * m * (3 - 2 * m)
    out = a * m + sh * (1 - m)
    Image.fromarray(out.clip(0, 255).astype(np.uint8)).save('art/tables/' + name + '-tile.webp', 'WEBP', quality=86)
    print('ok', name)
