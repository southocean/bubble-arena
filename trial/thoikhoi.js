/* Ván nháp: Thôi Khỏi (No Thanks!). Three staged moments: dodging a heavy card, bridging a run on a repeat turn, and pushing a card onto a broke rival to finish. */
(function () {
  const OUT = [3, 7, 11, 15, 23, 27, 31, 34, 35];
  function board(S, card, pot, hands, chips, deckTop) {
    const g = S.tx, used = new Set(OUT.concat([card], deckTop, ...hands));
    const rest = [];
    for (let c = 3; c <= 35; c++) if (!used.has(c)) rest.push(c);
    S.players.forEach((p, i) => { p.cards = hands[i].slice().sort((a, b) => a - b); p.chips = chips[i]; });
    g.out = OUT.slice(); g.card = card; g.pot = pot; g.deck = deckTop.concat(rest);
    g.turn = 0; g.stage = 'turn'; g.passRun = 0; g.last = null;
    g.stageAt = Date.now(); g.deadline = Date.now() + 20000;
  }
  window.Trials.thoikhoi = {
    bots: 2, opts: { turnSec: 20 }, pace: 1000,
    setup: S => board(S, 29, 0, [[], [], []], [11, 11, 11], []),
    bot: (S, name) => {
      const g = S.tx; if (!g || g.stage !== 'turn') return null;
      if (g.card === 29 || g.card === 17) return { type: 'pass' };
      if (g.card === 33) return { type: 'take' };
      return null;
    },
    tips: [
      { vi: 'Hết ván, ai <b>ít điểm nhất</b> thì thắng. Mỗi lá lẻ cộng đúng số trên lá. Mỗi <b>xu</b> còn lại trừ 1 điểm.',
        en: 'The <b>lowest score</b> wins. Each card on its own adds its number. Each <b>coin</b> you have left takes off 1 point.' },
      { at: '.tx-me', vi: 'Đây là <b>Bài của bạn</b>. Bạn chưa lấy lá nào, có <b>11 xu</b> nên đang được −11 điểm.',
        en: 'This is <b>Your cards</b>. You start with <b>11 coins</b> and no cards, so your score is −11.' },
      { at: '.tx-slot', vi: 'Tới lượt bạn chọn cho lá <b>29</b>. <b>Thôi khỏi</b> thì bỏ 1 xu lên lá. <b>Lấy</b> thì nhận lá bài với hết xu trên đó.',
        en: 'It’s your turn. <b>Pass</b> to put 1 coin on the <b>29</b>, or <b>Take</b> to get the card and all the coins on it.' },
      { do: '[data-act="tx-pass"]', vi: 'Bấm <b>Thôi khỏi</b> để bỏ 1 xu lên lá 29. Tới lượt người kế bên chọn.',
        en: 'Tap <b>Pass</b> to put 1 coin on the 29. The next player gets to choose.' },
      { at: '.tx-seats', when: v => v.myTurn && v.card === 29 && v.pot >= 3,
        vi: 'Hai người kia cũng bỏ mỗi người 1 xu. Lá 29 có <b>3 xu</b> rồi, tới lượt bạn lại. Ai cũng thấy bài và số xu của nhau.',
        en: 'Both players passed too. The 29 now has <b>3 coins</b> and it’s your turn again. Everyone can see each other’s cards and coins.' },
      { at: '.tx-peek', vi: 'Ô <b>Lấy thì</b> cho biết điểm sẽ đổi bao nhiêu. Lấy 29 với 3 xu thì tăng <b>26 điểm</b>. Giờ mình tua tới lá khác, bài và xu ai cũng đổi.',
        en: '<b>Taking it:</b> shows how your score would change. Taking 29 with 3 coins adds <b>26 points</b>. Let’s skip ahead; everyone’s cards and coins change.',
        go: S => board(S, 5, 6, [[18, 20], [29], [12, 24]], [9, 9, 9], [19, 33]) },
      { do: '[data-act="tx-take"]', when: v => v.myTurn && v.card === 5,
        vi: 'Lá <b>5</b> có <b>6 xu</b>. Cộng 5 rồi trừ 6, bạn giảm được 1 điểm. Bấm <b>Lấy</b> để nhận cả bài lẫn xu.',
        en: 'The <b>5</b> comes with <b>6 coins</b>. Add 5 and subtract 6, and your score drops by 1. Tap <b>Take</b> to get both.' },
      { at: '.tx-me', when: v => v.myTurn && v.card === 19, after: 1500,
        vi: 'Bạn vừa lấy lá 5 với 6 xu, giờ có <b>15 xu</b> và <b>28 điểm</b>. Ai lấy bài thì được chọn tiếp khi lật lá mới.',
        en: 'You took the 5 and 6 coins. You now have <b>15 coins</b> and <b>28 points</b>. Whoever takes a card gets to choose again on the next card.' },
      { at: '.tx-me .tx-run.nb',
        vi: 'Bạn có <b>18 và 20</b>. Thêm 19 là thành một <b>dây</b> gồm các số liền nhau. Mỗi dây chỉ tính lá nhỏ nhất.',
        en: 'You have <b>18 and 20</b>. Add 19 and they form a <b>run</b> of consecutive numbers. Only the lowest card in each run counts.' },
      { do: '[data-act="tx-take"]', vi: 'Bấm <b>Lấy</b> lá <b>19</b> để nối 18 với 20. Lá 20 không còn tính điểm, bạn giảm được <b>20 điểm</b>.',
        en: 'Tap <b>Take</b> to link 18 and 20 with the <b>19</b>. The 20 stops counting, so your score drops by <b>20 points</b>.' },
      { at: '.tx-me', when: v => v.myTurn && v.card === 33, after: 1500,
        vi: 'Dây <b>18–19–20</b> chỉ tính 18. Cộng lá 5 rồi trừ 15 xu, bạn còn <b>8 điểm</b>. Giờ mình tua tới cuối ván.',
        en: 'Only 18 counts in <b>18–19–20</b>. Add the 5 and subtract 15 coins for a score of <b>8</b>. Let’s skip ahead to the end of the game.',
        go: S => board(S, 33, 0, [[5, 6, 18, 19, 20, 21], [8, 10, 16, 25, 29, 30], [4, 9, 12, 13, 14, 22, 24, 26, 28, 32]], [16, 0, 17], [17]) },
      { at: '.tx-seat.broke', when: v => v.myTurn && v.deckLeft === 1,
        vi: 'Người kế tiếp đã <b>hết xu</b>. Ai hết xu thì tới lượt <b>phải lấy</b> bài, không bấm Thôi khỏi được.',
        en: 'The next player is <b>out of coins</b>. If you have no coins on your turn, you can’t Pass. You <b>must take</b> the card.' },
      { do: '[data-act="tx-pass"]', vi: 'Bấm <b>Thôi khỏi</b> để chuyển lá 33 cho người kế tiếp. Hết giờ, máy tự chọn <b>Thôi khỏi</b> nếu còn xu, <b>Lấy</b> nếu hết xu.',
        en: 'Tap <b>Pass</b> to send the 33 to the next player. If time runs out, the game picks <b>Pass</b> if you have coins or <b>Take</b> if you don’t.' },
      { at: '.tx-seats', when: v => v.myTurn && v.card === 17 && v.pot === 2, after: 1500,
        vi: 'Người bên trái phải lấy 33 với 1 xu của bạn, rồi dùng ngay xu đó để né 17. Người bên phải cũng né. Tới lượt bạn.',
        en: 'The player on the left had to take 33 and your coin, then spent it to pass on 17. The player on the right passed too. It’s your turn.' },
      { at: '.tx-deck',
        vi: 'Bài đánh số từ 3 tới 35, bỏ riêng 9 lá úp từ đầu. <b>Còn 0</b> là hết bài để lật. Có người lấy lá 17 thì mới hết ván.',
        en: 'Cards run from 3 to 35, with 9 set aside face down. <b>0 left</b> means there’s nothing more to flip. The game ends when someone takes the 17.' },
      { at: '.tx-me .tx-run.nb',
        vi: 'Dây <b>18–21</b> đang tính 18. Thêm 17 vào đầu dây thì chỉ tính 17, giảm được 1 điểm.',
        en: 'Your <b>18–21</b> run counts as 18. Adding 17 at the start makes it count as 17 instead, saving you 1 point.' },
      { do: '[data-act="tx-take"]', vi: 'Lá <b>17</b> còn có <b>2 xu</b>. Tính luôn 1 điểm giảm nhờ nối dây là giảm 3 điểm. Bấm <b>Lấy</b> để kết thúc ván.',
        en: 'The <b>17</b> also comes with <b>2 coins</b>. Together with the 1 point you save on the run, that cuts your score by 3. Tap <b>Take</b> to end the game.' }
    ],
    win: { vi: 'Bạn thắng với 5 + 17 − 17 xu = 5 điểm, ít nhất bàn. Bằng điểm thì ai còn nhiều xu hơn thắng, bằng cả xu thì đồng hạng.',
      en: 'You won with the lowest score, 5 + 17 − 17 coins = 5 points. Ties go to whoever has more coins. If coins are tied too, you share the place.' },
    lose: { vi: 'Bạn thua nếu có người ít điểm hơn, hoặc bằng điểm mà còn nhiều xu hơn bạn. Bằng cả điểm lẫn xu thì đồng hạng.',
      en: 'You lose if someone scores less than you or ties your score with more coins. If both scores and coins match, you share the place.' }
  };
})();
