/* Ván nháp: Nhà Ma. Staged 3-player game: explore Kitchen (Charm), safe Altar omen, Bedroom haunt, Altar offering, ghost pounce, finish to win. */
(function () {
  window.Trials.nhama = {
    bots: 2, opts: { turnSec: 0 }, pace: 900,
    setup(S, me, bots) {
      const g = S.nh;
      g.heroes[me] = { id: 'monk', pos: 7, str: 3, tam: 6, maxStr: 3, items: [], used: [] };
      g.heroes[bots[0]] = { id: 'doctor', pos: 7, str: 4, tam: 4, maxStr: 4, items: [], used: [] };
      g.heroes[bots[1]] = { id: 'student', pos: 7, str: 4, tam: 4, maxStr: 4, items: [], used: [] };
      g.deck = ['kitchen', 'altar', 'bedroom', 'garden', 'library', 'attic', 'bathroom', 'well', 'stairs'];
      g.items = ['talisman', 'flashlight', 'key'];
      g.omenDeck = ['bell', 'mirror', 'doll'];
      g.events = ['candle', 'che', 'steps', 'door', 'hand', 'floor', 'cry', 'wind'];
      g.turn = 0; g.stage = 'turn'; g.mo = null; g.queue = []; g.after = null; g.deadline = null;
    },
    bot(S, name) {
      const g = S.nh;
      if (!g.haunt) {
        if (name === g.order[1] && !g.tiles[6]) return { type: 'go', to: 6 };
        if (name === g.order[2] && !g.tiles[8]) return { type: 'go', to: 8 };
        return null;
      }
      if (name === g.traitor) {
        if (g.hauntRound === 0 && g.ghost.pos === 8) return { type: 'go', to: 6 };
        if (g.hauntRound >= 1 && g.ghost.pos === 6) return { type: 'go', to: 8 };
        return { type: 'stay' };
      }
      if (name === g.order[1]) {
        if (g.hauntRound === 0) return { type: 'stay' };
        if (window.NhaMa.can(S, name).pray) return { type: 'pray' };
      }
      return null;
    },
    tips: [
      { vi: 'Cả nhóm đi khám phá biệt thự hoang. Một người sẽ bị <b>ma nhập</b>. Những người còn lại phải thắp đủ nhang trước khi ma bắt đủ hồn.',
        en: 'Explore the villa together. One player will be <b>possessed</b>. The others must light enough incense before the ghost catches enough souls.' },
      { at: '.nh-me',
        vi: 'Bạn là <b>Sư thầy</b>, có 3 💪 Sức để chịu đòn và 6 🙏 Tâm để cúng. Người khác dùng Sức đấu ma, riêng bạn dùng <b>Tâm</b>.',
        en: 'You’re the <b>Monk</b>. You have 3 💪 Might for health and 6 🙏 Will for offerings. Others fight with Might. You fight with <b>Will</b>.' },
      { at: '.nh-top',
        vi: 'Còn 9 phòng tối. Ba ô trống ghi lại các thẻ <b>điềm gở</b>. Dấu ≤4 nghĩa là gặp điềm đầu, gieo tổng từ 4 trở xuống thì bị ma nhập.',
        en: 'There are 9 dark rooms left. The three slots track <b>Bad Signs</b>. The ≤4 means a roll of 4 or less on the first sign causes possession.' },
      { do: '.nh-cell.tgt[data-c="3"]', until: v => v.stage === 'beat' && v.mo && v.mo.type === 'room',
        vi: 'Tới lượt bạn! Cả nhóm bắt đầu ở <b>Sảnh</b>. Bạn đi được tối đa 2 phòng. Chạm ô <b>?</b> có viền sáng để mở phòng.',
        en: 'Your turn! Everyone starts in the <b>Hall</b>. You can move up to 2 rooms. Tap the highlighted <b>?</b> to open a room.' },
      { when: v => v.stage === 'beat' && v.mo && v.mo.type === 'room' && v.mo.who === v.me, during: true, after: 1100, at: '.nh-mo',
        vi: 'Bạn mở <b>Bếp</b> và nhặt <b>Lá bùa</b> (+1 xúc xắc khi cúng)! Bước vào ô tối là rút thẻ phòng đó rồi hết lượt.',
        en: 'You opened the <b>Kitchen</b> and drew a <b>Charm</b> (+1 die when offering)! Opening a dark room ends your turn.' },
      { when: v => v.stage === 'beat' && v.mo && v.mo.type === 'room' && v.mo.room === 'altar', during: true, after: 1100, at: '.nh-mo',
        vi: 'Đồng đội mở <b>Bàn thờ</b>, rút <b>Chuông đồng</b>, điềm gở đầu tiên. Gieo 6 xúc xắc, mỗi viên được 0, 1 hoặc 2. Tổng từ 4 trở xuống là bị nhập.',
        en: 'A teammate opened the <b>Altar</b> and drew the <b>Bronze Bell</b>, the first Bad Sign. Roll 6 dice worth 0, 1 or 2 each. A total of 4 or less means possession.',
        go(S) {
          const g = S.nh, r = g.queue && g.queue[0];
          if (r && r.type === 'roll') { r.dice = [2, 1, 2, 1, 1, 1]; r.hit = false; g.queue = [r]; }
        } },
      { when: v => v.stage === 'beat' && v.mo && v.mo.type === 'room' && v.mo.room === 'bedroom', during: true, after: 1100, at: '.nh-top',
        vi: 'Lần đầu gieo được 8 nên thoát. Giờ có người rút <b>Gương vỡ</b>, điềm thứ hai: <b>6 trở xuống</b> là bị nhập. Thoát nữa thì điềm thứ ba chắc chắn bị.',
        en: 'First roll was 8: safe. Now someone draws the <b>Cracked Mirror</b>, sign two: <b>6 or less</b> means possession. If safe again, the third sign is certain.',
        go(S) {
          const g = S.nh, r = g.queue && g.queue[0];
          if (r && r.type === 'roll') {
            r.dice = [1, 0, 1, 0, 1, 1]; r.hit = true;
            if (!g.queue.some(x => x.type === 'haunt')) g.queue.push({ type: 'haunt', ms: window.NhaMa.HAUNT_MS, who: r.who });
          }
        } },
      { when: v => v.stage === 'beat' && v.mo && v.mo.type === 'haunt', during: true, after: 2500, at: '.nh-mo',
        vi: 'Gieo được 4 nên người rút <b>Gương vỡ</b> bị nhập. Người đó mất hết đồ, giờ làm <b>ma</b> đấu một mình với cả nhóm.',
        en: 'The roll was 4. The player who drew the <b>Cracked Mirror</b> is possessed, loses all their items and now plays the <b>ghost</b> against everyone else.' },
      { when: v => v.haunt && v.stage === 'turn' && v.turn === v.me, at: '.nh-top',
        vi: 'Nhóm mình thắng nếu thắp đủ <b>5 nén nhang</b> hoặc trụ tới 🐓 gà gáy. Ma thắng nếu bắt đủ <b>4 hồn</b> trước. Còn 10 vòng.',
        en: 'Your group wins by lighting <b>5 incense sticks</b> or lasting until 🐓 dawn. The ghost wins by catching <b>4 souls</b> first. There are 10 rounds left.' },
      { do: '.nh-cell.tgt[data-c="6"]', until: v => v.stage === 'act' && v.turn === v.me,
        vi: 'Tới lượt bạn! Chạm <b>Bàn thờ</b> để đi tới đó. Phòng này mở rồi nên tới nơi bạn còn được cúng.',
        en: 'Your turn! Tap the <b>Altar</b> to move there. It’s already open, so you can make an offering when you arrive.' },
      { when: v => v.haunt && v.stage === 'act' && v.turn === v.me && v.can && v.can.pray, do: '.nh-pray', until: v => v.stage === 'beat' && v.mo && v.mo.type === 'pray',
        vi: 'Tới Bàn thờ rồi. Bấm <b>Cúng</b> để gieo 7 xúc xắc, 6 từ Tâm và 1 từ Lá bùa. Tổng từ 4 được 1 nén, từ 8 được 2 nén.',
        en: 'You’re at the Altar. Tap <b>Offer</b> to roll 7 dice, 6 from Will and 1 from your Charm. A total of 4–7 lights 1 stick. An 8 or more lights 2.' },
      { when: v => v.stage === 'beat' && v.mo && v.mo.type === 'pray', during: true, after: 2200, at: '.nh-mo',
        vi: 'Số lớn là tổng điểm bạn gieo. Dưới 4 thì chưa thắp được nén nào. Giờ tới lượt ma. Cứ xong lượt một người là tới ma.',
        en: 'The big number is your total. Below 4, no incense lights. Now it’s the ghost’s turn. The ghost gets a turn after each hero.' },
      { when: v => v.stage === 'beat' && v.mo && v.mo.type === 'attack', during: true, after: 4000, at: '.nh-mo',
        vi: '<b>Ma vồ!</b> Ma bay tối đa 2 phòng đã mở, hoặc đứng yên mà <b>Vồ</b>. Ma gieo 4 xúc xắc đấu riêng với từng người trong phòng. Ai cao điểm hơn thì thắng.',
        en: 'The ghost can fly up to 2 open rooms, or stay and <b>Pounce</b>. It rolls 4 dice against each hero in the room. The higher total wins.' },
      { when: v => v.stage === 'beat' && v.mo && v.mo.type === 'attack', during: true, at: '.nh-me',
        vi: 'Thua thì mất 💪 Sức bằng số điểm thua, tối đa 2. Hết Sức, ma được 1 hồn. Bạn tỉnh ở Sảnh với 2 Sức, bằng nửa Sức ban đầu làm tròn lên.',
        en: 'If the ghost beats you, you lose Might equal to the difference, up to 2. At zero, the ghost gets 1 soul. You wake in the Hall with 2 Might, half your starting Might rounded up.' },
      { when: v => v.haunt && v.stage === 'turn' && v.turn === v.me && v.hauntRound >= 1 && v.can && v.can.fight, do: '.nh-fight', until: v => v.stage === 'beat' && v.mo && v.mo.type === 'duel',
        also: '[data-key^="cell6-"]', vi: 'Ma còn canh Bàn thờ nên bạn chưa cúng được. Ở chung phòng với ma, bấm <b>Đánh</b> để đấu với nó. Thắng thì ma choáng, mất lượt kế.',
        en: 'The ghost is guarding the Altar, blocking offerings. You’re in the same room, so tap <b>Fight</b>. If you win, the ghost is stunned and skips its next turn.' },
      { when: v => v.stage === 'beat' && v.mo && v.mo.type === 'duel', during: true, after: 1900, at: '.nh-mo',
        vi: 'Bạn vừa đấu ma bằng Tâm. Hòa thì không ai mất gì. Nếu ma choáng, người ở Bàn thờ cúng được ngay cả khi ma còn đứng đó.',
        en: 'You fought using Will. A tie hurts neither side. While the ghost is stunned, heroes at the Altar can make offerings even with the ghost there.' },
      { any: true, when: v => v.haunt && v.hauntRound >= 2 && v.stage === 'turn' && v.turn === v.me && v.players.some(p => p.name === v.me && p.pos === v.hall), do: '.nh-cell.tgt[data-c="6"]', until: v => v.stage === 'act' && v.turn === v.me,
        vi: 'Bạn bị bắt nên tỉnh lại ở <b>Sảnh</b>. Ma được 1 hồn. Chạm <b>Bàn thờ</b> để quay lại phụ đồng đội thắp nhang.',
        en: 'You were caught and woke up in the <b>Hall</b>. The ghost gained 1 soul. Tap the <b>Altar</b> to go back and help light incense.' },
      { when: v => v.haunt && v.hauntRound >= 2 && v.turn === v.me && v.can && v.can.pray, do: '.nh-pray',
        vi: 'Ma đi rồi. Bấm <b>Cúng</b> để thắp thêm nhang. Nếu chưa đủ 5 nén, cứ tới lượt bạn thì bấm <b>Cúng</b> tiếp. Đồng đội cũng sẽ phụ bạn.',
        en: 'The ghost has left. Tap <b>Offer</b> to light more incense. If you’re short of 5 sticks, keep tapping <b>Offer</b> on your turns. Your teammate will help.' }
    ],
    win: {
      vi: 'Nhóm mình thắng khi thắp đủ 5 nén nhang hoặc trụ tới gà gáy. Nếu ma bắt đủ 4 hồn trước thì ma thắng.',
      en: 'Your group wins by lighting 5 incense sticks or lasting until dawn. The ghost wins if it catches 4 souls first.'
    },
    lose: {
      vi: 'Con ma bắt đủ hồn trước khi cả nhóm thắp xong nhang. Nhớ đánh làm ma choáng khi nó canh Bàn thờ nhé!',
      en: 'The ghost caught enough souls before the incense was lit. Fight to stun it whenever it guards the Altar!'
    }
  };
})();
