/* Ma Sói: the narrator's phone (the script line by line + the bookkeeping), the players' phones (a secret role card,
   a dark night screen, votes) and the big screen (the village round the square, the morning comic strip, vote lines).
   Vietnamese first, English one tap away (per phone). The shell routes data-act="ms-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const M = () => window.MaSoi;
  const esc = s => K().esc(s);
  const ms = { lang: null, peek: false, pick: null, replay: null, replayAt: 0, roster: false, tools: false, comicSeen: {}, lastStage: '', mid: 0, mark: {}, votedAt: {} };
  const lang = () => { if (!ms.lang) { try { ms.lang = (window.I18N && window.I18N.en ? 'en' : localStorage.getItem('ms-lang')) || 'vi'; } catch (e) { ms.lang = 'vi'; } } return ms.lang; };
  const L = (vi, en) => (lang() === 'en' ? en : vi);
  const ART = 'art/masoi/', AV = '?v=6';
  const OUT_IMG = ['strip/out-1', 'strip/out-2', 'strip/out-3']; // the village sends someone away (ms21); a tie: strip/out-tie
  const msLeft = (v, x) => x > 0 ? Math.max(0, (v.receivedAt || Date.now()) + x - Date.now()) : 0;
  // the engine explains in English; the narrator reads Vietnamese
  const ERR_VI = [[/^Does the witch save (.+)\? Yes or no$/, 'Chưa trả lời: cứu $1?'], [/^Does the witch use the poison/, 'Chưa trả lời: bình độc'],
    [/^Who does the bodyguard protect/, 'Bảo vệ chọn ai?'], [/^Not the same person two nights/, 'Không được bảo vệ một người hai đêm liền'], [/^The bodyguard cannot protect themselves/, 'Bảo vệ không được tự bảo vệ'],
    [/^Who do the wolves pick/, 'Sói chọn ai?'], [/^Who does the seer check/, 'Tiên tri xem ai?'], [/^Who does the hunter shoot/, 'Thợ săn bắn ai?'], [/^They are dead/, 'Người này đã chết'],
    [/^The comic strip is still playing/, 'Truyện tranh đang chạy'], [/^The village is still reading/, 'Cả làng đang xem kết quả']];
  const trErr = e => { if (lang() === 'en') return e; for (const [re, vi] of ERR_VI) { const m = e.match(re); if (m) return vi.replace('$1', m[1] || ''); } return e; };
  const narrErr = v => v.stepErr && v.stage !== 'deal' && v.stage !== 'dawn' && !(v.stage === 'verdict' && /reading/.test(v.stepErr)) ? trErr(v.stepErr) : null;
  const outImg = v => { const vd = v.verdict || {}; return vd.out ? OUT_IMG[(v.day || 0) % OUT_IMG.length] : vd.tie ? 'strip/out-tie' : ''; };

  /* the night, when the game narrates (online): what each role does on the phone */
  const AUTO_DO = {
    wolf: ['Mỗi đêm, chọn trên điện thoại <b>một người</b> để cắn. Bạn thấy đồng bọn chọn ai: cả bầy phải chọn cùng một người, không thì đêm đó không cắn được ai.', 'Every night, pick <b>one person</b> on your phone. You see your pack’s picks: the whole pack must pick the same person, or nobody is eaten.'],
    villager: ['Bạn không có năng lực ban đêm: chờ trời sáng.', 'You have no night power: wait for morning.'],
    seer: ['Mỗi đêm, chọn một người trên điện thoại: bạn thấy ngay người đó có phải Ma sói không.', 'Every night, pick someone on your phone: you see at once whether they are a werewolf.'],
    guard: ['Mỗi đêm, chọn một người để bảo vệ. Nếu Sói cắn người đó, họ sống. <b>Không được bảo vệ cùng một người hai đêm liền.</b>', 'Every night, pick someone to protect. If the wolves pick them, they live. <b>Not the same person two nights in a row.</b>'],
    witch: ['Bạn có <b>một bình cứu</b> và <b>một bình độc</b>, mỗi bình dùng một lần cả ván. Sau khi Sói chọn, điện thoại cho bạn biết ai bị cắn: cứu hay không, rồi độc ai hay không. Hết bình cứu thì không được biết nữa.', 'You have <b>one heal</b> and <b>one poison</b>, each once per game. After the wolves pick, your phone shows who was bitten: heal or not, then poison someone or not. Once the heal is used, you are no longer told.'],
    hunter: ['Bạn ngủ suốt đêm.', 'You sleep all night.'],
    cupid: ['Đêm đầu tiên, chọn <b>hai người</b> rồi bấm <b>Bắn tên</b>: họ thành một cặp đôi. Sau đó bạn ngủ.', 'On the first night, pick <b>two people</b> and tap <b>Shoot</b>: they become lovers. Then you sleep.'],
    wild: ['Đêm đầu tiên, chọn <b>người mẫu</b> của bạn. Nếu người đó chết, bạn thành Sói.', 'On the first night, pick your <b>role model</b>. If they die, you become a wolf.'],
    fox: ['Mỗi đêm, chọn một người: điện thoại cho biết <b>trong 3 người</b> (họ và hai người ngồi cạnh) có Sói không. Đánh hơi trượt là mất mũi.', 'Every night, pick someone: your phone says whether <b>those three</b> (them and both neighbours) hide a wolf. A miss costs you your nose.'],
    piper: ['Mỗi đêm, chọn <b>hai người</b> để thôi miên rồi bấm <b>Thổi sáo</b>.', 'Every night, pick <b>two people</b> to charm, then tap <b>Play</b>.'],
    girl: ['Mỗi đêm, khi Sói đang chọn, bạn có thể <b>giữ nút để hé mắt</b>: nhìn càng lâu càng thấy nhiều Sói và ai đang bị chỉ, nhưng càng dễ bị bắt gặp (bị bắt thì bạn chết thay).', 'Every night, while the wolves choose, you may <b>hold to peek</b>: the longer you look, the more wolves you see and who they point at, but the likelier they catch you (then you die instead).'],
    white: ['Bạn cắn cùng bầy. Đêm chẵn, bạn được <b>giết thêm một con Sói</b> (hoặc tha).', 'You hunt with the pack. On even nights you may <b>kill one wolf</b> as well (or spare them).'],
    cub: ['Bạn cắn cùng bầy, như mọi con Sói.', 'You hunt with the pack like any wolf.'],
    elder: ['Bạn ngủ suốt đêm.', 'You sleep all night.'], cursed: ['Bạn ngủ suốt đêm. Nếu Sói cắn bạn, bạn tỉnh dậy thành Sói.', 'You sleep all night. If the wolves bite you, you wake up a wolf.'],
    idiot: ['Bạn ngủ suốt đêm.', 'You sleep all night.'], scapegoat: ['Bạn ngủ suốt đêm.', 'You sleep all night.'],
    thief: ['Đêm đầu tiên, điện thoại cho bạn xem <b>hai lá bài thừa</b>: đổi lấy một lá, hoặc giữ lá của mình. Hai lá đều là Sói thì phải lấy một.', 'On the first night your phone shows <b>the two spare cards</b>: swap for one, or keep yours. If both are wolves, you must take one.'],
    wseer: ['Bạn cắn cùng bầy. Mỗi đêm, chọn thêm một người: bạn thấy <b>đúng vai</b> của họ.', 'You hunt with the pack. Every night, also pick someone: you see their <b>exact role</b>.'],
    lycan: ['Bạn ngủ suốt đêm.', 'You sleep all night.'], knight: ['Bạn ngủ suốt đêm, tay ôm kiếm.', 'You sleep all night, sword in hand.'],
    twins: ['Bạn ngủ suốt đêm.', 'You sleep all night.'], tanner: ['Bạn ngủ suốt đêm, chán đời.', 'You sleep all night, fed up with life.'] };
  /* ---------- roles ---------- */
  const ROLE = {
    wolf: { vi: 'Ma Sói', en: 'Werewolf', icon: '🐺', team: 'wolves',
      do: ['Mỗi đêm, khi người dẫn truyện gọi “Ma sói ơi, dậy đi”, mở mắt cùng đồng bọn. Cùng chỉ vào <b>một người</b> để cắn, rồi nhắm mắt khi được bảo đi ngủ.', 'Every night, when the narrator calls “Werewolves, wake up”, open your eyes with your pack. Together, point at <b>one person</b> to eat, then close your eyes when told.'],
      day: ['Ban ngày, giả làm dân làng hiền lành. Bạn thắng khi số Sói bằng số người còn lại.', 'By day, act like an innocent villager. You win when the wolves are as many as everyone else.'] },
    villager: { vi: 'Dân Làng', en: 'Villager', icon: '🧑‍🌾', team: 'village',
      do: ['Bạn không có năng lực ban đêm: nhắm mắt suốt đêm.', 'You have no night power: keep your eyes closed all night.'],
      day: ['Ban ngày, lắng nghe, suy luận và bỏ phiếu loại Ma sói. Dân làng thắng khi hết Sói.', 'By day, listen, reason and vote the wolves out. The village wins when every wolf is dead.'] },
    seer: { vi: 'Tiên Tri', en: 'Seer', icon: '🔮', team: 'village',
      do: ['Mỗi đêm, khi được gọi, mở mắt và chỉ vào một người. Người dẫn truyện <b>GẬT ĐẦU</b> nếu người đó là Ma sói, <b>LẮC ĐẦU</b> nếu không phải.', 'Every night, when called, open your eyes and point at someone. The narrator <b>NODS</b> if they are a werewolf and <b>SHAKES their head</b> if not.'],
      day: ['Dùng điều bạn biết để dẫn dắt dân làng, nhưng cẩn thận: Sói sẽ tìm cách cắn bạn.', 'Use what you know to steer the village, carefully: the wolves will hunt you.'] },
    guard: { vi: 'Bảo Vệ', en: 'Bodyguard', icon: '🛡️', team: 'village',
      do: ['Mỗi đêm, khi được gọi, chỉ vào một người để bảo vệ. Nếu Sói cắn người đó, họ sống. <b>Không được bảo vệ cùng một người hai đêm liền.</b>', 'Every night, when called, point at someone to protect. If the wolves pick them, they live. <b>Never the same person two nights in a row.</b>'],
      day: ['Đừng để lộ bạn là ai.', 'Keep who you are a secret.'] },
    witch: { vi: 'Phù Thủy', en: 'Witch', icon: '🧪', team: 'village',
      do: ['Bạn có <b>một bình cứu</b> và <b>một bình độc</b>, mỗi bình dùng một lần cả ván. Mỗi đêm người dẫn truyện chỉ cho bạn người bị Sói cắn: <b>gật đầu</b> để cứu, lắc đầu để không. Hết bình cứu thì không được biết ai bị cắn nữa. Sau đó, muốn đầu độc ai thì chỉ vào người đó (lắc đầu nếu không).', 'You have <b>one heal</b> and <b>one poison</b>, each once per game. Every night the narrator points at the wolves’ victim: <b>nod</b> to save them, shake to let it be. Once the heal is used, you are no longer shown. Then point at someone to poison them (shake your head to pass).'],
      day: ['Dùng thuốc đúng lúc là chìa khóa.', 'Timing your potions is everything.'] },
    hunter: { vi: 'Thợ Săn', en: 'Hunter', icon: '🏹', team: 'village',
      do: ['Bạn ngủ suốt đêm.', 'You sleep all night.'],
      day: ['Khi bạn chết (bị cắn, bị độc hay bị loại), bạn được <b>chỉ vào một người để bắn</b> chết cùng mình. Chọn kỹ!', 'When you die (eaten, poisoned or voted out), you <b>point at one person and shoot them</b> too. Choose well!'] },
    /* round 9: the expansion */
    cupid: { vi: 'Thần Tình Yêu', en: 'Cupid', icon: '💘', team: 'village',
      do: ['Đêm đầu tiên, khi được gọi, chỉ vào <b>hai người</b>. Họ thành cặp đôi: một người chết, người kia chết theo.', 'On the first night, when called, point at <b>two people</b>. They are lovers: when one dies, the other dies of grief.'],
      day: ['Nếu cặp đôi khác phe (một Sói, một Dân), họ thắng khi chỉ còn hai người họ. Bạn thắng cùng họ.', 'If the lovers are on opposite sides, they win as the last two alive. You win with them.'] },
    mayor: { vi: 'Trưởng Làng', en: 'Mayor', icon: '🎖️', team: 'village', title: 1,
      do: ['Không phải lá bài: cả làng bầu ra vào sáng đầu tiên.', 'Not a card: the village elects one on the first morning.'],
      day: ['Phiếu của Trưởng Làng tính <b>gấp đôi</b> và phá thế hòa. Khi chết, Trưởng Làng trao chức cho một người.', 'The mayor’s vote counts <b>twice</b> and breaks ties. Dying, the mayor hands the sash to someone.'] },
    elder: { vi: 'Già Làng', en: 'Elder', icon: '👴', team: 'village',
      do: ['Bạn ngủ suốt đêm. Bạn <b>sống sót lần đầu</b> bị Sói cắn.', 'You sleep all night. You <b>survive the first</b> wolf bite.'],
      day: ['Nếu dân làng loại bạn (hoặc Phù thủy độc, Thợ săn bắn bạn), cả làng <b>mất hết năng lực</b>.', 'If the village votes you out (or the witch poisons or the hunter shoots you), every villager <b>loses their power</b>.'] },
    cursed: { vi: 'Sói Nguyền', en: 'Cursed', icon: '🌘', team: 'village',
      do: ['Bạn là dân làng, cho tới khi Sói cắn bạn: bạn không chết mà <b>thành Sói</b> từ đêm sau.', 'You are a villager until the wolves bite you: you do not die, you <b>become a wolf</b> from the next night.'],
      day: ['Trước khi bị cắn, bạn chơi cho phe Dân.', 'Until bitten, you play for the village.'] },
    idiot: { vi: 'Thằng Ngốc', en: 'Village Idiot', icon: '🤪', team: 'village',
      do: ['Bạn ngủ suốt đêm.', 'You sleep all night.'],
      day: ['Nếu bị dân làng loại, bạn <b>lật bài và sống</b>, nhưng mất quyền bỏ phiếu.', 'If the village votes you out, you <b>show your card and live</b>, but lose your vote.'] },
    girl: { vi: 'Cô Bé', en: 'Little Girl', icon: '👧', team: 'village',
      do: ['Khi Sói thức dậy, bạn được <b>hé mắt</b> nhìn trộm. Bị bắt gặp thì bạn chết thay.', 'When the wolves wake, you may <b>peek</b>. If they catch you, you die instead.'],
      day: ['Dùng điều đã thấy, nhưng đừng để lộ bạn đã nhìn.', 'Use what you saw, without giving away that you looked.'] },
    cub: { vi: 'Sói Con', en: 'Wolf Cub', icon: '🐺', team: 'wolves',
      do: ['Bạn cắn cùng bầy, như mọi con Sói.', 'You hunt with the pack like any wolf.'],
      day: ['Nếu bạn chết, đêm sau bầy Sói nổi giận và <b>cắn hai người</b>.', 'If you die, the pack is enraged and <b>eats two</b> the next night.'] },
    wild: { vi: 'Đứa Trẻ Hoang', en: 'Wild Child', icon: '🧒', team: 'village',
      do: ['Đêm đầu tiên, chọn một <b>người mẫu</b>. Nếu người đó chết, bạn <b>thành Sói</b>.', 'On the first night, pick a <b>role model</b>. If they die, you <b>become a wolf</b>.'],
      day: ['Bảo vệ người mẫu của bạn, hoặc không.', 'Keep your model alive. Or don’t.'] },
    white: { vi: 'Sói Trắng', en: 'White Wolf', icon: '🤍', team: 'white',
      do: ['Bạn cắn cùng bầy. Đêm chẵn, bạn được giết thêm <b>một con Sói</b>.', 'You hunt with the pack. On even nights you may also kill <b>one wolf</b>.'],
      day: ['Bạn chơi một mình: thắng khi bạn là <b>người cuối cùng</b> còn sống.', 'You play alone: you win as the <b>last one alive</b>.'] },
    piper: { vi: 'Kẻ Thổi Sáo', en: 'Pied Piper', icon: '🪈', team: 'piper',
      do: ['Mỗi đêm, chọn <b>hai người</b> để thôi miên. Ai bị thôi miên sẽ được báo.', 'Every night, charm <b>two people</b>. The charmed are told.'],
      day: ['Bạn chơi một mình: thắng khi <b>mọi người còn sống</b> đều đã bị thôi miên.', 'You play alone: you win when <b>everyone alive</b> is charmed.'] },
    fox: { vi: 'Con Cáo', en: 'Fox', icon: '🦊', team: 'village',
      do: ['Mỗi đêm, chỉ vào một người: người dẫn truyện cho biết <b>họ hoặc hai người ngồi cạnh</b> có Sói không. Trượt là mất năng lực.', 'Every night, point at someone: the narrator says whether <b>they or their two neighbours</b> are a wolf. A miss costs you the power.'],
      day: ['Ba người một lúc: nhanh, nhưng mờ.', 'Three at a time: fast, but blurry.'] },
    scapegoat: { vi: 'Kẻ Thế Mạng', en: 'Scapegoat', icon: '🐐', team: 'village',
      do: ['Bạn ngủ suốt đêm.', 'You sleep all night.'],
      day: ['Khi bỏ phiếu <b>hòa</b>, bạn chết thay cho cả làng.', 'When the vote is a <b>tie</b>, you die for the village.'] },
    thief: { vi: 'Ăn Trộm', en: 'Thief', icon: '🥷', team: 'village',
      do: ['Đêm đầu tiên, xem <b>hai lá bài thừa</b> giữa bàn: đổi lấy một lá, hoặc giữ lá của mình. Hai lá đều là Sói thì phải lấy một.', 'On the first night, look at the <b>two spare cards</b>: swap yours for one, or keep it. If both are wolves, you must take one.'],
      day: ['Bạn chơi theo lá bài đã lấy. Giữ lá Ăn Trộm thì bạn là dân làng.', 'You play the card you took. Kept the Thief? Then you are a villager.'] },
    wseer: { vi: 'Sói Tiên Tri', en: 'Wolf Seer', icon: '🔮', team: 'wolves',
      do: ['Bạn cắn cùng bầy. Mỗi đêm, xem thêm <b>đúng vai</b> của một người.', 'You hunt with the pack. Every night you also see one person’s <b>exact role</b>.'],
      day: ['Tìm Tiên Tri và Bảo Vệ cho bầy: chỉ đừng để lộ mình biết quá nhiều.', 'Find the seer and the bodyguard for the pack: just don’t look like you know too much.'] },
    lycan: { vi: 'Bán Sói', en: 'Lycan', icon: '🌗', team: 'village',
      do: ['Bạn ngủ suốt đêm.', 'You sleep all night.'],
      day: ['Bạn là dân làng, nhưng <b>Tiên Tri và Cáo thấy bạn là Sói</b>. Chuẩn bị mà giải thích.', 'You are a villager, but <b>the seer and the fox see you as a wolf</b>. Get ready to explain.'] },
    knight: { vi: 'Hiệp Sĩ', en: 'Knight', icon: '🗡️', team: 'village',
      do: ['Bạn ngủ suốt đêm, tay ôm kiếm gỉ.', 'You sleep all night with your rusty sword.'],
      day: ['Nếu Sói cắn bạn, <b>con Sói gần nhất bên trái</b> bạn chết vì kiếm gỉ vào đêm hôm sau.', 'If the wolves eat you, <b>the nearest wolf on your left</b> dies of your rusty sword the next night.'] },
    twins: { vi: 'Anh Em', en: 'Twins', icon: '👬', team: 'village',
      do: ['Bạn ngủ suốt đêm.', 'You sleep all night.'],
      day: ['Hai lá bài biết nhau: bạn biết chắc <b>một người vô tội</b>.', 'Two cards that know each other: you know <b>one person</b> is innocent for sure.'] },
    tanner: { vi: 'Chán Đời', en: 'Tanner', icon: '🥱', team: 'tanner',
      do: ['Bạn ngủ suốt đêm, chán đời.', 'You sleep all night, fed up with life.'],
      day: ['Bạn chơi một mình: thắng khi <b>bị dân làng loại</b>. Chết vì Sói thì không tính.', 'You play alone: you win if <b>the village votes you out</b>. Dying to the wolves does not count.'] }
  };
  /* the ⓘ card on the setup screen: how players feel about the role, when it shines, how hard it is to play (1–5) */
  const INFO = {
    wolf: [3, 'Vai ai cũng mong: nói dối cả bàn mà vẫn tỉnh. Hay nhất khi bầy biết phối hợp và đổ tội có chủ đích.', 'Everyone’s favourite: lie to the whole table and stay calm. Best when the pack coordinates and frames on purpose.'],
    villager: [2, 'Bị chê là “vai trắng”, nhưng dân làng biết suy luận mới là người thắng ván. Vui khi cả bàn tranh luận to.', 'Called the blank card, yet a sharp villager wins games. Fun when the table argues loudly.'],
    seer: [4, 'Vai quyền lực nhất và nguy hiểm nhất: nói sớm là chết, nói muộn là thua. Hay khi biết úp mở.', 'The strongest and most hunted card: speak too soon and die, too late and lose. Shines when played coy.'],
    guard: [3, 'Âm thầm mà sướng: một đêm cứu đúng người là cả bàn nhớ. Hay khi đoán được Sói định cắn ai.', 'Quiet but thrilling: one right save and the table remembers. Shines when you read the wolves.'],
    witch: [3, 'Hai bình thuốc, hai quyết định lớn. Người chơi mê vì cú độc bất ngờ. Hay khi giữ thuốc tới đúng lúc.', 'Two potions, two big calls. Players love the surprise poison. Shines when you hold them for the right moment.'],
    hunter: [2, 'Dễ chơi, kết thúc bằng một phát bắn kịch tính. Hay khi bạn đã để ý kỹ ai là Sói.', 'Easy, and you go out with a bang. Shines when you have been watching closely.'],
    cupid: [1, 'Dễ thương và gây hỗn loạn: cặp đôi khác phe làm cả ván rối tung. Hay với nhóm thích drama.', 'Cute chaos: a cross-team couple scrambles the whole game. Great for drama-loving groups.'],
    mayor: [2, 'Không phải lá bài mà là cuộc bầu cử: sáng đầu tiên đã có tranh luận. Hay khi bàn đông.', 'Not a card but an election: the first morning starts with a fight. Best at big tables.'],
    elder: [2, 'Một vai “tấm khiên”: khó chết vì Sói, nhưng loại nhầm là cả làng trả giá. Hay khi làng hay bầu bừa.', 'A tank: hard for wolves to kill, but vote him out and the whole village pays. Great for trigger-happy villages.'],
    cursed: [2, 'Đổi phe giữa chừng là khoảnh khắc ai cũng thích kể lại. Độ khó tăng hẳn khi đã thành Sói.', 'Switching sides mid-game is the story everyone retells. Gets much harder once turned.'],
    idiot: [1, 'Vai hài: bị loại mà vẫn sống, cả bàn cười. Hay để phạt những làng hay bầu vội.', 'A comic card: voted out and still alive, the table laughs. Punishes hasty villages.'],
    girl: [3, 'Hồi hộp nhất ván: liều hé mắt để biết Sói. Online là một ván cược may rủi; ngoài đời thì cần gan.', 'The most nerve-racking card: risk a peek to see a wolf. Online it is a gamble; in person it takes guts.'],
    cub: [2, 'Đơn giản cho phe Sói, nhưng làm dân làng phải nghĩ kỹ trước khi loại một con Sói.', 'Simple for the pack, yet it makes the village think twice before killing a wolf.'],
    wild: [2, 'Một bí mật nhỏ có thể đổi phe: vui khi người mẫu là nhân vật trung tâm của ván.', 'A small secret that can flip sides: fun when the model is at the centre of the game.'],
    white: [5, 'Vai khó nhất: giả làm Sói giữa bầy Sói, chờ đâm sau lưng. Chỉ hợp bàn đông (3 Sói trở lên).', 'The hardest card: a wolf among wolves, waiting to stab them. Only for big tables (3+ wolves).'],
    piper: [4, 'Phe thứ ba lặng lẽ: cả làng mải tìm Sói thì bạn thắng. Hay với bàn 12 người trở lên.', 'A quiet third side: while the village hunts wolves, you win. Best with 12 or more.'],
    fox: [3, 'Vai soi của người lười: thông tin mờ mà nhanh. Hay khi chỗ ngồi được xếp đúng.', 'A lazy seer: fast, blurry information. Shines when the seating order is right.'],
    scapegoat: [2, 'Vai “gánh tội”: ai cũng hơi tội, nhưng làm hòa phiếu thành cú twist. Hay ở bàn hay hòa.', 'The fall guy: a little sad, but it turns a tied vote into a twist. Good for tie-prone tables.'],
    thief: [2, 'Vai “mở màn”: chưa biết mình phe nào cho tới đêm đầu. Bàn Việt rất mê, vì cả ván bắt đầu bằng một bí mật.', 'An opening twist: you do not know your side until night one. A Vietnamese table favourite, since the game starts on a secret.'],
    wseer: [4, 'Sói có mắt: bầy biết ai là Tiên Tri trước khi cô ấy kịp nói. Hay khi Sói biết dùng thông tin mà không lộ.', 'A wolf with eyes: the pack finds the seer before she speaks. Shines when the wolves use it without giving themselves away.'],
    lycan: [3, 'Dân làng xui nhất: bị soi ra Sói. Cả bàn cãi nhau to, và đó là cái vui.', 'The unluckiest villager: the seer calls him a wolf. The table argues loudly, which is the fun.'],
    knight: [1, 'Dễ chơi và báo thù sau khi chết: Sói phải nghĩ trước khi cắn.', 'Easy, with revenge from beyond: the wolves must think before they bite.'],
    twins: [1, 'Hai người tin nhau ngay từ đầu: một liên minh nhỏ giữa làng. Hay cho người mới.', 'Two people who trust each other from the start: a small alliance. Great for beginners.'],
    tanner: [3, 'Vai lầy nhất: muốn bị loại mà không được lộ ý. Cả bàn cười khi hắn thắng.', 'The trolliest card: wants to be voted out without showing it. The table laughs when he wins.']
  };
  const rname = r => (ROLE[r] ? (lang() === 'en' ? ROLE[r].en : ROLE[r].vi) : '?');
  const rart = (r, cls) => '<span class="ms-art ' + (cls || '') + '"><img src="' + ART + 'role-' + r + '.webp' + AV + '" alt="" onerror="this.remove()"><i>' + (ROLE[r] ? ROLE[r].icon : '❔') + '</i></span>';
  const PACKR = { wolf: 1, cub: 1, white: 1, wseer: 1 };
  const meWolf = v => !!PACKR[v.role] || !!v.turned; // a turned Sói Nguyền / Đứa Trẻ Hoang scratches like a wolf
  const wolfish = (v, p) => !!PACKR[p.role] || (v.turnedList || []).indexOf(p.name) >= 0;
  const WIN = {
    wolves: ['🐺', 'Ma Sói thắng!', 'The werewolves win!', 'Cả làng đã bị ăn thịt.', 'The village has been eaten.', 'win-wolves'],
    village: ['🎉', 'Dân Làng thắng!', 'The village wins!', 'Không còn con Sói nào.', 'Not a single wolf is left.', 'win-village'],
    white: ['🤍', 'Sói Trắng thắng!', 'The White Wolf wins!', 'Chỉ còn một mình hắn.', 'He is the last one standing.', 'win-white'],
    piper: ['🪈', 'Kẻ Thổi Sáo thắng!', 'The Pied Piper wins!', 'Cả làng đã bị thôi miên.', 'The whole village is charmed.', 'win-piper'],
    lovers: ['💘', 'Cặp đôi thắng!', 'The lovers win!', 'Tình yêu vượt qua mọi phe.', 'Love beat both sides.', 'win-lovers'],
    tanner: ['🥱', 'Chán Đời thắng!', 'The Tanner wins!', 'Cả làng loại hắn: đúng điều hắn muốn.', 'The village voted him out: just what he wanted.', 'win-tanner'],
    nobody: ['🪦', 'Không ai thắng', 'Nobody wins', 'Cả làng đã chết hết.', 'Everyone is dead.', 'win-nobody'] };
  const win = (w, k) => (WIN[w] || WIN.village)[k];
  const winTitle = w => lang() === 'en' ? win(w, 2) : win(w, 1), winSub = w => lang() === 'en' ? win(w, 4) : win(w, 3);
  const tag = r => r ? '<span class="ms-rtag r-' + r + '">' + (ROLE[r] ? ROLE[r].icon : '') + ' ' + rname(r) + '</span>' : '';

  /* ---------- the narrator's script ---------- */
  const NEXT = {
    deal: ['Bắt đầu', 'Start'], sleep: ['Tiếp', 'Next'], guard: ['Đi ngủ', 'Sleep'], wolves: ['Đi ngủ', 'Sleep'],
    witch: ['Đi ngủ', 'Sleep'], seer: ['Đi ngủ', 'Sleep'], wake: ['☀️ Đánh thức', '☀️ Wake up'], dawn: ['Sang ban ngày', 'To the day'], hunter: ['Bắn', 'Shoot'],
    day: ['Mở bỏ phiếu', 'Open the vote'], vote: ['Đóng bỏ phiếu', 'Close the vote'], verdict: ['Đêm xuống', 'Night falls'],
    cupid: ['Đi ngủ', 'Sleep'], wild: ['Đi ngủ', 'Sleep'], fox: ['Đi ngủ', 'Sleep'], white: ['Đi ngủ', 'Sleep'], piper: ['Đi ngủ', 'Sleep'],
    elect: ['Chốt', 'Confirm'], heir: ['Trao chức', 'Hand over'], goat: ['Chốt', 'Confirm'], thief: ['Đi ngủ', 'Sleep'], wseer: ['Đi ngủ', 'Sleep']
  };
  const who = n => '<b class="ms-who">' + esc(n) + '</b>';
  const list = ns => ns.map(who).join(L(' và ', ' and '));
  const used = t => ' <span class="ms-used">(' + t + ')</span>'; // a line that no longer applies is still read out, marked
  function script(v) {
    const n = v.n || {}, st = v.stage, rl = r => rname(r), first = v.night === 1, dead = v.deaths || [];
    const fake = v.fake ? '<p class="ms-fake">' + L('Vai này đã chết. Vẫn đọc như bình thường, chờ vài giây rồi bấm Tiếp, để không ai đoán ra.', 'This role is dead. Read it as usual, wait a few seconds, then Next, so nobody can tell.') + '</p>' : '';
    const S = {
      deal: [L('Mọi người xem vai của mình trên điện thoại, đừng cho ai thấy. Xem xong bấm <b>Đã xem</b>.', 'Everyone, look at your role on your phone and keep it hidden. Tap <b>Seen it</b> when done.')],
      sleep: [L('Màn đêm buông xuống. Cả làng nhắm mắt lại.', 'Night falls. Everyone, close your eyes.') + (first ? ' ' + L('Đây là đêm đầu tiên.', 'This is the first night.') : '')],
      guard: [L('Bảo vệ ơi, dậy đi.', 'Bodyguard, wake up.'), L('Đêm nay bạn muốn bảo vệ ai?', 'Who do you protect tonight?'), L('Bảo vệ đi ngủ.', 'Bodyguard, go to sleep.')],
      wolves: [L('Ma sói ơi, dậy đi.', 'Werewolves, wake up.') + (first ? ' ' + L('Các bạn nhìn mặt nhau nhé.', 'Look at each other.') : ''), L('Đêm nay các bạn muốn cắn ai? Thống nhất chỉ vào một người.', 'Who do you eat tonight? Agree and point at one person.'), L('Ma sói đi ngủ.', 'Werewolves, go to sleep.')],
      witch: [L('Phù thủy ơi, dậy đi.', 'Witch, wake up.'),
        (v.fake ? L('Đêm nay người này bị cắn (chỉ vào một người bất kỳ).', 'Tonight this person was attacked (point at anyone).') : v.potions && !v.potions.heal ? L('Đêm nay có người bị cắn.', 'Someone was attacked tonight.') + ' <b>' + L('(Hết bình cứu: đừng chỉ ai.)', '(No heal left: point at nobody.)') + '</b>' : L('Đêm nay người này bị cắn: ', 'Tonight this person was attacked: ') + (n.wolf ? who(n.wolf) + ' ' + L('(chỉ vào họ)', '(point at them)') : '—')),
        L('Bạn có muốn dùng bình cứu không?', 'Do you use your heal potion?') + (v.potions && !v.potions.heal ? used(L('đã dùng', 'used')) : n.wolf && !v.opts.witchSelf && (v.players.find(p => p.name === n.wolf) || {}).role === 'witch' ? used(L('không được tự cứu', 'cannot heal herself')) : ''),
        L('Bạn có muốn dùng bình độc không? Nếu có, chỉ vào người đó.', 'Do you use your poison? If so, point at them.') + (v.potions && !v.potions.poison ? used(L('đã dùng', 'used')) : ''),
        L('Phù thủy đi ngủ.', 'Witch, go to sleep.')],
      thief: [L('Ăn Trộm ơi, dậy đi.', 'Thief, wake up.'), L('Đây là hai lá bài thừa. Bạn muốn đổi lấy lá nào, hay giữ lá của mình?', 'Here are the two spare cards. Do you take one, or keep yours?') + (v.spares && v.spares.every(r => PACKR[r]) ? ' <b>' + L('(Cả hai là Sói: phải lấy một.)', '(Both are wolves: he must take one.)') + '</b>' : ''), L('Ăn Trộm đi ngủ.', 'Thief, go to sleep.')],
      wseer: [L('Sói Tiên Tri ơi, dậy đi.', 'Wolf Seer, wake up.'), L('Bạn muốn xem vai của ai?', 'Whose card do you want to see?'), L('Sói Tiên Tri đi ngủ.', 'Wolf Seer, go to sleep.')],
      seer: [L('Tiên tri ơi, dậy đi.', 'Seer, wake up.'), L('Bạn muốn xem ai?', 'Whose role do you want to see?'), L('Tiên tri đi ngủ.', 'Seer, go to sleep.')],
      cupid: [L('Thần Tình Yêu ơi, dậy đi.', 'Cupid, wake up.'), L('Chỉ vào hai người để se duyên.', 'Point at two people to make them lovers.'), L('Thần Tình Yêu đi ngủ.', 'Cupid, go to sleep.'), L('(Sau đó: chạm nhẹ vai hai người yêu, họ mở mắt nhìn nhau rồi ngủ lại.)', '(Then tap both lovers on the shoulder: they open their eyes, look at each other, and sleep again.)')],
      wild: [L('Đứa Trẻ Hoang ơi, dậy đi.', 'Wild Child, wake up.'), L('Chỉ vào người mẫu của bạn.', 'Point at your role model.'), L('Đứa Trẻ Hoang đi ngủ.', 'Wild Child, go to sleep.')],
      fox: [L('Con Cáo ơi, dậy đi.', 'Fox, wake up.'), L('Bạn muốn đánh hơi ai?', 'Who do you sniff?'), L('Con Cáo đi ngủ.', 'Fox, go to sleep.')],
      white: [L('Sói Trắng ơi, dậy đi.', 'White Wolf, wake up.'), L('Bạn có muốn giết một con Sói không? Chỉ vào nó, hoặc lắc đầu.', 'Do you kill a wolf? Point at it, or shake your head.'), L('Sói Trắng đi ngủ.', 'White Wolf, go to sleep.')],
      piper: [L('Kẻ Thổi Sáo ơi, dậy đi.', 'Piper, wake up.'), L('Chỉ vào hai người để thôi miên.', 'Point at two people to charm.'), L('Kẻ Thổi Sáo đi ngủ.', 'Piper, go to sleep.'), L('(Sau đó: chạm nhẹ vai những người bị thôi miên; họ mở mắt nhận ra nhau rồi ngủ lại.)', '(Then tap the charmed on the shoulder: they open their eyes, see each other, and sleep again.)')],
      elect: [L('Trước khi thảo luận, cả làng bầu <b>Trưởng Làng</b>. Ai muốn ứng cử thì nói vài câu, rồi mọi người bầu trên điện thoại.', 'Before the talk, the village elects a <b>Mayor</b>. Candidates say a few words, then everyone votes on their phone.')],
      heir: [who(v.heir || '?') + L(' là Trưởng Làng và đã chết. Trao chức cho ai?', ' was the Mayor and has died. Who gets the sash?')],
      goat: [who(v.goatBy || '?') + L(' (Kẻ Thế Mạng) chết vì hòa phiếu. Trước khi đi, hắn chọn <b>những ai được bỏ phiếu ngày mai</b>. Những người còn lại phải ngồi ngoài một lần.', ' (the Scapegoat) died for the tie. Before he goes, he names <b>who may vote tomorrow</b>. Everyone else sits out that one vote.')],
      wake: [L('Trời sáng rồi, cả làng mở mắt ra.', 'Morning! Everyone, open your eyes.'), L('Cả làng xem chuyện đêm qua trên màn hình lớn hoặc điện thoại.', 'Everyone, watch last night’s story on the big screen or your phone.')],
      dawn: [dead.length ? L('Đêm qua, ', 'Last night, ') + list(dead) + L(' đã chết.', (dead.length > 1 ? ' died.' : ' died.')) + (v.opts.reveal ? ' ' + dead.map(d => esc(d) + ': ' + rl((v.players.find(p => p.name === d) || {}).role)).join(' · ') : '')
          : L('Đêm qua là một đêm bình yên: không ai chết.', 'Last night was quiet: nobody died.')],
      hunter: [who(v.hunter || '?') + L(' là Thợ săn. Trước khi chết, Thợ săn được bắn một người.', ' is the Hunter. Before dying, the hunter shoots one person.'), L('Thợ săn, bạn bắn ai?', 'Hunter, who do you shoot?')],
      day: [L('Mặt trời mọc. Cả làng thảo luận: ai là Ma sói?', 'The sun rises. Village, discuss: who are the werewolves?') + (v.talkTotal ? ' ' + L('Khi mặt trời lặn, mọi người bỏ phiếu.', 'When the sun sets, everyone votes.') : '')],
      vote: [v.opts.vote === 'most' ? L('Mọi người bỏ phiếu trên điện thoại. Người nhiều phiếu nhất sẽ bị loại.', 'Everyone, vote on your phone. Whoever gets the most votes is out.')
        : L('Mọi người bỏ phiếu trên điện thoại. Phải <b>quá bán</b> (' + (Math.floor(v.voters / 2) + 1) + '/' + v.voters + ' phiếu) mới bị loại.', 'Everyone, vote on your phone. It takes <b>more than half</b> (' + (Math.floor(v.voters / 2) + 1) + ' of ' + v.voters + ') to be out.')],
      verdict: [verdictLine(v)],
      end: [winTitle(v.winner) + ' ' + winSub(v.winner)]
    }[st] || [];
    return fake + '<ol class="ms-lines">' + S.map(x => '<li>' + x + '</li>').join('') + '</ol>';
  }
  function verdictLine(v) {
    const vd = v.verdict; if (!vd) return '';
    if (vd.idiot) return who(vd.out) + L(' bị loại… và lật bài: <b>Thằng Ngốc</b>! Vẫn sống, nhưng mất quyền bỏ phiếu.', ' is voted out… and shows the card: the <b>Village Idiot</b>! Alive, but no vote any more.');
    if (vd.goat) return L('Hòa phiếu: ', 'A tie: ') + list(vd.tie || []) + L('. <b>Kẻ Thế Mạng</b> ', '. The <b>Scapegoat</b> ') + who(vd.out) + L(' chết thay.', ' dies instead.');
    if (vd.out) return who(vd.out) + L(' bị dân làng loại, ', ' is voted out, ') + (vd.tally[vd.out] || 0) + L(' phiếu.', ' votes.') + (v.opts.reveal ? ' ' + esc(vd.out) + ': ' + rname((v.players.find(p => p.name === vd.out) || {}).role) : '');
    if (vd.short) return who(vd.short) + ', ' + (vd.tally[vd.short] || 0) + L(' phiếu, chưa quá bán. Không ai bị loại.', ' votes, not more than half. Nobody is out.');
    if (vd.tie) return L('Hòa phiếu: ', 'A tie: ') + list(vd.tie) + L('. Không ai bị loại.', '. Nobody is out.');
    return L('Không ai bị loại.', 'Nobody is out.');
  }
  const STAGE = st => ({ deal: L('Chia vai', 'Dealing roles'), sleep: L('Đêm', 'Night'), act: L('Đêm', 'Night'), wake: L('Sắp sáng', 'Before dawn'), guard: rname('guard'), wolves: rname('wolf'), witch: rname('witch'), seer: rname('seer'), dawn: L('Bình minh', 'Morning'), hunter: rname('hunter'), day: L('Thảo luận', 'Discussion'), vote: L('Bỏ phiếu', 'Vote'), verdict: L('Kết quả', 'Result'), end: L('Kết thúc', 'The end'), cupid: rname('cupid'), wild: rname('wild'), fox: rname('fox'), white: rname('white'), piper: rname('piper'), thief: rname('thief'), wseer: rname('wseer'), elect: L('Bầu Trưởng Làng', 'Electing the mayor'), heir: rname('mayor'), goat: rname('scapegoat') })[st] || st;
  const ICON = { guard: 'shield', witch: 'heal', seer: 'seer', hunter: 'crossbow', vote: 'vote', verdict: 'vote' };
  const icon = (k, cls) => ICON[k] ? '<img class="ms-ico ' + (cls || '') + '" src="' + ART + 'icon-' + ICON[k] + '.webp' + AV + '" alt="">' : '';
  const isNight = st => ['sleep', 'guard', 'wolves', 'witch', 'seer', 'wake', 'act', 'cupid', 'wild', 'fox', 'white', 'piper', 'thief', 'wseer'].indexOf(st) >= 0;
  const dark = st => isNight(st) || st === 'dawn' || st === 'hunter' && false;
  const head = v => '<div class="ms-head ' + (dark(v.stage) ? 'night' : 'day') + '"><span class="ms-moon">' + (dark(v.stage) ? '🌙' : v.stage === 'vote' || v.stage === 'verdict' ? '🌇' : '☀️') + '</span><b>' + (isNight(v.stage) || v.stage === 'dawn' ? L('Đêm ', 'Night ') + v.night : v.stage === 'deal' ? '' : L('Ngày ', 'Day ') + v.day) + '</b><span class="ms-stage">' + (isNight(v.stage) && !v.isNarrator ? L('Cả làng đang ngủ', 'The village sleeps') : icon(v.stage) + STAGE(v.stage)) + '</span>' + // players never see which role is awake
    '<button class="ms-lang" data-act="ms-lang">' + (lang() === 'en' ? 'VI' : 'EN') + '</button></div>';

  /* ---------- the narrator's phone ---------- */
  // the role being called right now (its players glow on the narrator's phone, so they know who they are talking to)
  const CALLED = { thief: 'thief', wseer: 'wseer', guard: 'guard', wolves: 'wolf', witch: 'witch', seer: 'seer', cupid: 'cupid', wild: 'wild', fox: 'fox', white: 'white', piper: 'piper' };
  const calledNames = v => v.players.filter(p => p.alive && CALLED[v.stage] && (v.stage === 'wolves' ? wolfish(v, p) : p.role === CALLED[v.stage])).map(p => p.name);
  function calledLine(v) {
    const ns = calledNames(v); if (!ns.length) return '';
    return '<p class="ms-called">📣 ' + L('Đang gọi: ', 'Calling: ') + ns.map(n => K().av(n, 'sm') + '<b>' + esc(n) + '</b>').join(' ') + ' ' + tag(CALLED[v.stage]) + '</p>';
  }
  function picker(v, key, filter, allowNone, noneLabel) {
    const cur = (v.n || {})[key], called = calledNames(v);
    return '<div class="ms-pick">' + v.players.filter(p => p.alive).map(p => {
      const bad = filter && filter(p), c = called.indexOf(p.name) >= 0;
      return '<button class="ms-p' + ((Array.isArray(cur) ? cur.indexOf(p.name) >= 0 : cur === p.name) ? ' on' : '') + (bad ? ' off' : '') + (c ? ' called' : '') + '" data-act="ms-set" data-k="' + key + '" data-v="' + esc(p.name) + '"' + (bad ? ' disabled' : '') + '>' + K().av(p.name, 'sm') + '<b>' + esc(p.name) + '</b>' + tag(p.role) + (c ? '<i class="ms-callme">📣</i>' : '') + '</button>';
    }).join('') + (allowNone ? '<button class="ms-p none' + (cur === null ? ' on' : '') + '" data-act="ms-set" data-k="' + key + '" data-v="">' + (noneLabel || L('Không ai', 'Nobody')) + '</button>' : '') + '</div>';
  }
  function narrator(v, ctx) {
    const n = v.n || {}, st = v.stage;
    let body = '';
    if (st === 'deal') body = '<div class="ms-roster">' + v.players.map((p, i) => '<div class="ms-r">' + K().av(p.name, 'sm') + '<b>' + esc(p.name) + '</b>' + tag(p.role) + '<span class="ms-ok">' + (p.ready ? '✓' : '…') + '</span>' +
      '<button class="mini-btn" data-act="ms-seat" data-n="' + esc(p.name) + '" data-d="-1"' + (i ? '' : ' disabled') + ' aria-label="Move up">▲</button><button class="mini-btn" data-act="ms-seat" data-n="' + esc(p.name) + '" data-d="1"' + (i < v.players.length - 1 ? '' : ' disabled') + ' aria-label="Move down">▼</button></div>').join('') +
      '</div><p class="hint">' + L('Xếp lại cho khớp chỗ ngồi thật (theo chiều kim đồng hồ). ', 'Reorder to match the real seating (clockwise). ') + v.players.filter(p => p.ready).length + '/' + v.players.length + L(' đã xem vai.', ' have seen their role.') + '</p>';
    else if (!v.fake && st === 'guard') body = picker(v, 'guard', p => p.name === v.lastGuard || (!v.opts.guardSelf && p.role === 'guard')) + (v.lastGuard ? '<p class="hint">' + L('Đêm qua đã bảo vệ ', 'Protected last night: ') + esc(v.lastGuard) + '</p>' : '');
    else if (!v.fake && st === 'wolves') body = (v.rage ? '<p class="ms-wstate">🐺🐺 ' + L('Sói Con đã chết: đêm nay bầy cắn <b>hai người</b>.', 'The Wolf Cub died: tonight the pack eats <b>two</b>.') + '</p>' : '') + picker(v, 'wolf', p => wolfish(v, p)) + (v.rage ? '<h4 class="ms-sub2">' + L('Người thứ hai', 'The second one') + '</h4>' + picker(v, 'wolf2', p => wolfish(v, p) || p.name === n.wolf) : '');
    else if (!v.fake && st === 'thief') body = spareCards(v, 'ms-set', n.steal) + '<p class="hint">' + L('Cho Ăn Trộm xem hai lá giữa bàn rồi chạm lá hắn lấy.', 'Show the thief the two middle cards, then tap the one he takes.') + '</p>';
    else if (!v.fake && st === 'wseer') { body = picker(v, 'wsee', p => p.role === 'wseer'); if (n.wsee) { const r = (v.players.find(p => p.name === n.wsee) || {}).role; body = '<div class="ms-sign not">🔮 ' + L('Chỉ vào lá bài: ', 'Point at the card: ') + tag(r) + '</div>' + body; } }
    else if (!v.fake && st === 'cupid') body = picker(v, 'love', null) + '<p class="hint">' + L('Chạm hai người. Chạm lại để bỏ.', 'Tap two people. Tap again to undo.') + '</p>';
    else if (!v.fake && st === 'wild') body = picker(v, 'model', p => p.role === 'wild');
    else if (!v.fake && st === 'fox') { body = picker(v, 'fox', p => p.role === 'fox'); if (n.fox) body = '<div class="ms-sign ' + (n.foxRes ? 'wolf' : 'not') + '">' + (n.foxRes ? '🙂‍↕️ ' + L('GẬT ĐẦU: có Sói trong ba người', 'NOD: a wolf among the three') : '🙂‍↔️ ' + L('LẮC ĐẦU: không có Sói (Cáo mất mũi)', 'SHAKE: no wolf (the fox loses its nose)')) + '</div>' + body; }
    else if (!v.fake && st === 'white') body = picker(v, 'white', p => !wolfish(v, p) || p.role === 'white', true, L('Tha', 'Spare'));
    else if (!v.fake && st === 'piper') body = picker(v, 'charm', p => p.role === 'piper' || (v.charmed || []).indexOf(p.name) >= 0) + '<p class="hint">' + L('Chạm hai người chưa bị thôi miên.', 'Tap two people not yet charmed.') + '</p>';
    else if (st === 'elect') body = voteBoard(v, true, true);
    else if (st === 'heir') body = picker(v, 'heir', p => p.name === v.heir);
    else if (st === 'goat') body = picker(v, 'goat', null) + '<p class="hint">' + L('Chạm những người hắn cho bỏ phiếu (ít nhất một). Chạm lại để bỏ.', 'Tap everyone he lets vote (at least one). Tap again to undo.') + '</p>';
    else if (!v.fake && st === 'witch') {
      // two questions, two answers: both must be answered (Yes / No, then someone / No) before Next
      const canHeal = v.potions.heal && n.wolf && (v.opts.witchSelf || (v.players.find(p => p.name === n.wolf) || {}).role !== 'witch');
      body = '<div class="ms-wq"><h4><img class="ms-ico" src="' + ART + 'icon-heal.webp' + AV + '" alt="">1 · ' + L('Bình cứu', 'Heal') + (v.potions.heal ? ': ' + L('cứu ', 'save ') + who(n.wolf || '?') + '?' : '') + '</h4>' +
        (canHeal ? '<div class="ms-q"><button class="btn sm' + (n.heal === true ? '' : ' ghost') + '" data-act="ms-heal" data-v="1">' + L('Có', 'Yes') + '</button><button class="btn sm' + (n.heal === false ? '' : ' ghost') + '" data-act="ms-heal" data-v="0">' + L('Không', 'No') + '</button></div>'
          : '<p class="hint">' + (v.potions.heal ? L('Không được tự cứu: vẫn hỏi như thường.', 'Cannot heal herself: still ask as usual.') : L('Đã dùng: vẫn hỏi như thường, nhưng đừng cho biết ai bị cắn.', 'Used: still ask as usual, but do not show who was attacked.')) + '</p>') + '</div>' +
        '<div class="ms-wq"><h4><img class="ms-ico" src="' + ART + 'icon-poison.webp' + AV + '" alt="">2 · ' + L('Bình độc: đầu độc ai?', 'Poison: who?') + '</h4>' +
        (v.potions.poison ? picker(v, 'poison', p => p.role === 'witch', true, L('Không', 'No')) : '<p class="hint">' + L('Hết bình độc: vẫn hỏi như thường.', 'No poison left: still ask as usual.') + '</p>') + '</div>';
    } else if (!v.fake && st === 'seer') {
      body = picker(v, 'seer', p => p.role === 'seer');
      if (n.seer) { const sr = (v.players.find(p => p.name === n.seer) || {}).role, w = !!PACKR[sr] || sr === 'lycan' || (v.turnedList || []).indexOf(n.seer) >= 0; body = '<div class="ms-sign ' + (w ? 'wolf' : 'not') + '">' + (w ? '🙂‍↕️ ' + L('GẬT ĐẦU: là Ma sói', 'NOD: a werewolf') : '🙂‍↔️ ' + L('LẮC ĐẦU: không phải Sói', 'SHAKE: not a werewolf')) + '</div>' + body; }
    } else if (st === 'hunter') body = picker(v, 'shot', p => p.name === v.hunter, true);
    else if (st === 'dawn' && v.strip) body = comic(v, 'narr'); // the comic plays on every screen; the narrator can skip it forward for everyone
    else if (st === 'day') body = sunBar(v, ctx.receivedAt) + '<div class="ms-q">' + (v.talkMs != null ? '<button class="btn sm ghost" data-act="ms-talkadd">+1 ' + L('phút', 'min') + '</button><button class="btn sm ghost" data-act="ms-talk" data-v="0">' + L('Dừng giờ', 'Stop the clock') + '</button>'
      : [2, 3, 5].map(m => '<button class="btn sm ghost" data-act="ms-talk" data-v="' + m * 60 + '">☀️ ' + m + ' ' + L('phút', 'min') + '</button>').join('')) + '</div>';
    else if (st === 'vote') body = voteBoard(v, true);
    else if (st === 'verdict' || st === 'end') body = board(v);
    if (st === 'end') body += endHTML(v);
    const err = narrErr(v) ? '<p class="ms-err">' + esc(narrErr(v)) + '</p>' : '';
    const hold = st === 'dawn'; // the comic has the whole screen; who died is said when the day begins (so the strip never gets squeezed)
    return calledLine(v) + (st === 'day' || st === 'hunter' ? lastNight(Object.assign({}, v, { stage: 'day' })) : '') + (hold ? '' : '<div class="ms-script">' + script(v) + '</div>') + body + err;
  }
  // the day clock: the sun crossing the sky; at sunset the vote opens by itself
  function sunBar(v, rcv) {
    if (v.talkMs == null || !v.talkTotal) return '';
    return '<div class="ms-sunbar">' + K().tbar(rcv + v.talkMs, v.talkTotal, '🌇 ' + L('Bỏ phiếu khi mặt trời lặn', 'Vote at sunset')) + '</div>';
  }
  function voteBoard(v, narr, elect) {
    const tally = {}; Object.values(v.votes || {}).forEach(x => { if (x && x !== '-') tally[x] = (tally[x] || 0) + 1; });
    return '<div class="ms-votes">' + v.players.filter(p => p.alive).map(p => {
      const mine = (v.votes || {})[p.name];
      return '<div class="ms-vr">' + K().av(p.name, 'sm') + '<b>' + esc(p.name) + '</b>' + (narr ? '<select data-act="ms-vfor" data-n="' + esc(p.name) + '"><option value="">' + L('chưa bầu', 'no vote') + '</option><option value="-"' + (mine === '-' ? ' selected' : '') + '>' + L('bỏ trắng', 'skip') + '</option>' +
        v.players.filter(q => q.alive && (elect || q.name !== p.name)).map(q => '<option' + (mine === q.name ? ' selected' : '') + '>' + esc(q.name) + '</option>').join('') + '</select>' : '') + '<em>' + (tally[p.name] || '') + '</em></div>';
    }).join('') + '</div><p class="hint">' + v.votedN + '/' + v.voters + L(' đã bầu', ' voted') + '</p>';
  }
  function voteLines(v) {
    const vd = v.verdict; if (!vd) return '';
    const rows = Object.keys(vd.votes || {}).map(a => '<li>' + K().av(a, 'sm') + esc(a) + ' <i>→</i> ' + (vd.votes[a] === '-' ? '<span class="dim">' + L('bỏ trắng', 'skip') + '</span>' : K().av(vd.votes[a], 'sm') + esc(vd.votes[a])) + '</li>').join('');
    return rows ? '<ul class="ms-lines-v">' + rows + '</ul>' : '';
  }

  /* ---------- the players' phones ----------
     Everyone's screen looks the same: no role anywhere (not your own, not your pack, not the dead), so a glance at a
     phone gives nothing away. Your card shows only while you hold the button; let go and it is gone. */
  const meOf = v => v.players.find(p => p.name === v.me);
  const seeRole = (v, p) => !!p.role && (v.isNarrator || v.stage === 'end' || (!p.alive && v.opts.reveal) || (!!meOf(v) && !meOf(v).alive && v.opts.deadSee && p.name !== v.me));
  function cardBack() {
    return '<div class="ms-card back" data-hold="1"><span class="ms-cb"><img src="' + ART + 'back.webp' + AV + '" alt="" onerror="this.remove()"><i>🌕</i></span><b>' + L('Giữ để xem vai', 'Hold to see your role') + '</b><small>' + L('Thả tay là úp lại. Đừng cho ai thấy.', 'Let go and it hides again. Keep it secret.') + '</small></div>';
  }
  function roleCard(v) {
    const r = v.role, R = ROLE[r] || {}, i = lang() === 'en' ? 1 : 0;
    return '<div class="ms-card front t-' + R.team + '">' + rart(r, 'big') + '<h2>' + rname(r) + '<small>' + (i ? R.vi : R.en) + '</small></h2>' +
      '<p class="ms-team">' + (v.turned ? L('Bạn đã thành Sói!', 'You have turned: a wolf now!') : R.team === 'wolves' ? L('Phe Sói', 'Wolf team') : R.team === 'white' || R.team === 'piper' ? L('Một mình một phe', 'Your own side') : L('Phe Dân làng', 'Village team')) + '</p>' +
      (v.lover ? '<p class="ms-mates">💘 ' + L('Người yêu: ', 'Your love: ') + K().av(v.lover, 'sm') + esc(v.lover) + '</p>' : '') +
      (v.twins && v.twins.length ? '<p class="ms-mates">👬 ' + L('Anh em của bạn: ', 'Your twin: ') + v.twins.map(n => K().av(n, 'sm') + esc(n)).join(' ') + '</p>' : '') +
      (r === 'wseer' && v.wseen && v.wseen.length ? '<p class="ms-mates">🔮 ' + v.wseen.map(x => esc(x.who) + ': ' + rname(x.role)).join(' · ') + '</p>' : '') +
      (r === 'wild' && v.model ? '<p class="ms-mates">🧒 ' + L('Người mẫu: ', 'Your model: ') + K().av(v.model, 'sm') + esc(v.model) + '</p>' : '') +
      (v.charmed && v.charmed.indexOf(v.me) >= 0 ? '<p class="ms-mates">🪈 ' + L('Bạn đã bị thôi miên', 'You are charmed') + '</p>' : '') +
      (v.wolves && v.wolves.length ? '<p class="ms-mates">' + L('Đồng bọn: ', 'Your pack: ') + v.wolves.map(n => K().av(n, 'sm') + esc(n)).join(' ') + '</p>' : '') +
      '<div class="ms-how"><h4>' + L('Ban đêm', 'At night') + '</h4><p>' + (v.auto && AUTO_DO[r] ? AUTO_DO[r][i] : R.do[i]) + '</p><h4>' + L('Ban ngày', 'By day') + '</h4><p>' + R.day[i] + '</p>' +
      (r === 'guard' ? '<p class="dim">' + (v.opts.guardSelf ? L('Bạn được tự bảo vệ mình.', 'You may protect yourself.') : L('Bạn không được tự bảo vệ mình.', 'You may not protect yourself.')) + '</p>' : '') +
      (r === 'witch' ? '<p class="dim">' + (v.opts.witchSelf ? L('Bạn được tự cứu mình.', 'You may heal yourself.') : L('Bạn không được tự cứu mình.', 'You may not heal yourself.')) + '</p>' : '') +
      '</div><small class="ms-hide">' + L('Thả tay để úp lại', 'Let go to hide it') + '</small></div>';
  }
  /* Ghim (pins): one per wolf in the game, stuck where you touch the card. Everyone sees every pin, nobody sees whose
     (your own wear a gold ring on your phone only). A pin on someone who dies stays there, spent. */
  const pinsOn = (v, name) => (v.pins || []).filter(q => q.t === name).sort((a, b) => (b.mine ? 1 : 0) - (a.mine ? 1 : 0));
  // the pins on a card sit in one fixed place (top left), yours first with a gold ring
  const pinsHTML = on => on.length ? '<span class="ms-pins">' + on.slice(0, 6).map(q => '<i class="ms-pin' + (q.mine ? ' mine' : '') + (q.dead ? ' spent' : '') + '"></i>').join('') + (on.length > 6 ? '<b>+' + (on.length - 6) + '</b>' : '') + '</span>' : '';
  /* The vote: a scratch over the one you pick. A villager's is two rough strokes crossing; a wolf's is three claw marks.
     Drawn once: `el` is how long ago it landed, so a re-render carries on instead of drawing it again. */
  function scratch(q, w, seed, claw) {
    const r = lcg(seed * 7919), x1 = q[0], y1 = q[1], x2 = q[2], y2 = q[3], dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, a = [], b = [], N = 16;
    for (let i = 0; i <= N; i++) {
      const u = i / N, prof = claw ? Math.min(1, u * 5) * Math.pow(1 - u, 0.6) : Math.pow(Math.sin(Math.PI * u), 0.55), hw = w / 2 * prof * (0.8 + r() * 0.4) + 0.3;
      const cx = x1 + dx * u + nx * (r() - 0.5) * 1.2, cy = y1 + dy * u + ny * (r() - 0.5) * 1.2;
      a.push([cx + nx * hw, cy + ny * hw]); b.push([cx - nx * hw, cy - ny * hw]);
    }
    return 'M' + a.concat(b.reverse()).map(c => c[0].toFixed(1) + ' ' + c[1].toFixed(1)).join('L') + 'Z';
  }
  /* round 8: claw marks vary every time (angle, spacing, length, a little curve), thinner blades.
     strokes: [x1, y1, x2, y2, delay ms, seed] in a 0–100 box; el: how long ago this mark first landed (never replays) */
  function strokesSVG(cls, S, el, w, even) { // even: a symmetric blade (the X: both strokes thickest at their middles, where they cross)
    const id = 'sc' + (++ms.mid);
    return '<svg class="ms-x ' + cls + '" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + S.map((q, i) => '<mask id="' + id + i + '" maskUnits="userSpaceOnUse" x="-20" y="-20" width="140" height="140"><path class="grow" pathLength="100" d="M' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + 'L' + q[2].toFixed(1) + ' ' + q[3].toFixed(1) + '" style="animation-delay:' + Math.round(q[4] - el) + 'ms"/></mask>' +
      '<path class="sc" d="' + scratch(q, w, q[5] || i + 2, !even) + '" mask="url(#' + id + i + ')"/>').join('') + '</svg>';
  }
  const BITE_HOLD = 2600; // ms the bitten card stays up on the wolf phone before the moon screen
  const hashS = t => String(t).split('').reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0, 7);
  // one blade or a set of `n` parallel blades, leaning a random way; mirror flips the lean (for the X)
  function clawStrokes(seed, n, d0, mirror, cy0) {
    const r = lcg(seed), lean = (12 + r() * 26) * (r() < .5 ? -1 : 1) * (mirror ? -1 : 1) * Math.PI / 180, dx = Math.sin(lean), dy = Math.cos(lean), nx = dy, ny = -dx;
    const gap = 9 + r() * 4, cx = 50 + (r() - .5) * (cy0 ? 3 : 10), cy = (cy0 || 40) + (r() - .5) * (cy0 ? 2 : 6), out = []; // the avatar, above the name line
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * gap + (r() - .5) * 4, L = 68 + r() * 16, sh = (r() - .5) * 8;
      const mx = cx + nx * o + dx * sh, my = cy + ny * o + dy * sh;
      out.push([mx - dx * L / 2, my - dy * L / 2, mx + dx * L / 2, my + dy * L / 2, d0 + i * (55 + r() * 25), (seed + i * 101) % 997 + 2]);
    }
    return out;
  }
  // when a mark first showed on this phone (so a re-render keeps it drawn instead of drawing it again)
  function since(k) { ms.markAt = ms.markAt || {}; if (!ms.markAt[k]) ms.markAt[k] = Date.now(); return Date.now() - ms.markAt[k]; }
  function markSVG(kind, el, seed, thick, cy) { // thick: the big screen's marks are heavier
    if (kind === 'wolf') return strokesSVG('wolf', clawStrokes(seed || 11, 3, 0, false, cy), el, 1.9 * (1 + ((thick || 1) - 1) * .3));
    return strokesSVG(kind, xStrokes(seed || 5, cy), el, 2.2 * (1 + ((thick || 1) - 1) * .3), true); // two thin scratches, the same blade as the claw
  }
  // the X: two strokes that cross in the middle of the avatar (a touch of randomness, never lopsided)
  function xStrokes(seed, cy0) {
    const r = lcg(seed * 31 + 7), cx = 50 + (r() - .5) * (cy0 ? 1 : 4), cy = (cy0 || 40) + (r() - .5) * (cy0 ? 1 : 4), R = 31 + r() * 4, out = [];
    [45, 135].forEach((deg, i) => {
      const a = (deg + (r() - .5) * 10) * Math.PI / 180, dx = Math.cos(a) * R, dy = Math.sin(a) * R, sh = 0; // the strokes cross exactly at their middles
      const x1 = cx - dx + Math.cos(a) * sh, y1 = cy - dy + Math.sin(a) * sh, x2 = cx + dx + Math.cos(a) * sh, y2 = cy + dy + Math.sin(a) * sh;
      out.push([x1, y1, x2, y2, i ? 190 : 0, i ? 3 : 2]);
    });
    return out;
  }
  // the pack's night pick: one scratch per wolf on the card they chose; when they all agree, the full claw (rarely both hands: an X)
  function packMarks(v, t, name, by) {
    let h = '';
    const bit = t.bitten === name, kb = 'wb:' + v.night + ':' + name, elb = bit ? since(kb) : 0;
    (by || []).forEach(w => { const k = 'wp:' + v.night + ':' + w + ':' + name, el = since(k); h += strokesSVG('wolf one' + (bit ? ' gone' : ''), clawStrokes(hashS(k), 1, 0), el, 1.8).replace('<svg ', '<svg style="animation-delay:' + (-(bit ? elb : el)) + 'ms" '); }); // on the bite the faint singles clear first, then the claw draws clean
    if (bit) { // the bite: the full claw; rarely both hands, an X
      const sd = hashS(kb), x = sd % 9 === 0;
      h += strokesSVG('wolf', clawStrokes(sd, 3, 320), elb, 1.9) + (x ? strokesSVG('wolf', clawStrokes(sd + 77, 3, 680, true), elb, 1.9) : '');
    }
    return h;
  }

  // "Đã bầu", slapped on a card once: the stamp remembers when it first landed on this phone
  function votedStamp(v, name, tv) {
    const k = v.day + ':' + name; ms.votedAt = ms.votedAt || {}; if (!ms.votedAt[k]) ms.votedAt[k] = Date.now();
    return '<i class="ms-stampv' + (tv ? ' tv' : '') + '" style="animation-delay:' + (ms.votedAt[k] - Date.now()) + 'ms">' + L('Đã bầu', 'Voted') + '</i>';
  }
  function village(v, cls, o) {
    o = o || {};
    const pins = /pins/.test(cls || ''), marks = /marks/.test(cls || ''), vote = /vote/.test(cls || ''), pick = !!o.key;
    if (marks) marksOf(v);
    if (vote && v.myVote && v.myVote !== '-' && (ms.mark || {}).who !== v.myVote) ms.mark = { who: v.myVote, at: Date.now() };
    const sel = vote ? voteSel(v) : null;
    const big = v.players.length > 12 ? ' many' : '';
    return '<div class="ms-vil ' + (cls || '') + big + '">' + v.players.map(p => {
      const on = pinsOn(v, p.name), me = p.name === v.me, can = p.alive && (!me || v.stage === 'elect') && !(vote && v.myVote), bad = pick && (!p.alive || (o.bad && o.bad(p)));
      const act = pick ? (bad ? '' : ' data-act="ms-night" data-k="' + o.key + '" data-v="' + esc(p.name) + '" role="button"') : vote && can ? ' data-act="ms-vsel" data-v="' + esc(p.name) + '" role="button"' : pins && can ? ' data-act="ms-pin" data-v="' + esc(p.name) + '" role="button"' : '';
      const chosen = (vote && sel === p.name) || (pick && (Array.isArray(o.chosen) ? o.chosen.indexOf(p.name) >= 0 : o.chosen === p.name));
      return '<div class="ms-v' + (p.alive ? '' : ' dead') + (me ? ' me' : '') + (chosen ? ' chosen' : '') + (bad ? ' off' : '') + '" data-pl="' + esc(p.name) + '"' + act + '>' +
        (marks ? markBg(p) : '') + K().av(p.name, 'sm') + '<span class="ms-vn"><b>' + esc(p.name) + '</b></span>' + (v.mayor === p.name ? '<i class="ms-sash" title="' + rname('mayor') + '">🎖️</i>' : '') + (v.lover === p.name ? '<i class="ms-heart">💘</i>' : '') + ((v.charmed || []).indexOf(p.name) >= 0 && (v.role === 'piper' || (v.charmed || []).indexOf(v.me) >= 0) ? '<i class="ms-charm">🪈</i>' : '') +
        (p.alive ? '' : '<img class="ms-rip" src="' + ART + 'grave.webp' + AV + '" alt="dead">') + (seeRole(v, p) ? tag(p.role) : '') + seerMark(v, p.name) +
        (pins || !pick ? pinsHTML(on) : '') + (o.deco ? o.deco(p) : '') + (p.alive && v.stage === 'vote' && p.voted ? votedStamp(v, p.name) : '') +
        (vote && v.myVote === p.name && v.stage === 'elect' ? '<i class="ms-elv">🎖️</i>' : '') + (vote && v.myVote === p.name && v.stage !== 'elect' ? markSVG(meWolf(v) ? 'wolf' : 'human', Date.now() - ms.mark.at, hashS(v.day + ':' + p.name)).replace('<svg ', '<svg data-dim style="--dl:' + Math.round(1100 - (Date.now() - ms.mark.at)) + 'ms" ') : '') + (pick && o.mark && (Array.isArray(o.chosen) ? o.chosen.indexOf(p.name) >= 0 : o.chosen === p.name) ? o.mark : '') + (marks ? markHandle(p) : '') + '</div>';
    }).join('') + '</div>';
  }
  // the seer's notebook (online): what she has seen stays on the cards, only on her phone
  const seerMark = (v, name) => { const x = (v.seen || []).filter(q => q.who === name).pop(); return x ? '<span class="ms-seen ' + (x.wolf ? 'wolf' : 'ok') + '">' + (x.wolf ? '🐺' : '✓') + '</span>' : ''; };
  // Sói Tiên Tri's notebook: the roles he has read stay on the cards
  const wseenMark = (v, name) => { const x = (v.wseen || []).filter(q => q.who === name).pop(); return x ? '<span class="ms-tdeco">' + (ROLE[x.role] ? ROLE[x.role].icon : '') + ' ' + rname(x.role) + '</span>' : ''; };
  // the two cards in the middle (Ăn Trộm): tap one to take it, or keep your own
  function spareCards(v, act, cur, spares, must) {
    const sp = spares || v.spares || [], m = must == null ? sp.length === 2 && sp.every(r => PACKR[r]) : must, attr = 'data-act="' + act + '" data-k="steal"';
    return '<div class="ms-spares">' + sp.map((r, i) => '<button class="ms-spare' + (cur === i ? ' on' : '') + '" ' + attr + ' data-v="' + i + '">' + rart(r) + '<b>' + rname(r) + '</b><small>' + L('Lấy lá này', 'Take this one') + '</small></button>').join('') + '</div>' +
      (m ? '' : '<button class="btn ghost ms-keep' + (cur === null ? ' on' : '') + '" ' + attr + ' data-v="">' + L('Giữ', 'Keep') + '</button>');
  }
  // the night board (the game narrates): which role is up and what it is choosing, never who it is or whom they picked
  const DOING = { thief: ['đang xem hai lá bài thừa', 'is looking at the two spare cards'], cupid: ['đang ngắm hai người', 'is aiming at two people'], wild: ['đang chọn người mẫu', 'is choosing a role model'], guard: ['đang chọn người để canh', 'is choosing who to protect'],
    fox: ['đang đánh hơi', 'is sniffing around'], wolves: ['đang chọn con mồi', 'is choosing a victim'], wseer: ['đang lật trộm một lá vai', 'is reading a card'], white: ['đang rình bầy của mình', 'is eyeing the pack'], witch: ['đang cân nhắc hai bình thuốc', 'is weighing two potions'], seer: ['đang soi một người', 'is looking into someone'], piper: ['đang thổi sáo', 'is playing the pipe'] };
  function nightBoard(v, tv) {
    const b = v.board; if (!b || !b.length) return '';
    const ago = v.stage === 'act' ? (v.boardAgo || 0) + (Date.now() - (v.receivedAt || Date.now())) : 1e5, en = lang() === 'en' ? 1 : 0;
    return '<ul class="ms-board2' + (tv ? ' tv' : '') + (b.length > 5 ? ' many' : '') + '">' + b.map((x, i) => {
      const r = CALLED[x.k];
      return '<li class="' + (x.s < 0 ? 'wait' : x.s ? 'done' : 'up') + '" data-key="nb' + v.night + x.k + '" style="animation-delay:' + Math.round(i * 450 - ago) + 'ms"><img src="' + ART + 'role-' + r + '.webp' + AV + '" alt="" onerror="this.remove()"><span><b>' + rname(r) + '</b><small>' + (x.s < 0 ? L('chưa tới lượt', 'not up yet') : x.s ? L('xong, ngủ lại rồi', 'done, asleep again') : DOING[x.k][en] + '…') + '</small></span><i>' + (x.s > 0 ? '✓' : x.s < 0 ? '💤' : '👁️') + '</i></li>'; }).join('') + '</ul>';
  }
  function nightCard(v) {
    return '<div class="ms-night' + (v.board && v.board.length ? ' hasb' : '') + '"><div class="ms-nsky"><i class="ms-nmoon"></i><span class="ms-stars"></span></div><b class="ms-nt">' + L('Đêm ', 'Night ') + v.night + '</b>' + nightBoard(v) + '<p>' + (v.auto ? (['villager', 'hunter'].indexOf(v.role) < 0 && v.alive !== false ? L('Xong việc đêm nay. Chờ trời sáng.', 'Your night is done. Wait for morning.') : L('Đêm nay bạn không có việc gì. Chờ trời sáng.', 'Nothing to do for you tonight. Wait for morning.')) : L('Nhắm mắt lại. Mở mắt khi người dẫn truyện gọi vai của bạn.', 'Close your eyes. Open them only when the narrator calls your role.')) + '</p></div>';
  }
  function playerBody(v, ctx) {
    const st = v.stage, me = meOf(v), dead = me && !me.alive;
    if (st === 'deal') return cardBack();
    if (st === 'end') return endHTML(v);
    let h = dead ? '<p class="ms-ghost">👻 <b>' + L('Bạn đã chết', 'You are dead') + '</b> · ' + L('cứ xem tiếp, nhưng đừng nói gì nhé', 'keep watching, but say nothing') + '</p>' : '';
    if (v.task) return h + taskBody(v); // the game narrates: this player's night job (or the hunter's shot)
    if (isNight(st)) return h + nightCard(v);
    if (st === 'dawn') return h + comic(v, 'phone');
    if (st === 'verdict') return h + outCard(v) + board(v);
    h += lastNight(v);
    if (st === 'vote' && !dead && v.idiotOut === v.me) h += '<p class="ms-verdict">🤪 ' + L('Thằng Ngốc không còn quyền bỏ phiếu. Cứ nói thoải mái!', 'The Village Idiot has no vote any more. Talk all you like!') + '</p>';
    else if (st === 'vote' && !dead && (v.goatBan || []).indexOf(v.me) >= 0) h += '<p class="ms-verdict">🐐 ' + L('Kẻ Thế Mạng không cho bạn bỏ phiếu hôm nay. Cứ nói thoải mái!', 'The Scapegoat did not let you vote today. Talk all you like!') + '</p>';
    else if ((st === 'vote' || st === 'elect') && !dead) { // the same village as the discussion: tap someone to scratch them out
      const el = st === 'elect', sel = voteSel(v), done = sel === v.myVote, lab = sel === '-' ? L('Bỏ trắng', 'Skip') : sel ? (el ? '🎖️ ' + L('Bầu ', 'Elect ') : L('Loại ', 'Vote out ')) + esc(sel) : '';
      h += '<div class="ms-vq"><b>' + (el ? '🎖️ ' + L('Bầu ai làm Trưởng Làng?', 'Who should be Mayor?') + '</b>' : '🗳️ ' + L('Bạn muốn loại ai?', 'Who do you vote out?') + '</b>') + (v.myVote ? '' : '<button class="btn sm' + (sel === '-' ? '' : ' ghost') + '" data-act="ms-vsel" data-v="-">' + L('Bỏ trắng', 'Skip') + '</button>') + '</div>' + village(v, 'vote marks') +
        '<button class="btn ms-bite ms-vgo' + (done && sel ? ' done' : '') + '"' + (sel && !done ? ' data-act="ms-vote" data-v="' + esc(sel) + '"' : ' disabled') + '>' + (done && sel ? '✓ ' + (sel === '-' ? L('Bỏ trắng', 'Skipped') : L('Đã bầu', 'Voted')) : '🔒 ' + L('Chốt', 'Lock in')) + '</button>';
      return h + tools(v, false);
    }
    if (st === 'vote' || st === 'elect') h += '<p class="ms-verdict">' + (st === 'elect' ? '🎖️ ' + L('Cả làng đang bầu Trưởng Làng', 'The village is electing a mayor') : '🗳️ ' + L('Dân làng đang bỏ phiếu', 'The village is voting')) + ' · ' + v.votedN + '/' + v.voters + '</p>';
    if (st === 'heir') h += '<p class="ms-verdict">🎖️ ' + who(v.heir || '?') + L(' (Trưởng Làng) đang trao chức…', ' (the Mayor) is handing over the sash…') + '</p>';
    if (st === 'goat') h += '<p class="ms-verdict">🐐 ' + who(v.goatBy || '?') + L(' (Kẻ Thế Mạng) đang chọn ai được bỏ phiếu ngày mai…', ' (the Scapegoat) is choosing who may vote tomorrow…') + '</p>';
    if ((st === 'day' || st === 'vote') && v.goatBan) h += '<p class="ms-ghost">🐐 ' + L('Hôm nay chỉ những người Kẻ Thế Mạng chọn được bỏ phiếu. Ngồi ngoài: ', 'Today only the Scapegoat’s picks may vote. Sitting out: ') + v.goatBan.map(esc).join(', ') + '</p>';
    if (v.powerless) h += '<p class="ms-ghost">👴 ' + L('Già Làng đã chết oan: dân làng mất hết năng lực.', 'The Elder was wrongly killed: the villagers have lost their powers.') + '</p>';
    if (st === 'hunter') h += '<p class="ms-verdict">🏹 ' + who(v.hunter || '?') + L(' (Thợ săn) đang chọn người để bắn…', ' (the Hunter) is choosing who to shoot…') + '</p>';
    if (st === 'day') h += '<p class="ms-verdict">' + L('Thảo luận: ai là Ma sói?', 'Discuss: who are the werewolves?') + '</p>' + (v.auto ? '' : sunBar(v, ctx.receivedAt));
    const canPin = me && me.alive && ['dawn', 'hunter', 'day', 'vote', 'verdict'].indexOf(st) >= 0;
    return h + village(v, (canPin ? 'pins ' : '') + 'marks') + tools(v, canPin);
  }
  // the bottom tools: your pins (one per wolf: full = still to place, ring = on someone) and your role guesses
  function tools(v, canPin) {
    const used = (v.pins || []).filter(q => q.mine && !q.dead).length, cap = Math.max(0, v.pinCap || 0), left = Math.max(0, cap - used);
    const pins = canPin ? '<div class="ms-pt"><small>' + L('Ghim Sói', 'Wolf pins') + '</small><span>' + Array.from({ length: cap }, (x, i) => '<i class="ms-pin' + (i < left ? ' mine' : ' slot') + '"></i>').join('') + '</span></div>' : '';
    const tray = badgeTray(v);
    return pins || tray ? '<div class="ms-tools">' + pins + tray + '</div>' : '';
  }
  /* ---------- the game narrates: each night job on its own phone ---------- */
  function taskBody(v) {
    const t = v.task, P = n => v.players.find(p => p.name === n) || {};
    if (t.also && t.also.length) { // a turned wolf, the Sói Tiên Tri, the White Wolf: two jobs tonight, one screen at a time (the other's first, the pack's last)
      const jobs = [Object.assign({}, t, { also: null })].concat(t.also), open = jobs.filter(x => !(x.pick || x.done));
      const cur = open.find(x => x.kind !== 'wolf') || open[0] || jobs[0], body = x => taskBody(Object.assign({}, v, { task: x }));
      return jobs.filter(x => x !== cur).map(x => { const m = body(x).match(/<div class="ms-task[^"]*">[\s\S]*?<\/div>/); return m ? m[0].replace('class="ms-task', 'class="ms-task ms-mini') : ''; }).join('') + body(cur);
    }
    if (t.kind === 'powerless') return '<div class="ms-task"><span>👴</span><b>' + L('Già Làng đã chết oan: bạn mất năng lực.', 'The Elder was wrongly killed: your power is gone.') + '</b></div>' + nightCard(v);
    if (t.kind === 'cupid') return '<div class="ms-task"><span>💘</span><b>' + (t.done ? L('Đã se duyên', 'The arrows have flown') : L('Chọn hai người để se duyên', 'Pick two people to fall in love')) + '</b></div>' +
      village(v, 'pick', { key: 'love', chosen: t.picks, bad: () => t.done, mark: '<i class="ms-pickico e">💘</i>' }) +
      '<button class="btn ms-bite love' + (t.done ? ' done' : '') + '"' + (t.picks.length === 2 && !t.done ? ' data-act="ms-lock" data-k="love"' : ' disabled') + '>💘 ' + (t.done ? L('Đã bắn', 'Done') : L('Bắn tên', 'Shoot')) + '</button>';
    if (t.kind === 'wild') return '<div class="ms-task"><span>🧒</span><b>' + (t.pick ? L('Người mẫu của bạn: ', 'Your role model: ') + esc(t.pick) : L('Chọn người mẫu của bạn', 'Pick your role model')) + '</b></div>' +
      village(v, 'pick', { key: 'model', chosen: t.pick, bad: p => !!t.pick || p.name === v.me, mark: '<i class="ms-pickico e">⭐</i>' });
    if (t.kind === 'fox') {
      if (t.off) return '<div class="ms-task"><span>🦊</span><b>' + L('Bạn đã mất mũi: không đánh hơi được nữa.', 'Your nose is gone: no more sniffing.') + '</b></div>' + nightCard(v);
      if (t.pick && ms.foxFx !== v.night + ':' + t.pick) { ms.foxFx = v.night + ':' + t.pick; nightFx(t.wolf ? 'seer-wolf' : 'seer-not', t.pick); }
      const res = t.pick ? '<div class="ms-sign ' + (t.wolf ? 'wolf' : 'not') + '">' + [t.pick].concat(t.nb || []).map(esc).join(' · ') + ': ' + (t.wolf ? L('có Sói!', 'a wolf is here!') : L('không có Sói (bạn mất mũi)', 'no wolf (you lose your nose)')) + '</div>' : '';
      return '<div class="ms-task"><span>🦊</span><b>' + (t.pick ? L('Bạn đã đánh hơi', 'You sniffed') : L('Đánh hơi ai đêm nay?', 'Who do you sniff tonight?')) + '</b></div>' + res +
        village(v, 'pick', { key: 'fox', chosen: t.pick, bad: p => !!t.pick || p.name === v.me, deco: p => t.pick && (t.nb || []).indexOf(p.name) >= 0 ? '<span class="ms-tdeco">' + L('kế bên', 'next to') + '</span>' : '' });
    }
    if (t.kind === 'piper') return '<div class="ms-task"><span>🪈</span><b>' + (t.done ? L('Đã thổi sáo', 'The tune is played') : L('Thôi miên hai người', 'Charm two people')) + '</b></div>' +
      '<p class="ms-wstate">' + L('Đã thôi miên ', 'Charmed so far: ') + t.charmed.length + ' · ' + L('còn ', 'left: ') + t.left + '</p>' +
      village(v, 'pick', { key: 'charm', chosen: t.picks, bad: p => t.done || p.name === v.me || t.charmed.indexOf(p.name) >= 0, mark: '<i class="ms-pickico e">🪈</i>' }) +
      '<button class="btn ms-bite charm' + (t.done ? ' done' : '') + '"' + (t.picks.length >= Math.min(2, t.left) && t.picks.length && !t.done ? ' data-act="ms-lock" data-k="charm"' : ' disabled') + '>🪈 ' + (t.done ? L('Đã thổi', 'Done') : L('Thổi sáo', 'Play')) + '</button>';
    if (t.kind === 'girl') { // hold to peek: the longer the eyes stay open, the more she sees, and the likelier the pack sees her
      const pct = Math.round(t.risk * 100), seen = t.seen || [], by = {};
      if (t.picks) Object.keys(t.picks).forEach(w => { (by[t.picks[w]] = by[t.picks[w]] || []).push(w); });
      return '<div class="ms-task"><span>👧</span><b>' + (t.on ? L('Đang hé mắt…', 'Peeking…') : seen.length ? L('Bạn đã thấy: ', 'You saw: ') + seen.map(esc).join(', ') : L('Hé mắt nhìn trộm bầy Sói?', 'Peek at the pack?')) + '</b></div>' +
        (seen.length ? '<div class="ms-sign wolf">🐺 ' + seen.map(who).join(', ') + L(' là Ma Sói', seen.length > 1 ? ' are werewolves' : ' is a werewolf') + (seen.length < t.pack ? ' · ' + L('còn ', 'still ') + (t.pack - seen.length) + L(' con nữa', ' more') : '') + '</div>' : '') +
        '<div class="ms-risk"><i style="width:' + pct + '%"></i><span>' + L('Nguy cơ bị bắt gặp: ', 'Risk of being caught: ') + pct + '%</span></div>' +
        '<button class="btn ms-bite girl ms-peekbtn' + (t.on ? ' on' : '') + '" data-peek="1">👀 ' + (t.on ? L('Đang hé', 'Peeking') : L('Hé mắt', 'Peek')) + '</button>' +
        '<p class="ms-wstate">' + L('Mỗi giây hé mắt thêm khoảng 12% bị bắt; bị bắt thì sáng mai bạn chết thay người bị cắn.', 'Each second you look adds about 12%; if they catch you, you die at dawn instead of their victim.') + '</p>' +
        village(v, t.on ? 'peek' : '', { deco: p => by[p.name] ? '<span class="ms-wby">' + by[p.name].map(() => '🐺').join('') + '</span>' : '' });
    }
    if (t.kind === 'white') return '<div class="ms-task"><span>🤍</span><b>' + (t.pick === '?' ? L('Đêm chẵn: giết một con Sói?', 'An even night: kill a wolf?') : t.pick ? L('Bạn giết ', 'You kill ') + esc(t.pick) : L('Bạn tha bầy đêm nay', 'You spare the pack tonight')) + '</b>' + (t.pick === '?' ? '<button class="btn sm ghost" data-act="ms-night" data-k="white" data-v="">' + L('Tha', 'Spare') + '</button>' : '') + '</div>' +
      (t.pick === '?' ? village(v, 'pick', { key: 'white', bad: p => !wolfish(v, p) && (v.wolves || []).indexOf(p.name) < 0 || p.name === v.me }) : '');
    if (t.kind === 'thief') return '<div class="ms-task"><span>🥷</span><b>' + (t.must ? L('Cả hai lá đều là Sói: bạn phải lấy một', 'Both spares are wolves: you must take one') : L('Hai lá bài thừa: đổi hay giữ?', 'The two spare cards: swap or keep?')) + '</b></div>' + spareCards(v, 'ms-night', undefined, t.spares, t.must);
    if (t.kind === 'wseer') return '<div class="ms-task wolf"><span>🔮</span><b>' + (t.pick ? esc(t.pick) + L(' là ', ' is the ') + rname(t.role) : L('Xem vai của ai đêm nay?', 'Whose card do you read tonight?')) + '</b></div>' + (t.pick ? '<div class="ms-sign not">' + who(t.pick) + ': ' + tag(t.role) + '</div>' : '') +
      village(v, 'pick', { key: 'wsee', chosen: t.pick, bad: p => !!t.pick || p.name === v.me, deco: p => wseenMark(v, p.name) });
    if (t.kind === 'goat') return '<div class="ms-task"><span>🐐</span><b>' + L('Bạn chết vì hòa phiếu. Ai được bỏ phiếu ngày mai?', 'You died for the tie. Who may vote tomorrow?') + '</b></div>' +
      '<p class="ms-wstate">' + L('Chạm những người được bầu. Ai không được chọn phải ngồi ngoài một lần.', 'Tap everyone who may vote. Everyone you leave out sits out one vote.') + '</p>' +
      village(v, 'pick', { key: 'goat', chosen: t.picks, bad: p => p.name === v.me, mark: '<i class="ms-pickico e">🗳️</i>' }) +
      '<button class="btn ms-bite"' + (t.picks.length ? ' data-act="ms-lock" data-k="goat"' : ' disabled') + '>🐐 ' + L('Chốt', 'Confirm') + '</button>';
    if (t.kind === 'heir') return '<div class="ms-task"><span>🎖️</span><b>' + L('Trước khi chết, trao chức Trưởng Làng cho ai?', 'Before you go: who gets the mayor’s sash?') + '</b></div>' + village(v, 'pick', { key: 'heir', bad: p => p.name === v.me });
    if (t.kind === 'guard') return '<div class="ms-task"><img class="ms-ico" src="' + ART + 'icon-shield.webp' + AV + '" alt=""><b>' + L('Đêm nay bạn bảo vệ ai?', 'Who do you protect tonight?') + '</b></div>' +
      village(v, 'pick', { key: 'guard', chosen: t.pick, bad: p => p.name === t.last || (!t.self && p.name === v.me), deco: p => p.name === t.last ? '<span class="ms-tdeco">' + L('đêm qua', 'last night') + '</span>' : '', mark: '<img class="ms-pickico" src="' + ART + 'icon-shield.webp' + AV + '" alt="">' });
    if (t.kind === 'wolf') {
      // the bite's flash plays every night, the first one too: this phone saw the hunt open (armed), so the bite is live, not a reload
      if (!t.done && !t.bitten) ms.biteArm = v.night;
      if (t.bitten && ms.biteFx !== v.night + ':' + t.bites.length + ':' + t.bitten) { ms.biteFx = v.night + ':' + t.bites.length + ':' + t.bitten; if (ms.biteArm === v.night) setTimeout(() => { nightFx('wolf', t.bitten); shake(1, true); }, 60); }
      const by = {}; Object.keys(t.picks).forEach(w => { (by[t.picks[w]] = by[t.picks[w]] || []).push(w); });
      const ok = t.agreed && t.pack.indexOf(v.me) >= 0, two = t.need > 1, bit = t.done ? t.bites.join(' & ') : null;
      // round 8: a tap shows what you want (one scratch, then it goes faint and the card keeps a red frame); Cắn opens when the pack agrees
      const btn = '<button class="btn ms-bite' + (bit ? ' done' : '') + '"' + (ok && !bit ? ' data-act="ms-bite"' : ' disabled') + '>🐺 ' + (bit ? L('Đã cắn', 'Bitten') : L('Cắn', 'Bite') + (two ? ' ' + (t.bites.length + 1) + '/2' : '')) + '</button>';
      return '<div class="ms-task wolf"><span>🐺</span><b>' + L('Đêm nay cắn ai?', 'Who do you eat tonight?') + '</b></div>' + (t.peeking ? '<p class="ms-wstate ms-stir">👀 ' + L('Có gì đó động đậy trong bóng tối…', 'Something stirs in the dark…') + '</p>' : '') + (two ? '<p class="ms-wstate rage">🐺🐺 ' + L('Sói Con đã chết: đêm nay cắn <b>hai người</b>.', 'The Wolf Cub died: tonight you eat <b>two</b>.') + '</p>' : '') + (t.pack.length > 1 ? '<p class="ms-wstate">' + L('Cả bầy phải chọn chung một người.', 'The whole pack must pick the same person.') + '</p>' : '') +
        village(v, 'pick wolf', { key: 'wolf', chosen: t.picks[v.me], bad: p => t.pack.indexOf(p.name) >= 0 || (v.wolves || []).indexOf(p.name) >= 0 || p.name === v.me || t.bites.indexOf(p.name) >= 0 || t.done,
          deco: p => (t.pack.indexOf(p.name) >= 0 || p.name === v.me ? '<span class="ms-tdeco wolf">🐺 ' + L('bầy', 'pack') + '</span>' : '') + (by[p.name] ? '<span class="ms-wby">' + by[p.name].map(w => K().av(w, 'xs')).join('') + '</span>' : '') + packMarks(v, t, p.name, by[p.name]),
          mark: '' }) + btn;
    }
    if (t.kind === 'seer') {
      if (t.pick && ms.seerFx !== v.night + ':' + t.pick) { ms.seerFx = v.night + ':' + t.pick; nightFx(t.wolf ? 'seer-wolf' : 'seer-not', t.pick); }
      const res = t.pick ? '<div class="ms-sign ' + (t.wolf ? 'wolf' : 'not') + '">' + who(t.pick) + ' ' + (t.wolf ? L('là Ma Sói!', 'is a werewolf!') : L('không phải Sói', 'is not a werewolf')) + '</div>' : '';
      return '<div class="ms-task"><img class="ms-ico" src="' + ART + 'icon-seer.webp' + AV + '" alt=""><b>' + (t.pick ? L('Bạn đã xem', 'You looked') : L('Đêm nay bạn muốn xem ai?', 'Whose role do you look at tonight?')) + '</b></div>' + res +
        village(v, 'pick', { key: 'seer', chosen: t.pick, bad: p => !!t.pick || p.name === v.me });
    }
    if (t.kind === 'witch') {
      const vic = !t.potions.heal ? '<p class="ms-wstate">' + L('Hết bình cứu: bạn không còn biết ai bị cắn.', 'No heal left: you no longer learn who was attacked.') + '</p>' : t.victim ? '<p class="ms-wstate">' + L('Đêm nay Sói cắn ', 'Tonight the wolves attacked ') + who(t.victim) + '</p>' : '<p class="ms-wstate ok">' + L('Đêm nay không ai bị cắn.', 'Nobody was attacked tonight.') + '</p>';
      const heal = t.victim ? '<div class="ms-wq"><h4><img class="ms-ico" src="' + ART + 'icon-heal.webp' + AV + '" alt="">' + L('Cứu ', 'Save ') + who(t.victim) + '?' + (t.potions.heal ? (t.canHeal ? '' : used(L('không được tự cứu', 'cannot heal yourself'))) : used(L('đã dùng', 'used'))) + '</h4>' +
        (t.canHeal ? '<div class="ms-q"><button class="btn sm' + (t.heal === true ? '' : ' ghost') + '" data-act="ms-night" data-k="heal" data-v="1">' + L('Cứu', 'Save') + '</button><button class="btn sm' + (t.heal === false ? '' : ' ghost') + '" data-act="ms-night" data-k="heal" data-v="0">' + L('Không', 'No') + '</button></div>' : '') + '</div>' : '';
      const poison = '<div class="ms-wq"><h4><img class="ms-ico" src="' + ART + 'icon-poison.webp' + AV + '" alt="">' + L('Đầu độc ai?', 'Poison someone?') + (t.potions.poison ? '<button class="btn sm' + (t.poison === null ? '' : ' ghost') + '" data-act="ms-night" data-k="poison" data-v="">' + L('Không', 'No') + '</button>' : used(L('đã dùng', 'used'))) + '</h4></div>';
      return '<div class="ms-task"><img class="ms-ico" src="' + ART + 'role-witch.webp' + AV + '" alt=""><b>' + L('Phù thủy ơi', 'Witch') + '</b></div>' + vic + heal + poison +
        (t.potions.poison ? village(v, 'pick', { key: 'poison', chosen: typeof t.poison === 'string' && t.poison !== '?' ? t.poison : null, bad: p => p.name === v.me, mark: '<img class="ms-pickico" src="' + ART + 'icon-poison.webp' + AV + '" alt="">' }) : '');
    }
    if (t.kind === 'hunter') return '<div class="ms-task"><img class="ms-ico" src="' + ART + 'icon-crossbow.webp' + AV + '" alt=""><b>' + L('Trước khi chết, bạn bắn ai?', 'Before you die: who do you shoot?') + '</b><button class="btn sm ghost" data-act="ms-night" data-k="shot" data-v="">' + L('Không bắn', 'Nobody') + '</button></div>' +
      village(v, 'pick', { key: 'shot', bad: p => p.name === v.me });
    return nightCard(v);
  }
  // the village's decision as a picture in the page (no pop-up on top of it), and who it was — never their role
  function outCard(v) {
    const vd = v.verdict || {}, img = outImg(v);
    return (img ? '<figure class="ms-outfig"><img src="' + ART + img + '.webp' + SV + '" alt=""></figure>' : '') +
      '<p class="ms-verdict ms-vline">' + verdictLine(v) + '</p>';
  }
  /* The result, person by person: who got votes and from whom (the one out is scratched off), then the blank votes. */
  function board(v) {
    const vd = v.verdict; if (!vd) return '';
    const by = {}, skip = [], el = (v.verdictEl || 0) + (Date.now() - (v.receivedAt || Date.now()));
    Object.keys(vd.votes || {}).forEach(a => { const x = vd.votes[a]; if (x === '-') skip.push(a); else if (x) (by[x] = by[x] || []).push(a); });
    const chip = a => '<span class="ms-bc">' + K().av(a, 'xs') + esc(a) + '</span>';
    const rows = Object.keys(by).sort((a, b) => by[b].length - by[a].length).map((x, i) => '<div class="ms-br' + (x === vd.out ? ' out' : '') + '" style="animation-delay:' + (i * 120 - el) + 'ms"><span class="ms-bt"><span class="ms-bav">' + K().av(x, 'sm') + (x === vd.out ? markSVG('human', el - 900, hashS(x), 1, 50) : '') + '</span><b>' + esc(x) + '</b><em>' + by[x].length + '</em></span><span class="ms-bv">' + by[x].map(chip).join('') + '</span></div>');
    if (skip.length) rows.push('<div class="ms-br skip" style="animation-delay:' + (rows.length * 120 - el) + 'ms"><span class="ms-bt"><b>' + L('Bỏ trắng', 'Blank') + '</b><em>' + skip.length + '</em></span></div>');
    return rows.length ? '<div class="ms-board">' + rows.join('') + '</div>' : '';
  }

  /* ---------- role badges: each player's own guesses, dragged onto the village (only on this phone, never sent) ---------- */
  const MK = { marks: null, key: '' };
  function marksOf(v) {
    const key = 'ms-marks:' + v.players.map(p => p.name).join(',');
    if (MK.key !== key) { MK.key = key; MK.marks = {}; try { MK.marks = JSON.parse(sessionStorage.getItem(key) || '{}') || {}; } catch (e) { MK.marks = {}; } }
    if (v.stage === 'deal' && Object.keys(MK.marks).length) { MK.marks = {}; saveMarks(); }
    return MK.marks;
  }
  function saveMarks() { try { sessionStorage.setItem(MK.key, JSON.stringify(MK.marks)); } catch (e) { /* none */ } }
  const badge = (r, attrs, cls) => '<span class="ms-bdg r-' + r + (cls ? ' ' + cls : '') + '" data-badge="' + r + '"' + (attrs || '') + ' title="' + esc(rname(r)) + '"><img src="' + ART + 'role-' + r + '.webp' + AV + '" alt="" draggable="false"></span>';
  const SPECIAL = ['seer', 'guard', 'witch', 'hunter']; // the default guess is villager; a pin says wolf
  const markOf = name => ((MK.marks || {})[name] || [])[0] || null;
  const markBg = p => { const r = markOf(p.name); return r ? '<span class="ms-vbg" style="background-image:url(' + ART + 'role-' + r + '.webp' + AV + ')"></span>' : ''; };
  // the handle: drag it to another card, or tap it to take the guess back (on the dead it stays, spent)
  const markHandle = p => { const r = markOf(p.name); if (!r) return ''; return p.alive ? badge(r, ' data-from="' + esc(p.name) + '" data-i="0"', 'sm hdl') : '<span class="ms-bdg sm hdl spent r-' + r + '"><img src="' + ART + 'role-' + r + '.webp' + AV + '" alt=""></span>'; };
  function badgeTray(v) {
    const m = marksOf(v), deck = M() && M().roleList ? M().roleList({ msOpts: v.opts }, v.players.length) : [];
    const used = r => Object.keys(m).filter(n => m[n][0] === r).length, left = r => deck.filter(x => x === r).length - used(r);
    const roles = SPECIAL.filter(r => deck.indexOf(r) >= 0);
    if (!roles.length) return '';
    return '<div class="ms-tray"><small>' + L('Đoán vai: kéo lên một người', 'Guess a role: drag it onto someone') + '</small><div class="ms-tray-l">' + roles.map(r => '<span class="ms-tr' + (left(r) > 0 ? '' : ' used') + '">' + (left(r) > 0 ? badge(r) : '<span class="ms-bdg r-' + r + '"><img src="' + ART + 'role-' + r + '.webp' + AV + '" alt=""></span>') + '</span>').join('') + '</div></div>';
  }
  (function dragBadges() {
    if (typeof document === 'undefined') return;
    let d = null;
    const target = (x, y) => { const e = document.elementFromPoint(x, y); return e && e.closest ? e.closest('.ms-v[data-pl]') : null; };
    document.addEventListener('pointerdown', e => { ms.pt = { x: e.clientX, y: e.clientY }; }, true); // where a pin goes
    document.addEventListener('pointerdown', e => {
      const b = e.target.closest && e.target.closest('[data-badge]'); if (!b || !MK.marks) return;
      e.preventDefault();
      const g = b.cloneNode(true); g.classList.add('ghost'); g.classList.remove('sm', 'hdl', 'spent'); document.body.appendChild(g);
      d = { r: b.dataset.badge, from: b.dataset.from || null, i: +b.dataset.i, g, x0: e.clientX, y0: e.clientY, moved: false };
      g.style.left = e.clientX + 'px'; g.style.top = e.clientY + 'px';
    });
    document.addEventListener('pointermove', e => {
      if (!d) return;
      if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 6) d.moved = true;
      d.g.style.left = e.clientX + 'px'; d.g.style.top = e.clientY + 'px';
      document.querySelectorAll('.ms-v.drop').forEach(x => x.classList.remove('drop'));
      const t = target(e.clientX, e.clientY); if (t) t.classList.add('drop');
    });
    const end = e => {
      if (!d) return;
      const t = e.type === 'pointerup' ? target(e.clientX, e.clientY) : null, m = MK.marks;
      d.g.remove(); ms.noTap = Date.now();
      if (d.from) { const l = m[d.from] || []; l.splice(d.i, 1); if (!l.length) delete m[d.from]; else m[d.from] = l; } // taken off (a tap), or moved
      if (t && d.moved && !t.classList.contains('dead') && !t.classList.contains('me')) { m[t.dataset.pl] = [d.r]; K().sfx('blip', 0.4); } // one guess per person
      d = null; saveMarks(); if (ms.render) ms.render();
    };
    document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
  })();
  // Cô Bé: eyes open only while the button is held
  (function holdPeek() {
    if (typeof document === 'undefined') return;
    document.addEventListener('pointerdown', e => {
      const h = e.target.closest && e.target.closest('[data-peek]'); if (!h || !ms.send) return;
      e.preventDefault(); ms.peeking = true; K().sfx('peek', .6); ms.send({ type: 'night', key: 'peek', val: true });
    });
    const shut = () => { if (!ms.peeking) return; ms.peeking = false; if (ms.send) ms.send({ type: 'night', key: 'peek', val: false }); };
    document.addEventListener('pointerup', shut); document.addEventListener('pointercancel', shut);
    window.addEventListener('blur', shut); document.addEventListener('visibilitychange', shut);
    document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('[data-peek]')) e.preventDefault(); });
  })();
  // the card: shown only while the button is held
  (function holdCard() {
    if (typeof document === 'undefined') return;
    document.addEventListener('pointerdown', e => {
      const h = e.target.closest && e.target.closest('[data-hold]'); if (!h) return;
      e.preventDefault(); ms.holding = true; K().sfx('flip', 0.6); if (ms.render) ms.render();
    });
    const off = () => { if (!ms.holding) return; ms.holding = false; if (ms.render) ms.render(); };
    document.addEventListener('pointerup', off); document.addEventListener('pointercancel', off);
    window.addEventListener('blur', off); document.addEventListener('visibilitychange', off);
    document.addEventListener('contextmenu', e => { if (ms.holding || (e.target.closest && e.target.closest('[data-hold]'))) e.preventDefault(); });
  })();

  /* ---------- the morning comic ----------
     The engine writes the night's story (engine.js story(): arc, honest or masked, the panels, who is named where); every
     screen draws the same page in sync: the big screen full screen with slanted comic panels, the phones as a strip. */
  const STRIP = ART + 'strip/', SV = '?v=2';
  // pictures still to be painted (round 3) borrow one that is, so the page never has a hole
  const FB = { tw: ['quiet-2', 'quiet-3', 'quiet-4', 'end-nobody', 'quiet-6'], fa: ['quiet-1', 'quiet-5'], set: ['open-1', 'open-3'], gone: ['end-wolf-3', 'end-wolf-6'], many: ['end-two'], after: ['end-wolf-6'], chaos: [] };
  const fallback = img => { const k = img.split('-')[0], l = FB[k], h = img.split('').reduce((a, c) => a + c.charCodeAt(0), 0); return l && l.length ? l[h % l.length] : ''; };
  const TW = { // the twist that seems to foil the wolves: caption + its sound bubble
    'tw-geese': ['Không ai qua được đàn ngỗng nhà ông Tư!', 'Nobody gets past Mr Tư’s geese!', 'QUÁC QUÁC!'], 'tw-banana': ['Ai vứt vỏ chuối giữa đường thế này?!', 'Who leaves banana peels on the path?!', 'OÁI!'],
    'tw-rooster': ['Gà gáy sớm… quá sớm!', 'The rooster crows early… way too early!', 'Ò Ó O!'], 'tw-ghost': ['Dưới gốc đa có bóng trắng…', 'A white shape under the banyan tree…', 'HÙ!'],
    'tw-broom': ['Bà Năm chưa ngủ!', 'Grandma Năm is still awake!', 'ĐI RA!'], 'tw-scarecrow': ['Vồ trúng rồi!… Ơ, bù nhìn?', 'Got one!… wait, a scarecrow?', 'PHẬP!'],
    'tw-wine': ['Ai để quên vò rượu đế ngoài hiên…', 'Someone left the rice wine out…', 'HÍC!'], 'tw-net': ['Lưới phơi bên ao… vướng rồi!', 'The fishing net by the pond… caught!', 'VƯỚNG!'],
    'tw-durian': ['Nhà này vừa bổ sầu riêng…', 'This house just opened durians…', 'UỆ!'], 'tw-karaoke': ['Nhà bên hát karaoke tới sáng.', 'Next door: karaoke till dawn.', '♪ TÌNH ƠI ♪'],
    'tw-buffalo': ['Con trâu không ưa người lạ.', 'The buffalo does not like strangers.', 'BỤP!'], 'tw-dog': ['Con Vàng đã phát hiện!', 'The dog has noticed!', 'GÂU GÂU!']
  };
  const FA = { 'fa-1': ['Hóa ra… ông Bảy ngã võng!', 'It was only Grandpa falling out of his hammock!'], 'fa-2': ['Hóa ra… con mèo và chồng nồi!', 'It was only the cat and the pots!'],
    'fa-3': ['Hóa ra… hai con gà đá nhau!', 'Just two roosters fighting!'], 'fa-4': ['Hóa ra… con trâu đói bụng!', 'Just a hungry buffalo!'] };
  const CAP = {
    set: [['Đêm {n}. Cả làng đã ngủ say…', 'Night {n}. The village is fast asleep…'], ['Trăng lên cao. Làng im phăng phắc.', 'The moon is high. Not a sound.'], ['Nửa đêm, gió lùa qua rặng tre…', 'Midnight. Wind in the bamboo…'], ['Chỉ còn tiếng ếch nhái…', 'Only the frogs are awake…']],
    prowl: [['Có tiếng chân rón rén…', 'Soft footsteps…'], ['Những cặp mắt vàng lấp ló.', 'Yellow eyes in the dark.'], ['Sói đã vào làng!', 'The wolves are in the village!'], ['Cộc… cộc… cộc…', 'Knock… knock… knock…']],
    prowl2: [['Gần hơn… gần hơn nữa…', 'Closer… closer…'], ['Chúng chọn được nhà rồi.', 'They have picked a house.']],
    chaos: [['Rồi bỗng nhiên…', 'Then suddenly…'], ['Trong bóng tối…', 'In the dark…'], ['Cả làng giật mình!', 'The whole village jumps!']],
    quiet: [['Sáng ra… cả làng vẫn đủ người!', 'Morning… everyone is still here!'], ['Một đêm bình yên.', 'A peaceful night.'], ['Gà gáy. Không thiếu một ai.', 'The rooster crows. Nobody is missing.']],
    gone: [['Sáng hôm sau…', 'The next morning…'], ['Khi gà gáy…', 'When the rooster crows…'], ['Trời sáng. Có một chỗ trống…', 'Daybreak. Someone is missing…']],
    goneMasked: [['Tưởng thế là yên… nhưng sáng ra,', 'Phew… or so they thought. At dawn,'], ['Nhưng khi trời sáng…', 'But when the sun came up…']],
    more: [['Và chưa hết…', 'And that is not all…'], ['Cả làng chưa kịp khóc thì…', 'Before the tears had dried…']],
    many: [['Một đêm kinh hoàng.', 'A night of horror.'], ['Sáng ra, cả làng lặng người.', 'At dawn, the village falls silent.']],
    after: [['Cả làng xôn xao…', 'The village is in uproar…'], ['Ai sẽ là người tiếp theo?', 'Who is next?'], ['Làng họp khẩn!', 'An emergency meeting!'], ['Có ai đó đang giấu điều gì…', 'Someone is hiding something…']]
  };
  const BANG = ['RẦM!', 'ÁÁÁ!', 'GRỪỪ!', 'XOẢNG!', 'BỐP!', 'CỨU!', 'HUỴCH!', 'ỐI!', '?!', 'KÉÉÉT…', 'CHOANG!', 'BỤP!', 'AU!', 'SOẠT!'];
  const lcg = x => { let h = x >>> 0; return () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296; }; };
  function panelBody(v, st, p, k, el, pos, area) {
    const prev = st.panels[k - 1] || {}, i = lang() === 'en' ? 1 : 0, r = lcg(st.seed + k * 977);
    const pickCap = key => { const l = CAP[key]; return l[p.c % l.length][i].replace('{n}', v.night || 1); };
    let cap = '', bubs = [], ban = '';
    if (p.b === 'set') cap = pickCap('set');
    else if (p.b === 'prowl') cap = pickCap(prev.b === 'prowl' ? 'prowl2' : 'prowl');
    else if (p.b === 'twist') { const t = TW[p.img] || ['…', '…', '!?']; cap = t[i]; bubs = [t[2]]; }
    else if (p.b === 'chaos') { cap = pickCap('chaos'); const pool = BANG.slice(), nb = !area || area > 30 ? 6 : area > 18 ? 4 : 3; for (let j = 0; j < nb; j++) bubs.push(pool.splice(Math.floor(r() * pool.length), 1)[0]); }
    else if (p.b === 'quiet') { cap = pickCap('quiet'); ban = 'calm'; }
    else if (p.b === 'false') { cap = (FA[p.img] || CAP.quiet[0])[i]; ban = 'calm'; }
    else if (p.b === 'gone') cap = pickCap(prev.b === 'twist' ? 'goneMasked' : 'gone');
    else if (p.b === 'more') cap = pickCap('more');
    else if (p.b === 'many') cap = pickCap('many');
    else if (p.b === 'after') cap = pickCap('after');
    const d = p.at - el, fb = fallback(p.img);
    const fp = pos || FOCUS[p.img], img = '<img' + (fp ? ' style="object-position:' + fp + '"' : '') + ' src="' + STRIP + p.img + '.webp' + SV + '" alt="" onerror="' + (fb ? 'this.onerror=null;this.src=\'' + STRIP + fb + '.webp' + AV + '\'' : 'this.remove()') + '">';
    const cols = bubs.length > 4 ? 3 : 2, bub = bubs.map((w, j) => { const x = p.b === 'chaos' ? 12 + (j % cols) * (76 / cols) + r() * 10 : 52 + r() * 16, y = p.b === 'chaos' ? 22 + Math.floor(j / cols) * 38 + r() * 12 + (bubs.length === 3 && j === 2 ? 0 : 0) : 18 + r() * 20;
      return '<span class="mc-bub' + (j % 2 ? ' alt' : '') + '" style="left:' + x.toFixed(1) + '%;top:' + y.toFixed(1) + '%;--r:' + Math.round(r() * 30 - 15) + 'deg;--d:' + Math.round(d + (p.b === 'chaos' ? BRAWL.t0 + j * BRAWL.gap : 500 + j * 380)) + 'ms">' + esc(w) + '</span>'; }).join('');
    const names = p.names || [];
    const banner = names.length ? '<div class="mc-ban dead" style="--d:' + Math.round(d + 200) + 'ms"><b>' + names.map(esc).join(' · ') + '</b><small>' + (names.length > 1 ? L('đã ra đi', 'are gone') : L('đã ra đi', 'is gone')) + (v.opts.reveal ? ' · ' + names.map(n => rname((v.players.find(q => q.name === n) || {}).role)).join(' · ') : '') + '</small></div>'
      : ban ? '<div class="mc-ban calm" style="--d:' + Math.round(d + 200) + 'ms"><b>' + L('Không ai chết', 'Nobody died') + '</b></div>' : '';
    return img + (cap ? '<span class="mc-cap" style="--d:' + Math.round(d + 120) + 'ms">' + esc(cap) + '</span>' : '') + bub + banner;
  }
  /* A comic page: rows of panels with slanted gutters, drawn the same way on the big screen (landscape, two rows) and on
     the phones (portrait, three rows, fitted to the screen). rows: panels per row; wt: each row's height share. */
  function makePage(rows, wt, gx, gy, sl, cs) {
    const tot = wt.reduce((a, b) => a + b, 0), R = rows.length, ys = [0];
    wt.forEach(w => ys.push(ys[ys.length - 1] + w / tot * 100));
    const line = (i, x) => ys[i] + (i > 0 && i < R ? (i % 2 ? sl : -sl) * (x / 50 - 1) : 0);
    const out = [];
    rows.forEach((n, r) => {
      const top = x => line(r, x) + (r > 0 ? gy / 2 : 0), bot = x => line(r + 1, x) - (r < R - 1 ? gy / 2 : 0);
      const split = j => { const b = 100 * j / n, c = (j + r) % 2 ? cs : -cs; return { t: b + c, b: b - c }; };
      for (let c = 0; c < n; c++) {
        const L0 = c ? split(c) : { t: -gx / 2, b: -gx / 2 }, R0 = c < n - 1 ? split(c + 1) : { t: 100 + gx / 2, b: 100 + gx / 2 };
        const xlT = L0.t + gx / 2, xlB = L0.b + gx / 2, xrT = R0.t - gx / 2, xrB = R0.b - gx / 2;
        out.push([[xlT, top(xlT)], [xrT, top(xrT)], [xrB, bot(xrB)], [xlB, bot(xlB)]].map(q => [+q[0].toFixed(2), +q[1].toFixed(2)]));
      }
    });
    return out;
  }
  /* The page fitted to its sheet (round 6). The pictures are 3:2, so a panel is kept between 1.2:1 and 1.95:1: the rows
     (1–3 panels each) are chosen for the sheet's shape, and when the sheet is too tall or too wide for the panels the
     spare space goes into wider gutters instead of stretching the panels. The gutters stay slanted, like a comic. */
  const PAGES = {}, PAN = { A: 1.5, lo: 1.2, hi: 1.95 };
  function rowsFor(n) { const out = []; (function go(left, acc) { if (!left) { out.push(acc); return; } if (acc.length >= 4) return; for (let c = 1; c <= Math.min(3, left); c++) go(left - c, acc.concat([c])); })(n, []); return out; }
  function fitPage(n, W, H, g, sl, cs) {
    let best = null;
    rowsFor(n).forEach(rows => {
      const R = rows.length, availH = H - g * (R - 1), ideal = rows.map(c => (W - g * (c - 1)) / c / PAN.A), k = availH / ideal.reduce((a, b) => a + b, 0);
      let used = 0, dist = 0; const bands = rows.map((c, i) => { const pw = (W - g * (c - 1)) / c; let h = ideal[i] * k, w = pw; if (w / h < PAN.lo) h = w / PAN.lo; if (w / h > PAN.hi) w = h * PAN.hi; used += w * h * c; dist += Math.pow(Math.log(w / h / PAN.A), 2); return { c, w, h }; });
      const score = dist / R + 1.6 * (1 - used / (W * H)) + (rows[0] === 1 && n > 3 ? 0 : 0.02); // a wide opening panel reads well: a small nudge for it
      if (!best || score < best.score) best = { score, bands };
    });
    // spare height between the rows (and at the edges once the gaps get big); spare width inside each row the same way
    const B = best.bands, R = B.length, spareH = H - B.reduce((a, b) => a + b.h, 0);
    const edgeY = R === 1 || spareH / (R - 1) > 3 * g ? (R === 1 ? spareH / 2 : (spareH - (R - 1) * 3 * g) / 2) : 0, gapY = R > 1 ? (spareH - 2 * edgeY) / (R - 1) : 0;
    const out = []; let y = edgeY;
    B.forEach((b, i) => {
      const y0 = y, y1 = y + b.h; y = y1 + gapY;
      const spareW = W - b.c * b.w, edgeX = b.c === 1 || spareW / (b.c - 1) > 3 * g ? (b.c === 1 ? spareW / 2 : (spareW - (b.c - 1) * 3 * g) / 2) : 0, gapX = b.c > 1 ? (spareW - 2 * edgeX) / (b.c - 1) : 0;
      const tTop = i > 0 ? (i % 2 ? sl : -sl) : 0, tBot = i < R - 1 ? ((i + 1) % 2 ? sl : -sl) : 0; // slant of the gutter above / below this row
      const yT = x => y0 + tTop * (x / W * 2 - 1), yB = x => y1 + tBot * (x / W * 2 - 1);
      for (let j = 0; j < b.c; j++) {
        const x0 = edgeX + j * (b.w + gapX), x1 = x0 + b.w, sL = j > 0 ? ((j + i) % 2 ? cs : -cs) : 0, sR = j < b.c - 1 ? ((j + 1 + i) % 2 ? cs : -cs) : 0;
        const q = [[x0 + sL, null], [x1 + sR, null], [x1 - sR, null], [x0 - sL, null]];
        q[0][1] = yT(q[0][0]); q[1][1] = yT(q[1][0]); q[2][1] = yB(q[2][0]); q[3][1] = yB(q[3][0]);
        out.push(q.map(c => [+(c[0] / W * 100).toFixed(2), +(c[1] / H * 100).toFixed(2)]));
      }
    });
    return out;
  }
  // the sheet's real size, measured after it is drawn (the first draw uses a guess; a wrong guess draws once more)
  const SHEET = {};
  function sheetSize(mode) {
    if (SHEET[mode]) return SHEET[mode];
    const w = typeof innerWidth !== 'undefined' ? innerWidth : 390, h = typeof innerHeight !== 'undefined' ? innerHeight : 760;
    return mode === 'tv' ? { w: w * 0.976, h: h - 52 - h * 0.028 } : { w: Math.min(w, 560) - 40, h: h - (mode === 'narr' ? 330 : 250) };
  }
  /* round 7: the page comes from games/masoi/comic.js: a different crop-aware layout each morning (seeded), with every
     picture's subject kept in view and the gutters widened where a panel has to be narrower than its slot */
  function pageFor(st, mode) {
    const z = sheetSize(mode), n = st.panels.length, k = mode + st.seed + ':' + n + ':' + Math.round(z.w) + 'x' + Math.round(z.h) + ':' + (ms.forceTpl || '');
    if (PAGES[k]) return PAGES[k];
    if (!window.MsComic) return (PAGES[k] = (mode === 'tv' ? fitPage(n, z.w, z.h, z.w * 0.012, z.h * 0.014, z.w * 0.018) : fitPage(n, z.w, z.h, 9, 7, 10)).map(q => ({ q })));
    const tv = mode === 'tv', o = tv ? { g: z.w * 0.012, sl: z.h * 0.02, cs: z.w * 0.018, minSide: Math.min(z.w, z.h) * 0.27 } : { g: 9, sl: 9, cs: 12, minSide: Math.max(100, Math.min(z.w, z.h) * 0.36) };
    o.seed = st.seed; o.force = ms.forceTpl; // round 8: no pool: every shape that fits the night's pictures stays live
    ms.lastComic = { panels: st.panels, w: z.w, h: z.h, o };
    return (PAGES[k] = window.MsComic.layout(st.panels, z.w, z.h, o));
  }
  function measureSheets() {
    if (ms.measuring || typeof document === 'undefined') return; ms.measuring = true;
    setTimeout(() => { ms.measuring = false; let again = false;
      document.querySelectorAll('.mc-sheet[data-mode]').forEach(el => { const r = el.getBoundingClientRect(), m = el.dataset.mode, o = SHEET[m]; if (r.width > 40 && r.height > 40 && (!o || Math.abs(o.w - r.width) > 6 || Math.abs(o.h - r.height) > 6)) { SHEET[m] = { w: r.width, h: r.height }; again = true; } });
      if (again && ms.render) ms.render(); }, 30);
  }
  // where to hold each picture when a panel crops it (object-position): most are fine centred
  const FOCUS = { 'gone-3': '50% 0%', 'set-1': '50% 35%', 'set-2': '55% 40%', 'tw-net': '50% 35%', 'tw-ghost': '60% 45%', 'tw-rooster': '45% 40%', 'chaos-1': '45% 55%', 'after-1': '40% 50%', 'many-2': '50% 60%', 'out-2': '50% 55%' };
  function panelsHTML(v, st, el, page) {
    return st.panels.map((p, k) => {
      const q = page[k].q, xs = q.map(c => c[0]), ys = q.map(c => c[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = x1 - x0, h = y1 - y0;
      const clip = 'polygon(' + q.map(c => ((c[0] - x0) / w * 100).toFixed(2) + '% ' + ((c[1] - y0) / h * 100).toFixed(2) + '%').join(',') + ')';
      return '<div class="mc-p b-' + p.b + (p.names ? ' reveal' : '') + '" style="left:' + x0 + '%;top:' + y0 + '%;width:' + w + '%;height:' + h + '%;--cl:' + ((q[0][0] - x0) / w * 100).toFixed(1) + '%;--ct:' + ((Math.max(q[0][1], q[1][1]) - y0) / h * 100).toFixed(1) + '%;--cb:' + ((y0 + h - Math.min(q[2][1], q[3][1])) / h * 100).toFixed(1) + '%;--bl:' + ((Math.max(q[0][0], q[3][0]) - x0) / w * 100).toFixed(1) + '%;--br:' + ((x0 + w - Math.min(q[1][0], q[2][0])) / w * 100).toFixed(1) + '%;--d:' + Math.round(p.at - el) + 'ms"><div class="mc-in" style="clip-path:' + clip + '">' + panelBody(v, st, p, k, el, page[k].pos, w * h / 100) + '</div></div>';
    }).join('') + '<svg class="mc-frames" viewBox="0 0 100 100" preserveAspectRatio="none">' + st.panels.map((p, k) => '<polygon style="--d:' + Math.round(p.at - el) + 'ms" points="' + ((page[k] || {}).q || []).map(c => c.join(',')).join(' ') + '"/>').join('') + '</svg>';
  }
  // a phone may skip ahead (tap the page): its own offset into the strip, never sent
  const stripKey = v => (v.strip ? v.strip.seed : 0) + ':' + v.night;
  function stripEl(v) { const st = v.strip; if (!st) return 0; const start = (v.receivedAt || Date.now()) - (v.stripEl || 0); return Date.now() - start + ((ms.ff || {})[stripKey(v)] || 0); }
  function comic(v, mode) {
    const st = v.strip; if (!st) return '';
    const n = st.panels.length;
    measureSheets();
    if (mode === 'tv') { const start = (v.receivedAt || Date.now()) - (v.stripEl || 0); return '<div class="mc-page tv"><div class="mc-sheet" data-mode="tv">' + panelsHTML(v, st, Date.now() - start, pageFor(st, 'tv')) + '</div></div>'; }
    const narr = mode === 'narr', el = narr ? Date.now() - ((v.receivedAt || Date.now()) - (v.stripEl || 0)) : stripEl(v), more = st.panels.some(p => p.at > el + 60);
    if (more && !ms.ffTimer) { const nx = st.panels.find(p => p.at > el + 60); ms.ffTimer = setTimeout(() => { ms.ffTimer = null; if (ms.render) ms.render(); }, Math.max(200, nx.at - el + 80)); } // drops the hint after the last panel
    return '<div class="mc-page ph2' + (narr ? ' narr' : '') + '" data-act="' + (narr ? 'ms-ffall' : 'ms-ff') + '"><div class="mc-sheet" data-mode="' + (narr ? 'narr' : 'ph') + '">' + panelsHTML(v, st, el, pageFor(st, narr ? 'narr' : 'ph')) + '</div>' + (more ? '<span class="mc-more">' + (narr ? L('Chạm để tua cho cả làng ⏩', 'Tap to skip ahead for everyone ⏩') : L('Chạm để xem tiếp ›', 'Tap for the next ›')) + '</span>' : '') + '</div>';
  }
  // the deaths of last night, said plainly once the strip has played (day, vote, verdict)
  function lastNight(v) {
    if (!v.night || ['day', 'vote'].indexOf(v.stage) < 0) return '';
    const d = v.deaths || [];
    return '<p class="ms-lastnight">' + (d.length ? '🪦 ' + L('Đêm qua: ', 'Last night: ') + d.map(n => '<b>' + esc(n) + '</b>').join(' · ') + L(' đã chết', d.length > 1 ? ' died' : ' died') : '🌙 ' + L('Đêm qua bình yên: không ai chết', 'Last night was quiet: nobody died')) + '</p>';
  }

  /* ---------- the end: who won, every role, and the replay ---------- */
  function endHTML(v, tv) {
    const w = v.winner, teamOf = r => (ROLE[r] || {}).team;
    const cards = v.players.map((p, i) => '<div class="ms-rc' + (teamOf(p.role) === w ? ' win' : ' lose') + (p.alive ? '' : ' dead') + '" style="--i:' + i + '"><div class="ms-rc-in"><span class="ms-rc-b"></span><span class="ms-rc-f">' + rart(p.role) + '<b>' + esc(p.name) + '</b><small>' + rname(p.role) + '</small></span></div></div>').join('');
    return '<div class="ms-end ' + (w === 'wolves' || w === 'white' || w === 'nobody' || w === 'tanner' ? 'wolves' : 'village') + ' w-' + w + '"><div class="ms-rays"></div><span class="ms-art big ms-endart"><img src="' + ART + win(w, 5) + '.webp' + AV + '" alt="" onerror="this.remove()"><i>' + win(w, 0) + '</i></span>' +
      '<h2 class="ms-stamp">' + winTitle(w) + '</h2>' +
      '<p class="ms-endsub">' + winSub(w) + '</p>' +
      '<div class="ms-rcards">' + cards + '</div>' + (tv ? '' : '<div class="ms-endback">' + K().backBtn(v, v.receivedAt || Date.now(), true, L('Về phòng chờ', 'Back to the lobby')) + '</div>') + '</div>';
  }
  // the whole game, step by step, with what really happened at night (the narrator's log)
  function replayItems(v) {
    const out = [], cn = { wolf: L('bị Sói cắn', 'eaten by the wolves'), poison: L('bị đầu độc', 'poisoned'), hunter: L('bị Thợ săn bắn', 'shot by the hunter'), vote: L('bị dân làng loại', 'voted out'), rust: L('chết vì kiếm gỉ', 'killed by the rusty sword'), narrator: L('bị người dẫn truyện loại', 'removed by the narrator'), left: L('rời ván', 'left') };
    const r = n => { const p = v.players.find(q => q.name === n); return p ? ' ' + tag(p.role) : ''; };
    v.log.forEach((e, li) => {
      const n0 = out.length;
      if (e.k === 'night') out.push({ big: true, t: '🌙 ' + L('Đêm ', 'Night ') + e.night });
      else if (e.k === 'guard') out.push({ t: '🛡️ ' + L('Bảo vệ canh cho ', 'The bodyguard protected ') + who(e.who) + r(e.who) });
      else if (e.k === 'wolfsplit') out.push({ t: '🐺 ' + L('Bầy Sói không thống nhất: đêm đó không cắn ai', 'The pack could not agree: nobody was eaten') });
      else if (e.k === 'wolves') out.push({ t: '🐺 ' + list(e.by || []) + L(' chọn cắn ', ' picked ') + who(e.who) + r(e.who) });
      else if (e.k === 'heal') out.push({ t: '💗 ' + L('Phù thủy cứu ', 'The witch healed ') + who(e.who) });
      else if (e.k === 'poison') out.push({ t: '☠️ ' + L('Phù thủy đầu độc ', 'The witch poisoned ') + who(e.who) + r(e.who) });
      else if (e.k === 'noheal') out.push({ t: '🧪 ' + L('Phù thủy không cứu ', 'The witch did not save ') + who(e.who) });
      else if (e.k === 'nopoison') out.push({ t: '🧪 ' + L('Phù thủy không dùng bình độc', 'The witch kept her poison') });
      else if (e.k === 'seer') out.push({ t: '🔮 ' + L('Tiên tri xem ', 'The seer checked ') + who(e.who) + ': ' + (e.wolf ? L('là Sói!', 'a werewolf!') : L('không phải Sói', 'not a werewolf')) });
      else if (e.k === 'saved') out.push({ img: 'strip/end-' + (e.by === 'guard' ? 'guard' : 'witch'), t: '✨ ' + who(e.who) + L(' thoát chết nhờ ', ' survived thanks to the ') + (e.by === 'guard' ? rname('guard') : rname('witch')) });
      else if (e.k === 'dawn') out.push({ big: true, t: '☀️ ' + L('Ngày ', 'Day ') + e.day + (e.dead.length ? '' : ': ' + L('không ai chết đêm qua', 'nobody died last night')) });
      else if (e.k === 'death') out.push({ bad: true, img: { wolf: 'strip/end-wolf-' + (1 + (e.who.length + e.night) % 6), poison: 'strip/end-poison', hunter: 'strip/end-hunter', vote: 'strip/out-' + (1 + e.night % 3) }[e.cause] || 'grave', t: '🪦 ' + who(e.who) + r(e.who) + ' ' + (cn[e.cause] || '') });
      else if (e.k === 'steal') out.push({ t: '🥷 ' + who(e.who) + (e.took ? L(' trộm lá ', ' stole the card ') + tag(e.took) : L(' giữ lá Ăn Trộm', ' kept the Thief')) });
      else if (e.k === 'wsee') out.push({ t: '🔮 ' + L('Sói Tiên Tri xem ', 'The Wolf Seer read ') + who(e.who) + ': ' + tag(e.role) });
      else if (e.k === 'peek') out.push({ t: '👧 ' + L('Cô Bé hé mắt ', 'The Little Girl peeked for ') + (e.ms / 1000).toFixed(1) + 's' + ((e.seen || []).length ? L(', thấy ', ', saw ') + list(e.seen) : '') + (e.caught ? ' · ' + L('bị bắt gặp!', 'caught!') : '') });
      else if (e.k === 'goat') out.push({ t: '🐐 ' + who(e.by) + L(' (Kẻ Thế Mạng) cho bỏ phiếu: ', ' (the Scapegoat) let vote: ') + ((e.who || []).length ? list(e.who) : L('tất cả', 'everyone')) });
      else if (e.k === 'rusty') out.push({ t: '🗡️ ' + L('Kiếm gỉ của ', 'The rusty sword of ') + who(e.who) + L(' cứa trúng ', ' cut ') + who(e.wolf) });
      else if (e.k === 'shot') out.push({ t: '🏹 ' + who(e.by) + L(' bắn ', ' shot ') + (e.who ? who(e.who) : L('không ai', 'nobody')) });
      else if (e.k === 'vote') out.push({ t: '🗳️ ' + Object.keys(e.votes).map(a => esc(a) + '→' + (e.votes[a] === '-' ? '∅' : esc(e.votes[a]))).join(', ') + (e.tie ? ' · ' + L('hòa phiếu', 'a tie') : e.short ? ' · ' + L('chưa quá bán', 'not more than half') : '') });
      else if (e.k === 'end') out.push({ big: true, t: win(e.winner, 0) + ' ' + winTitle(e.winner) });
      for (let k = n0; k < out.length; k++) out[k].li = li;
    });
    return out;
  }
  /* The replay: when the narrator runs it (step by step, or on its own), every phone and the big screen follow the same step,
     so the narrator can stop and tell what happened at the table. A player can also browse the whole game alone. */
  function replayHTML(v, tv) {
    const items = replayItems(v), r = v.replay && v.replay.open ? v.replay : null;
    const upto = r ? r.i : Infinity, shown = items.filter(x => x.li <= upto), cur = r ? shown.length - 1 : -1;
    if (r) setTimeout(() => { const el = document.querySelector('.ms-replay li.cur'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 60);
    const ctrl = v.isNarrator && r
      ? '<div class="ms-rp-btns four"><button class="btn ghost" data-act="ms-rp" data-op="prev"' + (r.i > 0 ? '' : ' disabled') + '>‹ ' + L('Trước', 'Back') + '</button>' +
        '<button class="btn' + (r.auto ? '' : ' ghost') + '" data-act="ms-rp" data-op="auto">' + (r.auto ? '⏸ ' + L('Dừng', 'Pause') : '▶ ' + L('Tự chạy', 'Auto')) + '</button>' +
        '<button class="btn pk-check" data-act="ms-rp" data-op="next">' + L('Tiếp', 'Next') + ' ›</button><button class="btn ghost" data-act="ms-rp" data-op="close">' + L('Đóng', 'Close') + '</button></div>'
      : '<div class="ms-rp-btns"><span class="hint">' + (r ? '📖 ' + esc(v.narrator) + L(' đang kể lại', ' is telling it') : '') + '</span><button class="btn" data-act="ms-replay-x">' + L('Đóng', 'Close') + '</button></div>';
    return '<div class="modal-bg' + (tv ? ' tv' : '') + '"><div class="modal ms-replay' + (tv ? ' tv' : '') + '"><h3>' + L('Xem lại ván', 'Replay') + (r ? ' <small>' + (cur + 1) + '/' + items.length + '</small>' : '') + '</h3><ol>' +
      shown.map((x, k) => '<li class="' + (x.big ? 'big' : '') + (x.bad ? ' bad' : '') + (k === cur ? ' cur new' : '') + '">' + (x.img ? '<img class="ms-rimg" src="' + ART + x.img + '.webp' + AV + '" alt="">' : '') + '<span>' + x.t + '</span></li>').join('') + '</ol>' + (tv ? '' : ctrl) + '</div></div>';
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    ms.render = ctx.render; ms.lastV = v;
    // the bite always gets its moment: if the night closes as the pack bites (everyone else already done), the wolf phone keeps
    // the bitten card and its claw up for a beat before the moon screen, the same as on a night where others are still busy
    if (v.task && v.task.kind === 'wolf') ms.lastWolf = { night: v.night, task: v.task };
    else if (!v.task && ms.lastWolf && ms.lastWolf.night === v.night && ms.lastWolf.task.bitten && isNight(v.stage)) {
      const el = since('wb:' + v.night + ':' + ms.lastWolf.task.bitten);
      if (el < BITE_HOLD) { v = Object.assign({}, v, { task: Object.assign({}, ms.lastWolf.task, { done: true, agreed: true }) }); clearTimeout(ms.holdT); ms.holdT = setTimeout(() => ms.render && ms.render(), BITE_HOLD - el + 30); }
    }
    if (v.stage !== ms.lastStage) { if (v.stage === 'deal') ms.peek = false; ms.lastStage = v.stage; }
    const me = v.players.find(p => p.name === v.me);
    let h = '<section class="pk-ph ms ' + (dark(v.stage) ? 'is-night' : 'is-day') + (v.isNarrator ? ' narr' : '') + '">' + head(v);
    if (v.isNarrator) h += '<p class="ms-you"><img src="' + ART + 'narrator.webp' + AV + '" alt="">' + L('Bạn là người dẫn truyện', 'You are the narrator') + '</p>' + narrator(v, ctx);
    else if (!me) h += '<p class="pk-watch">👀 ' + L('Bạn đang xem ván này', 'You are watching this game') + '</p>' + (v.board ? nightCard(v) : village(v));
    else { const b = playerBody(v, ctx), m = b.match(/<button class="btn (?:ms-bite|ghost ms-keep)[^>]*>[\s\S]*?<\/button>/); ms.barBtn = m ? m[0].replace(/class="btn (ghost )?/, 'class="btn ms-bite inbar ') : ''; h += m ? b.replace(m[0], '') : b; }
    h += '<div class="pk-act">' + actions(v, ctx) + '</div>';
    return h + '</section>';
  }
  // action row: the left slot is always the same per role (narrator: Undo, player: My role), the right carries the game on
  function actions(v, ctx) {
    const st = v.stage;
    if (v.isNarrator) {
      const left = '<button class="btn ghost" data-act="ms-undo"' + (v.canUndo ? '' : ' disabled') + '>↶ ' + L('Hoàn tác', 'Undo') + '</button>';
      if (st === 'end') return '<div class="pk-btns cols2">' + left + '<button class="btn" data-act="ms-replay">▶ ' + L('Xem lại', 'Replay') + '</button></div>';
      const wait = st === 'dawn' ? msLeft(v, v.stripLeft) : st === 'verdict' ? msLeft(v, v.verdictLeft) : 0, err = narrErr(v);
      clearTimeout(ms.waitTimer); if (wait > 0) ms.waitTimer = setTimeout(() => { if (ms.render) ms.render(); }, wait + 60);
      const lab = wait > 0 ? (st === 'dawn' ? '📺 ' : '⏳ ') + '<b class="secs" data-end="' + (Date.now() + wait) + '">' + Math.ceil(wait / 1000) + 's</b>' : (NEXT[st] || ['Tiếp', 'Next'])[lang() === 'en' ? 1 : 0];
      const ready = st === 'deal' ? v.players.every(p => p.ready) : !err && wait <= 0;
      return '<div class="pk-btns cols2">' + left + '<button class="btn' + (ready ? ' pk-check' : ' ghost') + '" data-act="ms-next"' + ((err && st !== 'deal') || wait > 0 ? ' disabled' : '') + '>' + lab + '</button></div>';
    }
    const me = v.players.find(p => p.name === v.me); if (!me) return '';
    const left = '<button class="btn ghost ms-holdbtn' + (ms.holding ? ' on' : '') + '" data-hold="1">🂠 ' + L('Xem vai', 'My role') + '</button>';
    const end = v.auto && st !== 'end' && v.stageLeft != null ? (v.receivedAt || Date.now()) + v.stageLeft : 0, ring = end ? K().ring(end, v.stageTotal || 30000) : '';
    const waitFor = l => { const miss = v.players.filter(p => p.alive && l.indexOf(p.name) < 0).map(p => p.name); return miss.length ? L('Chờ ', 'Waiting ') + miss.length : '…'; };
    const cp = (on, act, label, list) => on ? '<button class="btn ghost ms-cpw" disabled>' + waitFor(list) + '</button>' : '<button class="btn pk-check timed" data-act="' + act + '">' + ring + label + '</button>';
    let right = ms.barBtn || ''; ms.barBtn = '';
    if (right) { /* a night job, the hunter's shot, the vote: its button sits here */ }
    else if (st === 'deal') { const done = me.ready; right = v.auto && !done ? '<button class="btn pk-check timed" data-act="ms-ready">' + ring + L('Đã xem', 'Seen it') + '</button>' : '<button class="btn' + (done ? ' ghost' : ' pk-check') + '" data-act="ms-ready"' + (done ? ' disabled' : '') + '>' + (done ? L('Đã xem ✓', 'Seen ✓') : L('Đã xem', 'Seen it')) + '</button>'; }
    else if (st === 'end') right = '<button class="btn" data-act="ms-replay">▶ ' + L('Xem lại', 'Replay') + '</button>';
    else if (v.auto && me.alive && st === 'day') right = cp(v.vready.indexOf(v.me) >= 0, 'ms-vready', '🗳️ ' + L('Bỏ phiếu ngay', 'Vote now'), v.vready);
    else if (v.auto && me.alive && st === 'verdict') right = cp(v.sleepy.indexOf(v.me) >= 0, 'ms-sleep', '🌙 ' + L('Đi ngủ', 'Go to sleep'), v.sleepy);
    return autoBar(v, end) + '<div class="pk-btns ' + (right ? 'cols2' : 'cols1') + '">' + left + right + '</div>';
  }
  // the game narrates: one clock above the buttons, saying what happens at zero
  function autoBar(v, end) {
    const t = v.task, k = t ? t.kind : '', st = v.stage, me = meOf(v) || {};
    const waiting = (st === 'day' && v.vready.indexOf(v.me) >= 0) || (st === 'verdict' && v.sleepy.indexOf(v.me) >= 0) || (st === 'deal' && me.ready);
    if (!end || st === 'dawn' || (['deal', 'day', 'verdict'].indexOf(st) >= 0 && me.alive && !waiting)) return ''; // the checkpoint button wears the clock itself
    if (st === 'deal') return K().tbar(end, v.stageTotal || 30000, L('Hết giờ: đêm bắt đầu', 'At zero: night falls'));
    if (st === 'verdict') return K().tbar(end, v.stageTotal || 30000, L('Hết giờ: đêm xuống', 'At zero: night falls'));
    const lab = k === 'guard' ? L('Hết giờ: không bảo vệ ai', 'At zero: nobody protected') : k === 'wolf' && !t.agreed && !t.done ? L('Hết giờ: chưa thống nhất thì không cắn ai', 'At zero: no agreement, nobody eaten') : k === 'seer' && !t.pick ? L('Hết giờ: không xem được ai', 'At zero: no look tonight')
      : k === 'cupid' ? L('Hết giờ: tên bay ngẫu nhiên', 'At zero: the arrows fly at random') : k === 'wild' && !t.pick ? L('Hết giờ: người mẫu ngẫu nhiên', 'At zero: a random model') : k === 'piper' ? L('Hết giờ: thôi miên ai đã chọn', 'At zero: whoever you picked is charmed') : k === 'heir' ? L('Hết giờ: trao ngẫu nhiên', 'At zero: a random heir') : k === 'goat' ? L('Hết giờ: ai cũng được bầu', 'At zero: everyone may vote') : st === 'elect' ? L('Hết giờ: chốt Trưởng Làng', 'At zero: the mayor is chosen')
      : k === 'witch' ? L('Hết giờ: không dùng thuốc', 'At zero: no potion') : k === 'hunter' ? L('Hết giờ: không bắn', 'At zero: no shot') : st === 'vote' ? L('Hết giờ: đóng bỏ phiếu', 'At zero: the vote closes') : st === 'day' ? L('Mặt trời lặn: bỏ phiếu', 'Sunset: the vote') : L('Trời sắp sáng', 'Dawn is coming');
    return K().tbar(end, v.stageTotal || 30000, lab);
  }
  function phoneModal(v) {
    if (v.replay && v.replay.open && ms.rpClosed !== v.replay.openAt) return replayHTML(v); // the narrator's replay: everyone follows
    if (ms.replay) return replayHTML(v);
    if (ms.holding && v.role) return '<div class="modal-bg ms-holdbg"><div class="modal ms-mr">' + roleCard(v) + '</div></div>';
    if (ms.guide) return '<div class="modal-bg" data-act="ms-guide"><div class="modal"><h3>Ma Sói</h3>' + rules() + '<button class="btn ghost" data-act="ms-guide">' + L('Đóng', 'Close') + '</button></div></div>';
    return '';
  }

  /* ---------- the turning day: one clock for the big screen (0 midnight · .25 sunrise · .5 noon · .75 sunset) ----------
     Each stage has a time of day; the clock walks forward to it (never back, unless undo), the four village pictures
     cross-fade with it, and the sun and moon ride an arc and set behind the hills. A requestAnimationFrame loop keeps
     moving it across re-renders. The empty-sky pictures (bg2-*) come with round 3; until then the painted ones fade. */
  /* round 8: each stage owns a stretch of the clock [from, to] and the sun/moon creep across it with the stage's own timer,
     like the hand of a clock; when a stage ends early the next one starts where this one should have ended, so the sky
     hurries through the rest and slows again. No timer (narrator mode): it creeps, slower and slower, toward `to`. */
  const SPAN = { deal: [.80, .88], guard: [.88, .94], wolves: [.94, .02], witch: [.02, .08], seer: [.08, .15], night: [.88, .15], dawn: [.17, .30], vote: [.68, .76], verdict: [.76, .80] };
  function skySpan(v) {
    const st = v.stage;
    if (st === 'end') return [v.winner === 'wolves' ? .02 : .35, v.winner === 'wolves' ? .02 : .35];
    if (st === 'hunter') return v.hunterThen === 'day' ? [.28, .30] : [.79, .80];
    if (st === 'day') return [.30, .68];
    return SPAN[st] || (isNight(st) ? SPAN.night : [.5, .5]);
  }
  function skyProgress(v) {
    const k = v.stage + ':' + (v.night || 0) + ':' + (v.day || 0); if (SKY.key !== k) { SKY.key = k; SKY.at = Date.now(); }
    const now = Date.now(), rec = v.receivedAt || now;
    if (v.stage === 'day' && v.talkTotal && v.talkMs != null) return (v.talkTotal - v.talkMs + (now - rec)) / v.talkTotal;
    if (v.stageLeft != null && v.stageTotal) return 1 - msLeft(v, v.stageLeft) / v.stageTotal;
    return 1 - Math.exp(-(now - SKY.at) / 45000);
  }
  function skyTarget(v) {
    if (isNight(v.stage)) { // one arc for the whole night: the moon rises, stands high, sinks, never back and forth
      if (SKY.night !== v.night) { SKY.night = v.night; SKY.nightAt = Date.now(); }
      return (.86 + .29 * (1 - Math.exp(-(Date.now() - SKY.nightAt) / 38000))) % 1;
    }
    const sp = skySpan(v), len = ((sp[1] - sp[0]) % 1 + 1) % 1, f = Math.max(0, Math.min(1, skyProgress(v)));
    return (sp[0] + len * f) % 1;
  }
  const SKY_PACE = .0035; // the sky's own pace (a day of clock per second): dawn to sunset in about two minutes
  const SKY = { p: null, v: null, raf: 0, last: 0, bg2: false, key: '', at: 0 };
  (function () { if (typeof Image === 'undefined') return; let n = 0; ['night', 'dawn', 'day', 'dusk'].forEach(k => ['bg2-', 'fg-'].forEach(f => { const i = new Image(); i.onload = () => { if (++n === 8) SKY.bg2 = true; }; i.src = ART + f + k + '.webp' + AV; })); })(); // warm the cache: the old painted fallback had another framing, so the sky jumped when these arrived
  const tri = (p, c) => { let d = Math.abs(p - c); d = Math.min(d, 1 - d); const t = Math.max(0, Math.min(1, (.155 - d) / .06)); return t * t * (3 - 2 * t); }; // weight of one picture: whole near its hour, gone a little past the halfway
  /* The sun and moon live between the sky and the village (fg-* are the same pictures with the sky cut out), in the sky
     window between the palms, and only go UP and DOWN: the sun rises from behind the far hills at dawn, stands high at noon
     and sinks back at sunset; then the moon does the same through the night. Painted as light (soft discs and glows), not
     stickers, so they sit in the picture. */
  const ORB_X = 75, HILL = 16; // % of the picture: the sky window's middle, and the hill line under it
  function skyStyles(p) {
    const w = { night: tri(p, 0), dawn: tri(p, .25), day: tri(p, .5), dusk: tri(p, .75) };
    const alt = q => Math.sin(2 * Math.PI * q); // −1 … 1
    const sa = alt(p - .25), ma = alt(p - .75);  // the sun is up from .25 to .75, the moon from .75 to .25
    const y = a => HILL + 3 - a * (HILL + 1);    // altitude 0: the disc's centre just under the hills; 1: the top of the sky
    return { w, sun: { y: y(sa), a: sa }, moon: { y: y(ma), a: ma } };
  }
  // the one village picture (the day painting) lit for the hour: night blue and dim, dusk warm, dawn soft lilac
  function villageLight(w) {
    const t = w.night + w.dawn + w.day + w.dusk || 1, n = w.night / t, a = w.dawn / t, d = w.dusk / t;
    const b = 1 - .56 * n - .2 * a - .14 * d, sat = 1 - .35 * n - .12 * a + .08 * d;
    const mix = (x, y, z) => Math.round((x * n + y * a + z * d) / Math.max(.001, n + a + d));
    const al = (.5 * n + .28 * a + .3 * d);
    return { filter: 'brightness(' + b.toFixed(3) + ') saturate(' + sat.toFixed(3) + ')', tint: 'rgba(' + mix(40, 170, 255) + ',' + mix(60, 140, 120) + ',' + mix(170, 210, 60) + ',' + al.toFixed(3) + ')' };
  }
  // the four sky pictures cross-fade as a stack: the lowest one that shows is opaque and each one above covers its share,
  // so together they always make one whole picture (nothing underneath ever shows through mid-fade)
  function skyOps(w) { const o = {}; let cum = 0; ['night', 'dawn', 'day', 'dusk'].forEach(k => { cum += w[k]; o[k] = cum > 0 ? w[k] / cum : 0; }); return o; }
  function orbStyle(o) { return 'top:' + o.y.toFixed(2) + '%;--a:' + Math.max(0, o.a).toFixed(3) + ';opacity:' + (o.a > -0.25 ? 1 : 0); }
  function skyPaint() {
    const root = document.querySelector('.ms-sky3'); if (!root || SKY.p == null) return;
    const q = skyStyles(SKY.p);
    const op = skyOps(q.w); root.querySelectorAll('[data-sky]').forEach(e => { e.style.opacity = op[e.dataset.sky].toFixed(4); });
    const lit = villageLight(q.w), fg = root.querySelector('.ms-fgl'), tint = root.querySelector('.ms-tint');
    if (fg) fg.style.filter = lit.filter; if (tint) tint.style.background = lit.tint;
    ['sun', 'moon'].forEach(k => { const e = root.querySelector('.ms-orb2.' + k); if (e) e.setAttribute('style', orbStyle(q[k])); });
    root.style.setProperty('--glow', (q.w.night * .55).toFixed(3)); // lanterns glow at night
  }
  function skyLoop(t) {
    SKY.raf = 0; if (!SKY.v || !document.querySelector('.ms-sky3')) return;
    const dt = SKY.last ? Math.min(1.2, (t - SKY.last) / 1000) : 0; SKY.last = t;
    const goal = SKY.fix != null ? SKY.fix : skyTarget(SKY.v), fwd = ((goal - SKY.p) % 1 + 1) % 1;
    if (fwd > .7) { if (SKY.fix != null) SKY.p = goal; } // behind us: the sky never turns back (it waits); a test pin jumps
    else { // follow the hand. Behind (a stage ended early): up to 3× the sky's own pace, so the day catches up over the
      // vote instead of jumping; only nightfall hurries, so the village is dark when the first role wakes
      const rush = SKY.fix != null || isNight(SKY.v.stage), rate = rush ? Math.min(.22, .004 + fwd * 2.2) : SKY_PACE * Math.min(3, 1 + fwd / .05);
      SKY.p = (SKY.p + Math.min(fwd, dt * rate)) % 1;
    }
    skyPaint();
    // a phone repaints the slow sky once a second, not 60 times (battery); nightfall still runs smoothly
    if (document.body.classList.contains('phone-body') && !(fwd > .004 && fwd <= .7 && isNight(SKY.v.stage))) SKY.raf = setTimeout(() => requestAnimationFrame(skyLoop), 1000);
    else SKY.raf = requestAnimationFrame(skyLoop);
  }
  function skyHTML(v) {
    if (SKY.p == null) SKY.p = skyTarget(v);
    SKY.v = v;
    if (typeof requestAnimationFrame !== 'undefined' && !SKY.raf) { SKY.last = 0; SKY.raf = requestAnimationFrame(skyLoop); }
    const q = skyStyles(SKY.p), K4 = ['night', 'dawn', 'day', 'dusk'];
    const lit = villageLight(q.w);
    const op = skyOps(q.w), layer = (cls, f) => K4.map(k => '<div class="' + cls + '" data-sky="' + k + '" style="opacity:' + op[k].toFixed(4) + ';background-image:url(' + ART + f + k + '.webp' + AV + ')"></div>').join('');
    return '<div class="ms-sky3 b2" data-keep="ms-sky" style="--glow:' + (q.w.night * .55).toFixed(3) + '"><div class="ms-skybox">' + layer('ms-bgl', 'bg2-') +
      '<div class="ms-orb2 sun" style="' + orbStyle(q.sun) + '"><i></i></div><div class="ms-orb2 moon" style="' + orbStyle(q.moon) + '"><i></i></div>' +
      '<div class="ms-fgl one" style="filter:' + lit.filter + ';background-image:url(' + ART + 'fg-day.webp' + AV + ')"></div>' +
      '<div class="ms-tint" style="background:' + lit.tint + ';-webkit-mask-image:url(' + ART + 'fg-day.webp' + AV + ');mask-image:url(' + ART + 'fg-day.webp' + AV + ')"></div>' +
      '<div class="ms-glow"></div></div></div>';
  }

  /* ---------- big screen ---------- */
  // seats round the square, spaced evenly along the ring as it looks on a 16:9 screen (equal angles bunched them up at the
  // steep left and right sides once a big village sat down), starting at the bottom middle
  const RING = (() => { const K = 720, ax = 42 * 16 / 9, ay = 38, pts = [], len = [0]; for (let k = 0; k <= K; k++) { const a = (90 + k * 360 / K) * Math.PI / 180; pts.push(a); if (k) { const b = pts[k - 1]; len.push(len[k - 1] + Math.hypot(ax * (Math.cos(a) - Math.cos(b)), ay * (Math.sin(a) - Math.sin(b)))); } } return { pts, len }; })();
  function seatXY(i, n) {
    const L = RING.len, want = L[L.length - 1] * i / n; let k = 0; while (k < L.length - 1 && L[k + 1] < want) k++;
    const f = L[k + 1] > L[k] ? (want - L[k]) / (L[k + 1] - L[k]) : 0, a = RING.pts[k] + (RING.pts[Math.min(k + 1, L.length - 1)] - RING.pts[k]) * f;
    return { x: 50 + 42 * Math.cos(a), y: 50 + 38 * Math.sin(a) };
  }
  function tvHTML(v) {
    const n = v.players.length, night = dark(v.stage);
    const vdt = v.verdict && (v.stage === 'verdict' || v.stage === 'hunter') ? v.verdict.tally || {} : {};
    const vel = v.verdictEl != null ? v.verdictEl + (Date.now() - (v.receivedAt || Date.now())) : 0; // the TV re-renders often: the arrows carry on, never start over
    const cnt = {}; if (!night) (v.pins || []).forEach(q => { if (!q.dead) cnt[q.t] = (cnt[q.t] || 0) + 1; }); // pins are a daytime thing
    // the dead keep their mark, centred on their avatar (inside the seat; the dimming skips it): night = the claw, day = the X
    const dmk = p => p.alive || !p.when || v.stage === 'end' || v.stage === 'dawn' ? '' : '<span class="ms-dmk">' + markSVG(p.when === 'night' ? 'wolf' : 'human', since('dm:' + p.name), hashS('dm:' + p.name), 1.8, 50) + '</span>';
    const seats = v.players.map((p, i) => { const q = seatXY(i, n), pc = p.alive ? cnt[p.name] || 0 : 0; return '<div class="ms-seat' + (p.alive ? '' : ' dead') + (v.verdict && v.verdict.out === p.name && v.stage === 'verdict' ? ' out' : '') + '" style="left:' + q.x + '%;top:' + q.y + '%">' + (vdt[p.name] ? '<em class="ms-vc" style="animation-delay:' + (1400 - vel) + 'ms">' + vdt[p.name] + '</em>' : '') + (dmk(p) ? '<span class="ms-avw">' + K().av(p.name, 'lg') + dmk(p) + '</span>' : K().av(p.name, 'lg')) + (pc ? '<span class="ms-sus tv"><img src="' + ART + 'point.webp' + AV + '" alt="">' + pc + '</span>' : '') + (p.alive && v.stage === 'vote' && p.voted ? votedStamp(v, p.name, true) : '') + '<span class="ms-plate"><span class="ms-pn"><b>' + esc(p.name) + '</b>' + (v.mayor === p.name ? ' 🎖️' : '') + '</span>' + (p.role && (v.stage === 'end' || (!p.alive && v.opts.reveal)) ? tag(p.role) : '') + '</span>' + (p.alive ? '' : '<img class="ms-rip" src="' + ART + 'grave.webp' + AV + '" alt="dead">') + '</div>'; }).join('');
    // the dead keep their mark over the seat (outside it: the seat is greyed out): night = the claw, day = the X
    // (not under the morning comic: the claw lands when the village is in view, then stays until the end screen)
    const deadMarks = ''; // round 13: the mark now sits in the seat, centred on the avatar (see dmk)
    // after the vote closes: a line from every voter to who they voted for
    let lines = '';
    const vd = v.verdict;
    if (vd && (v.stage === 'verdict' || v.stage === 'hunter') && vd.votes) {
      const idx = nm => v.players.findIndex(p => p.name === nm);
      // each vote: a tapered gold ribbon with a dark edge from the voter to their pick, a paper ballot flying along it, then
      // an arrowhead at the pick (drawn in a 190×100 box ≈ the screen's shape, so heads and ballots are not squashed)
      const X = x => x * 1.9, votes = Object.keys(vd.votes).filter(a => vd.votes[a] && vd.votes[a] !== '-' && idx(a) >= 0 && idx(vd.votes[a]) >= 0);
      lines = '<svg class="ms-vlines" viewBox="0 0 190 100" preserveAspectRatio="none">' + votes.map((a, k) => {
        const p = seatXY(idx(a), n), q = seatXY(idx(vd.votes[a]), n), x1 = X(p.x), y1 = p.y, x2 = X(q.x), y2 = q.y;
        const L0 = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / L0, ny = (x2 - x1) / L0; // bend each way a little, so A→B and B→A never sit on top of each other
        const cx = (x1 + x2) / 2 + (95 - (x1 + x2) / 2) * 0.3 + nx * 7, cy = (y1 + y2) / 2 + (50 - (y1 + y2) / 2) * 0.3 + ny * 7;
        // stop short of the avatars at both ends
        const len = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / len, uy = (y2 - y1) / len, sx = x1 + ux * 6, sy = y1 + uy * 6, ex0 = x2, ey0 = y2;
        const tl = Math.hypot(x2 - cx, y2 - cy) || 1, ex = x2 - (x2 - cx) / tl * 11, ey = y2 - (y2 - cy) / tl * 11;
        const d = 'M' + sx.toFixed(1) + ' ' + sy.toFixed(1) + 'Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + ex.toFixed(1) + ' ' + ey.toFixed(1);
        // one shape: a shaft that tapers out from the voter and flares into the head, filled gold with one dark outline
        const pt = u => ({ x: (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * cx + u * u * ex, y: (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * cy + u * u * ey });
        const tan = u => { const dx = 2 * (1 - u) * (cx - sx) + 2 * u * (ex - cx), dy = 2 * (1 - u) * (cy - sy) + 2 * u * (ey - cy), l = Math.hypot(dx, dy) || 1; return { x: dx / l, y: dy / l }; };
        const N = 18, side = [[], []];
        for (let j = 0; j <= N; j++) { const u = j / N, c = pt(u), t = tan(u), hw = 0.28 + 0.42 * u; side[0].push([c.x - t.y * hw, c.y + t.x * hw]); side[1].push([c.x + t.y * hw, c.y - t.x * hw]); }
        const te = tan(1), HW = 2.1, HL = 3.6, nk = { x: ex - te.x * 0.4, y: ey - te.y * 0.4 }; // the head: wings out from the neck, tip ahead
        const f = q => q[0].toFixed(2) + ' ' + q[1].toFixed(2);
        const outline = 'M' + side[0].map(f).join('L') + 'L' + f([nk.x - te.y * HW, nk.y + te.x * HW]) + 'L' + f([ex + te.x * HL, ey + te.y * HL]) + 'L' + f([nk.x + te.y * HW, nk.y - te.x * HW]) + 'L' + side[1].slice().reverse().map(f).join('L') + 'Z';
        const reveal = 'M' + f([sx, sy]) + 'Q' + f([cx, cy]) + ' ' + f([ex + te.x * HL, ey + te.y * HL]);
        const delay = k * 180 - vel, mid = 'mv' + k;
        return '<g class="ms-vote" style="--d:' + delay + 'ms"><mask id="' + mid + '" maskUnits="userSpaceOnUse" x="0" y="0" width="190" height="100"><path class="grow" pathLength="100" d="' + reveal + '"/></mask><path class="arrow" d="' + outline + '" mask="url(#' + mid + ')"/></g>';
      }).join('') + '</svg>';
    }
    let mid = '<div class="ms-tvmid">' + (v.stage === 'day' && v.talkTotal || v.stage === 'verdict' ? '' : '<span class="ms-big">' + (night ? '<img class="ms-sky" src="' + ART + 'sky-moon.webp' + AV + '" alt="">' : v.stage === 'end' ? win(v.winner, 0) : v.stage === 'vote' ? '<img class="ms-sky" src="' + ART + 'sky-sunset.webp' + AV + '" alt="">' : '<img class="ms-sky" src="' + ART + 'sky-sun.webp' + AV + '" alt="">') + '</span>') + '<h2>' + (v.stage === 'deal' ? L('Mọi người xem vai…', 'Looking at the roles…') : night ? L('Đêm ', 'Night ') + v.night : v.stage === 'end' ? winTitle(v.winner) : v.stage === 'elect' ? '🎖️ ' + L('Bầu Trưởng Làng', 'Electing a mayor') : L('Ngày ', 'Day ') + v.day) + '</h2>' +
      '<p>' + (night ? (v.board && v.board.length ? '' : L('Cả làng đang ngủ…', 'The village sleeps…')) : v.stage === 'vote' || v.stage === 'elect' ? v.votedN + '/' + v.voters + L(' đã bầu', ' voted') : v.stage === 'heir' ? '🎖️ ' + esc(v.heir || '') + L(' trao chức Trưởng Làng…', ' hands over the sash…') : v.stage === 'goat' ? '🐐 ' + esc(v.goatBy || '') + L(' chọn ai được bỏ phiếu ngày mai…', ' chooses who may vote tomorrow…') : v.stage === 'verdict' ? (outImg(v) ? '<img class="ms-scene tv wide" src="' + ART + outImg(v) + '.webp' + SV + '" alt="">' : '') + verdictLine(v) : v.stage === 'hunter' ? '🏹 ' + esc(v.hunter || '') + L(' chọn người để bắn…', ' picks who to shoot…') : v.stage === 'day' ? L('Ai là Ma sói?', 'Who are the werewolves?') : v.stage === 'dawn' ? L('Chuyện đêm qua…', 'Last night…') : '') + '</p>' + (night ? nightBoard(v, true) : '') +
'</div>'; // no clock on the big screen: the sun's height tells the time
    if (v.stage === 'dawn' && v.strip) mid = comic(v, 'tv');
    else if (['day', 'vote'].indexOf(v.stage) >= 0) mid = mid.replace('<div class="ms-tvmid">', '<div class="ms-tvmid">' + lastNight(v));
    if (v.stage === 'end') mid = '<div class="ms-tvend">' + endHTML(v, true) + '</div>';
    const dim = ['dawn', 'verdict', 'hunter', 'end'].indexOf(v.stage) >= 0;
    const sky = skyHTML(v);
    return '<main class="ms-tv ' + (night ? 'is-night' : 'is-day') + (dim ? ' dim' : '') + '">' + sky + '<div class="ms-square' + (n > 14 ? ' many' : n > 10 ? ' some' : '') + '">' + seats + deadMarks + lines + mid + '</div>' + (v.replay && v.replay.open ? replayHTML(v, true) : '') + '</main>';
  }

  /* ---------- sounds and moments ---------- */
  // the brawl panel: bubbles burst fast, each with its own hit
  const BRAWL = { t0: 220, gap: 150, fx: ['pow', 'growl', 'crash', 'yelp', 'pow', 'honk'] };
  let stopScore = null;
  function shake(level, onMe) {
    level = Math.max(1, Math.min(3, level || 1));
    const el = document.querySelector('.mc-sheet') || document.querySelector('.ms-end') || document.querySelector('.ms-square') || document.querySelector('.ms-vil');
    const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (el && !calm) {
      const a = [0, 4, 8, 14][level], n = [0, 6, 8, 12][level], k = [];
      for (let i = 0; i <= n; i++) { const f = 1 - i / n, x = (i % 2 ? 1 : -1) * a * f, y = ((i * 7) % 3 - 1) * a * 0.5 * f; k.push({ translate: x.toFixed(1) + 'px ' + y.toFixed(1) + 'px', rotate: (x * 0.06).toFixed(2) + 'deg' }); }
      el.animate(k, { duration: [0, 320, 460, 720][level], easing: 'ease-out' });
    }
    if (onMe || level >= 3) {
      const d = document.createElement('div'); d.className = 'ct-hit' + (onMe ? ' me' : '');
      document.body.appendChild(d);
      d.animate([{ opacity: 0 }, { opacity: level >= 2 ? 1 : 0.6, offset: 0.15 }, { opacity: 0 }], { duration: 500 + level * 150, easing: 'ease-out' }).onfinish = () => d.remove();
    }
  }
  /* round 8b: every night action lands with a game-like effect, fast (under a second) and never in the way:
     help (heal, shield, an innocent look) glows and rises; harm (bite, poison, shot, a wolf found) hits: shake + red flash.
     No words: the card's own mark says what happened. Drawn fixed over the page so a re-render does not cut it short. */
  const FXK = {
    wolf: { col: ['#ff2b3a', '#ff9a8a'], hit: 2, n: 10, out: 1, sfx: [['claw', .8], ['growl', .45, 80]] },
    guard: { col: ['#8fd0ff', '#e8f7ff'], dome: 1, n: 8, out: 1, sfx: [['thump', .7], ['gong', .35, 60]] },
    heal: { col: ['#7dffb0', '#fff3a0'], beam: 1, plus: 9, n: 10, rise: 1, sfx: [['saved', .7]] },
    poison: { col: ['#b46bff', '#6dff7a'], hit: 2, n: 12, drip: 1, smoke: 1, sfx: [['splash', .6], ['ghost', .4, 120]] },
    'seer-wolf': { col: ['#ff3b3b', '#ffc94a'], hit: 1, eye: 1, n: 8, out: 1, sign: 1, sfx: [['peek', .6], ['growl', .4, 160]] },
    'seer-not': { col: ['#9fd8ff', '#fff6c9'], beam: 1, eye: 1, n: 8, rise: 1, sign: 1, sfx: [['peek', .6], ['saved', .3, 160]] },
    shot: { col: ['#ffc94a', '#fff2c4'], hit: 3, bolt: 1, n: 12, out: 1, sfx: [['rocket', .5], ['pow', .8, 200]] },
    love: { col: ['#ff6fae', '#ffd1e6'], beam: 1, plus: 7, n: 8, rise: 1, sfx: [['blip', .5]] },
    charm: { col: ['#c08bff', '#7ff0ff'], dome: 1, n: 9, rise: 1, sfx: [['blip', .5]] },
    model: { col: ['#ffd84a', '#fff6c9'], beam: 1, n: 8, rise: 1, sfx: [['blip', .5]] }
  };
  function nightFx(kind, name) {
    const f = FXK[kind]; if (!f || typeof document === 'undefined') return;
    (f.sfx || []).forEach(q => setTimeout(() => K().sfx(q[0], q[1]), q[2] || 0));
    setTimeout(() => {
      const card = name ? [...document.querySelectorAll('.ms-v[data-pl]')].find(e => e.dataset.pl === name) : null; if (!card) return;
      const r = card.getBoundingClientRect(), calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, d0 = f.bolt ? 200 : 0;
      const box = document.createElement('div'); box.className = 'ms-fx ' + kind;
      box.style.cssText = 'left:' + (r.left + r.width / 2) + 'px;top:' + (r.top + r.height / 2) + 'px;--w:' + r.width + 'px;--h:' + r.height + 'px;--c0:' + f.col[0] + ';--c1:' + f.col[1] + ';--d0:' + d0 + 'ms';
      let h = '<i class="ms-fx-ring"></i><i class="ms-fx-ring two"></i>';
      if (f.beam) h += '<i class="ms-fx-beam"></i>';
      if (f.dome) h += '<i class="ms-fx-dome"></i>';
      if (f.eye) h += '<i class="ms-fx-eye"></i>';
      if (f.bolt) h += '<i class="ms-fx-bolt"></i>';
      if (f.hit) h += '<i class="ms-fx-slash"></i>';
      for (let i = 0; i < (calm ? 0 : f.plus || 0); i++) h += '<i class="ms-fx-plus" style="--x:' + ((Math.random() - .5) * r.width * .8).toFixed(0) + 'px;--y0:' + (r.height * (.1 + Math.random() * .3)).toFixed(0) + 'px;--y:' + (-r.height * (.5 + Math.random() * .4)).toFixed(0) + 'px;--s:' + (12 + Math.random() * 10).toFixed(0) + 'px;animation-delay:' + Math.round(Math.random() * 380) + 'ms"></i>';
      if (f.smoke && !calm) for (let i = 0; i < 4; i++) h += '<i class="ms-fx-smoke" style="--x:' + ((Math.random() - .5) * r.width * .7).toFixed(0) + 'px;animation-delay:' + i * 90 + 'ms"></i>';
      for (let i = 0; i < (calm ? 0 : f.n); i++) {
        const a = Math.random() * Math.PI * 2, x = f.out ? Math.cos(a) * (r.width * .5 + 18 + Math.random() * 30) : (Math.random() - .5) * r.width * .9;
        const y = f.out ? Math.sin(a) * (r.height * .5 + 18 + Math.random() * 30) : f.rise ? -r.height * (.4 + Math.random() * .4) : r.height * (.35 + Math.random() * .3);
        const x0 = f.out ? x * .3 : x, y0 = f.out ? y * .3 : f.rise ? r.height * .25 : -r.height * (.05 + Math.random() * .25);
        h += '<i class="ms-fx-p' + (i % 2 ? ' k1' : '') + '" style="--x0:' + x0.toFixed(0) + 'px;--y0:' + y0.toFixed(0) + 'px;--x:' + x.toFixed(0) + 'px;--y:' + y.toFixed(0) + 'px;--s:' + (4 + Math.random() * 4).toFixed(1) + 'px;animation-delay:' + Math.round(d0 + Math.random() * (f.drip ? 380 : 140)) + 'ms"></i>';
      }
      box.innerHTML = h; document.body.appendChild(box);
      if (!calm) setTimeout(() => card.animate(f.hit ? [{ transform: 'none', filter: 'none' }, { transform: 'scale(.9) rotate(-2deg)', filter: 'brightness(1.9) saturate(1.4)', offset: .2 }, { transform: 'scale(1.04) rotate(1deg)', offset: .55 }, { transform: 'none', filter: 'none' }]
        : [{ transform: 'none', filter: 'none' }, { transform: 'scale(1.07)', filter: 'brightness(1.5)', offset: .35 }, { transform: 'none', filter: 'none' }], { duration: f.hit ? 480 : 620, easing: 'ease-out' }), d0);
      if (f.hit) setTimeout(() => shake(f.hit, true), d0 + 30);
      if (f.sign && !calm) setTimeout(() => { const sg = document.querySelector('.ms-sign'); if (sg) sg.animate([{ transform: 'scale(1)', filter: 'none' }, { transform: 'scale(1.1)', filter: 'drop-shadow(0 0 14px ' + f.col[0] + ')', offset: .3 }, { transform: 'scale(1)', filter: 'none' }], { duration: 700, easing: 'ease-out' }); }, 80);
      setTimeout(() => box.remove(), 1500);
    }, 40);
  }
  function events(evs, v, ctx, first, tvMode) {
    if (first) return;
    const A = K(), CT = C(), quiet = !tvMode && v.tvs && !v.isNarrator;
    evs.forEach(e => {
      if (e.type === 'night') { if (!quiet) A.sfx('howl', 0.7); }
      else if (e.type === 'deal') { A.sfx('draw', 0.6); setTimeout(() => A.sfx('draw', 0.45), 160); }
      else if (e.type === 'nstep') { if (tvMode) A.sfx('knock', 0.3); } // the big screen only: a phone's sound would tell who has a job
      else if (e.type === 'undo') { if (v.isNarrator) A.sfx('flick', 0.5); }
      else if (e.type === 'dawn') {
        const st = v.strip; if (!st || quiet) return;
        const t0 = Date.now() - ((v.stripEl || 0) + (Date.now() - (v.receivedAt || Date.now()))), at = ms => Math.max(0, t0 + ms - Date.now());
        if (stopScore) stopScore(); const left = (st.ms - (v.stripEl || 0)) / 1000; if (A.score && left > 3) stopScore = A.score(left + 0.5, 0.8);
        st.panels.forEach(p => {
          const go = (f, extra) => setTimeout(f, at(p.at + (extra || 0)));
          if (p.b === 'prowl') go(() => A.sfx('peek', 0.5));
          else if (p.b === 'twist') go(() => A.sfx('miss', 0.7), 500);
          else if (p.b === 'chaos') { go(() => A.sfx('boing', 0.5), 60); BRAWL.fx.forEach((f, j) => go(() => { A.sfx(f, 0.55); if (j % 2 === 0) shake(1, false); }, BRAWL.t0 + j * BRAWL.gap)); go(() => A.sfx('explode', 0.35), BRAWL.t0 + 6 * BRAWL.gap); }
          else if (p.b === 'quiet' || p.b === 'false') go(() => A.sfx('rooster', 0.6), 300);
          else if (p.names) go(() => { A.sfx('thump', 0.9); A.sfx('ghost', 0.5); shake(p.names.length > 1 ? 3 : 2, p.names.indexOf(v.me) >= 0); if (p.names.indexOf(v.me) >= 0 && ctx && ctx.buzz) ctx.buzz([300, 100, 300]); }, 500);
          else if (p.b === 'after') go(() => A.sfx('knock', 0.5));
        });
      }
      else if (e.type === 'day') { if (stopScore) { stopScore(); stopScore = null; } if (!quiet) A.sfx('rooster', 0.7); }
      else if (e.type === 'vote') { if (!quiet) A.sfx('gong', 0.6); if (ctx && ctx.buzz && v.alive) ctx.buzz([60]); }
      else if (e.type === 'voted') { if (tvMode) A.sfx('blip', 0.4); }
      else if (e.type === 'verdict') { if (!quiet || e.out === v.me) A.sfx(e.out ? 'thump' : 'miss', 0.8); if (e.out) { shake(2, e.out === v.me); if (e.out === v.me && ctx && ctx.buzz) ctx.buzz([300, 100, 300]); } }
      else if (e.type === 'shot') { A.sfx('flick', 0.8); setTimeout(() => A.sfx('thump', 0.9), 120); shake(2, e.who === v.me); if (e.who) CT && CT.splash('bust', '🏹 ' + esc(e.who), L('Thợ săn đã bắn', 'The hunter fired'), tvMode, 'mid', 'masoi/strip/end-hunter'); }
      else if (e.type === 'pin' && tvMode && e.on) A.sfx('knock', 0.3);
      else if (e.type === 'mayor' || e.type === 'heir') { A.sfx('gong', 0.7); if (e.who && CT) CT.splash('win', '🎖️ ' + esc(e.who), (e.type === 'heir' ? L('nhận chức Trưởng Làng', 'takes the mayor’s sash') : L('là Trưởng Làng', 'is the Mayor')) + (e.lot ? ' · ' + L('bốc thăm', 'by lot') : ''), tvMode, 'mid'); }
      else if (e.type === 'goat') { A.sfx('gong', 0.5); CT && CT.splash('bust', '🐐 ' + esc(e.by || ''), L('Kẻ Thế Mạng cho ', 'The Scapegoat lets ') + (e.who || []).length + L(' người bỏ phiếu ngày mai', ' people vote tomorrow'), tvMode, 'mid'); }
      else if (e.type === 'powerless') { A.sfx('ghost', 0.8); shake(2, false); CT && CT.splash('bust', '👴 ' + esc(e.who || ''), L('Già Làng chết oan: dân làng mất năng lực', 'The Elder died wrongly: the villagers lose their powers'), tvMode, 'mid'); }
      else if (e.type === 'elect') { if (!quiet) A.sfx('gong', 0.6); }
      else if (e.type === 'end') { // the stamp lands, then every card turns over one by one
        const wolves = e.winner === 'wolves' || e.winner === 'white';
        A.sfx(wolves ? 'howl' : 'gong', 0.9); setTimeout(() => { A.sfx(wolves ? 'gong' : 'win', 1); shake(3, false); }, 650);
        (v.players || []).forEach((p, i) => setTimeout(() => A.sfx('flip', 0.35), 1250 + i * 180));
        setTimeout(() => { CT && CT.confetti(wolves ? 70 : 140); if (!wolves) A.sfx('rooster', 0.5); }, 1500 + (v.players || []).length * 180);
        if (ctx && ctx.buzz) ctx.buzz([120, 60, 120, 60, 400]); }
      else if (e.type === 'ready' && v.isNarrator) A.sfx('blip', 0.4);
      else if (e.type === 'cp' && !quiet) A.sfx('blip', 0.3);
      else if (e.type === 'wagree' && v.role === 'wolf' && v.auto && !tvMode) A.sfx('growl', 0.5);
    });
  }

  /* ---------- clicks ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'ms-lang') { ms.lang = lang() === 'en' ? 'vi' : 'en'; try { localStorage.setItem('ms-lang', ms.lang); } catch (e) { /* none */ } ctx.render(); return; }
    if (a === 'ms-peek') { ms.peek = !ms.peek; K().sfx('flip', 0.7); ctx.render(); return; }
    if (a === 'ms-myrole') { ms.myrole = !ms.myrole; ms.peek = false; ctx.render(); return; }
    if (a === 'ms-guide') { ms.guide = !ms.guide; ctx.render(); return; }
    if (a === 'ms-replay') { if (v.isNarrator) { ctx.send({ type: 'replay', op: 'open' }); return; } ms.replay = true; ctx.render(); return; }
    if (a === 'ms-rp') { ctx.send({ type: 'replay', op: el.dataset.op }); return; }
    if (a === 'ms-replay-all') { ms.replayAt = 0; ctx.render(); return; }
    if (a === 'ms-replay-x') { ms.replay = false; if (v.replay && v.replay.open) ms.rpClosed = v.replay.openAt; ctx.render(); return; }
    if (a === 'ms-ready') { ctx.send({ type: 'ready' }); return; }
    if (a === 'ms-vsel') { voteSel(v); ms.vsel.who = el.dataset.v; K().sfx('blip', 0.5); if (ms.render) ms.render(); return; }
    if (a === 'ms-vote') { const x = el.dataset.v; if (x !== '-' && x !== v.myVote) voteJuice(v, ctx); else K().sfx('blip', 0.6); ctx.send({ type: 'vote', target: x }); return; }
    if (a === 'ms-night') { const k = el.dataset.k, x = el.dataset.v, t = (ms.lastV || {}).task || {};
      const fk = k === 'heal' ? (x === '1' ? 'heal' : '') : k === 'seer' || k === 'wolf' || k === 'fox' ? '' : k === 'love' || k === 'charm' || k === 'model' ? (x ? k : '') : k === 'peek' ? '' : k === 'white' ? (x ? 'wolf' : '') : x ? k : '', tgt = k === 'heal' ? t.victim : x; // a wolf's tap is only an intention: the burst comes with Cắn
      if (fk) nightFx(fk, tgt); else K().sfx('blip', 0.6); // the seer's burst waits for the answer (taskBody)
      ctx.send({ type: 'night', key: k, val: k === 'heal' ? x === '1' : k === 'steal' ? (x === '' ? null : +x) : (x || null) }); return; }
    if (a === 'ms-lock') { const k = el.dataset.k; const tk = (ms.lastV || {}).task || {}, tt = tk.kind === k.replace('love', 'cupid').replace('charm', 'piper') ? tk : (tk.also || []).find(x => x.picks) || tk; (tt.picks || []).forEach((n, i) => setTimeout(() => nightFx(k, n), i * 160)); K().sfx(k === 'love' ? 'saved' : 'peek', .7); if (ctx.buzz) ctx.buzz([40]); ctx.send({ type: 'night', key: k + 'lock' }); return; }
    if (a === 'ms-bite') { K().sfx('blip', 0.5); ctx.send({ type: 'night', key: 'bite' }); return; }
    if (a === 'ms-vready' || a === 'ms-sleep') { K().sfx('blip', 0.6); ctx.send({ type: a === 'ms-vready' ? 'vready' : 'sleep' }); return; }
    if (a === 'ms-ff') { const st = v.strip; if (!st) return; const el = stripEl(v), nx = st.panels.find(q => q.at > el + 60); if (nx) { ms.ff = ms.ff || {}; ms.ff[stripKey(v)] = (ms.ff[stripKey(v)] || 0) + nx.at - el + 1; K().sfx('flick', 0.4); ctx.render(); } return; }
    if (a === 'ms-ffall') { if (!v.strip) return; K().sfx('flick', 0.4); ctx.send({ type: 'ff' }); return; }
    if (a === 'ms-pin') { // tap a card: one of your pins goes on it (out of pins: your oldest moves); tap it again to take it back
      if (Date.now() - (ms.noTap || 0) < 400) return;
      const mine = (v.pins || []).some(q => q.t === el.dataset.v && q.mine && !q.dead);
      K().sfx('knock', mine ? 0.25 : 0.45); ctx.send({ type: mine ? 'unpin' : 'pin', target: el.dataset.v }); return;
    }
    if (a === 'ms-next') { K().sfx('flick', 0.5); ctx.send({ type: 'next' }); return; }
    if (a === 'ms-undo') { ctx.send({ type: 'back' }); return; }
    if (a === 'ms-seat') { ctx.send({ type: 'reseat', name: el.dataset.n, d: +el.dataset.d }); return; }
    if (a === 'ms-set') { K().sfx('blip', 0.5); const sk = el.dataset.k, sv = el.dataset.v; ctx.send({ type: 'set', key: sk, val: sk === 'steal' ? (sv === '' ? null : +sv) : sv || null }); return; }
    if (a === 'ms-heal') { ctx.send({ type: 'set', key: 'heal', val: el.dataset.v === '1' }); return; }
    if (a === 'ms-talk') { ctx.send({ type: 'talk', sec: +el.dataset.v }); return; }
    if (a === 'ms-talkadd') { ctx.send({ type: 'talk', add: 60 }); return; }
  }
  // your vote lands: a scratch (a villager) or a claw (a wolf: heavier, it shakes); private, on your phone only
  function voteSel(v) { const k = v.day + v.stage; if (!ms.vsel || ms.vsel.day !== k) ms.vsel = { day: k, who: null }; return ms.vsel.who || v.myVote || null; }
  function voteJuice(v, ctx) {
    if (v.stage === 'elect') { K().sfx('gong', 0.5); if (ctx && ctx.buzz) ctx.buzz([35]); return; }
    const wolf = meWolf(v);
    K().sfx(wolf ? 'claw' : 'scratch', wolf ? 0.9 : 0.7); if (wolf) setTimeout(() => K().sfx('growl', 0.45), 90);
    setTimeout(() => shake(wolf ? 2 : 1, true), wolf ? 120 : 160);
    if (ctx && ctx.buzz) ctx.buzz(wolf ? [40, 30, 40, 30, 90] : [35]);
  }
  // the narrator's per-voter dropdown (votes for someone raising a hand)
  document.addEventListener('change', e => {
    const el = e.target; if (!el.matches || !el.matches('select[data-act="ms-vfor"]') || !ms.send) return;
    if (el.value) ms.send({ type: 'vote', voter: el.dataset.n, target: el.value });
  });

  /* ---------- lobby + rules ---------- */
  // the role list stays as the host left it (open or shut) across re-renders: adding a role must not fold it away
  if (typeof document !== 'undefined') document.addEventListener('click', e => { const sm = e.target.closest && e.target.closest('.ms-soon > summary'); if (sm) ms.soonOpen = !sm.parentNode.open; }, true);
  function lobbyOptsHTML(v, attr) {
    const o = v.msOpts || {}, CT = C(), names = v.claims || [], nar = o.auto ? null : names.indexOf(o.narrator) >= 0 ? o.narrator : v.host;
    const players = names.filter(n => n !== nar).length;
    const roles = players >= 4 && M() ? M().roleList({ msOpts: o }, players) : [];
    const cnt = roles.reduce((m, r) => (m[r] = (m[r] || 0) + 1, m), {});
    return '<div class="pk-opts ms-opts">' +
      '<div class="pk-opt"><span>' + L('Người dẫn truyện', 'Narrator') + '</span>' + names.map(n => '<button class="btn sm' + (n === nar && !o.auto ? '' : ' ghost') + '" ' + attr + '="gopts" data-arg="narrator|' + esc(n) + ';auto|0">📖 ' + esc(n) + '</button>').join('') +
        '<button class="btn sm' + (o.auto ? '' : ' ghost') + '" ' + attr + '="gopts" data-arg="auto|1">🤖 ' + L('Máy dẫn (chơi online)', 'The game (online)') + '</button></div>' +
      deckHTML(v, attr, o, players, cnt) +
      CT.optsRow(v, attr, 'talk', L('Ban ngày (thảo luận)', 'Daytime (talk)'), (o.auto ? [] : [[0, L('Tắt', 'Off')]]).concat([[60, '1′'], [120, '2′'], [180, '3′'], [300, '5′']]), o.auto && !o.talk ? Object.assign({}, o, { talk: 180 }) : o) +
      CT.optsRow(v, attr, 'vote', L('Bị loại khi', 'Voted out with'), [['half', L('Quá bán', 'More than half')], ['most', L('Nhiều phiếu nhất', 'Most votes')]], o) +
      CT.optsRow(v, attr, 'reveal', L('Lộ vai khi chết', 'Reveal roles on death'), [[1, L('Có', 'Yes')], [0, L('Không', 'No')]], o) +
      CT.optsRow(v, attr, 'witchSelf', L('Phù thủy tự cứu', 'Witch self-heal'), [[1, L('Được', 'Yes')], [0, L('Không', 'No')]], o) +
      CT.optsRow(v, attr, 'deadSee', L('Người chết xem vai', 'The dead see roles'), [[0, L('Không', 'No')], [1, L('Có', 'Yes')]], o) +
      '<p class="ms-setup">' + (roles.length ? players + L(' người chơi: ', ' players: ') + Object.keys(cnt).map(r => (cnt[r] > 1 ? cnt[r] + ' ' : '') + ROLE[r].icon + ' ' + rname(r)).join(' · ') : (o.auto ? L('Cần ít nhất 4 người chơi.', 'Needs at least 4 players.') : L('Cần người dẫn truyện + ít nhất 4 người chơi.', 'Needs a narrator + at least 4 players.'))) + '</p></div>';
  }
  /* The deck: every role as a card. Wolves have a counter (Auto scales with the table), specials switch in and out, villagers
     fill the rest. Roles still to come show greyed with their art, so the deck can grow without a new screen. */
  const SOON = [['cupid', 'Thần Tình Yêu', 'Cupid'], ['mayor', 'Trưởng Làng', 'Mayor'], ['elder', 'Già Làng', 'Elder'], ['cursed', 'Sói Nguyền', 'Cursed Wolf'], ['idiot', 'Thằng Ngốc', 'Village Idiot'], ['girl', 'Cô Bé', 'Little Girl'],
    ['cub', 'Sói Con', 'Wolf Cub'], ['wild', 'Đứa Trẻ Hoang', 'Wild Child'], ['white', 'Sói Trắng', 'White Wolf'], ['piper', 'Kẻ Thổi Sáo', 'Pied Piper'], ['fox', 'Con Cáo', 'Fox'], ['scapegoat', 'Kẻ Thế Mạng', 'Scapegoat'],
    ['thief', 'Ăn Trộm', 'Thief'], ['wseer', 'Sói Tiên Tri', 'Wolf Seer'], ['lycan', 'Bán Sói', 'Lycan'], ['knight', 'Hiệp Sĩ', 'Knight'], ['twins', 'Anh Em', 'Twins'], ['tanner', 'Chán Đời', 'Tanner']];
  function deckHTML(v, attr, o, players, cnt) {
    const auto = !o.wolves, w = cnt.wolf || (players >= 4 ? M().autoWolves(players) : 1), max = Math.max(1, Math.floor((Math.max(players, 4) - 1) / 2));
    const info = r => '<i class="ms-dc-i" data-ms-info="' + r + '" role="button" aria-label="' + rname(r) + ': info">i</i>';
    const card = (r, name, sub, body, cls) => '<div class="ms-dc ' + (cls || '') + '"><span class="ms-dc-art"><img src="' + ART + 'role-' + r + '.webp' + AV + '" alt=""></span><b>' + name + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + body + '</div>';
    const wrap = (r, h) => '<div class="ms-dcw">' + h + info(r) + '</div>';
    const wolves = wrap('wolf', card('wolf', rname('wolf'), auto ? L('tự động theo số người', 'auto by table size') : L('tự chọn', 'set by hand'),
      '<span class="ms-dc-n"><button class="mini-btn" ' + attr + '="gopts" data-arg="wolves|' + Math.max(1, w - 1) + '"' + (w > 1 ? '' : ' disabled') + ' aria-label="Fewer wolves">−</button><em>' + w + '</em>' +
      '<button class="mini-btn" ' + attr + '="gopts" data-arg="wolves|' + Math.min(6, max, w + 1) + '"' + (w < Math.min(6, max) ? '' : ' disabled') + ' aria-label="More wolves">+</button></span>' +
      (auto ? '' : '<button class="btn sm ghost" ' + attr + '="gopts" data-arg="wolves|0">' + L('Tự động', 'Auto') + '</button>'), 'on wolf'));
    const tog = r => { const inDeck = r === 'mayor' ? !!o.mayor : !!cnt[r]; return wrap(r, '<button class="ms-dc-b" ' + attr + '="gopts" data-arg="' + r + '|' + (o[r] ? 0 : 1) + '">' +
      card(r, rname(r), o[r] ? (inDeck ? (r === 'mayor' ? L('bầu sáng đầu tiên', 'elected on day 1') : L('trong bộ bài', 'in the deck')) : r === 'white' ? L('cần 2 Sói trở lên', 'needs 2+ wolves') : r === 'piper' && players < 8 ? L('cần 8+ người', 'needs 8+ players') : L('bàn nhỏ: bỏ ra', 'table too small: left out')) : L('chạm để thêm', 'tap to add'), '<i class="ms-dc-t">' + (o[r] && inDeck ? '✓' : o[r] ? '!' : '+') + '</i>', o[r] && inDeck ? 'on' : o[r] ? 'off left' : 'off') + '</button>'); };
    // round 12: two groups, each role toggles where it sits: the basics (Ma Sói and Dân Làng always in) and the expansions
    const villagers = wrap('villager', card('villager', rname('villager'), L('phần còn lại', 'the rest'), '<span class="ms-dc-n"><em>' + (cnt.villager || 0) + '</em></span>', 'on'));
    const on = SOON.filter(x => o[x[0]]).length, open = ms.soonOpen != null ? ms.soonOpen : on > 0;
    return '<div class="ms-deck"><h4>' + L('Vai cơ bản', 'Basic roles') + '</h4><div class="ms-dgrid">' + wolves + ['seer', 'guard', 'witch', 'hunter'].map(tog).join('') + villagers + '</div>' +
      '<details class="ms-soon"' + (open ? ' open' : '') + '><summary>' + L('Vai mở rộng', 'Expansion roles') + ' (' + (on ? on + '/' : '') + SOON.length + ')</summary><div class="ms-dgrid">' + SOON.map(x => tog(x[0])).join('') + '</div></details></div>';
  }
  /* the ⓘ popup: the role's card, what players think of it, when it is fun, and how hard it is */
  function infoHTML(r) {
    const R = ROLE[r] || {}, I = INFO[r] || [2, '', ''], i = lang() === 'en' ? 1 : 0, d = I[0];
    return '<div class="ms-info-bg" data-ms-info-x="1"><div class="ms-info t-' + (R.team || 'village') + '" role="dialog" aria-label="' + rname(r) + '">' + rart(r, 'big') +
      '<h3>' + rname(r) + '<small>' + (i ? R.vi : R.en) + '</small></h3>' +
      '<p class="ms-diff" aria-label="' + L('Độ khó ', 'Difficulty ') + d + '/5">' + L('Độ khó', 'Difficulty') + ' <span>' + [1, 2, 3, 4, 5].map(k => '<i class="' + (k <= d ? 'on' : '') + '"></i>').join('') + '</span><b>' + [L('Dễ', 'Easy'), L('Dễ', 'Easy'), L('Vừa', 'Medium'), L('Khó', 'Hard'), L('Rất khó', 'Expert')][d - 1] + '</b></p>' +
      '<p class="ms-verd">“' + I[1 + i] + '”</p>' +
      '<div class="ms-how"><h4>' + L('Ban đêm', 'At night') + '</h4><p>' + (R.do || ['', ''])[i] + '</p><h4>' + L('Ban ngày', 'By day') + '</h4><p>' + (R.day || ['', ''])[i] + '</p></div>' +
      '<button class="btn ghost" data-ms-info-x="1">' + L('Đóng', 'Close') + '</button></div></div>';
  }
  if (typeof document !== 'undefined') document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('[data-ms-info],[data-ms-info-x]'); if (!t) return;
    e.preventDefault(); e.stopPropagation();
    const old = document.querySelector('.ms-info-bg');
    if (t.dataset.msInfoX !== undefined) { if (e.target === t || t.tagName === 'BUTTON') old && old.remove(); return; }
    if (old) old.remove();
    const box = document.createElement('div'); box.innerHTML = infoHTML(t.dataset.msInfo); document.body.appendChild(box.firstChild);
    try { K().sfx('flip', 0.6); } catch (x) { /* no audio */ }
  }, true);
  function rules() {
    return '<div class="pk-rules ms-rules"><img class="rules-cover" src="' + ART + 'cover.webp' + AV + '" alt="" onerror="this.remove()">' +
      '<p>' + L('<b>Ma Sói.</b> Một người làm <b>người dẫn truyện</b> (điện thoại đọc kịch bản cho họ và ghi chép hộ), những người còn lại nhận vai bí mật. Sói giả làm dân, dân phải tìm ra Sói.', '<b>Ma Sói (Werewolf).</b> One person is the <b>narrator</b> (their phone reads them the script and keeps the books); everyone else gets a secret role. The wolves pose as villagers; the village must find them.') + '</p>' +
      '<p>' + L('<b>Ban đêm</b> cả làng nhắm mắt. Người dẫn truyện gọi từng vai: Bảo Vệ, Ma Sói, Phù Thủy, Tiên Tri. Ai được gọi thì mở mắt và chỉ tay.', '<b>At night</b> everyone closes their eyes. The narrator calls each role: Bodyguard, Werewolves, Witch, Seer. Whoever is called opens their eyes and points.') + '</p>' +
      '<p>' + L('<b>Ban ngày</b> cả làng biết ai chết đêm qua (truyện tranh trên màn hình lớn), thảo luận rồi bỏ phiếu trên điện thoại. Quá nửa số phiếu mới bị loại (chủ phòng có thể đổi thành nhiều phiếu nhất); hòa thì không ai.', '<b>By day</b> the village learns who died (a comic strip on the big screen), talks, then votes on their phones. More than half the votes puts someone out (the host can change it to most votes); a tie is nobody.') + '</p>' +
      '<p>' + Object.keys(ROLE).map(r => ROLE[r].icon + ' <b>' + rname(r) + '</b>').join(' · ') + '</p>' +
      '<p>' + L('<b>Dân làng thắng</b> khi hết Sói. <b>Sói thắng</b> khi số Sói bằng số người còn lại.', '<b>The village wins</b> when every wolf is dead. <b>The wolves win</b> when they are as many as everyone else.') + '</p></div>';
  }

  window.MaSoiUI = {
    phone: (v, ctx) => { ms.send = ctx.send; return phone(v, ctx); }, phoneModal, onAct, tvHTML: v => { ms.render = ms.render || null; return tvHTML(v); },
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first, rr) => { if (rr) ms.render = rr; const L0 = ms.tvSeen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); ms.tvSeen = evs.length ? evs[evs.length - 1].seq : L0; },
    lobbyOptsHTML, rulesHTML: rules, ROLE, INFO, _info: r => { const b = document.createElement('div'); b.innerHTML = infoHTML(r); document.body.appendChild(b.firstChild); },
    _sky: p => { SKY.fix = p; SKY.p = p; skyPaint(); }, // tests: pin the clock
    _tplList: () => { const c = ms.lastComic; if (!c) return []; return window.MsComic.candidates(c.panels, c.w, c.h, c.o).all.filter(x => x.worst >= .98).map(x => x.id); },
    _fx: (k, n) => nightFx(k, n), // tests: play a night burst
    _tpl: id => { ms.forceTpl = id; if (ms.render) ms.render(); } // tests: force a comic layout (a comic.js tree id)
  };
})();
