"""The 32 game covers: one idea, one technique, one colour each, judged as a set (docs/COVERS.md).
python art/covers/make.py            writes prompts.json
python art/covers/make.py cut        src/<id>.(png|jpg) -> art/covers/<id>.webp (960x540)"""
import json, os, sys
H = os.path.dirname(os.path.abspath(__file__))
RULES = ("One landscape 16:9 image: the cover of a party game. ONE subject, everything important inside the middle two thirds of the width, nothing important near the edges. "
 "At least half the picture is plain empty background. It must read at thumbnail size. Restrained and deliberate, like a human illustrator with a clear point of view: matte flat colour, visible technique, limited palette. "
 "No glow, no haze, no rim light, no sparkles, no particles, no gloss, no 3D render, no lanterns, no crowd, no chibi or anime faces, no frame, no border, no mockup. Absolutely no text, letters, numbers or logos. ")
# order = the landing page; (id, background colour, idea, technique)
C = [
('cauchot','matte black','one big plain white card, slightly tilted, filling most of the height; low on the card runs one long thick black blank line, like a fill-in-the-blank; on that line stands a LARGE pair of red-gummed wind-up chattering toy teeth with two little feet, mouth wide open laughing, almost as wide as the card','mid-century product advertisement, gouache, three colours: black, white, red'),
('phao','flat bright yellow','one fat red paper firecracker standing a little tilted; its single black fuse leaves the top of the firecracker, makes one big loop in the empty space as ONE unbroken line and ends in a small white spark','1950s firecracker label, three flat inks, slightly misregistered print'),
('tienlen','pale mint green','a calm pink pig in profile, its body drawn with dashed butcher-chart lines; a big steel cleaver stuck upright in the ground right behind its tail, the pig looks back at it sideways','old butcher-shop wall chart, flat litho print, pink, mint and black'),
('masoi','deep navy blue','a huge pale cream full moon fills the middle; in front of it stands one small villager in a conical straw hat, seen from behind, whose long black shadow on the ground clearly has the shape of a howling wolf','linocut print, two inks only: navy and cream'),
('baucua','warm crimson red','one cream-and-orange river crab seen from above, holding a single white die up in one claw; the die face shows a small simple fish drawing instead of dots','Vietnamese Dong Ho folk woodblock print: thick dark outlines, flat mineral colours, paper grain'),
('spy', 'olive green', 'seen straight from the front, in the middle: one very large cream Vietnamese conical leaf hat (nón lá), a wide flat cone with fine horizontal rings and a pointed top. Under its edge the black brim of a fedora hat peeks out on both sides, and below that, in the shadow, only two narrow suspicious eyes look to the side. No face, no body', 'flat spot illustration, three colours, cut paper edges'),
('uno','four big flat quarters meeting in the centre: red, yellow, green, blue','one single blank white playing card, small, standing tilted exactly where the four colours meet','Bauhaus poster, pure flat geometry, no outlines'),
('tala','natural straw yellow','top view of a woven sedge mat with one thin red stripe; on it three identical small cards in a neat fan, each with the same simple red lotus; nothing else','quiet coloured-pencil drawing, the weave only hinted at'),
('poker','dark bottle green','one big ivory spade symbol; inside the spade, cut out as a negative shape, a lotus flower in bloom','fine copperplate engraving like a vintage ace of spades, one ink on green'),
('matma','off-white paper','a 5 by 5 grid of small squares, slightly hand-cut: most are light grey, five are red, five are blue and exactly one is black; the black one is tilted out of line and has two small white eyes looking sideways','paper-cut collage, constructivist, strict grid'),
('tranhke','white silk with a faint warm tone','an empty thin wooden picture frame standing alone; an orange carp swims out of it into the empty space, its tail still inside the frame, a few soft blue water lines follow','loose watercolour on silk, soft edges, lots of white'),
('sam','turquoise blue','one old public loudspeaker horn on a tall pole, seen from below, shouting; out of it flies a fan of ten small blank playing cards in orange and cream','1970s Vietnamese propaganda poster, flat gouache, turquoise, orange, cream'),
('noigian','brick red','two sleeves coming from left and right, two hands in a firm handshake; out of the right sleeve a thin black snake slips, its head resting on the wrist','rough black woodcut on red paper, one ink plus cream for the hands'),
('giangho', 'very pale grey rice paper', 'one round conical bamboo hat hangs on a rough wooden post, pinned there by a single straight throwing dagger through its middle, two torn hat ribbons blow in the wind. No people, no sun, no katana', 'Vietnamese black ink brush painting, dry brush, one small touch of red on the tassel of the dagger'),
('xuyenviet','warm ochre yellow','a small red steam train with four carriages running along one long S-shaped railway curve that crosses the whole picture from top to bottom; nothing else but two small palm trees','1930s Indochina railway travel poster, flat litho shapes, ochre, red, dark green'),
('khanhoang','light sky blue','one floating hexagonal block of land seen from a slight angle: green rice paddy rows on top, brown earth below, one grey water buffalo standing on it','paper-craft model, simple folded paper, soft flat light'),
('lathinh','soft lilac','two playing cards lying face down side by side, each with one corner bent up; from under each bent corner peeks the same half face of an orange cat with one green eye','mid-century children’s book, flat gouache and crayon'),
('bayla', 'coral orange', 'a hand fan of EXACTLY seven plain playing cards, each card one flat different colour (cream, yellow, teal, navy, pink, white, brown), no symbols, no numbers; the seventh card on the right end is only half in and one fingertip pushes it', 'mid-century flat geometric poster, clean thin outlines'),
('thoikhoi','baby blue','a white cat’s paw reaches in from the right and pushes one big round gold coin with a square hole away to the left over the edge of a plain table','flat screen print, four colours, dry humour like a New Yorker cover'),
('daovang','pure black','one cone of pale yellow lamp light falls from the top on a single green emerald on the ground; out of the dark right beside it, as large as the emerald, two bright glaring red snake eyes with slit pupils stare at it','scratchboard, white lines scratched from black, only the emerald and the eyes are coloured'),
('chemgio','hot pink','two blank white speech bubbles facing each other like boxers, each with two small red boxing gloves, one lands a punch on the other','1960s pop-art comic print with coarse halftone dots, pink, white, red, black outline'),
('bangmau','plain white','one chameleon in profile on a thin branch, its whole body made of small square paint-swatch chips running smoothly through all the rainbow colours from head to curled tail','clean cut-paper mosaic'),
('nhanhmat','tangerine orange','one big pair of round black spectacles seen from the front; in the left lens small simple pictures of a key, a duck and a chili; in the right lens an umbrella, a fish and the same chili; the two chilies are red, all the rest is black','1950s optician’s poster, flat shapes, orange, cream, black, red'),
('cangua', 'grass green', 'two big simple wooden board game pawns, each a plain horse head on a round base, no saddle, no harness, no flowers, no pattern: a solid red one lands from above and knocks over a solid blue one, which tips sideways. Both are equally big and fill the middle', 'bold lino print, two ink colours, a few speed lines'),
('dongtam','deep indigo','four small plain circles, white, dropping rings into still water: the thin ring lines spread and meet in one perfect point in the centre','zen line art, hairline white lines on indigo, nothing else'),
('oanquan', 'brick red ground', 'close view from above of one end of the Vietnamese Ô Ăn Quan board: one large half circle attached to a grid of square cells, 2 rows high, that leaves the picture on the right; very thick white chalk lines; in the half circle lies ONE big smooth white stone, in the cells a few small round dark pebbles. No hand, no hopscotch', 'flat bold chalk drawing, only three colours'),
('duatrau','warm cream','a tower of three water buffalo standing on each other’s backs, red at the bottom, yellow in the middle, blue on top, all running, the top one looks smug','Matisse-style paper cut-outs, big simple shapes'),
('chongoc','dark plum purple','one very large faceted ruby hanging from a thin string like a shop item, with one small blank cream price tag tied to it','Art Deco poster, sharp flat facets, plum, ruby, cream, thin gold line'),
('typhu','pale banknote green','portrait bust of a proud rooster in a black top hat and a monocle, in profile','banknote engraving with fine guilloche lines, dark green ink only, the rooster’s comb red'),
('nhama','dark teal','an old wall with one tall narrow window with wooden shutters, the window a flat dull yellow; one shutter is open and very long straight black hair hangs out of the window down the wall; no face visible','gouache, flat and very still, like an Edward Gorey book cover in colour'),
('tamquoc','flat gold ochre','one Vietnamese tuong opera mask, half of it outside the picture on the right: red face, sharp black and white painted brows, long black beard','bold silkscreen poster, red, black, white on ochre'),
('nothan','verdigris bronze green','one golden turtle seen from above in the centre of two or three engraved rings; on its shell lies an ancient crossbow, drawn as the pattern of the shell','engraved bronze drum relief of the Dong Son culture, shown flat as a rubbing, green and gold only'),
]
if len(sys.argv) == 1:
    out = [{'id': i, 'prompt': 'Generate the image now, no questions. A new picture, ignore all earlier pictures and their style. ' + RULES + 'BACKGROUND: ' + bg + '. SUBJECT: ' + idea + '. TECHNIQUE: ' + t + '.'} for i, bg, idea, t in C]
    json.dump(out, open(os.path.join(H, 'prompts.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1); print(len(out))
else:
    from PIL import Image, ImageFilter, ImageOps
    SMALLER = {'cauchot': (.88, 0), 'nhanhmat': (.84, 0), 'duatrau': (.88, 0), 'lathinh': (.78, .05), 'nothan': (1.4, 0), 'chemgio': (1.16, 0), 'noigian': (1, .07), 'tala': (1.35, 0), 'phao': (.92, .03)}  # (scale, shift down): clear of the tile's edge and the heart; the plain background is continued outwards
    def shrink(im, k, down):
        w, h = im.size; s = im.resize((round(w * k), round(h * k)), Image.LANCZOS); x, y = (w - s.width) // 2, (h - s.height) // 2 + round(h * down)
        # the new ground: the plain bottom-left corner, mirrored over the whole picture
        c = im.crop((0, round(h * .86), round(w * .16), h)); out = Image.new('RGB', (w, h))
        for a in range(0, w // c.width + 1):
            for b in range(0, h // c.height + 1):
                t = ImageOps.mirror(c) if a % 2 else c; t = ImageOps.flip(t) if b % 2 else t
                out.paste(t, (a * c.width, b * c.height))
        # soft edges, except where the picture sits on the frame (a hand coming in from the top)
        F = 14; m = Image.new('L', s.size, 0)
        m.paste(255, (F if x > 0 else 0, F if y > 2 else 0, s.width - (F if x > 0 else 0), s.height - (F if y + s.height < h - 2 else 0)))
        m = m.filter(ImageFilter.BoxBlur(F - 2))
        if y <= 2: m.paste(m.crop((0, F * 2, s.width, F * 2 + 1)).resize((s.width, F * 2)), (0, 0))
        out.paste(s, (x, y), m)
        return out
    for i, *_ in C:
        f = next((p for p in (os.path.join(H, 'src', i + e) for e in ('.png', '.jpg')) if os.path.exists(p)), None)
        if not f: print('missing', i); continue
        im = Image.open(f).convert('RGB')
        if i in SMALLER: im = shrink(im, *SMALLER[i])
        w, h = im.size; r = max(960 / w, 540 / h); im = im.resize((round(w * r), round(h * r)), Image.LANCZOS)
        l, t = (im.width - 960) // 2, (im.height - 540) // 2
        im.crop((l, t, l + 960, t + 540)).save(os.path.join(H, i + '.webp'), quality=84, method=6)
    print('cut')
