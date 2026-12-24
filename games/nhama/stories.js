/* Nhà Ma: the 50 haunts of the original (Betrayal at House on the Hill, 2nd edition) as rules the engine can run. Numbers are the
   original's. TABLE is its chart: the omen that woke the house × the room it was found in. The prose, in our own words, is tales.js.
   who: the traitor: finder | left | minTam maxTri … ('!' = never the finder) | none | hidden (nobody is told).
   mode: t two sides · h two sides, traitor hidden · c no traitor · f everyone for themselves.
   T: the traitor { up, gone (left the board, only moves the monsters), imm: true | item id (only that hurts), sp, st }.
   A side's steps are done in order (hero, foe; hero2: another way to win, open at the same time):
     do    { at: rooms ('X' haunt room, 'any', 'base', 'same' its floor, 'win' rooms with a window, 'mon', 'foe'), k, need, n, with: items the
             roller holds, eat: a thing it uses up, uniq: each room once, seek: only one room is right, src: exorcism (room or item, each once) }
     find  { find: thing, at, k?, need?, n }      bring { items, at, n?, all: everyone alive must be there }
     kill  { mons | 'foe', by: item, mind }       out { n } leave by the front door      hold: alive when the clock ends
     and for the house: flee, monAt, wreck, slay, eat, offer, cells — see engine.js STEP.
   Counts may be 'N' players, 'H' explorers, 'N/2' (up), 'N/2-' (down), 'H/2'.
   mon: { m, n, sp Speed, st Might, san, hp, kill: 'any' | item | 'mind' (else only stunned), hits: 'tam' fights with Sanity, on: what a win
     does (hurt grab steal frog thrall bite latch drain), at: where it starts, auto, phase, fixed, safe, grow: st per round, wait } */
(function (root) {
  'use strict';
  const L = [], w = s => s ? s.split(' ') : null;
  const S = (no, id, who, o) => L.push(Object.assign({ no, id, who, mode: who === 'none' ? 'c' : who === 'hidden' ? 'h' : 't', T: {}, hero: [], foe: [], mon: [], aid: [], tw: {}, rounds: 15, dawn: 'f' }, o));
  const Do = (vi, en, at, k, need, n, o) => Object.assign({ t: 'do', n: [vi, en], at: w(at), k: w(k), need, c: n || 1 }, o);
  const Find = (thing, at, k, need, n, o) => Object.assign({ t: 'find', thing, at: w(at), k: k ? w(k) : null, need, c: n || 1 }, o);
  const Bring = (items, at, o) => Object.assign({ t: 'bring', items, at: w(at), c: 1 }, o);
  const Kill = (what, o) => Object.assign({ t: 'kill', what, c: 1 }, o);
  const Out = (n, o) => Object.assign({ t: 'out', c: n }, o);
  const EXO = o => Object.assign({ t: 'do', n: ['Trừ tà', 'Exorcise'], src: { tam: ['chapel', 'crypt', 'seance', 'symbol', 'ring'], tri: ['library', 'lab', 'book', 'crystal'] }, need: 5, c: 'N', uniq: 1 }, o);
  const DOOR = (need, k) => Do('Mở cửa chính', 'Force the front door', 'hall', k || 'suc tri', need);
  const M = (m, n, sp, st, san, o) => Object.assign({ m, n, sp, st, san }, o);
  const DUMP = 'chasm boiler lake', OMENROOMS = 'abandoned balcony catacombs charred dining boiler gallery gym junk kitchen master seance servants';

  S(1, 'mummy', 'finder', { mon: [M('mummy', 1, 3, 8, 5, { at: 'X' })], hero: [Do('Tìm tên thật của nó', 'Learn its true name', 'X lab library', 'tri', 6), Do('Đọc thần chú', 'Read the spell', 'any', 'tri', 6, 1, { with: ['book'] }), Kill(['mummy'], { by: 'book', mind: 1 })],
    foe: [Bring(['girl', ['ring', 'symbol']], 'X', { mon: 'mummy' })] });
  S(2, 'seance', 'finder', { mon: [M('ghost', 1, 4, 0, 6, { hits: 'tam', phase: 1, kill: 'ring', killAt: 'seance', at: 'seance', wait: 1 })], tw: { peace: 1, wake: { foe: 1, r: 6 }, collapse: { from: 2, wait: 1 } },
    hero: [Do('Gọi hồn', 'Call the spirit', 'seance', 'tri tam', 5, 'N/2-'), Find('bones', 'attic bedroom master', 'tri', 5), Do('Chôn cất', 'Bury the bones', 'crypt grave', 'tri', 5, 1, { eat: 'bones' })], hero2: [Kill(['ghost'], { wait: 1 })],
    foe: [Do('Gọi hồn trước', 'Call it first', 'any', 'tri tam', 5, 2, { with: ['board'] })], foeThen: 1 });
  S(3, 'frogs', 'minTri!', { mon: [M('witch', 1, 4, 3, 6, { hits: 'tam', on: 'frog', at: 'foe' }), M('cat', 1, 3, 3, 2, { on: 'hurt', eats: 'frog', at: 'foe', wait: 'frog' })],
    hero: [Find('mandrake', 'greenhouse larder kitchen', 'tri', 4), Do('Yểm bùa mụ', 'Cast on the witch', 'mon', 'tri', 6, 1, { with: ['book'], eat: 'mandrake', mon: 'witch' }), Kill(['witch'])], tw: { frogs: 1 } });
  S(4, 'web', 'maxSuc!', { T: { gone: 1 }, mon: [M('spider', 1, 1, 3, 5, { at: 'X', grow: [2, 2, 4, 4, 5, 7, 8], growSp: [0, 1, 2, 4, 5, 6, 6] })], tw: { stuck: 1 },
    hero: [Do('Chặt mạng nhện', 'Cut the web', 'X', 'suc', 4, 'N'), Do('Diệt trứng', 'Destroy the eggs', 'X', 'tri', 4, 1, { with: [['medkit', 'salve']] }), DOOR(6), Out(1)], rounds: 9 });
  S(5, 'wolf', 'finder', { T: { imm: 'silver', up: { suc: 2, toc: 2 }, on: 'bite', wolf: 1 }, mon: [M('hound', 1, 4, 4, 3, { on: 'bite', at: 'foe' })], tw: { bite: 1, strong: 1 },
    hero: [Find('gun', 'attic game junk master vault', 'tri', 5), Do('Đúc đạn bạc', 'Cast silver bullets', 'lab boiler', 'tri', 5, 1, { gives: 'silver' }), Kill('foe', { by: 'silver' })] });
  S(6, 'eye', 'minTam', { T: { gone: 1 }, mon: [M('alien', '3:1 5:2', 4, 6, 6, { hits: 'tam', on: 'thrall', at: 'X' })], tw: { thrall: 1 }, hero: [Do('Phá phi thuyền', 'Wreck the ship', 'X', 'suc', 5, 'N')] });
  S(7, 'ivy', 'maxTam', { mon: [M('vine', 'N', 2, 5, 3, { on: 'grab', at: 'spread', lair: 'own' })], tw: { grab: 1 }, hero: [Do('Pha thuốc diệt cây', 'Brew the plant spray', 'kitchen lab', 'tri', 5, 1, { with: ['book'], gives: 'spray' }), Kill(['vine'], { by: 'spray', sure: 1, c: 'N' })],
    foe: [Bring(['spray'], DUMP, { dump: 1 })] });
  S(8, 'banshee', 'finder', { mon: [M('banshee', 1, 8, 0, 0, { safe: 1, auto: 'roam', scream: 1, at: 'X' })], hero: [EXO({ src: { tam: ['chapel', 'crypt', 'seance', 'symbol', 'board'], tri: ['library', 'lab', 'book', 'crystal'] } })] });
  S(9, 'fiddler', 'none', { mode: 't', mon: [M('fiddler', 1, 0, 0, 0, { safe: 1, at: 'ballroom', fixed: 1 })], tw: { dance: 1 }, hero: [Do('Dập tiếng đàn', 'Silence the fiddle', 'seance', 'tam', 5, 'N', { near: 'symbol' })], foe: [Bring(['symbol'], DUMP, { dump: 1 })] });
  S(10, 'family', 'finder', { T: { gone: 1 }, mon: [M('zombie', 'H', 2, 5, 2, { at: 'X', auto: 'near', traps: 1 }), M('madman', 1, 3, 4, 4, { at: 'X', kill: 'any', hp: 3 })], tw: { traps: w('master chapel greenhouse game library attic') }, hero: [Kill(['zombie'], { trap: 1 })] });
  S(11, 'letin', 'finder', { mon: [M('specter', 2, 4, 0, 6, { hits: 'tam', kill: 'ring', phase: 1, at: 'win' }), M('madman', 1, 7, 7, 7, { at: 'X' })], tw: { spawn: { m: 'specter', every: 2, max: 5 } }, hero: [EXO()], hero2: [Kill(['specter'], { by: 'ring' })],
    aidF: [{ n: ['Mở cửa sổ', 'Open a window'], at: ['win'], once: 1, spawn: 'specter' }] });
  S(12, 'twins', 'none', { mon: [M('twin', 'N', 0, 0, 0, { twin: 1, kill: 'twin', at: 'hall', auto: 'own' })], tw: { twins: 1 }, hero: [Kill(['twin'], { by: 'crystal' })] });
  S(13, 'dream', 'minTam!', { T: { gone: 1 }, mon: [M('nightmare', 'N', 5, 4, 4, { mental: 1, kill: 'any', at: 'X' })], tw: { respawn: 'N' }, hero: [Do('Lay người đang ngủ', 'Wake the sleeper', 'X', 'suc tam', 5, 'N', { near: 'symbol' })], foe: [{ t: 'flee', n: ['Thả ác mộng ra ngoài', 'Let the nightmares out'], at: ['win', 'hall'], c: 'N' }] });
  S(14, 'stars', 'finder', { mon: [M('cultist', 'H', 4, 4, 4, { on: 'steal', at: 'foe' })], hero: [Bring(['paint'], 'seance', { c: 'N', use: 1, adj: 1, src: 'kitchen larder junk storeroom lab attic' })], foe: [{ t: 'offer', n: ['Dâng lễ vật', 'Make offerings'], at: ['seance'], c: 13 }] });
  S(15, 'dragon', 'minToc!', { mon: [M('dragon', 1, 2, 7, 6, { kill: 'any', hp: 'N', at: 'hall', breath: 1, nofar: 1 })], hero: [Kill(['dragon'])], tw: { spear: 4 },
    aid: [{ n: ['Lấy khiên', 'Take the shield'], at: w('chasm crypt'), item: 'shield' }, { n: ['Lấy giáp', 'Take the armour'], at: w('catacombs lake'), item: 'armor' }] });
  S(16, 'phantom', 'left', { mon: [M('phantom', 1, 0, 6, 5, { fixed: 1, kill: 'any', at: 'base', flees: 1, passive: 1 })], tw: { bomb: 1, lose: 'girl' }, hero: [Kill(['phantom'], { gives: 'girl' }), DOOR(6), Bring(['girl'], 'hall')], hero2: [Do('Gỡ bom', 'Defuse the bomb', 'bomb', 'tri', 7, 1, { with: ['girl'] })] });
  S(17, 'polter', 'left', { T: { gone: 0 }, mon: [M('polter', 1, 3, 4, 4, { on: 'steal', at: 'X', items: 1, noweapon: 1 })], hero: [Do('Thắp nến trừ tà', 'Light a blessed candle', 'same', 'tri', 5, 'H', { uniq: 1, eat: 'candle2', burn: 1, src2: { at: w('kitchen dining chapel gallery'), k: 'toc', need: 3 } })] });
  S(18, 'united', 'finder', { T: { imm: true, sp: 'N', st: 5, on: 'absorb' }, tw: { last: 1 }, hero: [Do('Đốt quá lò', 'Overheat the furnace', 'boiler', 'tri', 5, 1, { fire: 1 }), { t: 'burn', n: ['Để lửa bắt kịp nó', 'Let the fire reach it'], c: 1 }], foe: [{ t: 'eat', n: ['Nuốt người', 'Absorb explorers'], c: 2 }, Bring([], 'hall')] });
  S(19, 'portrait', 'left', { T: { imm: true, gallery: 1 }, hero: [Do('Vẽ đè lên tranh', 'Paint over the portrait', 'gallery', 'tri', 4, 'H', { eat: 'paint', src2: { at: w('kitchen larder junk storeroom lab attic operating') } })], hero2: [Kill('foe')], foe: [{ t: 'wreck', n: ['Phá hộp sơn', 'Destroy the paint'], thing: 'paint', c: 3 }] });
  S(20, 'bride', 'left', { mon: [M('bride', 1, 4, 0, 6, { hits: 'tam', phase: 1, kill: 0, only: 'ring', prey: 'groom', at: 'chapel' })], tw: { groom: 1 }, hero: [Do('Tìm tên chú rể', 'Learn the groom’s name', 'bedroom dining library book', 'tri', 5), Do('Tìm mộ', 'Find his grave', 'crypt', 'tri', 4), Do('Đào mộ', 'Dig him up', 'crypt', 'suc', 4, 1, { gives: 'body' }), Bring(['body', 'ring'], 'chapel')],
    foe: [{ t: 'slay', n: ['Giết người được chọn', 'Kill the chosen groom'], c: 1 }, { t: 'monAt', n: ['Làm lễ cưới', 'Hold the wedding'], mon: 'bride', at: ['chapel'], c: 3 }] });
  S(21, 'undead', 'minToc!', { mon: [M('zombie', 'N/2', 2, 4, 2, { kill: 'weapon', at: 'X' }), M('lord', 1, 2, 6, 2, { kill: 'medallion', hp: 6, dmg: 1, at: 'foe' })], tw: { rise: 1 }, hero: [Kill(['zombie'], { by: 'weapon' })], hero2: [Kill(['lord'], { by: 'medallion' })] });
  S(22, 'abyss', 'left', { tw: { collapse: { from: 0 } }, hero: [EXO()] });
  S(23, 'tentacle', 'left', { mon: [M('tentacle', 'N', 2, 4, 7, { on: 'grab', at: 'spread', lair: 'own', grow: [3, 3, 4, 4, 5, 5, 6, 7], growSp: [1, 2, 2, 2, 3, 3, 3, 3] }), M('head', 1, 0, 5, 6, { fixed: 1, kill: 'any', hp: 2, at: 'spread', wait: 'step' })], tw: { grab: 1 },
    hero: [Do('Nhìn vào quả cầu', 'Look into the ball', 'any', 'tri', 4, 1, { with: ['crystal'] }), Kill(['head'])] });
  S(24, 'bats', 'minToc', { T: { gone: 1 }, mon: [M('bat', 'N', 5, 2, 1, { on: 'latch', kill: 'any', at: 'win' })], tw: { latch: 1, spawn: { m: 'bat', every: 1, max: 8, n: 2 } }, hero: [Do('Khởi động cây đàn', 'Start the organ', 'music', 'suc', 5), Do('Đánh đàn', 'Play the organ', 'music', 'tri', 6, 1, { clears: 'bat' }), { t: 'clean', n: ['Gỡ hết dơi bám', 'Pull off every bat'], c: 1 }] });
  S(25, 'voodoo', 'maxTri', { tw: { dolls: 1, half: 1 }, hero: [{ t: 'dolls', n: ['Tìm và huỷ búp bê của mình', 'Find and destroy your own doll'], k: ['tri'], need: 4, c: 'H' }] });
  S(26, 'piper', 'left', { mon: [M('rat', 'N', 3, 3, 1, { kill: 'any', pack: 1, at: 'spread' })], tw: { spawn: { m: 'rat', every: 1, max: 9, n: 1 } }, hero: [Kill(['rat'])], hero2: [Kill('foe')], foe: [Do('Làm lễ', 'Perform the rite', 'seance', 'tam', 3, '3:5 5:4', { spawn: 'rat' })] });
  S(27, 'blob', 'maxTri!', { T: { gone: 1 }, tw: { goo: 1 }, hero: [Do('Nghiên cứu khối thịt', 'Study the blob', 'edge', 'tri', 3, 'N/2'), Do('Gom nguyên liệu', 'Gather ingredients', 'kitchen library lab operating storeroom larder wine greenhouse garden chapel game bedroom', 'tri', 3, 'N', { uniq: 1, gives: 'herb' }), Do('Ném vào khối thịt', 'Throw them in', 'edge', null, 0, 'N', { eat: 'herb' })] });
  S(28, 'solomon', 'maxTri!', { mon: [M('demonlord', 1, 2, 5, 5, { kill: 'ring', hp: 2, at: 'X', nofar: 1 }), M('demon', 1, 3, 5, 5, { at: 'X', tame: 1 }), M('demon', 1, 4, 4, 4, { at: 'X', tame: 1 }), M('demon', 1, 5, 3, 3, { at: 'X', tame: 1 })], hero: [Kill(['demonlord'], { by: 'ring' })], tw: { ringup: 3 } });
  S(29, 'giant', 'finder', { mon: [M('giant', 1, 3, 8, 3, { kill: 'torch', hp: 'N', at: 'X', plus: 2, auto: 'near', nofar: 1 })], hero: [Kill(['giant'], { by: 'torch' })], aid: [{ n: ['Lấy đuốc', 'Take a torch'], at: w('charred boiler seance kitchen'), item: 'torch', cap: 1 }, { n: ['Xô nó xuống', 'Push it off'], at: w('tower chasm'), k: ['suc'], need: 6, push: 'giant' }] });
  S(30, 'count', 'finder', { T: { vamp: 1 }, mon: [M('vampire', 1, 5, 8, 6, { hits: 'tam', on: 'drain', kill: 'spear', at: 'X', wait: 'r2', vamp: 1 }), M('vbride', 1, 4, 4, 4, { hits: 'tam', on: 'drain', kill: 'spear', at: 'X', vamp: 1 })], tw: { sunrise: 1, drain: 1 }, hero: [Kill(['vampire', 'vbride'], { by: 'spear' })], rounds: 18 });
  S(31, 'airborne', 'none', { mode: 'f', tw: { many: 1 }, hero: [Find('chute2', OMENROOMS, 'tri toc', 4, 1, { supply: 'N/2-', uniq: 1 }), Do('Nhảy dù', 'Jump', 'hall balcony tower chute rotten', 'tri tam', 4, 1, { eat: 'chute2', escape: 1 })], rounds: 14 });
  S(32, 'lost', 'maxTam', { tw: { air: 1, sum: 1 }, hero: [Do('Dùng đàn mở cổng', 'Open the way with the organ', 'music', 'tri', '3:15 4:16 5:18 6:20', 1, { plus: 1 })], aid: [{ n: ['Tra sách', 'Look it up'], at: ['library'], k: ['tri'], need: 5, plus: 2, once: 1 }, { n: ['Giải thế cờ', 'Solve the board'], at: ['game'], k: ['tam'], need: 5, plus: 2, once: 1 }, { n: ['Ngắm sao', 'Read the stars'], at: ['tower'], k: ['tri'], need: 5, plus: 2, once: 1 }],
    aidF: [{ n: ['Phá máy', 'Sabotage'], at: w('chapel game lab operating seance'), k: ['tri'], need: 4, plus: -3, once: 1 }] });
  S(33, 'invoke', 'finder', { T: { boost: 2 }, mon: [M('elder', 1, 'N', 12, 7, { at: 'foe', wait: 'foe' })], hero: [Kill('foe', { early: 1 })], hero2: [Bring(['book'], 'boiler chasm', { adj: 0 })], foe: [Do('Gọi cổ thần', 'Call the old god', 'chapel seance', 'tri', 5, 5, { lastGone: 1 })], foeThen: 1 });
  S(34, 'collars', 'hidden', { tw: { collar: 1, half: 1 }, hero: [{ t: 'unlock', n: ['Mở khoá vòng cổ', 'Unlock the collars'], thing: 'key', k: ['tri'], need: 5, at: w('attic catacombs chasm crypt boiler grave junk seance tower rotten larder vault'), c: 'N' }] });
  S(35, 'small', 'maxTri', { mon: [M('cat', '3:1 6:2', 5, 5, 4, { on: 'grab', lair: 'here', at: 'X' })], tw: { small: 1, half: 1, grab: 1 }, hero: [Find('plane', 'bedroom master storeroom attic game', 'tri', 3), Do('Khởi động máy bay', 'Start the plane', 'any', 'tri', 4, 1, { with: ['plane'] }), Bring(['plane'], 'win', { all: 1 })] });
  S(36, 'swamp', 'maxToc', { tw: { flood: 1, half: 1 }, hero: [Find('boat', 'attic'), Bring(['boat'], 'balcony tower', { all: 1 })], foe: [{ t: 'wreck', n: ['Đục thuyền', 'Smash the boat'], thing: 'boat', k: ['suc'], need: 3, c: 5 }] });
  S(37, 'chess', 'minSuc', { mon: [M('death', 1, 0, 0, 8, { safe: 1, fixed: 1, at: 'X' })], tw: { guard: 1 }, hero: [Do('Đánh cờ với Tử thần', 'Play Death', 'X', 'tri', 'chess', 1)], aid: [{ n: ['Phá ấn thiêng', 'Break a holy seal'], at: w('vault crypt lab operating game'), k: ['tam'], need: 4, seal: 1, once: 1 }] });
  S(38, 'firebats', 'minTri!', { mon: [M('firebat', 'N/2', 3, 0, 0, { safe: 1, burns: 1, at: 'X' })], tw: { spawn: { m: 'firebat', every: 1, max: 9, n: 2 } }, hero: [EXO()] });
  S(39, 'heir', 'maxToc!', { tw: { heir: 1, traps: 1 }, hero: [Bring(['spear', 'ring'], 'statuary', { who: 'heir' })], foe: [{ t: 'slay', n: ['Giết người thừa kế bí mật', 'Kill the secret heir'], heir: 1, c: 1 }] });
  S(40, 'buried', 'left', { tw: { choke: 16 }, hero: [Do('Tìm chỗ chôn', 'Find where he lies', 'base', 'tri', 3, 1, { seek: 1, board: 1 }), Do('Đào', 'Dig', 'secret', 'suc', 4, 'N')], foe: [] });
  S(41, 'unseen', 'finder', { tw: { unseen: 1 }, hero: [Kill('foe')] });
  S(42, 'statue', 'maxSuc', { T: { imm: true }, hero: [Do('Đánh thức pho tượng', 'Wake the statue', 'X', null, 0, 1, { offer: ['symbol', 'axe', 'crystal', 'book'], ally: 'statue' }), { t: 'drained', n: ['Giữ tượng cạnh kẻ phản bội', 'Keep the statue beside the traitor'], c: 1 }], foe: [{ t: 'eat', n: ['Giết một người', 'Kill an explorer'], c: 1, gives: 'body' }, Do('Mở cổng địa ngục', 'Open the gate to hell', 'catacombs chasm seance', 'tam tri', 4, 1, { eat: 'body' })], ally: M('statue', 1, 8, 8, 8, {}) });
  S(43, 'plague', 'hidden', { mon: [M('alien', 0, 4, 6, 4, { at: 'X' })], tw: { sick: 1 }, hero: [Do('Hái thuốc', 'Pick herbs', 'garden greenhouse', 'tri', 3, 1), Do('Chế huyết thanh', 'Make the serum', 'lab', 'tri', 5, 'N/2'), { t: 'dose', n: ['Tiêm cho mọi người', 'Inject everyone'], c: 'N' }] });
  S(44, 'age', 'minToc!', { tw: { age: 1 }, T: { feeds: 1 }, hero: [Do('Làm lễ hồi xuân', 'Perform the rite', 'catacombs charred crypt gallery kitchen seance tower', 'tam tri', 5, 'N', { uniq: 1 })] });
  S(45, 'ticking', 'maxTri!', { T: { fixed: 1, at: 'X' }, tw: { bombs: 1 }, hero: [Kill('foe')], rounds: 11 });
  S(46, 'feast', 'minToc', { mon: [M('cannibal', 'H', 3, 5, 4, { kill: 'any', at: 'dining' })], hero: [DOOR(5), Bring(['victim'], 'hall', { c: 'H', use: 1, src: 'attic' })], hero2: [Kill('all')], foe: [Do('Ăn thịt nạn nhân', 'Eat a prisoner', 'attic', null, 0, 'H')] });
  S(47, 'serpent', 'finder', { mon: [M('snake', 2, 1, 6, 6, { kill: 'any', hp: 'N/2', at: 'X', grows: 1, nofar: 1 })], tw: { segments: 16 }, hero: [Do('Đọc bùa làm yếu nó', 'Weaken the heads', 'mon', 'tam', 5, 2, { with: ['skull'], mon: 'snake', weaken: 5 }), Kill(['snake'])] });
  S(48, 'jack', 'left', { mon: [M('jack', 1, 3, 3, 3, { at: 'hall', back: 1, fear: 1 })], hero: [Find('blade', 'library chapel vault attic', 'tri', 3), Do('Nghiên cứu lưỡi dao', 'Study the blade', 'any', 'suc tri', 5, 'N', { with: ['blade'] }), Kill(['jack'], { by: 'blade' })] });
  S(49, 'astral', 'maxTri', { mon: [M('astral', 1, 3, 0, 5, { hits: 'tam', kill: 'mind', hp: 'N/2', at: 'foe', nostun: 1 })], tw: { souls: 1 }, hero: [Kill(['astral'], { mind: 1 })], foe: [{ t: 'possess', n: ['Chiếm một thân xác', 'Take over a body'], at: ['X'], need: 5, c: 'N' }] });
  S(50, 'treasure', 'none', { mode: 'f', tw: { hunt: 1 }, hero: [{ t: 'hunt', n: ['Tìm kho báu', 'Find the treasure'], k: ['tri'], need: 16, c: 1 }], rounds: 16 });

  const RO = ['abandoned', 'balcony', 'catacombs', 'charred', 'dining', 'boiler', 'gallery', 'gym', 'junk', 'kitchen', 'master', 'seance', 'servants'];
  const TABLE = {
    bite: [18, 24, 4, 24, 24, 4, 18, 35, 4, 18, 35, 26, 35],
    book: [7, 7, 7, 33, 3, 33, 3, 29, 33, 3, 29, 50, 29],
    crystal: [12, 32, 23, 23, 27, 32, 19, 12, 27, 23, 27, 32, 12],
    dog: [38, 5, 46, 38, 5, 38, 19, 46, 46, 46, 5, 50, 5],
    girl: [1, 16, 1, 30, 16, 30, 19, 1, 1, 16, 16, 26, 30],
    symbol: [9, 6, 13, 13, 6, 13, 22, 22, 9, 22, 6, 26, 9],
    madman: [45, 11, 10, 31, 45, 10, 10, 11, 11, 31, 10, 45, 31],
    mask: [42, 25, 25, 48, 42, 42, 25, 22, 25, 32, 35, 14, 42],
    medallion: [49, 49, 49, 44, 21, 36, 36, 21, 44, 36, 44, 14, 21],
    ring: [28, 20, 41, 20, 20, 28, 41, 41, 17, 41, 20, 26, 28],
    skull: [34, 47, 37, 47, 37, 34, 37, 47, 17, 37, 47, 14, 34],
    spear: [43, 39, 43, 15, 39, 15, 15, 43, 17, 39, 43, 50, 15],
    board: [48, 2, 48, 8, 40, 2, 8, 48, 40, 2, 2, 40, 8]
  };
  const pick = (omen, room) => { const i = RO.indexOf(room); return TABLE[omen] && i >= 0 ? TABLE[omen][i] : null; };
  const api = { LIST: L, TABLE, ROOMS: RO, pick };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NhaMaStories = api;
})(this);
