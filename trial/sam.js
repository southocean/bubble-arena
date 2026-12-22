/* Ván nháp: Sâm Lốc. One full staged hand: Báo Sâm window, leading a straight via Hint, passing to save high cards, chopping a 2 with a quad, multi-card pair play triggering Báo 1, and going out first against a Cóng and a Thối heo bot. */
(function () {
  const HANDS = [
    ['3s', '4h', '5d', '8s', '8h', '8d', '8c', 'Ks', 'Kd', 'As'], // me: 3-4-5, quad 8s, K-K, As
    ['3d', '4c', '6h', '6d', '7c', '9s', 'Th', 'Jd', 'Kh', 'Ac'], // right: 9-T-J beats 3-4-5, then leads 6-6
    ['3h', '4d', '4s', '5s', '6c', '7d', '9h', 'Td', 'Kc', 'Ah'], // top: cannot beat any trick → finishes Cóng
    ['3c', '5c', '6s', '7h', '9d', 'Jh', 'Jc', 'Qc', '2h', '2c']  // left: beats 6-6 with J-J, leads 2h (chopped!), keeps 2c (thối heo)
  ];

  function setupHand(S) {
    const t = S.sm, sort = window.Sam.sortHand;
    S.players.forEach((p, i) => {
      p.hand = sort(HANDS[i].slice());
      p.chips = 0; p.net = 0; p.played = 0; p.one = false; p.place = null;
    });
    t.history = [{ hand: 0, chips: Object.fromEntries(S.players.map(p => [p.name, 0])) }];
    t.handNo = 1; t.lead = 0; t.turn = -1; t.trick = null; t.passed = []; t.sam = null;
    t.step = 'sam'; t.noSam = []; t.pile = []; t.den = null; t.lastTrick = null; t.chop = null;
    t.ready = []; t.nextAt = null; t.result = null; t.final = false;
    S.log = []; S.events = []; S.stats = {};
    S.events.push({ type: 'deal', hand: 1, lead: S.players[0].name, seq: ++S.seq });
    S.events.push({ type: 'samask', seq: ++S.seq });
    t.deadline = Date.now() + 9000;
  }

  window.Trials.sam = {
    bots: 3, opts: { turnSec: 45 }, pace: 850,
    before: S => { S.smOpts = Object.assign({}, S.smOpts, { hands: 1, turnSec: 45 }); },
    setup: S => { setupHand(S); },
    bot(S, name) {
      const t = S.sm, p = S.players.find(x => x.name === name);
      if (!t || !p || t.nextAt) return null;
      if (t.step === 'sam') return { type: 'nosam' };
      if (t.step !== 'play' || S.players[t.turn] !== p) return null;
      if (name === S.players[1].name && !t.trick && p.hand.indexOf('6h') >= 0 && p.hand.indexOf('6d') >= 0) {
        return { type: 'play', cards: ['6h', '6d'] };
      }
      if (name === S.players[3].name && t.trick && t.trick.kind.kind === 'pair' && p.hand.indexOf('Jh') >= 0 && p.hand.indexOf('Jc') >= 0) {
        return { type: 'play', cards: ['Jh', 'Jc'] };
      }
      if (name === S.players[3].name && !t.trick && p.hand.indexOf('2h') >= 0) {
        return { type: 'play', cards: ['2h'] };
      }
      return null;
    },
    tips: [
      {
        vi: 'Ai <b>đánh hết 10 lá trước</b> thì thắng ván. 3 nhỏ nhất, rồi tới 4, 5… K, A, <b>2 (heo)</b> lớn nhất. Không tính chất.',
        en: 'Be the first to <b>play all 10 cards</b> to win the hand. From low to high it’s 3, 4, 5… K, A, <b>2 (pig)</b>. Suits don’t count.'
      },
      {
        at: '.ct-hand.sm',
        vi: 'Bạn có <b>3-4-5</b>, 4 lá 8 (tứ quý), đôi K và A♠. Từ 3 lá liên tiếp là <b>sảnh</b>. Trong sảnh, heo tính thấp như A-2-3, 2-3-4. Không có K-A-2.',
        en: 'You have <b>3-4-5</b>, four 8s, two Ks and A♠. A <b>straight</b> needs 3 or more cards in a row. A 2 counts low in A-2-3 or 2-3-4, never K-A-2.'
      },
      {
        at: '[data-act="sm-sam"]',
        vi: 'Bạn <b>Báo Sâm</b> thì được đi trước. Đánh hết bài mà không ai chặn được, mỗi người trả bạn 20. Bị chặn một lần là thua, bạn trả mỗi người 20.',
        en: '<b>Call Sam</b> and you lead. Go out unblocked and everyone pays you 20. Get blocked even once and the hand ends. You pay each of them 20.'
      },
      {
        do: '[data-act="sm-nosam"]',
        vi: 'Được chia 4 heo, 5 đôi, sảnh 10 lá hoặc 10 lá cùng màu là <b>tới trắng</b>, mỗi người trả bạn 20. Ván này bấm <b>Không</b> để khỏi báo Sâm.',
        en: 'Four pigs, 5 pairs, a 10-card straight or 10 cards of one colour give an <b>instant win</b>. Everyone pays you 20. Tap <b>No</b> to skip calling Sam.'
      },
      {
        when: v => v.step === 'play' && v.turn === v.me && !v.trick && v.hand.length === 10,
        do: '[data-act="sm-hint"]',
        vi: 'Không ai báo Sâm. Bạn đi trước, được đánh lẻ, đôi, sám (3 lá cùng số), tứ quý hoặc sảnh. Bấm <b>Gợi ý</b> để chọn 3-4-5.',
        en: 'Nobody called Sam. You lead with a single, pair, triple, four of a kind or straight. Tap <b>Hint</b> to select 3-4-5.'
      },
      {
        do: '[data-act="sm-play"]',
        vi: 'Đã chọn 3-4-5. Bấm <b>Đánh</b>. Tới lượt người bên phải bạn. Muốn chặn phải ra bộ cùng loại, cùng số lá và lớn hơn. Không chặn được thì tự bỏ lượt.',
        en: '3-4-5 is selected. Tap <b>Play</b>. The player on your right goes next. They must beat it with the same kind and size. If they can’t, they pass automatically.'
      },
      {
        when: v => v.step === 'play' && v.turn === v.me && v.trick && v.trick.kind === 'pair',
        do: '[data-act="sm-pass"]',
        vi: 'Mít ra 9-10-J chặn sảnh của bạn, thắng vòng. Mít ra đôi 6, Emma chặn bằng <b>đôi J</b>. Bấm <b>Bỏ lượt</b> để giữ đôi K, chờ vòng sau đánh lại.',
        en: 'Mít’s 9-10-J beat your straight. Mít then led two 6s and Emma beat them with <b>two Js</b>. Tap <b>Pass</b> to save your Ks. You sit out until the next round.'
      },
      {
        when: v => v.step === 'play' && v.turn === v.me && v.trick && v.trick.kind === 'single' && v.trick.cards[0][0] === '2',
        do: '[data-act="sm-hint"]',
        vi: 'Mọi người bỏ hết nên Emma đi tiếp, ra <b>2♥</b>. Qua vòng mới, bạn được đánh lại. Bấm <b>Gợi ý</b> để chọn tứ quý 8 chặt heo.',
        en: 'Everyone else passed, so Emma leads <b>2♥</b>. You’re back in for the new round. Tap <b>Hint</b> to select all four 8s to chop the pig.'
      },
      {
        do: '[data-act="sm-play"]',
        vi: 'Bấm <b>Đánh</b>. Tứ quý chặt được một lá heo, chủ heo trả bạn 5 ngay. Nếu có người dùng tứ quý lớn hơn chặt lại, bạn trả người đó 10.',
        en: 'Tap <b>Play</b>. Four of a kind chops a single pig. Its owner pays you 5 immediately. If a higher four of a kind chops back, you pay that player 10.'
      },
      {
        when: v => v.step === 'play' && v.turn === v.me && !v.trick && v.hand.length === 3,
        do: '.hc[data-c="Ks"]',
        vi: 'Bạn chặt heo, Emma trả bạn <b>5</b>. Không ai chặt lại nên bạn đi trước. Chạm <b>K♠</b> để tự chọn bài.',
        en: 'You chopped the pig and got <b>5</b> from Emma. Nobody chopped back, so you lead again. Tap <b>K♠</b>.'
      },
      {
        do: '.hc[data-c="Kd"]',
        vi: 'Chạm thêm <b>K♦</b> để ghép thành đôi K.',
        en: 'Tap <b>K♦</b> too to form a pair of Kings.'
      },
      {
        do: '[data-act="sm-play"]',
        vi: 'Đã chọn đủ đôi K. Bấm <b>Đánh</b>. Bạn sẽ còn lại một lá.',
        en: 'Both kings are selected. Tap <b>Play</b>. You’ll have one card left.'
      },
      {
        at: '.ct-plate.pos-bottom .ct-tag',
        when: v => v.step === 'play' && v.turn === v.me && !v.trick && v.hand.length === 1,
        vi: 'Còn một lá, bạn tự động <b>Báo 1</b>. Người ngay trước bạn mà đánh lẻ thì phải ra lá lớn nhất. Ra lá nhỏ hơn để bạn về là họ <b>đền</b> cho cả làng.',
        en: 'You get the <b>One left</b> badge automatically. The player before you must use their highest single. If they play lower and you go out on it, they pay for everyone.'
      },
      {
        do: '.hc[data-c="As"]',
        vi: 'Không ai chặn được đôi K nên tới lượt bạn. Chạm lá cuối <b>A♠</b>.',
        en: 'Nobody beat your Kings, so you lead again. Tap your last card, <b>A♠</b>.'
      },
      {
        do: '[data-act="sm-play"]',
        vi: 'Bấm <b>Đánh</b> để về nhất!',
        en: 'Tap <b>Play</b> to go out first!'
      },
      {
        at: '.ct-res',
        when: v => !!v.result, after: 2800,
        vi: 'Bạn về nhất. Mỗi người thua trả bạn 1 điểm mỗi lá còn lại. Chưa đánh lá nào là <b>Cóng</b>, trả 15 thay vì đếm lá. Còn heo thì trả thêm 5 mỗi con.',
        en: 'You went out first. Losers pay 1 per card left. Never played a card = <b>Frozen</b>: pays 15 instead. Each pig left costs 5 more.'
      },
      {
        at: '.ct-res',
        when: v => !!v.result,
        vi: 'Mít còn 5 lá: 5. Huy cóng: 15. Emma 7 lá, <b>thối heo</b> 5, bị chặt 5: 17. Bạn được <b>5 + 15 + 17 = 37</b>.',
        en: 'Mít: 5 cards, 5. Huy: Frozen, 15. Emma: 7 cards, <b>stuck pig</b> 5, chopped 5, so 17. You get <b>5 + 15 + 17 = 37</b>.'
      },
      {
        when: v => !!v.result,
        do: '[data-act="sm-ready"]',
        vi: 'Ván nháp chỉ chơi một ván. Bấm <b>Sẵn sàng</b> để coi kết quả chung cuộc.',
        en: 'Practice lasts one hand. Tap <b>Ready</b> to see the final scores.'
      }
    ],
    win: {
      vi: 'Bạn đánh hết bài trước, được 37 điểm. Huy bị cóng. Emma bị chặt một con heo, còn một con trên tay nên bị thối.',
      en: 'You went out first and scored 37. Huy was Frozen. Emma had one pig chopped and got stuck with the other.'
    },
    lose: {
      vi: 'Ai có tổng điểm cao nhất thì thắng trận. Để người khác về trước, bạn mất điểm theo số lá còn lại. Cóng hoặc thối heo thì mất nhiều hơn.',
      en: 'The highest total wins the game. If someone else goes out first, you pay for the cards you have left. Being Frozen or holding pigs costs more.'
    }
  };
})();
