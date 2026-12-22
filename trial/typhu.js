/* Ván nháp: Tỷ Phú. Real roll, buy + build into a full set, hotel upgrade, buyout, coffee jar, police station bail, and the final round. */
(function () {
  const clear = t => {
    t.beat = null; t.deadline = null; t.dec = null; t.card = null; t.note = null; t.last = null;
    t.dice = null; t.prev = null; t.rollAt = null; t.dbl = 0; t.jailRoll = false; t.tally = null;
  };
  const dec = (S, k, pos, l0, hint, hintL) => {
    const t = S.tp, b = TyPhu.BOARD[pos], hc = TyPhu.GROUPS[b.g][2];
    const d = { k, pos, at: Date.now(), hc, from: k === 'buy' ? -1 : l0 };
    if (k === 'take') { d.cost = TyPhu._t.takeCost(t, pos); d.min = d.max = l0; }
    else if (k === 'buy') { d.base = b.price; d.min = 0; d.max = 3; d.cost = d.base; }
    else { d.base = 0; d.min = l0 + 1; d.max = l0 < 3 ? 3 : 4; d.cost = hc; }
    clear(t); t.turn = 0; t.turnNo++; t.stage = k; t.dec = d;
    t.hint = hint; t.hintL = hintL; t.auto = k === 'buy' ? 'buy' : 'pass'; t.autoL = k === 'buy' ? 0 : d.min;
  };
  const putTop = (deck, id) => { const i = deck.indexOf(id); if (i > 0) { deck.splice(i, 1); deck.unshift(id); } };

  window.Trials.typhu = {
    bots: 1, opts: { rounds: 10, turnSec: 0 }, pace: 1100,
    setup: S => {
      const t = S.tp, p0 = S.players[0], p1 = S.players[1];
      clear(t); t.turn = 0; t.first = 0; t.stage = 'roll'; t.hint = 'roll';
      p0.cash = 1500; p1.cash = 1600;
      if (t.hist[0]) t.hist[0].w = { [p0.name]: 1500, [p1.name]: 1600 };
      putTop(t.decks.chance, 'c11'); putTop(t.decks.lixi, 'l1');
    },
    tips: [
      { vi: '<b>Mục tiêu:</b> giàu nhất sau 10 vòng (tiền + đất + nhà), hoặc là người cuối cùng chưa phá sản.', en: '<b>The goal:</b> finish richest after 10 rounds (cash + land + houses), or be the last one standing.' },
      { at: '.tp-pl.me', vi: 'Bạn có 1.500 tiền mặt. Dòng ≈ là tổng tài sản. Ai đi sau được thêm 100 cho mỗi lượt phải chờ. Qua <b>Xuất phát</b> được 200.', en: 'You have 1,500 in cash. ≈ shows your net worth. Later players get 100 extra per turn they wait. Pass <b>Start</b> to collect 200.' },
      { do: '.tp-rollb', vi: 'Bấm <b>Gieo xúc xắc</b>. Cộng hai số lại rồi đi bấy nhiêu ô. Hai số giống nhau là đổ đôi, được gieo thêm. Ba đôi liền thì vào đồn.', en: 'Tap <b>Roll the dice</b>. Move by the total. Matching dice are doubles, so you roll again. Three doubles in a row send you to the Station.' },
      { at: '.tp-plate', after: 1500, when: v => v.myTurn && (v.turnNo > 1 || v.stage !== 'roll' || !!v.prev),
        also: '.tp-tok.turn', vi: 'Đi tới ô nào thì làm theo ô đó. Gặp đất chưa ai mua, bạn chọn <b>Mua</b> hay <b>Bỏ qua</b>. Giờ mình chuyển sang ví dụ ở Cần Thơ.',
        en: 'What happens depends on where you land. On an empty lot, choose <b>Buy</b> or <b>Skip</b>. Now let’s switch to an example in Can Tho.',
        go: (S, me) => {
          const t = S.tp, p0 = S.players[0], p1 = S.players[1];
          delete t.own[5]; delete t.lvl[5];
          t.own[6] = me; t.lvl[6] = 0; t.own[7] = me; t.lvl[7] = 0;
          t.own[9] = p1.name; t.lvl[9] = 1; t.own[10] = p1.name; t.lvl[10] = 0;
          t.pot = Math.max(t.pot, 250);
          p0.pos = 5; p0.jail = 0; p0.cash = 1500;
          p1.pos = 10; p1.jail = 0; p1.cash = 1500; p1.saved = false;
          dec(S, 'buy', 5, 0, 'buy', 1);
        } },
      { at: '.tp-card', vi: 'Trên <b>thẻ đất</b>, Cần Thơ giá 100, mỗi nhà 50. Các dòng bên dưới ghi tiền thuê. Có hết đất cùng màu thì thu tiền thuê <b>gấp đôi</b>.', en: 'The <b>lot card</b> shows Can Tho costs 100, plus 50 per house. The rows show rent. Own every lot of that colour and you collect <b>double rent</b>.' },
      { do: '.tp-lv.l1.can', vi: 'Lúc mua, bạn xây được tới 3 nhà. Chạm dòng <b>1 nhà</b>. Số 40 là tiền thuê khi chưa đủ bộ.', en: 'You can build up to 3 houses when you buy. Tap the <b>1-house</b> row. The 40 is rent before you complete the set.' },
      { do: '[data-act="tp-buy"]', vi: 'Bạn đã chọn 1 nhà. Đất 100 cộng nhà 50 là 150. Bấm <b>Mua</b> để có đủ bộ Miền Tây.', en: 'You picked 1 house. That’s 100 for the land plus 50 for the house, or 150 in all. Tap <b>Buy</b> to complete the Mekong Delta set.' },
      { at: '.tp-pl.turn', when: v => !v.myTurn && v.stage === 'roll',
        vi: 'Bạn có đủ bộ rồi, tiền thuê Cần Thơ lên 80. Giờ tới lượt đối thủ gieo. Họ dừng ở đất của bạn thì phải trả tiền thuê cho bạn.',
        en: 'You completed the set, so rent in Can Tho is now 80. Your opponent rolls next. If they land on your lot, they pay you rent.' },
      { when: v => v.myTurn,
        at: '.tp-sp[data-sp="5"]',
        vi: 'Ghé lại đất mình thì được <b>Xây</b> cho đủ 3 nhà. Ghé lần nữa mới lên <b>khách sạn</b>. Giờ mình tua tới lúc Cần Thơ có 3 nhà.',
        en: 'Land on your own lot to <b>Build</b> up to 3 houses in total. Come back again to build a <b>hotel</b>. Let’s skip ahead to 3 houses in Can Tho.',
        go: (S, me) => {
          const t = S.tp, p0 = S.players[0], p1 = S.players[1];
          t.own[5] = me; t.lvl[5] = 3; t.own[6] = me; t.lvl[6] = 1; t.own[7] = me; t.lvl[7] = 1;
          p0.pos = 5; p0.jail = 0; p0.cash = Math.max(p0.cash, 1400);
          p1.cash = Math.max(p1.cash, 1600); p1.saved = false;
          dec(S, 'build', 5, 3, 'build', 4);
        } },
      { do: '[data-act="tp-build"]', vi: 'Cần Thơ có 3 nhà rồi. Bấm <b>Xây</b> để trả 50 lên <b>khách sạn</b>. Có đủ bộ nên tiền thuê tăng từ 600 lên 1.000.', en: 'Can Tho has 3 houses. Tap <b>Build</b> to pay 50 for a <b>hotel</b>. With the full set, rent goes from 600 to 1,000.' },
      { when: v => v.myTurn,
        at: '.tp-sp[data-sp="5"]',
        vi: 'Cần Thơ có khách sạn rồi, ai cũng phải chịu, không mua lại được. Đất chưa có khách sạn thì sao? Mình thử ghé Vũng Tàu nha.',
        en: 'Your hotel protects Can Tho from buyouts. Let’s land on Vung Tau to see what happens on a lot without a hotel.',
        go: S => {
          const t = S.tp, p0 = S.players[0], p1 = S.players[1];
          t.own[9] = p1.name; t.lvl[9] = 1; t.pot = Math.max(t.pot, 300);
          if (t.own[12] === p1.name) { delete t.own[12]; delete t.lvl[12]; }
          p0.pos = 9; p0.jail = 0; p0.cash = Math.max(p0.cash, 1200);
          p1.cash = Math.max(p1.cash, 1600); p1.saved = false;
          clear(t); t.turn = 0; t.turnNo++;
          TyPhu._t.land(S, Date.now());
        } },
      { do: '[data-act="tp-take"]', when: v => v.myTurn && v.stage === 'take', after: 1500, vi: 'Bạn vừa trả chủ đất 60 tiền thuê. Bấm <b>Mua lại</b> để trả thêm 480, gấp đôi giá đất và nhà. Chủ đất không được từ chối.', en: 'You paid the owner 60 in rent. Tap <b>Buy out</b> to pay them another 480, twice the value of the land and house. They can’t refuse.' },
      { at: '.tp-sp[data-sp="16"]', when: v => v.myTurn,
        vi: 'Bạn đã mua lại Vũng Tàu cùng 1 nhà. Còn đây là <b>hũ cà phê</b>. Thuế và tiền phạt bỏ vô hũ. Ai dừng ở ô <b>Cà phê</b> thì lấy hết!',
        en: 'You bought out Vung Tau and its house. This is the <b>coffee jar</b>. Taxes and fines go in here. Land on <b>Coffee</b> to take it all!',
        go: S => {
          const t = S.tp, p0 = S.players[0];
          clear(t); t.turn = 0; t.turnNo++; t.stage = 'jail'; t.hint = 'bail';
          p0.pos = 8; p0.jail = 1; p0.cash = Math.max(p0.cash, 900);
        } },
      { at: '.tp-sp[data-sp="8"]', vi: 'Ván nháp đưa bạn vô <b>Đồn</b> để tập. Đi ngang hay dừng ở đây thì không sao. Ô <b>Vào đồn</b>, thẻ phạt hoặc 3 lần đổ đôi liền mới đưa bạn vô đồn.', en: 'Practice puts you in the <b>Station</b> to try it. Landing here is just a visit. <b>To the Station</b>, a penalty card or 3 doubles in a row send you here.' },
      { do: '[data-act="tp-bail"]', also: '[data-act="tp-jroll"]', vi: 'Có 2 cách ra đồn. <b>Gieo đôi</b>: hụt lần thứ ba thì nộp 50 rồi đi. Hoặc nộp luôn: bấm <b>Nộp 50</b> để ra và gieo ngay.', en: 'Two ways out. <b>Doubles</b>: roll for a pair; miss a third time and you pay 50, then move. Or pay now: tap <b>Pay 50</b> and roll.' },
      { at: '.tp-pl.me', vi: 'Bạn nộp 50 rồi. Khi thiếu tiền trả nợ, ngân hàng bán nhà rồi đất nửa giá. Vẫn thiếu thì lần đầu được <b>cứu trợ</b> 300, lần sau <b>phá sản</b>.',
        en: 'You paid 50. Short on a bill? The bank sells houses, then land, at half price. Still short? You get one <b>bailout</b> of 300. Next time you go <b>bankrupt</b>.',
        go: (S, me) => {
          const t = S.tp, p0 = S.players[0], p1 = S.players[1];
          clear(t); t.turn = 0; t.first = 0; t.round = t.rounds; t.roundAt = Date.now() - 3000; t.turnNo++;
          t.stage = 'roll'; t.hint = 'roll';
          p0.jail = 0; p0.cash = 1900; p0.pos = 20;
          p1.jail = 0; p1.out = false; p1.alive = true; p1.cash = 450; p1.pos = 18;
          t.own[5] = me; t.lvl[5] = 4; t.own[6] = me; t.lvl[6] = 2; t.own[7] = me; t.lvl[7] = 2; t.own[9] = me; t.lvl[9] = 1;
          TyPhu.STREETS.forEach(i => { if (t.own[i] === p1.name && i !== 1) { delete t.own[i]; delete t.lvl[i]; } });
          t.own[1] = p1.name; t.lvl[1] = 0;
          if (t.hist.length < 2) t.hist.push({ r: Math.floor(t.rounds / 2), w: { [me]: 2400, [p1.name]: 1100 } });
        } },
      { at: '.tp-rnd', vi: 'Ván nháp tua tới <b>vòng cuối</b>, tiền và đất đã đổi. Hết vòng, ai có tổng tài sản cao nhất là <b>Tỷ Phú</b>.', en: 'Practice skips to the <b>final round</b>; cash and land have changed. After it, whoever has the highest net worth is the <b>Tycoon</b>.' },
      { do: '.tp-rollb', vi: 'Bạn đang dẫn đầu. Bấm <b>Gieo xúc xắc</b> rồi chơi hết lượt của bạn. Đối thủ cũng còn một lượt trước khi tính tổng tài sản.', en: 'You’re ahead. Tap <b>Roll the dice</b> and finish your turn. Your opponent gets a turn too before the final count.' }
    ],
    win: { vi: 'Bạn giàu nhất khi hết vòng nên trở thành Tỷ Phú! Bạn cũng thắng ngay nếu mọi đối thủ đều phá sản.', en: 'You finished richest when the rounds ran out, becoming the Tycoon! You also win at once if everyone else goes bankrupt.' },
    lose: { vi: 'Bạn thua nếu hết vòng mà người khác giàu hơn, hoặc nếu đã được cứu trợ mà vẫn có lần không trả nổi nợ. Lúc đó bạn phá sản và bị loại.', en: 'You lose if someone finishes richer than you. If you can’t pay a debt after using your one bailout, you go bankrupt and are out.' }
  };
})();
