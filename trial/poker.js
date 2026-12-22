/* Ván nháp: Poker (No-Limit Texas Hold'em). Two hands: Hand 1 teaches blinds, Call, Flop, Check, Turn bet, fold & Showdown (Two Pair beats Pair); Hand 2 deals Pocket Aces for an All-in run-out that busts both rivals. */
(function () {
  const RANKS = '23456789TJQKA', SUITS = 'shdc';
  function makeDeck(used, board5) {
    const out = new Set(used.concat(board5)), deck = [];
    for (const su of SUITS) for (const r of RANKS) { const c = r + su; if (!out.has(c)) deck.push(c); }
    return deck.concat(board5.slice().reverse());
  }

  function stackHand1(S) {
    const pk = S.pk, now = Date.now();
    S.players.forEach(p => {
      p.chips = 500; p.startChips = 500; p.alive = true; p.place = null; p.bet = 0; p.total = 0;
      p.folded = false; p.allin = false; p.acted = false; p.raiseOk = true; p.lastRaiseSeen = false; p.last = null; p.shown = null;
    });
    pk.handNo = 1; pk.dealer = 0; pk.sbI = 1; pk.bbI = 2; pk.sb = 10; pk.bb = 20; pk.level = 1;
    pk.street = 'pre'; pk.board = []; pk.result = null; pk.reveal = false; pk.revealed = false;
    pk.runAt = null; pk.nextAt = null; pk.ready = {}; pk.final = false;
    S.players[1].chips -= 10; S.players[1].bet = 10; S.players[1].total = 10; S.players[1].last = { k: 'sb', a: 10 };
    S.players[2].chips -= 20; S.players[2].bet = 20; S.players[2].total = 20; S.players[2].last = { k: 'bb', a: 20 };
    S.players[0].hole = ['Ah', 'Kh'];
    S.players[1].hole = ['Qd', '7c'];
    S.players[2].hole = ['Kd', '8c'];
    pk.deck = makeDeck(['Ah', 'Kh', 'Qd', '7c', 'Kd', '8c'], ['Ks', '6h', '2c', 'As', '4d']);
    pk.curBet = 20; pk.minRaise = 20; pk.toAct = 0; pk.deadline = now + 60000;
  }

  function stackHand2(S) {
    if (S.pk.handNo < 2) window.Poker.deal(S, Date.now());
    S.pk.revealed = false;
    S.players[0].hole = ['As', 'Ad'];
    S.players[1].hole = ['Ks', 'Kd'];
    S.players[2].hole = ['Qh', 'Qd'];
    S.pk.deck = makeDeck(['As', 'Ad', 'Ks', 'Kd', 'Qh', 'Qd'], ['Ah', '7s', '4c', '9d', '2h']);
  }

  window.Trials.poker = {
    bots: 2,
    opts: { stack: 500, speed: 'turbo', turnSec: 60 },
    pace: 1000,
    setup: S => stackHand1(S),
    bot: (S, name) => {
      const pk = S.pk, p = S.players.find(x => x.name === name);
      if (!pk || !p) return null;
      if (pk.nextAt) return { type: 'next' };
      const toCall = pk.curBet - p.bet;
      if (pk.handNo === 1) {
        if (pk.street === 'pre') return toCall > 0 ? { type: 'call' } : { type: 'check' };
        if (pk.street === 'flop' || pk.street === 'river') return { type: 'check' };
        if (pk.street === 'turn') {
          if (toCall === 0) return { type: 'check' };
          return p === S.players[1] ? { type: 'fold' } : { type: 'call' };
        }
      }
      if (pk.handNo === 2 && pk.street === 'pre') {
        if (p === S.players[1] && pk.curBet === pk.bb) return { type: 'raise', to: 60 };
        return toCall > 0 ? { type: 'call' } : { type: 'check' };
      }
      return null;
    },
    tips: [
      { at: '.pk-guide-btn', vi: 'Trong 2 lá riêng và 5 lá chung, lấy 5 lá mạnh nhất. Bài bạn mạnh nhất hoặc ai khác cũng bỏ thì bạn ăn ván đó. Gom hết chip là thắng. Bộ nào ăn bộ nào thì coi ở <b>Thứ tự bài</b>.',
        en: 'Your hand is the best 5 of your 2 private and the 5 shared cards. Win with the best hand, or when everyone else folds. Take every chip to win. What beats what is under <b>Hand ranks</b>.' },
      { at: '.pk-seats',
        vi: 'Đồng xu chỉ người chia bài. Ván này Mít phải đặt <b>Mù nhỏ 10</b>, Huy đặt <b>Mù lớn 20</b>. Chip cả bàn góp vô gọi là <b>pot</b>.',
        en: 'The coin marks the dealer. Mít has to put in the <b>Small blind of 10</b> and Huy the <b>Big blind of 20</b>. All the chips bet go into the <b>pot</b>.' },
      { at: '.pk-hole', after: 1500,
        vi: '<b>A♥ và K♥</b> là 2 lá riêng của bạn, gọi là <b>bài tẩy</b>. Giờ chỉ mình bạn thấy 2 lá này.',
        en: '<b>A♥ and K♥</b> are your private cards, called <b>hole cards</b>. Only you can see them right now.' },
      { do: '.pk-call',
        also: '.pk-turn .pk-btns .btn', vi: 'Tới bạn. <b>Bỏ</b> là nghỉ ván này, mất số chip đã đặt. <b>Tố</b> là nâng mức cược. Bấm <b>Theo 20</b> để đặt bằng Huy.',
        en: 'Your turn. <b>Fold</b> gives up this hand and any chips already bet. <b>Raise</b> increases the bet. Tap <b>Call 20</b> to match Huy.' },
      { at: '.pk-board', when: v => v.handNo === 1 && v.street === 'flop' && !!v.options, after: 1500,
        also: '.pk-hole', vi: 'Bạn theo 20, Mít thêm 10, Huy đã đủ 20. Cả bàn góp 60 nên ra 3 lá chung. K♠ trên bàn với K♥ của bạn thành <b>Đôi K</b>.',
        en: 'You called 20, Mít added 10 and Huy already had 20 in. That makes 60. The first 3 shared cards are out. K♠ and your K♥ make a <b>Pair of kings</b>.' },
      { do: '.pk-check',
        vi: 'Mít với Huy đều chọn Xem. Chưa ai cược vòng này nên bạn cũng có thể qua lượt mà khỏi thêm chip. Bấm <b>Xem</b> để ra lá thứ tư.',
        en: 'Mít and Huy both checked. Nobody has bet this round, so you can pass without paying. Tap <b>Check</b> to see the fourth card.' },
      { at: '.pk-mine', when: v => v.handNo === 1 && v.street === 'turn' && !!v.options, after: 1500,
        also: '.pk-board, .pk-hole', vi: 'Lá thứ tư là A♠. Giờ bạn có đôi A với đôi K, gọi là <b>Thú A–K</b>. Chỗ này ghi bộ bài mạnh nhất bạn đang có.',
        en: 'The fourth card is A♠. Now you have <b>Two pair, aces and kings</b>. This spot shows your best hand so far.' },
      { do: '.pk-raise-b',
        vi: 'Mít với Huy lại chọn Xem. Bạn có thể cược trước trong vòng này. Bấm <b>Cược</b> để chọn số chip.',
        en: 'Mít and Huy checked again. You can make the first bet this round. Tap <b>Bet</b> to choose an amount.' },
      { do: '[data-act="pk-raise-go"]',
        vi: 'Mức thấp nhất là 20, bằng Mù lớn. Bấm <b>Cược 20</b>. Tới lượt Mít rồi tới Huy, mỗi người có thể bỏ, theo hoặc tố.',
        en: 'The minimum bet is 20, the size of the big blind. Tap <b>Bet 20</b>. Mít goes next, then Huy. Each can fold, call or raise.' },
      { do: '.pk-check', when: v => v.handNo === 1 && v.street === 'river' && !!v.options, after: 1500,
        vi: 'Mít bỏ, Huy theo 20. Pot lên 100. Ra lá cuối 4♦, Huy chọn Xem. Bấm <b>Xem</b> để hai bên lật bài coi ai thắng.',
        en: 'Mít folded and Huy called 20. The pot is now 100. Huy checked after the last card, 4♦. Tap <b>Check</b> to show your cards and compare hands.' },
      { at: '.pk-result', when: v => v.handNo === 1 && !!v.result, after: 2100,
        vi: '<b>Thú A–K</b> của bạn thắng Đôi K của Huy. Bạn ăn 100, trừ 40 đã đặt là lời 60. Nếu bộ 5 lá mạnh ngang nhau thì chia pot.',
        en: 'Your <b>Two pair</b> beats Huy’s pair of kings. You get 100 back, a gain of 60 after your 40 in bets. Tied five-card hands split the pot.' },
      { do: '[data-act="pk-next"]', go: S => stackHand2(S),
        vi: 'Bạn có 560 chip. Bấm <b>Ván sau</b> để chơi tiếp. Đồng xu người chia sẽ chuyển qua Mít.',
        en: 'You have 560 chips. Tap <b>Next hand</b> to keep playing. The dealer coin moves to Mít.' },
      { at: '.pk-hole', when: v => v.handNo === 2 && v.street === 'pre' && !!v.options, after: 1500,
        vi: 'Ván này bạn có <b>Đôi A</b>. Mít tố lên 60, Huy theo. Bạn đã đặt Mù lớn 20 nên còn 540 chip.',
        en: 'You have a <b>Pair of aces</b>. Mít raised to 60 and Huy called. Your big blind of 20 leaves you 540 chips.' },
      { do: '.pk-raise-b',
        vi: 'Đây là lúc <b>Tất tay</b> (All-in) để gom hết chip cả bàn! Bấm <b>Tố</b> nào.',
        en: 'Time to go <b>All-in</b> and sweep the table! Tap <b>Raise</b>.' },
      { do: '.pr-pre button:last-child',
        vi: 'Bấm <b>Tất tay</b> để chọn cược hết số chip còn lại. Bạn còn một bước xác nhận nữa.',
        en: 'Tap <b>All-in</b> to select all your remaining chips. You’ll confirm the bet next.' },
      { do: '[data-act="pk-raise-go"]',
        vi: '20 đã đặt cộng 540 còn lại là 560. Bấm <b>Tất tay 560</b> để xác nhận. Nếu cả hai theo hết chip, bài sẽ tự lật tới lá cuối.',
        en: 'Your 20 plus the remaining 540 makes 560. Tap <b>All-in 560</b> to confirm. If both call with all their chips, the game deals all 5 shared cards.' },
      { at: '.pk-result .pr-row.win', when: v => v.handNo === 2 && !!v.result && !!v.final, after: 2800,
        vi: 'Cả hai theo hết chip. <b>Sám cô A</b> giúp bạn ăn pot chính 1.380 và pot phụ 40 do bạn với Mít góp thêm. Dư 80 không ai theo nên bạn lấy lại.',
        en: 'Both called all-in. <b>Three aces</b> won you the 1,380 main pot and the 40 side pot only you and Mít paid into. You get the uncalled 80 back.' },
      { do: '[data-act="pk-next"]', when: v => v.handNo === 2 && !!v.result && !!v.final,
        vi: 'Chia pot xong, Mít với Huy đều hết chip nên bị loại. Bạn giữ hết 1.500 chip. Bấm <b>Xem kết quả</b>.',
        en: 'Mít and Huy have no chips left after the payout, so they’re out. You have all 1,500 chips. Tap <b>See results</b>.' }
    ],
    win: {
      vi: 'Bạn thắng vì gom hết 1.500 chip. Ai hết chip sau khi chia pot thì bị loại.',
      en: 'You won all 1,500 chips. Anyone left without chips after the payout is out of the game.'
    },
    lose: {
      vi: 'Chia pot xong, bạn hết chip nên bị loại. Ai gom hết chip cả bàn thì thắng.',
      en: 'You had no chips left after the payout, so you’re out. Whoever collects every chip wins the game.'
    }
  };
})();
