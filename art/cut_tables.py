"""Cut art/tables/tables1.png (3 x 2 square swatches with gutters) into one surface per table. Each is stretched
over its table (background-size: cover), never tiled. python art/cut_tables.py"""
from PIL import Image
NAMES = ['jade', 'lotus', 'indigo', 'lacquer', 'teal', 'bamboo']
sheet = Image.open('art/tables/tables1.png').convert('RGB')
cw, ch = sheet.width // 3, sheet.height // 2
for i, n in enumerate(NAMES):
    x, y = (i % 3) * cw, (i // 3) * ch
    pad = int(cw * 0.025)  # stay clear of the gutters
    cell = sheet.crop((x + pad, y + pad, x + cw - pad, y + ch - pad)).resize((768, 768), Image.LANCZOS)
    cell.save('art/tables/' + n + '.webp', 'WEBP', quality=86)
    print('ok', n)
