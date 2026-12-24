"""Nhà Ma art, the full house (24 Dec): sheets nm9–nm19, drawn by ChatGPT from the prompts in PROMPTS.md. Same cutter as cut_nhama.py.
Writes room-<id>, thing-<id> (items, omens, story things) and mon-<id>, the names data.js uses. '-' is a piece the game does not use.
Run: python art/nhama/cut_nhama2.py [sheet number]"""
import sys, os
sys.argv = [sys.argv[0]] + [a for a in sys.argv[1:] if a != 'preview']
only = sys.argv[1:]
import importlib.util
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cut_nhama.py'), encoding='utf8').read().split('\ndone = []')[0]
exec(compile(src, 'cut_nhama.py', 'exec'))
SHEETS = {
  9: ('room', 'foyer landing cellar wine boiler crypt chute rotten lift vault gallery music'),
  10: ('room', 'gym - - greenhouse balcony tower chasm grave junk seance lab -'),
  11: ('room', 'dining ballroom - - - - - - - dusty - -'),
  12: ('room', 'abandoned bloody catacombs charred creaky game larder master operating patio servants stairsup statuary storeroom lake'),
  13: ('thing', 'axe gun medkit - - - - - salve - - -'),
  14: ('thing', 'dagger book crystal - ring skull dog girl - musicbox - -'),
  15: ('thing', 'bite symbol medallion spear board adrenaline amulet feather armor bottle candle dice dynamite idol stone'),
  16: ('thing', 'gloves puzzle foot sacrifice salts mandrake bones paint torch plane boat parachute collarkey clue shield'),
  17: ('mon', 'corpse spider rats - demon hound bats vine shadow drown snake frame'),
  18: ('mon', 'mummy witch cat werewolf alien banshee fiddler madman cultist dragon bride tentacle'),
  19: ('mon', 'blob giant vampire death firebat assassin statue cannibal jack astral eldergod bird'),
}
for no, (kind, names) in SHEETS.items():
    if only and str(no) not in only: continue
    names = names.split(); cols = len(names) // 3
    im = Image.open(os.path.join(SRC, f'nm{no}.png')).convert('RGB'); W, H = im.size
    for i, n in enumerate(names):
        if n == '-': continue
        x, y = i % cols, i // cols
        cell = im.crop((round(W * x / cols), round(H * y / 3), round(W * (x + 1) / cols), round(H * (y + 1) / 3)))
        if kind == 'room':
            p = zap(key_alpha(cell, keep='largest', pockets=False)); save(p.resize((288, 288), Image.LANCZOS), 'room-' + n, 82)
        else:
            purple = n in ('bottle', 'tentacle', 'jack', 'cultist')
            p = key_tight(cell) if purple else piece(cell, keep='all' if n in ('bats', 'salts', 'dynamite') else 'largest', min_part=60)
            save(on_square(p, 224 if kind == 'thing' else 288, .03), kind + '-' + n, 84)
if not only:
    for a, b in (('omen-bell', 'thing-bell'), ('mask', 'thing-mask')):
        save(on_square(Image.open(os.path.join(HERE, a + '.webp')).convert('RGBA'), 224, .03), b, 84)
    save(on_square(Image.open(os.path.join(HERE, 'ghost-lurk.webp')).convert('RGBA'), 288, .03), 'mon-ghost', 84)
    for n in ('hall', 'stairs', 'attic', 'garden', 'kitchen', 'library', 'bedroom'):
        save(Image.open(os.path.join(HERE, f'room-{n}.webp')).convert('RGBA').resize((288, 288), Image.LANCZOS), f'room-{n}', 86)
    save(Image.open(os.path.join(HERE, 'room-altar.webp')).convert('RGBA').resize((288, 288), Image.LANCZOS), 'room-chapel', 86)
