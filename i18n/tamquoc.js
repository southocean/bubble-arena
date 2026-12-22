window.I18N && window.I18N.add('tamquoc', (function () {
  // generals: [vi name, English name, vi skill, English skill, vi short, English short, vi long text, English long text]
  const G = [
    ['Quan Vũ', 'Guan Yu', 'Uy Chấn', 'Awe', 'Né Sát phải 2 lá', 'Evading his Slay takes 2', 'Muốn né Sát của Quan Vũ phải ra 2 lá Né.', 'To evade Guan Yu’s Slay you must play 2 Evade cards.'],
    ['Triệu Vân', 'Zhao Yun', 'Long Thương', 'Dragon Spear', 'Sát và Né thay nhau', 'Slay and Evade swap', 'Khi đáp trả, Sát và Né dùng thay cho nhau.', 'When answering, Slay and Evade stand in for each other.'],
    ['Gia Cát Lượng', 'Zhuge Liang', 'Thần Toán', 'Master Plan', 'Rút 3 lá mỗi lượt', 'Draws 3 each turn', 'Đầu lượt rút 3 lá thay vì 2.', 'At the start of the turn, draw 3 cards instead of 2.'],
    ['Tào Tháo', 'Cao Cao', 'Mưu Bá', 'Cunning Gain', 'Mất máu thì rút 1', 'Draws 1 on losing HP', 'Mỗi lần mất máu, rút 1 lá.', 'Every time you lose HP, draw 1 card.'],
    ['Trương Phi', 'Zhang Fei', 'Gầm Thét', 'Roar', 'Sát tùy ý', 'Slay freely', 'Sát bao nhiêu lần tùy ý mỗi lượt.', 'Slay as many times as you like each turn.'],
    ['Tôn Thượng Hương', 'Sun Shangxiang', 'Thần Tiễn', 'Sharpshot', 'Tầm Sát +2', 'Slay range +2', 'Tầm Sát thêm 2.', 'Slay range +2.'],
    ['Lưu Bị', 'Liu Bei', 'Nhân Tâm', 'Benevolence', 'Cho Đào, rút 1', 'Gives Elixir, draws 1', 'Cho người khác ăn Đào, và rút 1 lá mỗi lần.', 'Give others an Elixir, and draw 1 card each time.'],
    ['Hứa Chử', 'Xu Chu', 'Cuồng Lực', 'Brute Force', 'Sát trúng mất 2', 'His Slay costs 2 HP', 'Sát của Hứa Chử trúng thì mất 2 máu.', 'When Xu Chu’s Slay lands, it costs 2 HP.']
  ];
  const D = {
    'Tam Quốc': 'Sanguosha', '⚔️ Tam Quốc': '⚔️ Sanguosha',
    'Chúa Công': 'Sovereign', 'Trung Thần': 'Retainer', 'Phản Tặc': 'Usurper', 'Nội Gián': 'Infiltrator', 'Phản Tặc?': 'Usurper?',
    'Chúa Công và Trung Thần': 'Sovereign and Retainers',
    'Tướng': 'General', 'Tướng của bạn': 'Your general', 'Chọn tướng': 'Pick a general', 'Không có kỹ năng.': 'No skill.', 'không kỹ năng': 'no skill',
    // cards
    'Sát': 'Slay', 'Né': 'Evade', 'Đào': 'Elixir', 'Rượu': 'Brew', 'Quyết Đấu': 'Duel', 'Mưa Tên': 'Volley', 'Sấm Sét': 'Thunderbolt',
    'Trộm': 'Snatch', 'Phá': 'Smash', 'Liên Nỏ': 'Crossbow', 'Cung': 'Bow', 'Giáp': 'Armor',
    'Đánh một người trong tầm. Họ phải Né, không thì mất 1 máu.': 'Hit one player in range. They must Evade or lose 1 HP.',
    'Tránh một Sát hoặc Mưa Tên. Chỉ dùng khi bị đánh.': 'Dodges a Slay or Volley. Only played when attacked.',
    'Hồi 1 máu. Hết máu mà còn Đào thì tự ăn để sống.': 'Heal 1 HP. At 0 HP, an Elixir in hand is taken automatically to survive.',
    'Sát kế tiếp gây thêm 1 sát thương. Hết máu thì tự uống để sống.': 'The next Slay does 1 extra damage. At 0 HP it is drunk automatically to survive.',
    'Hai bên lần lượt ra Sát, ai hết trước mất 1 máu.': 'Both sides play Slays in turn; whoever runs out first loses 1 HP.',
    'Mọi người khác phải Né, không thì mất 1 máu.': 'Every other player must Evade or lose 1 HP.',
    'Đặt trước mặt mình. Đầu lượt: 1 phần 6 bị sét đánh mất 3 máu, không thì sét sang người kế.': 'Placed in front of you. At the start of your turn: 1 in 6 it strikes for 3 HP, otherwise it moves to the next player.',
    'Lấy một lá (trên tay hoặc trang bị) của người ngồi cạnh.': 'Take a card (from hand or gear) from a player sitting next to you.',
    'Bỏ một lá (trên tay hoặc trang bị) của bất kỳ ai.': 'Discard a card (from hand or gear) of anyone.',
    'Vũ khí tầm 1. Sát bao nhiêu lần tùy ý.': 'Weapon, range 1. Slay as many times as you like.', 'Vũ khí tầm 3.': 'Weapon, range 3.', 'Chặn 1 máu cho bạn một lần, rồi vỡ.': 'Blocks 1 HP for you once, then breaks.',
    'Sát không giới hạn': 'Unlimited Slay',
    // lobby
    'Mỗi lượt': 'Turn clock', 'Tắt': 'Off',
    // rules
    'Sống sót, diệt hết Phản Tặc và Nội Gián.': 'Survive and wipe out every Usurper and Infiltrator.',
    'Bảo vệ Chúa Công, diệt hết Phản Tặc và Nội Gián.': 'Protect the Sovereign and wipe out every Usurper and Infiltrator.',
    'Hạ Chúa Công.': 'Take down the Sovereign.',
    'Đứng cuối cùng: hạ mọi người, Chúa Công sau chót.': 'Be the last one standing: take everyone down, the Sovereign last.',
    'Sống sót, diệt hết Phản Tặc và Nội Gián. Ai cũng biết bạn là Chúa Công.': 'Survive and wipe out every Usurper and Infiltrator. Everyone knows you are the Sovereign.',
    ' Ai cũng biết bạn là Chúa Công.': ' Everyone knows you are the Sovereign.', 'Ai cũng biết bạn là Chúa Công.': 'Everyone knows you are the Sovereign.',
    '. 4–8 người. Mỗi người là một vị tướng với một kỹ năng riêng, và giữ một': '. 4–8 players. Everyone is a general with a skill of their own, and holds a', 'vai bí mật': 'secret role',
    '; chỉ': '; only the', 'lộ mặt từ đầu.': 'is revealed from the start.',
    'Số vai': 'Roles', 'Người': 'Players',
    'Chúa Công đi trước và có thêm máu: +2 ở bàn 4 và 6, +1 ở bàn 7–8 (bàn 5 thì không). Nội Gián +1 máu ở bàn 6 và 8, +3 ở bàn 7. Bàn 8 có hai Nội Gián: chỉ người còn đứng cuối thắng.':
      'The Sovereign goes first and has extra HP: +2 at tables of 4 and 6, +1 at 7–8 (none at 5). The Infiltrator has +1 HP at 6 and 8, +3 at 7. A table of 8 has two Infiltrators: only the one left standing wins.',
    'Một lượt': 'A turn', 'Rút 2 lá, rồi đánh bao nhiêu lá tùy ý, nhưng': 'Draw 2 cards, then play as many as you like, but', 'chỉ 1 Sát': 'only 1 Slay',
    'mỗi lượt. Chạm lá, chạm người, rồi bấm nút.': 'per turn. Tap a card, tap a player, then press the button.',
    'Hết lượt': 'End turn', ': bài trên tay nhiều hơn số máu thì bỏ bớt.': ': if you hold more cards than HP, discard down.',
    'Khoảng cách': 'Distance',
    'Đếm ghế quanh bàn (chỉ người còn sống), đường ngắn hơn. Tay không Sát tới 1; Cung tới 3. Khi bạn chọn lá để đánh, mỗi ghế hiện khoảng cách; số vàng là trong tầm.':
      'Count seats round the table (living players only), the shorter way. Bare hands reach 1; a Bow reaches 3. When you pick a card to play, every seat shows its distance; a gold number is in range.',
    'Bị đánh': 'Being attacked', 'Điện thoại người bị đánh hiện': 'The target’s phone shows', 'Chịu đòn': 'Take it',
    ', 10 giây. Hết máu mà còn Đào (hoặc Rượu) thì tự ăn để sống.': ', 10 seconds. At 0 HP with an Elixir (or Brew) in hand, it is taken automatically to survive.',
    'Tử trận': 'Falling', 'Lộ vai. Ai hạ một Phản Tặc được rút 3 lá. Chúa Công giết nhầm Trung Thần thì mất hết bài và trang bị. Người đã tử trận đoán vai người còn sống; cuối ván chấm điểm.':
      'The role is revealed. Whoever takes down a Usurper draws 3 cards. A Sovereign who kills a Retainer loses every card and all gear. The fallen guess the roles of those still alive; scored at the end.',
    'Thắng': 'Winning', 'Chúa Công và Trung Thần: khi mọi Phản Tặc và Nội Gián tử trận. Phản Tặc: khi Chúa Công tử trận. Nội Gián: chỉ khi là người cuối cùng còn đứng.':
      'Sovereign and Retainers: when every Usurper and Infiltrator has fallen. Usurpers: when the Sovereign falls. Infiltrator: only as the last one standing.',
    'Mỗi người chọn 1 trong 2 tướng được chia; không ai trùng ai. Từ 5 người, ai chỉ được chia 1 tướng thì nhận luôn tướng đó. Chạm một ghế để xem tướng và kỹ năng của người đó.':
      'Everyone picks 1 of 2 dealt generals; no two the same. From 5 players, anyone dealt only 1 simply gets that general. Tap a seat to see that player’s general and skill.',
    'Các lá bài · 80 lá': 'The cards · 80', 'Trang bị · để ngửa trước mặt': 'Gear · face up in front of you',
    'Một vũ khí một lúc (lá mới thay lá cũ) và một bộ Giáp.': 'One weapon at a time (a new one replaces the old) and one Armor.',
    'Luật chơi': 'Rules', 'Luật': 'Rules', 'Đóng': 'Close',
    // phone
    'Vai của bạn': 'Your role', 'Giữ lá bài để xem': 'Hold the card to look', 'Thả tay là úp lại. Đừng cho ai thấy.': 'Let go and it flips back. Show nobody.',
    'Bạn': 'You', 'bạn': 'you', 'Chạm một tướng để chọn': 'Tap a general to pick', 'Hết giờ: tự chọn': 'Time’s up: auto-pick',
    'Hết giờ: chọn hộ người còn lại': 'Time’s up: picking for the rest', 'Hết giờ: chọn hộ': 'Time’s up: picking for them',
    'Vào trận!': 'Into battle!', 'Bắt đầu…': 'Starting…', 'Lá trên tay': 'Cards in hand', 'Hết bài': 'No cards',
    'Mọi người đang chọn tướng': 'Everyone is picking a general', 'Chạm một ghế để xem tướng': 'Tap a seat to see the general',
    'Chạm một lá để chọn · tầm Sát': 'Tap a card to choose · Slay range', 'Bài nhiều hơn máu: chạm lá để bỏ': 'More cards than HP: tap cards to discard',
    '· tầm': '· range', 'chạm người trong tầm': 'tap a player in range', 'chạm một người sáng': 'tap a lit-up player',
    '· lá đó về tay bạn': '· that card comes to your hand', '· lá đó bị bỏ': '· that card is discarded',
    'Đặt': 'Place', 'Bắn': 'Fire', 'Dùng': 'Use', 'Uống': 'Drink', 'Ăn Đào': 'Take Elixir', 'Cho Đào': 'Give Elixir', 'Trang bị': 'Equip', 'Đấu': 'Duel',
    '⚔️ Ra Sát': '⚔️ Play a Slay', 'Ra Sát': 'Play a Slay', '💔 Chịu đòn': '💔 Take it', '💔 Chịu thua': '💔 Give up', '⏭️ Hết lượt': '⏭️ End turn',
    'Hết giờ: tự hết lượt': 'Time’s up: turn ends', 'Hết giờ: qua lượt': 'Time’s up: turn passes', 'Hết giờ: tự bỏ lá': 'Time’s up: auto-discard',
    'Hết giờ: chịu đòn': 'Time’s up: take the hit', 'Hết giờ: chịu thua': 'Time’s up: give up', 'Hết giờ: ai chưa đáp chịu đòn': 'Time’s up: anyone yet to answer takes the hit',
    'Không có lá để đáp trả': 'No card to answer with', 'Đang xem': 'Watching', 'đang ra chiêu': 'is making a move', 'đang né…': 'is evading…',
    'Né, hoặc mất 1 máu': 'Evade, or lose 1 HP', 'Né, hoặc mất 1 máu ·': 'Evade, or lose 1 HP ·', 'Mưa Tên!': 'Volley!', 'bắn cả bàn': 'fires at everyone',
    'Né dùng làm Sát': 'Evade counts as Slay', ': Sát dùng làm Né': ': Slay counts as Evade', 'Sát dùng làm Né': 'Slay counts as Evade', ': phải 2 Né': ': needs 2 Evades', 'phải ra 2 Né': 'must play 2 Evades',
    'Sét đánh!': 'Thunderbolt!', '⚡ Thoát sét': '⚡ Dodged the bolt', 'Thoát chết!': 'Saved!', '🍑 Thoát chết!': '🍑 Saved!', 'Giáp đỡ!': 'Armor holds!',
    'Sát!': 'Slay!', '⚔️ Sát!': '⚔️ Slay!', 'Rượu!': 'Brew!', 'Quyết Đấu!': 'Duel!', 'Thắng!': 'Win!', 'Mất hết bài': 'Lost every card',
    'Chúa Công tử trận!': 'The Sovereign falls!', 'Giết nhầm Trung Thần!': 'Killed a Retainer by mistake!', 'Giết nhầm Trung Thần!': 'Killed a Retainer by mistake!',
    '+3 lá': '+3 cards', '−1 lá': '−1 card', '· đã Sát': '· already Slayed', '· lượt này đã Sát rồi': '· already Slayed this turn', 'lượt này đã Sát rồi': 'already Slayed this turn',
    'lượt này đã uống rồi': 'already drank this turn', 'trước mặt bạn đã có một lá': 'you already have one in front of you', 'Sát kế tiếp +1 sát thương': 'next Slay +1 damage',
    'Đoán?': 'Guess?', 'Đoán vai': 'Guess roles', 'Tử trận': 'Fallen', '💀 Tử trận': '💀 Fallen', 'Bạn đã tử trận. Xem tiếp ván đấu.': 'You have fallen. Keep watching the battle.',
    'Đã uống Rượu': 'Has drunk Brew', 'Bạn uống Rượu': 'You drink Brew', 'Bạn né được': 'You evaded it', 'Bạn thoát chết': 'You escape death',
    'Đã chọn': 'Picked', 'Chờ': 'Waiting for', '✓ đã chọn': '✓ picked',
    'Trên tay': 'In hand', 'Quyết Đấu xong': 'Duel over',
    // end
    'Ván kết thúc': 'Game over', 'Ván kết thúc…': 'Game over…', 'Chủ phòng kết thúc sớm': 'The host ended it early', 'Không đủ người': 'Not enough players',
    'Nội Gián một mình đứng cuối!': 'The Infiltrator stands alone!', 'Phản Tặc và Nội Gián đã tử trận hết': 'Every Usurper and Infiltrator has fallen',
    'Hạ cả thiên hạ, Chúa Công sau chót': 'Took down the whole realm, the Sovereign last',
    '🎉 Bạn thắng!': '🎉 You win!', 'Lật mặt': 'Unmasking', 'Vai của mọi người': 'Everyone’s roles', 'Ra đòn nhiều nhất': 'Most damage dealt',
    'Trụ đến cùng': 'Last to hold on', 'Đứng vững': 'Stood firm', 'từng chỉ còn 1 máu': 'was down to 1 HP', 'Đoán vai giỏi nhất': 'Best role guesser', 'Né giỏi nhất': 'Best evader',
    'Ai hạ ai': 'Who took down whom', 'hạ': 'took down', 'Khoảnh khắc': 'Moments', 'Không ai tử trận': 'Nobody fell', 'trong gang tấc': 'by a hair', 'một nhát': 'a blow',
    'Về phòng': 'Lobby', 'Về phòng chờ': 'Lobby', 'Ván nữa': 'Again', 'Phản Tặc thắng!': 'The Usurpers win!', 'Chúa Công và Trung Thần thắng!': 'Sovereign and Retainers win!',
    'Nội Gián thắng!': 'The Infiltrator wins!', 'Tử trận ': 'Fell ',
    // errors
    'Cần ít nhất 4 người': 'Needs at least 4 players', 'Tam Quốc dành cho 4–8 người': 'Sanguosha is for 4–8 players',
    'Chọn một người còn sống': 'Pick a living player', 'Không tự đánh mình': 'You can’t hit yourself', 'Trộm chỉ với người cách 1': 'Snatch works only at distance 1',
    'Không có lá đó': 'No such card', 'Né chỉ dùng khi bị đánh': 'Evade is only for when you are attacked', 'Mỗi lượt chỉ Sát 1 lần': 'Only 1 Slay per turn',
    'Chỉ Lưu Bị cho người khác ăn Đào': 'Only Liu Bei can give others an Elixir', 'Bạn đang đầy máu': 'You are at full HP', 'Mỗi lượt chỉ uống 1 Rượu': 'Only 1 Brew per turn',
    'Trước mặt bạn đã có Sấm Sét': 'You already have a Thunderbolt in front of you', 'Không có ván nào': 'No game running', 'Bạn không ở trong ván': 'You are not in this game',
    'Chỉ chủ phòng mới kết thúc được': 'Only the host can end it', 'Đang chọn tướng': 'Generals are being picked', 'Chọn một trong các tướng được chia': 'Pick one of your dealt generals',
    'Chỉ người đã tử trận mới đoán vai': 'Only the fallen can guess roles', 'Không đoán người này': 'Can’t guess this player', 'Vai không hợp lệ': 'Invalid role',
    'Bạn đã tử trận': 'You have fallen', 'Không có gì để đáp trả': 'Nothing to answer', 'Chờ một chút': 'Wait a moment', 'Chưa tới lượt bạn': 'Not your turn yet',
    'Bỏ bớt bài cho bằng số máu': 'Discard down to your HP', 'Cần lá Sát': 'Needs a Slay', 'Cần lá Né': 'Needs an Evade', 'Chọn 1 lá': 'Pick 1 card', 'Ván dừng': 'Game stopped',
    'Hết giờ đáp trả': 'Answer time is up'
  };
  const P = {
    '{0} trên {1} máu': '{0} of {1} HP', '{0} máu': '{0} HP', 'còn {0} máu': '{0} HP left', 'lượt {0}': 'turn {0}', 'Lượt {0}': 'Turn {0}', '💀 lượt {0}': '💀 turn {0}', '· lượt {0}': '· turn {0}', 'Lượt của {0}': '{0}’s turn',
    'Đã chọn {0}/{1} · 👑 Chúa Công:': 'Picked {0}/{1} · 👑 Sovereign:', 'Vào trận! · 👑 Chúa Công:': 'Into battle! · 👑 Sovereign:', '👑 Chúa Công: {0}': '👑 Sovereign: {0}', '👑 Chúa Công: Bạn': '👑 Sovereign: You',
    '{0}/{1} đã chọn': '{0}/{1} picked', '{0} đã chọn': '{0} picked', '{0}/{1} đã đáp': '{0}/{1} answered',
    'Đã đoán {0}/{1}': 'Guessed {0}/{1}', 'Đã đoán {0}/{1} · chấm điểm cuối ván': 'Guessed {0}/{1} · scored at the end',
    'Trên tay · {0}': 'In hand · {0}', 'Snatch which card of {0}?': 'Snatch which card of {0}?',
    'Trộm lá nào của {0}?': 'Snatch which card of {0}?', 'Phá lá nào của {0}?': 'Smash which card of {0}?',
    'Sát {0}': 'Slay {0}', 'Trộm {0}': 'Snatch {0}', 'Phá {0}': 'Smash {0}', 'Trộm của {0}': 'Snatch {0}', 'Phá của {0}': 'Smash {0}', 'Đấu với {0}': 'Duel with {0}',
    'Cho {0} Đào': 'Give {0} Elixir', 'Cho {0} Đào · {1} hồi 1 máu, bạn rút 1 lá': 'Give {0} Elixir · {1} heals 1 HP, you draw 1 card', '· {0} hồi 1 máu, bạn rút 1 lá': '· {0} heals 1 HP, you draw 1 card',
    'Bỏ {0} lá': 'Discard {0}', 'Bỏ {0}': 'Discard {0}',
    'Bạn Sát {0}': 'You slay {0}', '{0} Sát bạn': '{0} slays you', '{0} Sát {1}': '{0} slays {1}', '{0} né được': '{0} evaded it', 'Bạn né được': 'You evaded it',
    '{0} đang né…': '{0} is evading…', '{0} đang ra Sát…': '{0} is playing a Slay…', '{0} đang ra chiêu': '{0} is making a move', '{0} đang bỏ bớt bài': '{0} is discarding',
    'Mọi người đang đáp trả · {0}': 'Everyone is answering · {0}', '{0} phải ra Sát': '{0} must play a Slay', '{0} phải ra {1} Sát': '{0} must play {1} Slays',
    '{0} lượt Sát': '{0} rounds of Slays', '{0} thua sau {1} lượt Sát': '{0} loses after {1} rounds of Slays', '{0} thua Quyết Đấu': '{0} loses the Duel',
    '{0} bắn cả bàn': '{0} fires at everyone', '{0} bắn Mưa Tên': '{0} fires Volley', '{0} thách đấu bạn': '{0} challenges you', '{0} thách bạn': '{0} calls you out', '{0} thách {1}': '{0} calls out {1}',
    '{0} thách {1} Quyết Đấu': '{0} calls out {1} to a Duel', '{0} thách đấu {1}': '{0} challenges {1}',
    '{0} trộm 1 lá của {1}': '{0} pickpockets 1 card of {1}', '{0} trộm {1} của {2}': '{0} pickpockets {1} of {2}', '{0} ra Phá với {1}': '{0} smashes at {1}',
    '{0} phá {1} của {2}': '{0} smashes {1} of {2}', '{0} phá {1} của bạn': '{0} smashes your {1}', '{0} trộm {1} của bạn': '{0} pickpockets your {1}', '{0} trộm 1 lá của bạn': '{0} pickpockets 1 of your cards',
    '{0} uống Rượu': '{0} drinks Brew', '{0} ăn Đào': '{0} takes an Elixir', '{0} cho {1} ăn Đào': '{0} gives {1} an Elixir', '{0} ăn Đào, thoát chết': '{0} takes an Elixir and survives', '{0} uống Rượu, thoát chết': '{0} drinks Brew and survives',
    'Cho {0} Đào': 'Give {0} Elixir', '{0} + Rượu': '{0} + Brew',
    '{0} trang bị {1}': '{0} equips {1}', '{0} dùng {1}': '{0} uses {1}', '{0} thay vũ khí': '{0} swaps weapons', '{0} bỏ bớt bài': '{0} discards down', '{0} bỏ bớt {1} lá': '{0} discards {1} cards',
    '{0} đặt Sấm Sét': '{0} sets a Thunderbolt', '{0} ra Sát': '{0} plays a Slay', 'Bài của {0} rơi xuống': '{0}’s cards drop',
    'Chúa Công {0} mất hết bài': 'Sovereign {0} loses every card', '{0} mất hết bài và trang bị': '{0} loses every card and all gear',
    'Giáp của {0} vỡ': '{0}’s Armor breaks', 'Giáp đỡ trọn cho {0}': 'Armor fully absorbs it for {0}', 'Giáp đỡ cho': 'Armor absorbs for', '· Giáp đỡ {0}': '· Armor absorbed {0}',
    'Sét đánh trúng {0}': 'The Thunderbolt hits {0}', 'Sấm Sét đánh trúng {0}': 'The Thunderbolt hits {0}', '{0} mất 3 máu': '{0} loses 3 HP',
    'Bạn mất {0} máu': 'You lose {0} HP', '{0} mất {1} máu': '{0} loses {1} HP', '{0} mất {1} máu ({2})': '{0} loses {1} HP ({2})', 'mất {0} máu, nhiều nhất bàn': 'lost {0} HP, most at the table',
    '{0} tử trận': '{0} falls', 'Bạn tử trận': 'You fall', '{0} tử trận · {1}': '{0} falls · {1}', '{0} tử trận · {1} (bởi {2})': '{0} falls · {1} (by {2})',
    '· bởi {0}': '· by {0}', 'bởi {0}': 'by {0}', '{0} · bởi {1}': '{0} · by {1}', '· bởi bạn': '· by you', '{0} hạ Phản Tặc, rút {1} lá': '{0} took down a Usurper, draws {1} cards',
    '{0} hạ Phản Tặc, rút {1} cards': '{0} took down a Usurper, draws {1} cards',
    'Chúa Công giết nhầm Trung Thần, mất hết bài': 'The Sovereign killed a Retainer and loses every card',
    '{0} thắng': '{0} win', '{0} thắng!': '{0} win!', '{0} rời ván': '{0} left the game', '{0} hết giờ': '{0} ran out of time',
    '{0} người · Chúa Công: {1}': '{0} players · Sovereign: {1}', 'Tam Quốc · {0} người · Chúa Công: {1}': 'Sanguosha · {0} players · Sovereign: {1}',
    '{0} bị sét đánh ở lượt {1}': '{0} was struck by lightning on turn {1}', 'bị sét đánh ở lượt {0}': 'struck by lightning on turn {0}', 'Thiên hạ đổi chủ sau {0} lượt': 'The realm changed hands after {0} turns',
    '{0} lần': '{0} times', 'đỡ {0} đòn': 'blocked {0} hits', 'né {0} đòn': 'evaded {0} hits', '{0} lần né': '{0} evades', '{0} lần né': '{0} evades', 'thoát chết {0} lần': 'escaped death {0} times',
    'thắng {0} trận Quyết Đấu': 'won {0} Duels', '{0} đòn': '{0} hits', 'đúng {0}/{1}': '{0}/{1} right',
    '{0} máu · {1} mạng': '{0} HP · {1} takedowns', '{0} lượt hạ trước': '{0} earlier takedowns', '{0} khoảnh khắc': '{0} moments', '▾ {0} khoảnh khắc': '▾ {0} moments',
    '▾ {0} lượt hạ trước · {1} khoảnh khắc': '▾ {0} earlier takedowns · {1} moments', '▾ {0} lượt hạ trước': '▾ {0} earlier takedowns', '▴ Thu gọn': '▴ Fold',
    'Hết giờ: {0} chịu đòn': 'Time’s up: {0} takes the hit', 'Hết giờ: {0} chịu thua': 'Time’s up: {0} gives up', 'Hết giờ: {0} {1} chịu đòn': 'Time’s up: {0} {1} take the hit',
    '{0} chờ': '{0} waiting', 'Chờ {0}': 'Waiting for {0}', 'Chờ {0} đáp trả': 'Waiting for {0} to answer', '{0} chọn tướng': '{0} is picking a general',
    'Cần {0} lá Né': 'Needs {0} Evades', '{0} ngoài tầm (cách {1}, tầm {2})': '{0} is out of range (distance {1}, range {2})', '{0} không còn lá nào': '{0} has no cards left',
    '{0} đang đầy máu': '{0} is at full HP', 'Đã có {0}': 'Already have {0}', 'Bỏ đúng {0} lá': 'Discard exactly {0} cards', 'Chỉ Lạc Tướng ({0}) chọn đội': 'Only {0} may pick',
    'Cách {0}': 'Distance {0}', 'Chúa Công {0} từng chỉ còn {1} máu': 'Sovereign {0} was down to {1} HP', 'Chúa Công {0} tử trận ở lượt {1} dưới tay {2}': 'Sovereign {0} fell on turn {1} to {2}',
    'Bạn thua rồi… vai của bạn: {0}': 'You lost… your role: {0}', 'là {0}': 'is {0}'
  };
  const out = {};
  Object.keys(D).forEach(k => { out[k] = D[k]; });
  Object.keys(P).forEach(k => { out[k] = P[k]; });
  G.forEach(g => {
    out[g[0]] = g[1]; out[g[2]] = g[3]; out[g[4]] = g[5]; out[g[6]] = g[7]; out['✨ ' + g[2]] = '✨ ' + g[3];
    out['· ' + g[0] + ': ' + g[4]] = '· ' + g[1] + ': ' + g[5]; out['· ' + g[0] + ': ' + g[4] + ' ·'] = '· ' + g[1] + ': ' + g[5] + ' ·'; out['· ' + g[0] + ' ·'] = '· ' + g[1] + ' ·';
    out['· ' + g[0]] = '· ' + g[1]; out[': ' + g[4]] = ': ' + g[5];
    out[g[0] + ': ' + g[4]] = g[1] + ': ' + g[5];
  });
  out['Hứa Chử + Rượu'] = 'Xu Chu + Brew';
  out['Tào Tháo: Mất máu thì rút 1'] = 'Cao Cao: Draws 1 on losing HP';
  out['Giáp đỡ cho'] = 'Armor absorbs for';
  return out;
})());
window.I18N && window.I18N.add('tamquoc', {
  '· Sát kế tiếp gây thêm 1 sát thương. Hết máu thì tự uống để sống.': '· next Slay +1 damage. Out of HP: drink it to survive.',
  'Sát kế tiếp +1 sát thương': 'Next Slay +1 damage',
  'Chúa Công thắng!': 'The Sovereign wins!', '🏆 Chúa Công thắng': '🏆 The Sovereign wins',
  'Sát thêm 1 sát thương: −{0}': 'Slay +1 damage: −{0}', '🍶 Sát thêm 1 sát thương: −{0}': '🍶 Slay +1 damage: −{0}',
  'Ra {0} Né': 'Play {0} Evade',
  ': ra Sát, hoặc mất 1 máu': ': play Slay, or lose 1 HP',
  'Chúa Công {0} mất hết bài và trang bị': 'Sovereign {0} loses every card and all gear',
  'Chúa Công {0} mất hết bài': 'Sovereign {0} loses every card',
  'Sấm Sét đánh trúng {0}': 'The Thunderbolt hits {0}',
  'Sét đánh trúng {0}': 'Lightning hits {0}',
  'Giáp của {0} vỡ': '{0}’s armor breaks',
  '🛡️ Giáp của {0} vỡ': '🛡️ {0}’s armor breaks',
  'Né!': 'Evaded!',
  '💨 Né!': '💨 Evaded!',
});
