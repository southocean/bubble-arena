/* Ván nháp: Bầu Cua Tôm Cá. Three staged rounds: a single hit + miss, a double payout, and Ông Địa's lì xì + a triple finish. */
(function () {
  const botsBet = (S, me, picks) => {
    const t = S.bc;
    S.players.forEach((p, i) => {
      if (p.name === me) return;
      if (!t.bets[p.name] || !Object.keys(t.bets[p.name]).length) {
        const sym = picks[(i - 1) % picks.length], a = Math.min(p.chips, 10);
        if (a > 0) { t.bets[p.name] = { [sym]: a }; p.chips -= a; }
      }
      if (t.done.indexOf(p.name) < 0) t.done.push(p.name);
    });
  };
  window.Trials.baucua = {
    bots: 3, opts: { rounds: 10, betSec: 30 }, pace: 2000,
    setup: (S, me) => {
      S.bcOpts = Object.assign({}, S.bcOpts, { rounds: 3 });
      botsBet(S, me, ['nai', 'ga', 'nai']);
    },
    bot: () => ({ type: 'done' }),
    tips: [
      { vi: '<b>Mục tiêu:</b> đặt xu vào 6 con vật rồi mở bát 3 xúc xắc. Nhà cái là máy nên ai cũng được chơi. Hết các ván, ai nhiều xu nhất thắng.',
        en: '<b>The goal:</b> bet coins on the 6 animals, then lift the bowl of 3 dice. The game is the house, so everyone bets. Most coins at the end wins.' },
      { at: '.bc-round, #bc-purse', vi: 'Túi xu của bạn bắt đầu với <b>100 xu</b>. Bên trái là số ván, ván nháp này chơi 3 ván.',
        en: 'Your purse starts with <b>100 coins</b>. On the left is the round counter; this practice plays 3 rounds.' },
      { do: '.bc-tile[data-sym="bau"]', vi: 'Đồng <b>5 xu</b> ở khay dưới đang chọn sẵn. Chạm ô <b>Bầu</b> để đặt 5 xu.',
        en: 'The <b>5</b> coin in the tray is already picked. Tap <b>Gourd</b> to bet 5 coins.' },
      { do: '.bc-chip[data-c="10"]', vi: 'Đã đặt 5 xu vào Bầu! Muốn đặt lớn hơn, đổi đồng xu ở khay dưới. Chạm đồng <b>10 xu</b>.',
        en: '5 coins on Gourd! To bet more, pick a bigger coin from the tray. Tap the <b>10</b> coin.' },
      { do: '.bc-tile[data-sym="cua"]', vi: 'Đặt thêm con thứ hai: chạm ô <b>Cua</b> đặt 10 xu. Đặt mấy con cũng được, chạm lại ô đó để chồng thêm xu.',
        en: 'Bet a second animal: tap <b>Crab</b> for 10 coins. Bet as many as you like, or tap an animal again to stack.' },
      { at: '.bc-undo', also: '.bc-tile .bc-x', vi: 'Đã đặt 15 xu! Đặt nhầm thì chạm <b>✕</b> trên xu ở ô để lấy lại con đó, hoặc bấm <b>Hoàn</b> rút hết.',
        en: '15 coins staked! To take a bet back, tap <b>✕</b> on your coin for that animal, or <b>Undo</b> to clear all.' },
      { at: '.bc-tile[data-sym="nai"] .bc-st', vi: 'Mấy thẻ chữ cái này là xu người khác đặt. Cả bàn đều thấy nhau đặt con nào trước khi mở bát.',
        en: 'These initial badges show other players’ bets. Everyone sees where others bet before the bowl lifts.' },
      { do: '[data-act="bc-done"]', vi: 'Đặt xong thì bấm <b>Xong</b> (không muốn đặt ván nào thì bấm <b>Bỏ qua</b>). Cả bàn xong hoặc hết giờ là lắc mở bát.',
        en: 'When ready, tap <b>Done</b> (or <b>Skip</b> if you bet nothing). Once everyone is done or time runs out, the bowl shakes.',
        go: S => { if (S.bc.stage === 'roll') S.bc.dice = ['cua', 'ca', 'tom']; } },
      { when: v => v.round === 1 && v.stage === 'show', after: 1200, at: '.bc-scene',
        vi: 'Ra 1 con <b>Cua</b>: bạn ăn thêm 10 xu và giữ 10 xu đặt. <b>Bầu</b> không ra nên mất 5 xu, tính ra lời 5 xu!',
        en: 'One <b>Crab</b>! You win 10 coins and keep your 10 stake. No <b>Gourd</b>, so you lose 5, for +5 net!' },
      { when: v => v.round === 2 && v.stage === 'bet', do: '.bc-tile[data-sym="tom"]',
        vi: 'Ván 2: xem ra <b>đôi</b> ăn sao nha. Đồng 10 xu vẫn đang chọn, chạm ô <b>Tôm</b> để đặt.',
        en: 'Round 2: let’s see what a <b>double</b> pays. Your 10 coin is still picked, so tap <b>Shrimp</b>.',
        go: (S, me) => botsBet(S, me, ['nai', 'ga', 'bau']) },
      { do: '[data-act="bc-done"]', vi: 'Bấm <b>Xong</b> để lắc bát.', en: 'Tap <b>Done</b> to shake the bowl.',
        go: S => { if (S.bc.stage === 'roll') S.bc.dice = ['tom', 'tom', 'ga']; } },
      { when: v => v.round === 2 && v.stage === 'show', after: 2700, at: '.bc-tile[data-sym="tom"]',
        also: '.bc-scene', vi: '<b>Đôi Tôm!</b> Ra 2 con thì ăn <b>gấp đôi</b> (đặt 10, lời 20, về 30 xu). Ra 3 con giống nhau ăn <b>gấp ba</b>!',
        en: '<b>Double Shrimp!</b> Two matching dice pay <b>double</b> (bet 10, get 30 back), three pay <b>triple</b>!',
        go: S => { if (S.players[1]) S.players[1].chips = 0; } },
      { when: v => v.round === 3 && v.stage === 'bet', do: '[data-act="bc-board"]',
        vi: 'Một bạn vừa hết xu nên đầu ván mới Ông Địa <b>lì xì 20 xu</b> để không ai phải ngồi xem. Bấm <b>Bảng</b> xem túi xu cả bàn.',
        en: 'A player ran out of coins, so Ong Dia gave <b>20 lucky coins</b> for the new round so nobody sits out. Tap <b>Board</b>.' },
      { at: '.bc-board, [data-act="bc-endgame"]', vi: 'Lì xì <b>🧧20</b> tính là nợ khi xếp hạng (xu hiện có trừ lì xì). Chủ phòng cũng có thể bấm <b>Kết thúc ván</b> sớm ở đây.',
        en: 'Lucky money (<b>🧧20</b>) counts as debt in the ranking (coins minus lucky money). The host can also tap <b>End game</b> early here.' },
      { do: '.bc-close', vi: 'Bấm <b>Đóng</b> để quay lại chiếu đặt ván cuối!', en: 'Tap <b>Close</b> to return to the mat for the final round!' },
      { do: '.bc-tile[data-sym="ca"]', vi: 'Ván cuối rồi! Chạm vào ô <b>Cá</b> để đặt 10 xu.', en: 'Final round! Tap <b>Fish</b> to bet 10 coins.',
        go: (S, me) => botsBet(S, me, ['nai', 'ga', 'bau']) },
      { do: '[data-act="bc-done"]', vi: 'Bấm <b>Xong</b> để mở bát ván cuối.', en: 'Tap <b>Done</b> to lift the final bowl.',
        go: S => { if (S.bc.stage === 'roll') S.bc.dice = ['ca', 'ca', 'ca']; } },
      { when: v => v.round === 3 && v.stage === 'show', after: 3500, at: '.bc-scene',
        vi: '<b>Ba con Cá!</b> Ăn gấp ba, lời 30 xu! Hết 3 ván, xếp hạng theo xu trừ nợ lì xì và bạn thắng lớn.',
        en: '<b>Triple Fish!</b> Pays triple, +30 profit! After 3 rounds, ranking is coins minus lucky-money debt, and you win big.' }
    ],
    win: { vi: 'Bạn nhiều xu nhất sau khi trừ nợ lì xì nên thắng lớn. Ít xu hơn người dẫn đầu là thua.',
      en: 'You had the most coins after lucky-money debt, so you won big. Fewer coins than the leader loses.' },
    lose: { vi: 'Hết ván mà ít xu hơn người dẫn đầu (sau khi trừ lì xì) là thua.',
      en: 'Fewer coins than the leader (after lucky money) when rounds end means you lose.' }
  };
})();
