/* Ván nháp: Tá Lả · Phỏm. Two hands: Hand 1 walks through discard, eating + card shift, drawing, laying down (with a móm bot) and adding (gửi); Hand 2 stages an instant Clean (Ù!). */
(function () {
  const ALL = [].concat(...'shdc'.split('').map(s => 'A23456789TJQK'.split('').map(r => r + s)));
  const H1_HANDS = [
    ['3h', '4h', '5h', '7s', '7d', '2c', '9c', 'Js', 'Qd', 'Kd'], // me: 3h-4h-5h phỏm + 7s/7d waiting for 7c
    ['6s', '6h', '6d', '3c', '5s', '8h', 'Th', 'Jc', 'Kc'],       // right: lays 6s-6h-6d (our gửi target)
    ['Qs', 'Qh', 'Qc', '2h', '4d', '7h', '8d', '9s', 'Kh'],       // top: lays Qs-Qh-Qc
    ['Ac', '2s', '4c', '5d', '7c', '8s', '9h', 'Jd', 'Ks']        // left: feeds 7c round 1, finishes móm
  ];
  // exact 15-card draw order (popped from the end): me draws Ah (r3), Tc (r4), 6c (r5 for gửi); left stays móm
  const H1_DRAWS = ['9d', '3s', '3d', 'Ad', '4s', 'Jh', 'Ah', 'Td', 'Ts', 'As', 'Tc', '5c', '8c', '2d', '6c'];
  const U_HAND = ['3s', '3h', '3d', '8s', '8h', '8d', 'Js', 'Qs', 'Ks', '2c'];

  function resetHand(S, hands, draws) {
    const t = S.tl, sort = window.Tala.sortHand, used = new Set();
    hands.forEach(h => h.forEach(c => used.add(c)));
    (draws || []).forEach(c => used.add(c));
    const rest = ALL.filter(c => !used.has(c));
    S.players.forEach((p, i) => {
      p.hand = sort(hands[i].slice());
      p.discards = []; p.eaten = []; p.laid = null; p.ha = 0;
      p.sent = []; p.recv = []; p.net = 0; p.parts = {}; p.drew = 0; p.u = false; p.newCard = null; p.ateFrom = null;
    });
    t.deck = rest.concat((draws || []).slice().reverse());
    t.first = 0; t.turn = 0; t.step = 'discard'; t.last = null; t.eats = 0; t.haSeq = 0;
    t.ready = []; t.nextAt = null; t.result = null; t.swap = null;
    t.deadline = Date.now() + 45000;
  }

  function stackU(S) {
    const rest = ALL.filter(c => U_HAND.indexOf(c) < 0);
    resetHand(S, [U_HAND, rest.slice(0, 9), rest.slice(9, 18), rest.slice(18, 27)], rest.slice(27));
  }

  window.Trials.tala = {
    bots: 3, opts: { turnSec: 45 }, pace: 850,
    before: S => { S.tlOpts = Object.assign({}, S.tlOpts, { hands: 2, turnSec: 45 }); },
    setup: S => { resetHand(S, H1_HANDS, H1_DRAWS); },
    bot(S, name) {
      const t = S.tl, p = S.players.find(x => x.name === name);
      if (!t || !p || t.nextAt || t.handNo !== 1) return null;
      if (t.step === 'draw') return { type: 'draw' }; // keep draw order exact in Hand 1
      if (name === S.players[3].name && t.step === 'discard' && p.discards.length === 0 && p.hand.indexOf('7c') >= 0) {
        return { type: 'discard', card: '7c' };
      }
      return null;
    },
    tips: [
      {
        vi: 'Gom bài thành <b>phỏm</b>: cùng số, hoặc liền nhau cùng chất. Lá lẻ là rác, ai ít điểm rác nhất thì thắng. Không có phỏm là <b>móm</b>, xếp sau người có phỏm.',
        en: 'Make <b>melds</b>: same rank, or a run in one suit. Other cards are loose; fewest loose points wins. With <b>no melds</b> you rank below anyone who has one.'
      },
      {
        at: '.ct-hand',
        vi: '<b>Phỏm</b> là 3–4 lá cùng số hoặc ít nhất 3 lá liền nhau cùng chất. Bạn có sẵn bộ 3♥ 4♥ 5♥. Bên phải là 61 điểm rác. A thấp nhất, tính 1, K tính 13.',
        en: 'A <b>meld</b> is 3–4 of a rank or 3+ in a row of one suit. You already hold one: 3♥ 4♥ 5♥. You have 61 loose points on the right. A is low and worth 1, K is 13.'
      },
      {
        do: '.hc[data-c="Kd"]',
        vi: 'Bạn đi đầu (10 lá) nên đánh trước. Chạm lá rác cao điểm nhất <b>K♦</b> để chọn.',
        en: 'You go first with 10 cards, so discard first. Tap your highest loose card, <b>K♦</b>.'
      },
      {
        do: '[data-act="tl-throw"]',
        vi: 'Bấm <b>Đánh K♦</b>. Tới lượt, mỗi người ăn hoặc bốc rồi đánh một lá. Khi mỗi chồng trước mặt có đủ 4 lá thì tính điểm.',
        en: 'Tap <b>Discard K♦</b>. Each player now eats or draws, then discards one card. Once every pile has 4 cards, you count points.'
      },
      {
        when: v => v.handNo === 1 && v.options && v.options.step === 'draw' && !!v.options.eat,
        do: '[data-act="tl-eat"]',
        vi: 'Emma bên trái vừa đánh 7♣. Lá này ghép với 7♠ 7♦ thành phỏm nên bạn được ăn hoặc bốc. Ăn lá này không tốn điểm. Bấm <b>Ăn 7♣</b>.',
        en: 'Emma on your left discarded 7♣. It makes a meld with 7♠ 7♦, so you can eat it or draw instead. This eat costs nothing. Tap <b>Eat 7♣</b>.'
      },
      {
        at: '.ct-zone.pos-left',
        when: v => v.handNo === 1 && v.options && v.options.step === 'discard' && v.eaten.length > 0,
        vi: 'Bạn ăn 7♣ nên K♦ chuyển qua chồng Emma. Bạn sẽ đánh thêm một lượt. Phải giữ lá đã ăn trong phỏm, mỗi phỏm tối đa một lá ăn.',
        en: 'You ate 7♣. Your K♦ shifted to Emma’s pile, so you get an extra turn. Keep each eaten card in a meld of its own.'
      },
      {
        do: '.hc[data-c="Qd"]',
        vi: 'Ăn xong phải đánh một lá. Chạm <b>Q♦</b> rồi bấm <b>Đánh Q♦</b> để bớt 12 điểm rác.',
        en: 'After eating, discard one card. Tap <b>Q♦</b>, then <b>Discard Q♦</b> to drop 12 loose points.'
      },
      {
        when: v => v.handNo === 1 && v.options && v.options.step === 'draw' && !v.options.eat,
        do: '[data-act="tl-draw"]',
        vi: 'Bạn đã đánh Q♦. Giờ tới lượt bạn lại rồi. K♠ của Emma không ghép được phỏm nên bạn phải bốc. Bấm <b>Bốc</b>.',
        en: 'You discarded Q♦. It’s your turn again. Emma’s K♠ makes no meld with your cards, so you have to draw. Tap <b>Draw</b>.'
      },
      {
        at: '.ct-hand',
        when: v => v.handNo === 1 && v.options && v.options.step === 'discard',
        after: 1500,
        vi: 'Bạn bốc được A♥, chỉ 1 điểm. Đánh J♠ đi. Lượt sau bốc rồi đánh 10♣. Lượt kế nữa, bốc xong là tới lúc <b>hạ phỏm</b>.',
        en: 'You drew A♥, worth just 1 point. Discard J♠. Next turn, draw and discard 10♣. On the turn after that, draw again to <b>lay down</b>.'
      },
      {
        when: v => v.handNo === 1 && v.options && v.options.step === 'ha',
        do: '[data-act="tl-ha"]',
        vi: 'Chồng bạn đã có 3 lá. Trước khi đánh lá thứ tư, bấm <b>Hạ</b> để đặt hai phỏm lên bàn. Emma <b>móm</b> nên không được gửi bài.',
        en: 'Your pile has 3 cards. Before discarding the fourth, tap <b>Lay down</b> to put both melds on the table. Emma has <b>no melds</b>, so she can’t add cards.'
      },
      {
        when: v => v.handNo === 1 && v.options && v.options.step === 'gui',
        do: '.hc.send[data-c="6c"]',
        vi: 'Bạn đã hạ hai phỏm. Giờ có thể <b>gửi</b> lá rác vào phỏm người khác. Chạm <b>6♣</b> đang sáng xanh vì ghép được với bộ 6 của Mít.',
        en: 'Both melds are down. You can now <b>add</b> loose cards to other players’ melds. Tap the highlighted <b>6♣</b>. It fits Mít’s three 6s.'
      },
      {
        when: v => v.handNo === 1 && v.options && v.options.step === 'gui',
        do: '[data-act="tl-gui"]',
        vi: 'Bấm <b>Gửi → Mít</b> để bớt 6 điểm, rồi đánh 9♣. Nếu ai ăn lá bạn đánh sau khi hạ, bạn trả ngay cho họ 4 điểm. Đó là <b>ăn chốt</b>.',
        en: 'Tap <b>Add → Mít</b> to drop 6 points, then discard 9♣. If someone eats a card you discard after laying down, you pay them 4 at once. That’s a <b>final eat</b>.'
      },
      {
        at: '.ct-res',
        when: v => v.handNo === 1 && !!v.result,
        after: 5200,
        vi: 'Còn A♥ và 2♣, bạn thắng với 3 điểm rác. Bằng điểm thì ai hạ trước thắng. Nhì trả bạn 1, ba trả 2, Emma móm trả 4 thay vì 3. Tổng cộng +7.',
        en: 'You win with 3 points (A♥, 2♣). Ties go to whoever laid down first. 2nd pays 1, 3rd pays 2, Emma pays 4, not 3, for having no melds: +7.'
      },
      {
        when: v => v.handNo === 1 && !!v.result,
        do: '[data-act="tl-ready"]',
        vi: 'Bấm <b>Sẵn sàng</b> sang ván 2 để xem cách thắng ngay bằng <b>Ù</b>.',
        en: 'Tap <b>Ready</b> for Hand 2 to see an instant win by going <b>Clean</b>.'
      },
      {
        when: v => v.handNo === 2 && v.turn === v.me,
        vi: 'Bạn thắng ván trước nên đi đầu. Với 10 lá, chỉ cần 9 lá ghép thành phỏm là được <b>Ù</b>, thắng ngay. Bấm Tiếp để thử một tay bài như vậy.',
        en: 'You won the last hand, so you go first. With 10 cards, you can go <b>Clean</b> and win instantly if 9 fit into melds. Tap Next to try it.',
        go: S => stackU(S)
      },
      {
        at: '.ct-hand',
        when: v => v.handNo === 2 && v.options && v.options.u,
        after: 1500,
        vi: 'Ba lá 3, ba lá 8 và J♠ Q♠ K♠ là ba phỏm. Chỉ dư 2♣ nên bạn được Ù. Không cần đánh 2♣ trước.',
        en: 'Three 3s, three 8s and J♠ Q♠ K♠ make three melds. Only 2♣ is loose, so you can go Clean without discarding it first.'
      },
      {
        when: v => v.handNo === 2 && v.options && v.options.u,
        do: '[data-act="tl-u"]',
        vi: 'Bấm <b>Ù!</b> để thắng ngay. Mỗi người trả bạn 5 điểm. Nếu bạn vừa ăn một lá rồi Ù, người đánh lá đó phải <b>đền làng</b>, trả hết cho cả bàn.',
        en: 'Tap <b>Clean!</b> to win now. Each opponent pays you 5. If you go Clean right after eating a card, whoever discarded it <b>pays for all</b>.'
      },
      {
        when: v => v.handNo === 2 && !!v.result,
        do: '[data-act="tl-ready"]',
        after: 1500,
        vi: 'Bạn Ù nên cả ba người trả bạn mỗi người 5 điểm, cộng lại là +15. Bấm <b>Sẵn sàng</b> để xem tổng điểm hai ván.',
        en: 'You went Clean. All three opponents paid you 5 each, for +15. Tap <b>Ready</b> to see the totals for both hands.'
      }
    ],
    win: {
      vi: 'Ván đầu bạn được 7 điểm, ván sau Ù được thêm 15. Tổng cộng +22, cao nhất bàn nên bạn thắng.',
      en: 'You earned 7 points in the first hand and 15 for going Clean in the second. Your total of +22 was the highest, so you won.'
    },
    lose: {
      vi: 'Ai có tổng điểm thưởng cao nhất thì thắng. Muốn bớt điểm rác mỗi ván, giữ phỏm, gửi được thì gửi rồi đánh lá rác lớn.',
      en: 'The highest total score wins. To keep loose points low each hand, hold on to melds, add cards when you can and discard high loose cards.'
    }
  };
})();
