/* Ván nháp: Tiến Lên Miền Nam. One full legal 13-card hand: 3♠ straight lead, beating a straight, passing, chopping 2♥ with Tứ quý 7 (+2), shedding 2♦ before going out (không về bằng heo), and winning on a pair of Qs while the rival is stuck with 2♠ (thối heo). */
(function () {
  const ME = ['3s', '4c', '5d', '7s', '7c', '7d', '7h', '9s', 'Tc', 'Jd', 'Qs', 'Qd', '2d'];
  const BOT = ['3c', '4s', '5h', '6s', '8s', '9c', 'Th', 'Qc', 'Kc', 'As', 'Ah', '2s', '2h'];

  window.Trials.tienlen = {
    bots: 1,
    opts: { hands: 4, turnSec: 45 },
    pace: 1000,
    setup: (S, me, bots) => {
      const t = S.tn, TL = window.TienLen;
      S.phase = 'play'; S.winner = null; S.events = [];
      S.tnOpts = Object.assign({}, S.tnOpts || {}, { hands: 1 });
      S.players.forEach(p => { p.chips = 0; p.played = 0; p.out = 0; p.net = 0; p.parts = {}; p.heoOut = false; p.cong = false; p.place = null; });
      S.players[0].hand = TL.sortHand(ME);
      S.players[1].hand = TL.sortHand(BOT);
      t.handNo = 1; t.lead = 0; t.turn = 0; t.first3 = true; t.mustCard = '3s';
      t.trick = null; t.passed = []; t.pile = []; t.lastTrick = null;
      t.result = null; t.nextAt = null; t.ready = []; t.finished = []; t.chop = null; t.heoOut = [];
      t.history = [{ hand: 0, chips: { [me]: 0, [bots[0]]: 0 } }];
      t.settle = null; t.deadline = Date.now() + 45000;
    },
    bot: (S, name) => {
      const t = S.tn, p = S.players.find(x => x.name === name);
      if (!t || !p || t.nextAt) return null;
      const has = cs => cs.every(c => p.hand.indexOf(c) >= 0);
      if (t.trick) {
        if (t.trick.cards[0] === '3s' && has(['8s', '9c', 'Th'])) return { type: 'play', cards: ['8s', '9c', 'Th'] };
        if (t.trick.cards[0] === '9s' && has(['Qc', 'Kc', 'As'])) return { type: 'play', cards: ['Qc', 'Kc', 'As'] };
        return { type: 'pass' };
      }
      if (has(['Ah'])) return { type: 'play', cards: ['Ah'] };
      if (has(['2h'])) return { type: 'play', cards: ['2h'] };
      return null;
    },
    tips: [
      { vi: 'Đánh hết 13 lá trước để <b>về nhất</b>. Bài từ nhỏ tới lớn là 3, 4, …, K, A, <b>2 (heo)</b>. Cùng số thì so chất ♠ &lt; ♣ &lt; ♦ &lt; ♥.',
        en: 'Be first to play all 13 cards. Ranks go from 3 up to K, A, then <b>2 (pig)</b>. Suits break ties, from low to high ♠ &lt; ♣ &lt; ♦ &lt; ♥.' },
      { at: '.ct-hand',
        vi: 'Đây là bài của bạn. Ván đầu, ai có lá nhỏ nhất trong số bài đã chia thì đi trước. Bạn có <b>3♠</b> nên phải đánh lá này ngay lượt đầu.',
        en: 'These are your cards. In the first hand, whoever has the lowest card dealt leads. That’s you. Your first play must include <b>3♠</b>.' },
      { at: '.hc[data-c="3s"], .hc[data-c="4c"], .hc[data-c="5d"]',
        vi: '<b>3♠ 4♣ 5♦</b> là một <b>Sảnh</b>. Sảnh gồm ít nhất 3 lá liên tiếp, không cần cùng chất và không được có heo.',
        en: '<b>3♠ 4♣ 5♦</b> make a <b>Straight</b>. You need at least 3 cards in a row. Suits can differ, and you can’t use a 2.' },
      { do: '[data-act="tn-hint"]',
        vi: 'Bấm <b>Gợi ý</b> để chọn Sảnh vừa rồi.',
        en: 'Tap <b>Hint</b> to select that straight.' },
      { do: '[data-act="tn-play"]',
        vi: 'Ba lá nhô lên là bài bạn đã chọn. Bấm <b>Đánh</b> để ra Sảnh 3♠ 4♣ 5♦.',
        en: 'The three raised cards are selected. Tap <b>Play</b> to lead with 3♠ 4♣ 5♦.' },
      { at: '.sm-play.top', when: v => !!(v.trick && v.trick.by !== v.me && v.options),
        vi: 'Mít chặn Sảnh của bạn bằng <b>8♠ 9♣ 10♥</b>. Thường thì muốn chặn, bạn phải đánh <b>cùng loại, cùng số lá</b> và có lá cao nhất lớn hơn.',
        en: 'Mít beat your straight with <b>8♠ 9♣ 10♥</b>. Normally, you must match the <b>kind and number of cards</b> and beat the highest card.' },
      { do: '[data-act="tn-hint"]',
        vi: 'Tới lượt bạn. Bấm <b>Gợi ý</b> để chọn Sảnh lớn hơn.',
        en: 'Your turn. Tap <b>Hint</b> to select a higher straight.' },
      { do: '[data-act="tn-play"]',
        vi: 'Bạn đã chọn <b>9♠ 10♣ J♦</b>. J lớn hơn 10 nên chặn được. Bấm <b>Đánh</b>.',
        en: 'You’ve selected <b>9♠ 10♣ J♦</b>. The J beats the 10. Tap <b>Play</b>.' },
      { at: '.sm-play.top', when: v => !!(v.trick && v.trick.cards[0] === 'Ah' && v.options),
        vi: 'Mít vừa chặn lại bằng Sảnh lớn hơn. Bạn không chặn được nên máy tự bỏ lượt. Mít thắng vòng đó, giờ đi trước bằng <b>A♥</b>.',
        en: 'Mít played a higher straight. You couldn’t beat it, so you passed automatically. Mít won that round and now leads with <b>A♥</b>.' },
      { do: '[data-act="tn-pass"]',
        vi: 'Bạn có thể đánh heo để chặn A♥. Lần này bấm <b>Bỏ lượt</b> để giữ heo. Bỏ rồi thì phải chờ vòng sau mới được đánh lại.',
        en: 'You could beat A♥ with a 2. Tap <b>Pass</b> to save it. Once you pass, you sit out the rest of the round.' },
      { at: '.sm-play.top', when: v => !!(v.trick && v.trick.cards[0] === '2h' && v.options),
        vi: 'Bạn bỏ lượt nên Mít đi tiếp bằng <b>heo đỏ 2♥</b>. Đây là lá lẻ lớn nhất. Dùng bộ đặc biệt để chặn heo gọi là <b>chặt</b>.',
        en: 'You passed, so Mít leads again with the <b>red pig 2♥</b>, the highest single. Beating a pig with a special combination is called a <b>chop</b>.' },
      { at: '.hc[data-c="7s"], .hc[data-c="7c"], .hc[data-c="7d"], .hc[data-c="7h"]',
        vi: 'Bốn lá 7 là <b>Tứ quý</b>, chặt được một heo. Bạn cũng có thể chặt một heo bằng <b>3 đôi thông</b>, tức 3 đôi liên tiếp không có heo.',
        en: 'Your four 7s make <b>Four of a kind</b>. They can chop a single pig. So can a <b>Pair run</b> of 3 consecutive pairs without any 2s.' },
      { do: '[data-act="tn-hint"]',
        vi: 'Bấm <b>Gợi ý</b> để chọn Tứ quý 7.',
        en: 'Tap <b>Hint</b> to select all four 7s.' },
      { do: '[data-act="tn-play"]', then: 650,
        vi: 'Cả 4 lá 7 đã được chọn. Bấm <b>Đánh</b> để chặt heo đỏ. Mít phải trả bạn ngay <b>2 điểm</b>.',
        en: 'All four 7s are selected. Tap <b>Play</b> to chop the red pig. Mít pays you <b>2 points</b> immediately.' },
      { do: '.hc[data-c="2d"]', when: v => !v.trick && !!v.options && v.hand.length === 3,
        after: 1500,
        vi: 'Bạn vừa ăn <b>2 điểm</b> và được đi trước. Nhớ nha, <b>về bằng heo</b> là bị xử bét, nên đánh heo trước. Chạm <b>2♦</b>.',
        en: 'You gained <b>2 points</b> and now lead. Going out with a 2 puts you <b>last</b>, so play it first. Tap <b>2♦</b>.' },
      { do: '[data-act="tn-play"]',
        vi: 'Bạn đã chọn 2♦. Bấm <b>Đánh</b>. Nếu Mít bỏ lượt, bạn được đi trước vòng sau.',
        en: 'You’ve selected 2♦. Tap <b>Play</b>. If Mít passes, you lead the next round.' },
      { do: '[data-act="tn-hint"]', when: v => !v.trick && !!v.options && v.hand.length === 2,
        vi: 'Mít không chặn được nên bạn đi trước. Hai lá cùng số gọi là <b>Đôi</b>. Bấm <b>Gợi ý</b> để chọn đôi cuối cùng.',
        en: 'Mít couldn’t beat your 2, so you lead again. Two cards of the same rank make a <b>Pair</b>. Tap <b>Hint</b> to select your last two cards.' },
      { do: '[data-act="tn-play"]',
        vi: 'Bạn đã chọn <b>Q♠ Q♦</b>. Bấm <b>Đánh</b> để về nhất. Ai về bét mà còn heo thì bị <b>thối heo</b>, phải trả thêm điểm cho người về nhất.',
        en: 'You’ve selected <b>Q♠ Q♦</b>. Tap <b>Play</b> to go out first. Whoever finishes last pays the winner extra for each pig left in their hand.' }
    ],
    win: {
      vi: 'Bạn được 5 điểm nhờ về nhất (+2), chặt heo đỏ (+2) và Mít thối heo đen (+1). Chưa đánh lá nào mà người khác về nhất thì bị <b>cóng</b>, trả 4 điểm.',
      en: 'You earned 5 points for going out first (+2), chopping a red pig (+2) and Mít’s stuck black pig (+1). Play no cards before someone wins and you pay 4.'
    },
    lose: {
      vi: 'Ai nhiều điểm nhất khi kết thúc thì thắng. Về bét thường phải trả 2 điểm cho người về nhất, còn heo trên tay thì trả thêm.',
      en: 'The highest total score wins. Finishing last usually costs you 2 points, plus extra for any pigs left in your hand.'
    }
  };
})();
