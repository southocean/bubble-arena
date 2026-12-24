/* Nhà Ma: what is in the box. Every text is [Vietnamese, English]. Read by the engine (rules) and the screens (words).
   Follows Betrayal at House on the Hill (2nd edition): the same rooms, items, omens and events do the same things; words are our own.
   Traits: toc (Speed) · suc (Might) · tam (Sanity) · tri (Knowledge). A die is 0, 1 or 2.
   Effects (eff): up/dn {trait: steps} · any ±n (best/worst trait) · phys/ment n points · pd/md n dice of damage (body / mind) · item n ·
   lose 1 · heal [traits] back to start · to room | 'rand' | 'new0'..'new2' (a new room on that floor) | 'floor' (3 dice pick one) ·
   all / near / low (basement) / out (rooms with a window): eff for each of them · trap (stuck until Might 4+) · tok (stays in the room) ·
   link: a way that stays · status: dirt, dark · special words handled by name in engine.js. */
(function (root) {
  'use strict';
  const TRAIT = { toc: ['Tốc độ', 'Speed'], suc: ['Sức mạnh', 'Might'], tam: ['Tinh thần', 'Sanity'], tri: ['Trí tuệ', 'Knowledge'] };
  const FLOOR = [['Tầng hầm', 'Basement'], ['Tầng trệt', 'Ground floor'], ['Tầng lầu', 'Upstairs']];
  // tracks: 8 steps, low to high, and where each hero starts; under the first step is the skull
  const HEROES = {
    doctor: { name: ['Bác sĩ', 'Doctor'], toc: [[2, 3, 3, 4, 4, 5, 5, 6], 3], suc: [[2, 3, 3, 4, 4, 5, 6, 6], 2], tam: [[1, 3, 3, 4, 5, 5, 6, 7], 2], tri: [[3, 4, 5, 5, 6, 6, 7, 8], 2] },
    grandma: { name: ['Bà nội', 'Grandma'], toc: [[2, 2, 3, 3, 4, 4, 5, 6], 3], suc: [[2, 2, 3, 3, 4, 4, 5, 5], 2], tam: [[4, 4, 5, 5, 6, 6, 7, 8], 3], tri: [[2, 3, 4, 4, 5, 5, 6, 6], 3] },
    kid: { name: ['Nhóc', 'Kid'], toc: [[3, 4, 5, 5, 6, 6, 7, 8], 2], suc: [[2, 3, 3, 3, 4, 4, 5, 6], 3], tam: [[2, 3, 4, 4, 5, 5, 6, 7], 2], tri: [[1, 2, 3, 3, 4, 5, 5, 6], 3] },
    monk: { name: ['Sư thầy', 'Monk'], toc: [[2, 3, 3, 4, 4, 5, 5, 6], 2], suc: [[2, 3, 4, 4, 5, 5, 6, 7], 2], tam: [[3, 4, 5, 6, 6, 7, 7, 8], 2], tri: [[2, 3, 3, 4, 4, 5, 6, 6], 2] },
    photographer: { name: ['Thợ ảnh', 'Photographer'], toc: [[2, 3, 4, 4, 5, 5, 6, 7], 3], suc: [[2, 2, 3, 4, 4, 5, 5, 6], 2], tam: [[2, 3, 3, 4, 5, 5, 6, 6], 3], tri: [[2, 3, 4, 5, 5, 6, 6, 7], 2] },
    student: { name: ['Học sinh', 'Student'], toc: [[3, 3, 4, 4, 5, 6, 6, 7], 3], suc: [[2, 3, 4, 4, 5, 5, 6, 7], 3], tam: [[2, 2, 3, 4, 4, 5, 5, 6], 3], tri: [[2, 3, 4, 4, 5, 5, 6, 7], 3] }
  };
  /* Rooms. fl: floors (0 basement, 1 ground, 2 upstairs) · d: doors before turning · card: omen | event | item · win: has a window ·
     end: ending a turn here (hero: once each) · leave: a roll to walk out · enter: when you walk in (first: only who opens it) ·
     act: a button here (lim: hero once each, turn, game) · go: ways that are not doors. txt says it all in one line. */
  const A = (vi, en, lim, o) => Object.assign({ name: [vi, en], lim }, o);
  const R = (vi, en, fl, d, card, o, tv, te) => Object.assign({ n: [vi, en], fl, d, card: card || null, txt: tv ? [tv, te] : null }, o);
  const ROOMS = {
    hall: R('Sảnh', 'Entrance hall', [1], 'new', 0, {}, 'Cửa chính đã khoá chặt.', 'The front door is locked tight.'),
    foyer: R('Hành lang chính', 'Foyer', [1], 'nesw', 0, { go: ['stairsup'] }, 'Tìm được cầu thang hầm thì xuống hầm từ đây.', 'Leads down once the basement stairs are found.'),
    stairs: R('Cầu thang lớn', 'Grand staircase', [1], 'esw', 0, { go: ['landing'] }, 'Lên lầu: 1 bước.', 'Upstairs: 1 step.'),
    landing: R('Đầu cầu thang', 'Upper landing', [2], 'nesw', 0, { go: ['stairs'] }, 'Xuống tầng trệt: 1 bước.', 'Down to the ground floor: 1 step.'),
    cellar: R('Đáy hầm', 'Basement landing', [0], 'nesw', 0, {}, 'Rơi xuống hầm là rơi vào đây. Muốn lên: tìm cầu thang hầm.', 'Where you land when you fall. To get out, find the basement stairs.'),
    stairsup: R('Cầu thang hầm', 'Basement stairs', [0], 'ns', 0, { go: ['foyer'] }, 'Lên Hành lang chính: 1 bước.', 'Up to the foyer: 1 step.'),
    abandoned: R('Phòng bỏ hoang', 'Abandoned room', [0, 1], 'nesw', 'omen', {}),
    balcony: R('Ban công', 'Balcony', [2], 'ns', 'omen', { win: 1 }),
    catacombs: R('Hầm sọ', 'Catacombs', [0], 'ns', 'omen', { leave: { k: 'tam', need: 6, eff: {} } }, 'Đi ra: Tinh thần 6+, trượt thì đứng lại.', 'Leaving: Sanity 6+, or stay put.'),
    charred: R('Phòng cháy', 'Charred room', [1, 2], 'nesw', 'omen', {}),
    dining: R('Phòng ăn', 'Dining room', [1], 'ne', 'omen', { win: 1 }),
    boiler: R('Phòng lò', 'Furnace room', [0], 'nsw', 'omen', { end: { eff: { phys: 1 } } }, 'Hết lượt ở đây: mất 1 nấc thân thể.', 'End your turn here: 1 physical damage.'),
    gallery: R('Phòng tranh', 'Gallery', [2], 'ns', 'omen', { act: A('Nhảy xuống Phòng khiêu vũ', 'Jump to the ballroom', 'turn', { need1: 'ballroom', ok: { pd: 1, to: 'ballroom' } }) }, 'Nhảy xuống Phòng khiêu vũ (nếu đã mở): dính 1 viên sát thương.', 'Jump to the ballroom (once found): 1 die of damage.'),
    gym: R('Phòng tập', 'Gymnasium', [0, 2], 'es', 'omen', { end: { hero: 1, eff: { up: { toc: 1 } } } }, 'Hết lượt ở đây: +1 Tốc độ. Mỗi người 1 lần.', 'End your turn here: +1 Speed. Once each.'),
    junk: R('Phòng đồ bỏ', 'Junk room', [0, 1, 2], 'nesw', 'omen', { leave: { k: 'suc', need: 3, eff: { dn: { toc: 1 } }, pass: 1 } }, 'Đi ra: Sức mạnh 3+, trượt −1 Tốc độ.', 'Leaving: Might 3+, or lose 1 Speed.'),
    kitchen: R('Bếp', 'Kitchen', [0, 1], 'nw', 'omen', {}),
    master: R('Phòng ngủ lớn', 'Master bedroom', [2], 'nw', 'omen', { win: 1 }),
    seance: R('Phòng ngôi sao', 'Pentagram chamber', [0], 'e', 'omen', { leave: { k: 'tri', need: 4, eff: { dn: { tam: 1 } }, pass: 1 } }, 'Đi ra: Trí tuệ 4+, trượt −1 Tinh thần.', 'Leaving: Knowledge 4+, or lose 1 Sanity.'),
    servants: R('Phòng gia nhân', 'Servants’ quarters', [0, 2], 'nesw', 'omen', {}),
    attic: R('Gác xép', 'Attic', [2], 's', 'event', { leave: { k: 'toc', need: 3, eff: { dn: { suc: 1 } }, pass: 1 } }, 'Đi ra: Tốc độ 3+, trượt −1 Sức mạnh.', 'Leaving: Speed 3+, or lose 1 Might.'),
    ballroom: R('Phòng khiêu vũ', 'Ballroom', [1], 'nesw', 'event', {}),
    bedroom: R('Phòng ngủ', 'Bedroom', [2], 'ew', 'event', { win: 1 }),
    chapel: R('Phòng thờ', 'Chapel', [1, 2], 'n', 'event', { win: 1, end: { hero: 1, eff: { up: { tam: 1 } } } }, 'Hết lượt ở đây: +1 Tinh thần. Mỗi người 1 lần.', 'End your turn here: +1 Sanity. Once each.'),
    greenhouse: R('Nhà kính', 'Conservatory', [1, 2], 'n', 'event', {}),
    crypt: R('Hầm mộ', 'Crypt', [0], 'n', 'event', { end: { eff: { ment: 1 } } }, 'Hết lượt ở đây: mất 1 nấc tinh thần.', 'End your turn here: 1 mental damage.'),
    game: R('Phòng cờ', 'Game room', [0, 1, 2], 'nes', 'event', {}),
    garden: R('Vườn', 'Gardens', [1], 'ns', 'event', { win: 1 }),
    grave: R('Nghĩa địa', 'Graveyard', [1], 's', 'event', { win: 1, leave: { k: 'tam', need: 4, eff: { dn: { tri: 1 } }, pass: 1 } }, 'Đi ra: Tinh thần 4+, trượt −1 Trí tuệ.', 'Leaving: Sanity 4+, or lose 1 Knowledge.'),
    library: R('Thư viện', 'Library', [1, 2], 'sw', 'event', { end: { hero: 1, eff: { up: { tri: 1 } } } }, 'Hết lượt ở đây: +1 Trí tuệ. Mỗi người 1 lần.', 'End your turn here: +1 Knowledge. Once each.'),
    music: R('Phòng đàn', 'Organ room', [0, 1, 2], 'sw', 'event', {}),
    patio: R('Hiên sau', 'Patio', [1], 'nsw', 'event', { win: 1 }),
    lab: R('Phòng nghiên cứu', 'Research laboratory', [0, 2], 'ns', 'event', {}),
    statuary: R('Hành lang tượng', 'Statuary corridor', [0, 1, 2], 'ns', 'event', {}),
    tower: R('Tháp', 'Tower', [2], 'ew', 'event', { win: 1, leave: { k: 'suc', need: 3, eff: {} } }, 'Đi ra: Sức mạnh 3+, trượt thì đứng lại.', 'Leaving: Might 3+, or stay put.'),
    lake: R('Hồ ngầm', 'Underground lake', [0], 'ne', 'event', {}),
    bloody: R('Phòng máu', 'Bloody room', [0, 1, 2], 'nesw', 'item', {}),
    larder: R('Kho lương thực', 'Larder', [0], 'ns', 'item', { end: { hero: 1, eff: { up: { suc: 1 } } } }, 'Hết lượt ở đây: +1 Sức mạnh. Mỗi người 1 lần.', 'End your turn here: +1 Might. Once each.'),
    operating: R('Phòng mổ', 'Operating laboratory', [0, 2], 'es', 'item', {}),
    storeroom: R('Nhà kho', 'Storeroom', [0, 2], 'n', 'item', {}),
    wine: R('Hầm rượu', 'Wine cellar', [0], 'ns', 'item', {}),
    chasm: R('Vực nứt', 'Chasm', [0], 'ew', 0, { leave: { k: 'toc', need: 3, eff: {} } }, 'Đi ra: Tốc độ 3+, trượt thì đứng lại.', 'Leaving: Speed 3+, or stay put.'),
    chute: R('Ống đổ than', 'Coal chute', [1], 'n', 0, { enter: { eff: { to: 'cellar' } } }, 'Bước vào là trượt thẳng xuống Đáy hầm.', 'Step in and you slide to the basement landing.'),
    rotten: R('Phòng sập sàn', 'Collapsed room', [1, 2], 'nesw', 0, { enter: { first: 1, k: 'toc', need: 5, eff: { pd: 1, to: 'new0' } }, act: A('Nhảy xuống lỗ', 'Jump down the hole', 'turn', { ok: { pd: 1, to: 'new0' } }) }, 'Người mở phòng: Tốc độ 5+, trượt thì rơi xuống hầm, dính 1 viên sát thương.', 'Whoever opens it: Speed 5+, or fall to the basement for 1 die of damage.'),
    creaky: R('Hành lang kẽo kẹt', 'Creaky hallway', [0, 1, 2], 'nesw', 0, {}),
    dusty: R('Hành lang bụi', 'Dusty hallway', [0, 1, 2], 'nesw', 0, {}),
    lift: R('Thang máy ma', 'Mystic elevator', [0, 1, 2], 'n', 0, { act: A('Bấm thang máy', 'Ride', 'turn', { lift: 1 }) }, 'Gieo 2 viên: 4 tuỳ nhà chọn, 3 lầu, 2 trệt, 1 hầm, 0 rơi xuống hầm dính 1 viên sát thương. Cả phòng dời theo.', 'Roll 2 dice: 4 the house picks, 3 upstairs, 2 ground, 1 basement, 0 a crash there for 1 die. The whole room moves.'),
    vault: R('Két sắt', 'Vault', [0, 2], 'n', 0, { act: A('Mở két', 'Crack the vault', 'game', { k: 'tri', need: 6, ok: { item: 2 }, no: {} }) }, 'Mở két: Trí tuệ 6+ được 2 đồ vật. Mở được 1 lần.', 'Crack it: Knowledge 6+ gives 2 items. Opens once.')
  };
  /* Things you carry. atk/def: extra dice in a fight · up/dn: steps while you hold it · guard: soaks 1 physical damage a hit ·
     far: hits the next room, Speed against Speed · keep: cannot be given, dropped or stolen · roll: a button while a roll waits
     (add n to the total, set the total, dice n for cost) · re: a button after the roll (blank dice again, or one die) ·
     use: a button on your turn (gone after use unless again). */
  const I = (vi, en, tv, te, o) => Object.assign({ n: [vi, en], txt: [tv, te] }, o);
  const ITEMS = {
    adrenaline: I('Ống adrenaline', 'Adrenaline shot', 'Dùng 1 lần khi gieo: +4 vào tổng', 'Once, when rolling: +4 to the total', { roll: { add: 4 } }),
    amulet: I('Bùa cổ', 'Amulet of the ages', '+1 mọi chỉ số. Mất bùa: −3 mọi chỉ số', '+1 to every trait. Lose it: −3 to every trait', { up: { toc: 1, suc: 1, tam: 1, tri: 1 }, curse: 3 }),
    feather: I('Lông thiên thần', 'Angel feather', 'Dùng 1 lần khi gieo: tổng thành 8', 'Once, instead of rolling: the total is 8', { roll: { set: 8 } }),
    armor: I('Áo giáp', 'Armour', 'Mỗi đòn vào thân giảm 1. Không bị giật', '1 less physical damage a hit. Cannot be stolen', { guard: 1, nosteal: 1 }),
    axe: I('Rìu', 'Axe', 'Tấn công: +1 viên', 'Attacks: +1 die', { atk: 1, weapon: 1 }),
    bell: I('Chuông', 'Bell', '+1 Tinh thần. Lắc: Tinh thần 5+ thì đồng đội tới gần 1 phòng, trượt thì quái tới gần', '+1 Sanity. Ring it: Sanity 5+ brings friends a room closer, a miss brings the monsters', { up: { tam: 1 }, use: { again: 1, haunt: 1, k: 'tam', bell: 1 } }),
    dagger: I('Dao khát máu', 'Blood dagger', 'Tấn công: +3 viên, mỗi lần mất 1 Tốc độ', 'Attacks: +3 dice, each costs 1 Speed', { atk: 3, cost: 'toc', weapon: 1, nogive: 1 }),
    bottle: I('Chai lạ', 'Strange bottle', 'Sau ma ám, uống 1 lần: gieo 3 viên, hên xui', 'After the haunt, drink once: roll 3 dice, good luck', { use: { haunt: 1, d: 3, bottle: 1 } }),
    candle: I('Cây nến', 'Candle', 'Gieo cho biến cố: +1 viên. Đủ Chuông, Sách, Nến: +2 mọi chỉ số', 'Event rolls: +1 die. With Bell and Book: +2 to every trait', { ev: 1 }),
    dice: I('Xúc xắc đen', 'Dark dice', 'Mỗi lượt gieo 3 viên: tổng càng cao càng lợi, 0 là thảm hoạ', 'Once a turn roll 3 dice: high is good, 0 is a disaster', { use: { again: 1, d: 3, dark: 1 } }),
    dynamite: I('Thuốc nổ', 'Dynamite', 'Ném sang phòng bên, 1 lần: ai ở đó gieo Tốc độ 5+, trượt mất 4 nấc thân thể', 'Throw it next door, once: all there roll Speed 5+ or take 4 damage', { use: { haunt: 1, boom: 1 } }),
    salve: I('Dầu xoa', 'Healing salve', 'Dùng 1 lần: Tốc độ và Sức mạnh của 1 người ở đây về mức đầu', 'Once: someone here gets Speed and Might back to start', { use: { heal: ['toc', 'suc'] } }),
    idol: I('Tượng đá', 'Idol', 'Mỗi lượt 1 lần khi gieo: mất 1 Tinh thần, +2 viên', 'Once a turn when rolling: lose 1 Sanity for +2 dice', { roll: { dice: 2, cost: 'tam', again: 1 } }),
    stone: I('Đá may mắn', 'Lucky stone', 'Dùng 1 lần sau khi gieo: gieo lại mọi viên 0', 'Once, after rolling: roll every blank again', { re: 'all' }),
    medkit: I('Hộp cứu thương', 'Medical kit', 'Mỗi lượt: Trí tuệ 4+ hồi 1 nấc thân thể cho 1 người ở đây, 6+ hồi 2, 8+ hồi 3', 'Once a turn: Knowledge 4+ heals 1 body step for someone here, 6+ 2, 8+ 3', { use: { again: 1, k: 'tri', med: 1 } }),
    musicbox: I('Hộp nhạc', 'Music box', 'Mở hoặc đóng: khi mở, ai ở chung phòng cần Tinh thần 4+, trượt thì mất lượt', 'Open or shut it: while open, anyone here needs Sanity 4+ or loses the turn', { use: { again: 1, box: 1 } }),
    gloves: I('Găng móc túi', 'Pickpocket’s gloves', 'Dùng 1 lần: lấy 1 món của người cùng phòng', 'Once: take an item from someone here', { use: { pick: 1 } }),
    puzzle: I('Hộp bí ẩn', 'Puzzle box', 'Mỗi lượt: Trí tuệ 6+ thì mở được, lấy 2 đồ vật', 'Once a turn: Knowledge 6+ opens it for 2 items', { use: { again: 1, k: 'tri', puzzle: 1 } }),
    foot: I('Chân thỏ', 'Rabbit’s foot', 'Mỗi lượt gieo lại được 1 viên', 'Once a turn roll one die again', { re: 'one' }),
    gun: I('Súng lục', 'Revolver', 'Bắn bằng Tốc độ +1 viên, tới được phòng bên. Trượt không bị thương', 'Shoot with Speed +1 die, even next door. Missing never hurts you', { far: 1, atk: 1, weapon: 1 }),
    sacrifice: I('Dao hiến tế', 'Sacrificial dagger', 'Tấn công: +3 viên, nhưng con dao đòi trả giá', 'Attacks: +3 dice, but the knife wants its price', { atk: 3, price: 1, weapon: 1 }),
    salts: I('Muối ngửi', 'Smelling salts', 'Dùng 1 lần: Trí tuệ của 1 người ở đây về mức đầu', 'Once: someone here gets Knowledge back to start', { use: { heal: ['tri'] } })
  };
  const OMENS = {
    bite: I('Vết cắn', 'Bite', 'Có gì đó cắn bạn: 4 viên đánh vào Sức mạnh', 'Something bites: 4 dice against your Might', { keep: 1, bite: 1 }),
    book: I('Quyển sách', 'Book', '+2 Trí tuệ', '+2 Knowledge', { up: { tri: 2 } }),
    crystal: I('Quả cầu pha lê', 'Crystal ball', 'Sau ma ám, mỗi lượt: Trí tuệ 4+ thì chọn được đồ vật kế tiếp, trượt −1 Tinh thần', 'After the haunt, once a turn: Knowledge 4+ sets up the next item, a miss costs 1 Sanity', { use: { again: 1, haunt: 1, k: 'tri', crystal: 1 } }),
    dog: I('Con chó', 'Dog', '+1 Sức mạnh, +1 Tinh thần. Mỗi lượt nhặt giúp đồ rơi trong 6 phòng', '+1 Might, +1 Sanity. Fetches a dropped item within 6 rooms', { up: { suc: 1, tam: 1 }, keep: 1, pal: 1, use: { again: 1, fetch: 1 } }),
    girl: I('Bé gái', 'Girl', '+1 Tinh thần, +1 Trí tuệ', '+1 Sanity, +1 Knowledge', { up: { tam: 1, tri: 1 }, keep: 1, pal: 1 }),
    symbol: I('Thánh vật', 'Holy symbol', '+2 Tinh thần', '+2 Sanity', { up: { tam: 2 } }),
    madman: I('Kẻ điên', 'Madman', '+2 Sức mạnh, −1 Tinh thần', '+2 Might, −1 Sanity', { up: { suc: 2 }, dn: { tam: 1 }, keep: 1, pal: 1 }),
    mask: I('Mặt nạ', 'Mask', 'Mỗi lượt: Tinh thần 4+ để đeo hoặc tháo. Đeo: +2 Trí tuệ, −2 Tinh thần', 'Once a turn: Sanity 4+ to put on or take off. Worn: +2 Knowledge, −2 Sanity', { use: { again: 1, k: 'tam', mask: 1 } }),
    medallion: I('Mặt dây chuyền', 'Medallion', 'Không sợ Phòng ngôi sao, Hầm mộ, Nghĩa địa', 'The Pentagram chamber, Crypt and Graveyard cannot hurt you', { calm: 1 }),
    ring: I('Chiếc nhẫn', 'Ring', 'Đánh bằng Tinh thần, gây thương tổn tinh thần', 'Attack with Sanity for mental damage', { mind: 1, weapon: 1 }),
    skull: I('Đầu lâu', 'Skull', 'Thương tổn tinh thần chuyển được sang thân thể', 'Mental damage can go to your body instead', { shift: 1 }),
    spear: I('Ngọn giáo', 'Spear', 'Tấn công: +2 viên', 'Attacks: +2 dice', { atk: 2, weapon: 1 }),
    board: I('Bàn cầu cơ', 'Spirit board', 'Mỗi lượt, trước khi đi: xem phòng kế tiếp là gì', 'Once a turn, before moving: see what the next room is', { use: { again: 1, peek: 1 } })
  };
  // things that only exist inside a story; art: borrowed picture
  const Q = (vi, en, art) => ({ n: [vi, en], quest: 1, art });
  const QUEST = {
    mandrake: Q('Rễ nhân sâm quỷ', 'Mandrake root', 'mandrake'), bones: Q('Bộ xương', 'Bones', 'bones'), paint: Q('Hộp sơn', 'Can of paint', 'paint'), torch: Q('Đuốc', 'Torch', 'torch'),
    plane: Q('Máy bay đồ chơi', 'Toy plane', 'plane'), boat: Q('Thuyền nhỏ', 'Rowboat', 'boat'), chute2: Q('Dù', 'Parachute', 'parachute'), key: Q('Chìa khoá vòng cổ', 'Collar key', 'collarkey'),
    clue: Q('Manh mối', 'Clue', 'clue'), silver: Q('Đạn bạc', 'Silver bullets', 'gun'), spray: Q('Thuốc diệt cây', 'Plant spray', 'bottle'), serum: Q('Huyết thanh', 'Serum', 'adrenaline'),
    body: Q('Cái xác', 'Body', 'skull'), victim: Q('Nạn nhân', 'Victim', 'girl'), herb: Q('Nguyên liệu', 'Ingredient', 'mandrake'), shield: Q('Khiên cổ', 'Old shield', 'shield'), candle2: Q('Nến trừ tà', 'Blessed candle', 'candle'), blade: Q('Lưỡi dao nguyền', 'Cursed blade', 'sacrifice')
  };
  /* Events: roll the trait (the best of k) or d plain dice, and the first line you reach counts. Without either it just happens. */
  const E = (vi, en, tv, te, k, out) => ({ n: [vi, en], txt: [tv, te], k: Array.isArray(k) ? k : null, d: typeof k === 'number' ? k : 0, out });
  const EVENTS = {
    hope: E('Chút hy vọng', 'A little hope', 'Căn phòng này ấm. Bạn không hiểu vì sao.', 'This room is warm. You cannot say why.', null, [[0, { tok: 'bless' }]]),
    angry: E('Kẻ giận dữ', 'Something angry', 'Nó lao ra khỏi bức tường, gào tên bạn.', 'It comes out of the wall screaming your name.', ['toc'], [[5, { up: { toc: 1 } }], [2, { md: 1 }], [0, { pd: 1, md: 1 }]]),
    vision: E('Ảo giác máu', 'Seeing red', 'Tường rỉ máu. Tay bạn cũng vậy. Ai đang đứng cạnh?', 'The walls bleed. So do your hands. Who is that beside you?', ['tam'], [[4, { up: { tam: 1 } }], [2, { dn: { tam: 1 } }], [0, { rage: 1 }]]),
    burning: E('Người bốc cháy', 'Man on fire', 'Một người đang cháy đi ngang qua, hỏi giờ.', 'A man on fire walks by and asks for the time.', ['tam'], [[4, { up: { tam: 1 } }], [2, { to: 'hall' }], [0, { pd: 1, md: 1 }]]),
    closet: E('Cánh cửa tủ', 'The closet door', 'Cửa tủ hé ra. Đủ rộng cho một bàn tay.', 'The closet door opens, just wide enough for a hand.', null, [[0, { tok: 'closet' }]]),
    crawl: E('Côn trùng', 'Crawling things', 'Chúng bò ra từ tay áo bạn. Có cả ngàn con.', 'They come out of your sleeve. Thousands.', ['tam'], [[5, { up: { tam: 1 } }], [1, { dn: { tam: 1 } }], [0, { dn: { tam: 2 } }]]),
    puppet: E('Búp bê cầm dao', 'Doll with a knife', 'Con búp bê không ngồi ở đó lúc nãy.', 'That doll was not sitting there before.', null, [[0, { hit: 4 }]]),
    debris: E('Trần sập', 'Falling plaster', 'Một tiếng rắc trên đầu.', 'A crack overhead.', ['toc'], [[3, { up: { toc: 1 } }], [1, { pd: 1, trap: 1 }], [0, { pd: 2, trap: 1 }]]),
    sounds: E('Tiếng động lạ', 'Noises', 'Một đứa bé khóc. Kính vỡ. Rồi im.', 'A baby crying. Breaking glass. Then nothing.', 6, [['omens', { up: { tam: 1 } }], [0, { md: 1 }]]),
    drip: E('Tí tách', 'Dripping', 'Tí tách. Tí tách. Bạn không nghĩ được gì khác.', 'Drip. Drip. You cannot think of anything else.', null, [[0, { tok: 'drip' }]]),
    footsteps: E('Tiếng bước chân', 'Footsteps', 'Dấu chân tự hiện trên bụi, tiến về phía bạn.', 'Footprints appear in the dust, coming your way.', 2, [[4, { near: { up: { suc: 1 } } }], [3, { up: { suc: 1 } }], [2, { dn: { tam: 1 } }], [1, { dn: { toc: 1 } }], [0, { all: { any: -1 } }]]),
    funeral: E('Đám tang', 'A funeral', 'Quan tài mở nắp. Người nằm trong đó là bạn.', 'The coffin is open. You are in it.', ['tam'], [[4, { up: { tam: 1 } }], [2, { dn: { tam: 1 } }], [0, { dn: { tam: 1, suc: 1 }, to: 'grave' }]]),
    dirt: E('Đất mộ', 'Grave dirt', 'Phòng phủ một lớp đất. Nó bám vào da bạn, và nó ăn.', 'Soil covers the room. It sticks to your skin, and it eats.', ['suc'], [[4, { up: { suc: 1 } }], [0, { status: 'dirt' }]]),
    keeper: E('Ông làm vườn', 'The gardener', 'Ông lão cầm xẻng đã chết ba mươi năm. Trông ông vẫn bực.', 'The old man with the shovel died thirty years ago. He still looks annoyed.', ['tri'], [[4, { item: 1 }], [0, { hit: 4 }]]),
    hanged: E('Những người treo cổ', 'The hanging men', 'Ba sợi dây đung đưa. Một sợi còn trống.', 'Three ropes swinging. One is empty.', null, [[0, { four: 1 }]]),
    shriek: E('Tiếng thét', 'A shriek', 'Khởi đầu như tiếng thì thầm. Kết thúc trong xương bạn.', 'It starts as a whisper. It ends in your bones.', null, [[0, { every: { k: 'tam', out: [[4, {}], [1, { md: 1 }], [0, { md: 2 }]] } }]]),
    mirrorgive: E('Người trong gương', 'You, in the mirror', 'Bạn trong gương viết lên kính: cầm lấy, sẽ cần đấy.', 'Your reflection writes on the glass: take this, you will need it.', null, [[0, { item: 1 }]]),
    mirrortake: E('Gương đòi trả', 'The mirror wants it back', 'Bạn trong gương chìa tay ra. Bạn biết phải đưa gì.', 'Your reflection holds out a hand. You know what to give.', null, [[0, { trade: 1 }]]),
    fate: E('Định mệnh', 'Meant to be', 'Bạn thấy trước đúng một khoảnh khắc.', 'You see exactly one moment before it happens.', 4, [[0, { save: 1 }]]),
    jonah: E('Hai đứa trẻ', 'Two boys', 'Hai đứa bé giành nhau một cái hộp. Một đứa quay sang bạn.', 'Two boys fight over a box. One of them turns to you.', null, [[0, { jonah: 1 }]]),
    blackout: E('Mất đèn', 'Lights out', 'Đèn pin tắt ngóm. Đừng lo, trong này còn có người khác.', 'Your torch dies. Do not worry, there are others in here.', null, [[0, { status: 'dark' }]]),
    safe: E('Két sau tranh', 'Safe behind the painting', 'Sau bức chân dung là một cái két. Có gài bẫy, chắc chắn.', 'Behind the portrait is a safe. Trapped, obviously.', null, [[0, { tok: 'safe' }]]),
    mists: E('Sương trong tường', 'Mist from the walls', 'Sương tràn vào tầng hầm. Trong sương có mặt người.', 'Mist fills the basement. There are faces in it.', null, [[0, { every: { fl: 0, k: 'tam', out: [[4, {}], [1, { md: 1 }], [0, { md: 2 }]] } }]]),
    slide: E('Sàn nghiêng', 'The floor tips', 'Sàn dưới chân dựng thành cầu trượt.', 'The floor under you becomes a slide.', ['suc'], [[5, { slide: 1 }], [0, { slide: 1, pd: 1 }]]),
    nightview: E('Bóng đôi ngoài vườn', 'Couple in the garden', 'Qua cửa sổ, một đôi mặc đồ xưa đang đi dạo. Họ không có bóng.', 'Through the window a couple in old clothes stroll by. They cast no shadow.', ['tri'], [[5, { up: { tri: 1 } }], [0, {}]]),
    phonecall: E('Điện thoại reo', 'The phone rings', 'Giọng bà cụ ngọt ngào. Bà gọi đúng tên ở nhà của bạn.', 'A sweet old lady. She knows the name only your mother uses.', 2, [[4, { up: { tam: 1 } }], [3, { up: { tri: 1 } }], [1, { md: 1 }], [0, { pd: 2 }]]),
    possess: E('Nhập', 'Possession', 'Cái bóng trên tường nhấc tay. Tay bạn nhấc theo.', 'The shadow on the wall lifts its arm. Yours follows.', ['toc', 'suc', 'tam', 'tri'], [[4, { best: 1 }], [0, { sink: 1 }]]),
    wall: E('Tường xoay', 'Turning wall', 'Bạn tựa vào tường. Bức tường xoay sang phía bên kia.', 'You lean on the wall. It turns, with you on it.', null, [[0, { link: 'same' }]]),
    rotting: E('Mùi thối', 'Something rotten', 'Mùi này là mùi thịt, và nó đang ở rất gần.', 'That smell is meat, and it is very close.', ['tam'], [[5, { up: { tam: 1 } }], [2, { dn: { suc: 1 } }], [1, { dn: { suc: 1, toc: 1 } }], [0, { dn: { toc: 1, suc: 1, tam: 1, tri: 1 } }]]),
    passage: E('Lối đi bí mật', 'Secret passage', 'Một mảng tường mở ra. Gió từ một phòng khác.', 'Part of the wall swings open. The draught is from another room.', 3, [[0, { link: 'floor' }]]),
    hiddenstairs: E('Cầu thang giấu', 'Hidden stairs', 'Tiếng lạch cạch. Một cầu thang chưa từng có ở đây.', 'A clatter. A staircase that was never here.', null, [[0, { link: 'other' }]]),
    gale: E('Gió rít', 'The wind screams', 'Gió đập vào mọi phòng có cửa sổ.', 'The wind hits every room with a window.', null, [[0, { every: { win: 1, k: 'suc', out: [[5, {}], [3, { pd: 1 }], [1, { md: 1 }], [0, { pd: 1, lose: 1 }]] } }]]),
    silence: E('Im bặt', 'Dead quiet', 'Dưới hầm, cả tiếng thở cũng tắt.', 'In the basement even breathing makes no sound.', null, [[0, { every: { fl: 0, k: 'tam', out: [[4, {}], [1, { md: 1 }], [0, { md: 2 }]] } }]]),
    skeletons: E('Hai bộ xương', 'Two skeletons', 'Mẹ và con, vẫn ôm nhau.', 'Mother and child, still holding on.', null, [[0, { md: 1, tok: 'bones' }]]),
    smoke: E('Khói', 'Smoke', 'Khói cuộn quanh bạn. Bạn lau nước mắt, khói vẫn còn đó.', 'Smoke curls around you. You wipe your eyes. It stays.', null, [[0, { tok: 'smoke' }]]),
    hidden: E('Có gì giấu ở đây', 'Something hidden', 'Phòng này có gì đó sai. Bạn sắp nhận ra rồi.', 'Something is wrong with this room. It is on the tip of your tongue.', ['tri'], [[4, { item: 1 }], [0, { dn: { tam: 1 } }]]),
    slimy: E('Thứ nhầy nhụa', 'Something slimy', 'Có gì quấn quanh mắt cá. Nó có ngón tay.', 'Something is around your ankle. It has fingers.', ['toc'], [[4, { up: { toc: 1 } }], [1, { dn: { suc: 1 } }], [0, { dn: { suc: 1, toc: 1 } }]]),
    spider: E('Con nhện', 'Spider', 'To bằng bàn tay. Đang ở trên vai bạn.', 'The size of a hand. On your shoulder.', ['toc', 'tam'], [[4, { best: 1 }], [1, { pd: 1 }], [0, { pd: 2 }]]),
    beckon: E('Ngoài kia gọi', 'Something outside', 'Ra ngoài đi. Trời đẹp lắm. Bay được mà.', 'Come outside. It is lovely. You can fly, you know.', null, [[0, { every: { win: 1, k: 'tam', out: [[3, {}], [0, { pd: 1, to: 'patio' }]] } }]]),
    lost: E('Người đàn bà lạc', 'The lost woman', 'Cô ấy vẫy bạn đi theo. Váy của trăm năm trước.', 'She waves you to follow. Her dress is a hundred years old.', ['tri'], [[5, { up: { tri: 1 } }], [0, { to: 'floor' }]]),
    voice: E('Giọng nói', 'A voice', '“Dưới ván sàn. Dưới ván sàn.”', '“Under the floor. Under the floor.”', ['tri'], [[4, { item: 1 }], [0, {}]]),
    walls: E('Tường nuốt người', 'The walls', 'Phòng này ấm. Tường mềm. Tường nuốt.', 'The room is warm. The walls are soft. The walls swallow.', null, [[0, { to: 'new' }]]),
    webs: E('Mạng nhện', 'Webs', 'Bạn đưa tay gạt. Mạng nhện không gạt được.', 'You brush at the web. The web does not brush off.', ['suc'], [[4, { up: { suc: 1 } }], [0, { trap: 1 }]]),
    moved: E('Ủa?', 'Wait, what?', 'Hành lang lúc nãy đâu rồi? Phòng này dời đi mất.', 'Where is the hallway? This room has moved.', null, [[0, { shift: 1 }]]),
    whoops: E('Ối', 'Oops', 'Có cục gì dưới chân. Cục đó chạy mất với đồ của bạn.', 'There is a lump under your foot. It runs off with your things.', null, [[0, { lose: 1 }]])
  };
  // what an event leaves in a room: a button, or a mark on every roll made there
  const TOK = {
    bless: { n: ['Phước lành', 'Blessing'], txt: ['Gieo ở đây: +1 viên', 'Rolls here: +1 die'], dice: 1 },
    drip: { n: ['Tí tách', 'Dripping'], txt: ['Gieo ở đây: −1 viên', 'Rolls here: −1 die'], dice: -1 },
    smoke: { n: ['Khói', 'Smoke'], txt: ['Gieo ở đây: −2 viên', 'Rolls here: −2 dice'], dice: -2 },
    closet: { n: ['Mở tủ', 'Open the closet'], txt: ['Mở tủ, gieo 2 viên: 4 được đồ vật, còn lại gặp biến cố', 'Open it, roll 2 dice: 4 is an item, the rest an event'], d: 2 },
    safe: { n: ['Phá két', 'Crack the safe'], txt: ['Trí tuệ 5+ được 2 đồ vật, trượt thì nổ', 'Knowledge 5+ gives 2 items, a miss goes bang'], k: 'tri', need: 5 },
    bones: { n: ['Lục bộ xương', 'Search the skeletons'], txt: ['Tinh thần 5+ được 1 đồ vật, trượt thì sợ', 'Sanity 5+ finds an item, a miss scares you'], k: 'tam', need: 5 }
  };
  const M = (vi, en, art) => ({ n: [vi, en], art });
  const MON = {
    mummy: M('Xác ướp', 'Mummy', 'mummy'), ghost: M('Hồn ma', 'Ghost', 'ghost'), witch: M('Mụ phù thuỷ', 'Witch', 'witch'), cat: M('Con mèo', 'Cat', 'cat'), spider: M('Nhện khổng lồ', 'Giant spider', 'spider'), hound: M('Chó dữ', 'Hound', 'hound'),
    alien: M('Người ngoài hành tinh', 'Alien', 'alien'), vine: M('Dây leo', 'Creeper', 'vine'), banshee: M('Nữ thần khóc', 'Banshee', 'banshee'), fiddler: M('Kẻ kéo đàn', 'Fiddler', 'fiddler'), zombie: M('Thây ma', 'Zombie', 'corpse'), madman: M('Kẻ điên', 'Madman', 'madman'),
    specter: M('Oan hồn', 'Specter', 'drown'), twin: M('Bản sao', 'Evil twin', 'shadow'), nightmare: M('Ác mộng', 'Nightmare', 'frame'), cultist: M('Tín đồ', 'Cultist', 'cultist'), dragon: M('Rồng lửa', 'Dragon', 'dragon'), phantom: M('Bóng ma áo choàng', 'Phantom', 'vampire'),
    polter: M('Ma quậy', 'Poltergeist', 'ghost'), bride: M('Cô dâu ma', 'Ghost bride', 'bride'), lord: M('Chúa thây ma', 'Zombie lord', 'mummy'), tentacle: M('Xúc tu', 'Tentacle', 'tentacle'), head: M('Cái đầu', 'The head', 'eldergod'), bat: M('Dơi hút máu', 'Blood bat', 'bats'),
    rat: M('Chuột', 'Rats', 'rats'), demonlord: M('Quỷ vương', 'Demon lord', 'demon'), demon: M('Tiểu quỷ', 'Lesser demon', 'demon'), giant: M('Gã khổng lồ chắp vá', 'Stitched giant', 'giant'), vampire: M('Bá tước', 'The count', 'vampire'), vbride: M('Vợ bá tước', 'His bride', 'bride'),
    elder: M('Cổ thần', 'Elder god', 'eldergod'), death: M('Tử thần', 'Death', 'death'), firebat: M('Dơi lửa', 'Fire bat', 'firebat'), statue: M('Tượng đá sống', 'Living statue', 'statue'), cannibal: M('Kẻ ăn thịt người', 'Cannibal', 'cannibal'), snake: M('Đầu rắn', 'Serpent head', 'snake'),
    jack: M('Jack áo đỏ', 'Crimson Jack', 'jack'), astral: M('Tinh linh', 'Astral spirit', 'astral'), assassin: M('Sát thủ', 'Assassin', 'assassin'), bird: M('Chim khổng lồ', 'Giant bird', 'bird'), wolf: M('Người sói', 'Werewolf', 'werewolf')
  };
  const api = { TRAIT, FLOOR, HEROES, ROOMS, ITEMS, OMENS, QUEST, EVENTS, TOK, MON };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NhaMaData = api;
})(this);
