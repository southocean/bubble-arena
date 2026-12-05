"""Register new games in every shared file (router, server, index.html, app.js, harness, recorder) and write stubs.
python test/plumb.py games.json   — idempotent: a game already registered is skipped.
games.json: [{"id","root","ui","pre","cap","name","short","icon","players","desc","modes"}]"""
import io, json, os, re, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def rd(f): return io.open(os.path.join(R, f), encoding='utf8').read()
def wr(f, s): io.open(os.path.join(R, f), 'w', encoding='utf8', newline='\n').write(s)
def once(s, a, b, f):
    assert s.count(a) == 1, (f, a[:90], s.count(a)); return s.replace(a, b)
games = json.load(io.open(sys.argv[1], encoding='utf8'))
for g in games:
    i, Root, UI, pre = g['id'], g['root'], g['ui'], g['pre']
    if "'" + i + "'" in rd('games/index.js') or (' ' + i + ':') in rd('games/index.js'):
        print('skip', i); continue
    # 1. router
    f = 'games/index.js'; s = rd(f)
    s = re.sub(r'(function make\([^)]*)\)', lambda m: m.group(1) + ', ' + Root + ')', s, 1)
    s = re.sub(r'(const MOD = \{[^}]*)\}', lambda m: m.group(1) + ', ' + i + ': ' + Root + ' }', s, 1)
    s = re.sub(r"(const STATE = \{[^}]*)\}", lambda m: m.group(1) + ", " + i + ": '" + pre + "' }", s, 1)
    s = re.sub(r"(const OPTS = \{[^}]*)\}", lambda m: m.group(1) + ", " + i + ": '" + pre + "Opts' }", s, 1)
    if g.get('cap', 8) != 8: s = re.sub(r"(const CAP = \{[^}]*)\}", lambda m: m.group(1) + ", " + i + ": " + str(g['cap']) + " }", s, 1)
    s = re.sub(r"(\[\['giangho', GH\][^\]]*\](?:, \['[a-z]+', [A-Za-z]+\])*)\]\.forEach", lambda m: m.group(1) + ", ['" + i + "', " + Root + "]].forEach", s, 1)
    s = re.sub(r'(root\.Games = make\([^)]*)\)', lambda m: m.group(1) + ', root.' + Root + ')', s, 1)
    wr(f, s)
    if g.get('cap', 8) != 8:  # the lobby's seat cap lives in the Pháo engine too
        f = 'games/phao/engine.js'; s = rd(f)
        s = re.sub(r"(const cap = \{ masoi: 19[^}]*)\}", lambda m: m.group(1) + ", " + i + ": " + str(g['cap']) + " }", s, count=1); wr(f, s)
    # 2. server
    f = 'server/src/index.js'; s = rd(f)
    last = re.findall(r"import make\w+ from '\.\./\.\./games/\w+/engine\.js';\n", s)[-1]
    s = once(s, last, last + "import make" + Root + " from '../../games/" + i + "/engine.js';\n", f)
    s = re.sub(r'(const G = makeGames\([^;]*?)\); //', lambda m: m.group(1) + ', make' + Root + '(E)); //', s, 1)
    wr(f, s)
    # 3. index.html
    f = 'index.html'; s = rd(f)
    v = re.search(r'games/xuyenviet/xuyenviet\.css\?v=(\w+)', s).group(1)
    for kind, pat, line in [('css', r'<link rel="stylesheet" href="games/\w+/\w+\.css\?v=\w+">\n', '<link rel="stylesheet" href="games/%s/%s.css?v=%s">\n' % (i, i, v)),
                            ('eng', r'<script src="games/(?!index)\w+/engine\.js\?v=\w+"></script>\n', '<script src="games/%s/engine.js?v=%s"></script>\n' % (i, v)),
                            ('ui', r'<script src="games/\w+/ui\.js\?v=\w+"></script>\n', '<script src="games/%s/ui.js?v=%s"></script>\n' % (i, v))]:
        last = re.findall(pat, s)[-1]; s = once(s, last, last + line, f)
    wr(f, s)
    # 4. app.js
    f = 'app.js'; s = rd(f)
    E = lambda t: t.replace("\\", "\\\\").replace("'", "\\'")
    entry = "    %s: { name: '%s', short: '%s', icon: '<span class=\"gico\" aria-hidden=\"true\">%s</span>', players: '%s', desc: '%s', modes: '%s' }" % (i, E(g['name']), E(g.get('short', g['name'])), g['icon'], g['players'], E(g['desc']), E(g.get('modes', 'điện thoại · hoặc màn hình lớn + điện thoại')))
    m = re.search(r"\n(    \w+: \{ name: [^\n]*\})\n  \};\n  const SOON", s)
    s = s[:m.start(1)] + m.group(1) + ',\n' + entry + s[m.end(1):]
    s = re.sub(r'(const MODS = \(\) => \(\{[^}]*)\}\);', lambda m: m.group(1) + ', ' + i + ': window.' + UI + ' });', s, 1)
    s = re.sub(r"(const PREFIX = \{[^}]*)\};", lambda m: m.group(1) + ", " + pre + ": '" + i + "' };", s, 1)
    s = re.sub(r"(const POPULAR = \[[^\]]*)\];", lambda m: m.group(1) + ", '" + i + "'];", s, 1)
    s = re.sub(r"(\['giangho', 'noigian', 'khanhoang', 'xuyenviet'[^\]]*)\]\.indexOf\(v\.gameId\)", lambda m: m.group(1) + ", '" + i + "'].indexOf(v.gameId)", s, 1)
    m = re.search(r"\n(      \w+: '<div class=\"gc-art poker [^\n]*')\n    \};\n    const gameCard", s)
    art = "      %s: '<div class=\"gc-art poker %s\"><img src=\"art/%s/cover.webp?v=1\" alt=\"\" onerror=\"this.replaceWith(Object.assign(document.createElement(\\'span\\'),{className:\\'gc-emoji\\',textContent:\\'%s\\'}))\"></div>'" % (i, i, i, g['icon'])
    s = s[:m.start(1)] + m.group(1) + ',\n' + art + s[m.end(1):]
    s = re.sub(r"(const ADDED = \[[^\]]*)\];", lambda m: m.group(1) + ", '" + i + "'];", s, 1)
    wr(f, s)
    # 5. harness page
    f = 'test/shots.html'; s = rd(f)
    for pat, line in [(r'<link rel="stylesheet" href="games/\w+/\w+\.css">\n', '<link rel="stylesheet" href="games/%s/%s.css">\n' % (i, i)),
                      (r'<script src="games/(?!index)\w+/engine\.js"></script>\n', '<script src="games/%s/engine.js"></script>\n' % i),
                      (r'<script src="test/scenes/\w+\.js"></script>\n', '<script src="test/scenes/%s.js"></script>\n' % i),
                      (r'<script src="games/\w+/ui\.js"></script>\n', '<script src="games/%s/ui.js"></script>\n' % i)]:
        last = re.findall(pat, s)[-1]; s = once(s, last, last + line, f)
    s = re.sub(r"(if \(\['masoi', 'baucua'[^\]]*)\]\.indexOf\(S\.gameId\)", lambda m: m.group(1) + ", '" + i + "'].indexOf(S.gameId)", s, 1)
    wr(f, s)
    # 6. shot rows
    f = 'test/shots.mjs'; s = rd(f)
    s = re.sub(r"(for \(const g of \['giangho'[^\]]*)\]\)", lambda m: m.group(1) + ", '" + i + "'])", s, 1)
    wr(f, s)
    # 7. recorder
    f = 'test/record.mjs'; s = rd(f)
    s = once(s, "xuyenvietphone: 'xvrec&room=DEMO&cid=c0' }[REC];", "xuyenvietphone: 'xvrec&room=DEMO&cid=c0', %stv: '%srec&host&code=DEMO', %sphone: '%srec&room=DEMO&cid=c0' }[REC];" % (i, pre, i, pre), f) if "xuyenvietphone: 'xvrec&room=DEMO&cid=c0' }[REC];" in s else re.sub(r"(phone: '\w+rec&room=DEMO&cid=c0') \}\[REC\];", lambda m: m.group(1) + ", %stv: '%srec&host&code=DEMO', %sphone: '%srec&room=DEMO&cid=c0' }[REC];" % (i, pre, i, pre), s, 1)
    s = re.sub(r"(const UI = \{ giangho: window\.GiangHoUI[^}]*)\}", lambda m: m.group(1) + ", " + i + ": window." + UI + " }", s, 1)
    s = re.sub(r"(xuyenvietphone: globalThis\.GEN_REC(?:, \w+: globalThis\.GEN_REC)*) \}\[REC\]", lambda m: m.group(1) + ", " + i + "tv: globalThis.GEN_REC, " + i + "phone: globalThis.GEN_REC }[REC]", s, 1)
    wr(f, s)
    # stubs (never overwrite)
    os.makedirs(os.path.join(R, 'games', i), exist_ok=True); os.makedirs(os.path.join(R, 'art', i), exist_ok=True)
    stubs = {
        'games/%s/engine.js' % i: """/* %s: stub, replaced by the builder. Pure state machine on the room (s.%s). */
(function (root) {
  'use strict';
  function make(E) {
    const DEFAULTS = {};
    function start(s) { s.%s = { stage: 'play' }; s.phase = 'play'; }
    function again(s) { delete s.%s; s.phase = 'lobby'; }
    function act() { return 'Chưa có'; }
    return { DEFAULTS, OPTS_OK: {}, start, again, act, tick: () => false, needed: () => [], botMove: () => null, kick() {}, due: () => [], view: (s, name) => Object.assign(E.view(s, name), { %s: s.%s }) };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.%s = make(root.Engine);
})(this);
""" % (g['name'], pre, pre, pre, pre, pre, Root),
        'games/%s/ui.js' % i: """/* %s UI: stub, replaced by the builder. */
(function () {
  'use strict';
  window.%s = { phone: () => '<div class="pk-ph %s"><p>%s</p></div>', tvHTML: () => '<div class="%s-tv"><p>%s</p></div>', onAct() {}, onEvents() {}, tvEvents() {}, rulesHTML: () => '' };
})();
""" % (g['name'], UI, pre, g['name'], pre, g['name']),
        'games/%s/%s.css' % (i, i): '/* %s */\n' % g['name'],
        'test/scenes/%s.js' % i: '/* %s harness rigs (scene %srec is the recording). */\nwindow.MORE_SCENES.push(rig => ({}));\n' % (g['name'], pre),
        'test/rows/%s.mjs' % i: '// %s shots: [file, group, title, note, scene, \'phone\'|\'tv\', extra, steps]\nexport default [];\n' % g['name'],
    }
    for p, body in stubs.items():
        if not os.path.exists(os.path.join(R, p)): wr(p, body)
    print('registered', i)
