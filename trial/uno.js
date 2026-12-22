/* Ván nháp: Unô. One hand in two acts: opening teaches matching, drawing a playable Wild + picking a colour, Reverse, +2 and drawing owed cards; endgame stages catching a missed Unô!, calling Unô! yourself, and winning on Wild +4. */
(function () {
  const ALL = [];
  for (const c of 'rygb') {
    ALL.push(c + '0a');
    for (const v of '123456789SRD') { ALL.push(c + v + 'a'); ALL.push(c + v + 'b'); }
  }
  for (const x of 'abcd') { ALL.push('W' + x); ALL.push('F' + x); }

  const A1_HANDS = [
    ['r7a', 'r2a', 'y4a', 'y8a', 'gDa', 'g6a', 'g1a'], // me: plays r7a, draws Wa on Blue, plays gDa after Reverse
    ['b7a', 'gRa', 'gDb', 'r3a', 'y5a', 'b4a', 'r9a'], // right: b7a → gRa (Reverse) → gDb (+2 onto me!)
    ['bSa', 'g4a', 'r6a', 'y2a', 'y7a', 'b8a', 'r1a'], // top: bSa (skips left) → g4a
    ['r8a', 'y3a', 'y6a', 'b2a', 'b5a', 'b9a', 'g3a']  // left: skipped r1, hit by me's gDa r3
  ];
  const A1_TOP = 'r5a';
  const A1_DRAWS = ['Wa', 'y1a', 'b1a', 'r4a', 'y9a'];

  const A2_HANDS = [
    ['g3a', 'Fa'],                   // me: plays g3a → calls Unô! → wins on Fa (Wild +4)
    ['g6a', 'r9a', 'y8a', 'Wb'],     // right: plays g6a, then eats +4 when me goes out
    ['g2a', 'r7a', 'b9a', 'Wc'],     // top: plays g2a
    ['g8a', 'r4a']                   // left: plays g8a without calling Unô! → caught!
  ];
  const A2_TOP = 'g5a';
  const A2_DRAWS = ['g1a', 'y7a', 'r8a', 'b8a', 'y6a', 'r6a'];

  function setState(S, hands, top, color, turn, dir, draws) {
    const t = S.un, sort = window.Uno.sortHand, used = new Set([top]);
    hands.forEach(h => h.forEach(c => used.add(c)));
    (draws || []).forEach(c => used.add(c));
    const rest = ALL.filter(c => !used.has(c));
    S.players.forEach((p, i) => { p.hand = sort(hands[i].slice()); });
    t.pile = [top]; t.color = color; t.topBy = null;
    t.deck = rest.concat((draws || []).slice().reverse());
    t.turn = turn; t.dir = dir; t.drew = null; t.pending = 0;
    t.unoOpen = null; t.said = []; t.owe = {}; t.oweAt = null; t.race = null;
    t.ready = []; t.nextAt = null; t.result = null;
    t.deadline = Date.now() + 30000;
  }

  window.Trials.uno = {
    bots: 3, opts: { turnSec: 30, stack: 0 }, pace: 850,
    before: S => { S.unOpts = Object.assign({}, S.unOpts, { hands: 1, turnSec: 30, stack: 0 }); },
    setup: S => {
      S.players.forEach(p => { p.chips = 0; p.net = 0; p.place = null; });
      S.un.handNo = 1;
      setState(S, A1_HANDS, A1_TOP, 'r', 0, 1, A1_DRAWS);
    },
    bot(S, name) {
      const t = S.un, p = S.players.find(x => x.name === name);
      if (!t || !p || t.nextAt || Object.keys(t.owe || {}).some(k => t.owe[k] > 0)) return null;
      if (S.players[t.turn] !== p) return null;
      const top = t.pile[t.pile.length - 1];
      if (name === S.players[1].name) {
        if (top === 'r7a' && p.hand.indexOf('b7a') >= 0) return { type: 'play', card: 'b7a' };
        if (top === 'Wa' && p.hand.indexOf('gRa') >= 0) return { type: 'play', card: 'gRa' };
        if (top === 'g4a' && p.hand.indexOf('gDb') >= 0) return { type: 'play', card: 'gDb' };
      }
      if (name === S.players[2].name) {
        if (top === 'b7a' && p.hand.indexOf('bSa') >= 0) return { type: 'play', card: 'bSa' };
        if (top === 'gDa' && p.hand.indexOf('g4a') >= 0) return { type: 'play', card: 'g4a' };
      }
      if (name === S.players[3].name) {
        if (top === 'g5a' && p.hand.indexOf('g8a') >= 0) return { type: 'play', card: 'g8a', uno: false };
      }
      return null;
    },
    tips: [
      {
        vi: 'Mỗi người có 7 lá. Ai <b>hết bài trước</b> thì thắng. Người thua trả điểm bài còn lại. Lá số tính theo số, Skip, Reverse và +2 tính 20, Wild và +4 tính 50.',
        en: 'You each start with 7 cards. <b>First out wins.</b> Others pay for cards left. Numbers count face value, Skip, Reverse and +2 cost 20, Wild and +4 cost 50.'
      },
      {
        at: '.un-pile',
        vi: 'Trên bàn là <b>Đỏ 5</b>. Tới lượt mình, đánh 1 lá cùng màu, cùng số hoặc cùng ký hiệu với lá trên cùng.',
        en: 'The top card is <b>Red 5</b>. On your turn, play one card that matches the top card’s colour, number or symbol.'
      },
      {
        do: '.hc[data-c="r7a"]',
        vi: 'Tới lượt bạn. Bài của bạn ở dưới, lá đánh được nhô lên. Chạm <b>Đỏ 7</b> để chọn vì cùng màu đỏ.',
        en: 'Your turn. Your cards are at the bottom. The ones you can play stand out. Tap <b>Red 7</b> to select it. It matches Red.'
      },
      {
        do: '[data-act="un-play"]',
        vi: 'Bạn đã chọn Đỏ 7. Bấm <b>Đánh</b> để đánh lá này xuống bàn.',
        en: 'You’ve selected Red 7. Tap <b>Play</b> to put it on the pile.'
      },
      {
        when: v => v.turn === v.me && v.options && !v.options.playable.length && !v.options.drew,
        do: '[data-act="un-draw"].btn',
        also: '.un-pile', vi: 'Mít đánh Xanh dương 7 cùng số với Đỏ 7. Huy đánh <b>Skip</b> cùng màu nên Emma mất lượt. Bạn hết lá đánh được. Bấm <b>Bốc</b> 1 lá.',
        en: 'Mít matched your 7 with Blue 7. Huy played a Blue <b>Skip</b>, so Emma missed a turn. You have no match. Tap <b>Draw</b> to take one card.'
      },
      {
        when: v => v.options && v.options.drew === 'Wa',
        at: '.hc[data-c="Wa"]', after: 1500,
        vi: 'Bạn bốc được <b>Wild</b>, lá này đánh lên lá nào cũng được. Dù có bài đánh được, bạn vẫn có quyền bốc 1 lá thay vì đánh.',
        en: 'You drew a <b>Wild</b>. It goes on any card. Even when you have a match, you can choose to draw one card instead of playing.'
      },
      {
        do: '[data-act="un-playdrawn"]',
        vi: 'Bốc rồi thì chỉ được đánh lá vừa bốc. Nếu lá đó không hợp hoặc bạn bấm <b>Giữ</b> thì hết lượt. Giờ bấm <b>Đánh</b>.',
        en: 'After drawing, you can only play the card you drew. If it doesn’t fit or you tap <b>Keep</b>, your turn ends. Tap <b>Play it</b>.'
      },
      {
        do: '[data-act="un-color"][data-col="g"]',
        vi: 'Đánh <b>Wild</b> thì bạn được chọn màu cho người kế tiếp. Chạm <b>Xanh lá</b>.',
        en: 'When you play a <b>Wild</b>, you choose the colour for the next player. Tap <b>Green</b>.'
      },
      {
        when: v => v.turn === v.me && v.dir === -1 && v.hand.indexOf('gDa') >= 0,
        do: '.hc[data-c="gDa"]',
        vi: 'Bạn chọn xanh lá. Mít đánh <b>Reverse</b> cùng màu, đổi chiều nên tới lượt bạn lại. Chạm <b>Xanh lá +2</b>.',
        en: 'You chose Green. Mít played a Green <b>Reverse</b>. Play changed direction, so it’s your turn again. Tap <b>Green +2</b>.'
      },
      {
        do: '[data-act="un-play"]',
        vi: 'Bấm <b>Đánh</b>. Giờ tới Emma bên trái, nên Emma phải bốc 2 lá và mất lượt.',
        en: 'Tap <b>Play</b>. Emma on your left is next, so she has to draw two cards and miss her turn.'
      },
      {
        when: v => (v.owe || {})[v.me] === 2,
        do: '[data-act="un-draw"].btn',
        vi: 'Emma đã bốc 2 lá. Huy đánh Xanh lá 4, rồi Mít đánh <b>+2</b> tới bạn. Cả bàn chờ bạn bốc từng lá. Bấm <b>Bốc</b>.',
        en: 'Emma drew two. Huy played Green 4, then Mít played <b>+2</b> on you. Everyone waits while you draw one card at a time. Tap <b>Draw</b>.'
      },
      {
        when: v => (v.owe || {})[v.me] === 1,
        do: '[data-act="un-draw"].btn',
        vi: 'Bạn đã bốc 1 lá, còn 1 lá phạt. Bấm <b>Bốc</b> lần nữa.',
        en: 'You’ve drawn one card. One more to go. Tap <b>Draw</b> again.'
      },
      {
        when: v => !(v.owe || {})[v.me] && v.turn !== v.me,
        vi: 'Bạn bốc đủ 2 lá và mất lượt. Giờ tới Emma. Mình tua tới cuối ván để tập hô <b>Unô!</b> khi còn 1 lá và bắt người quên hô.',
        en: 'You drew two and missed your turn. Emma’s next. Let’s jump ahead to practise calling <b>UNO!</b> on one card and catching someone who forgets.',
        go: S => setState(S, A2_HANDS, A2_TOP, 'g', 3, 1, A2_DRAWS)
      },
      {
        when: v => !!v.unoOpen && v.unoOpen !== v.me,
        do: '[data-act="un-uno"]',
        also: '.ct-plate.pos-left', vi: 'Emma còn 1 lá mà chưa hô. Bấm <b>Unô!</b> trước khi người kế tiếp đánh hoặc bốc để bắt Emma bốc 2 lá. Hô sai thì bạn bốc 2 lá.',
        en: 'Emma has one card and hasn’t called. Tap <b>UNO!</b> before the next player plays or draws to make Emma draw two. A false call costs you two cards.'
      },
      {
        when: v => v.turn === v.me && !Object.keys(v.owe || {}).length && v.hand.length === 2,
        do: '.hc[data-c="g3a"]',
        vi: 'Emma bị bắt nên bốc thêm 2 lá, giờ có 3 lá. Tới lượt bạn. Chạm <b>Xanh lá 3</b>.',
        en: 'You caught Emma. She drew two and now has three cards. Your turn. Tap <b>Green 3</b>.'
      },
      {
        do: '[data-act="un-play"]',
        vi: 'Bấm <b>Đánh</b>. Đánh xong bạn chỉ còn 1 lá, nhớ hô <b>Unô!</b> liền.',
        en: 'Tap <b>Play</b>. You’ll have one card left, so get ready to call <b>UNO!</b> right away.'
      },
      {
        when: v => v.unoOpen === v.me,
        do: '[data-act="un-uno"]',
        vi: 'Bạn còn 1 lá. Bấm <b>Unô!</b> ngay. Trước khi Mít đánh hoặc bốc, ai cũng có thể bắt bạn bốc 2 lá nếu bạn chưa hô.',
        en: 'One card left. Tap <b>UNO!</b> now. Until Mít plays or draws, anyone can catch you and make you draw two if you haven’t called.'
      },
      {
        at: '.hc[data-c="Fa"]',
        when: v => v.turn === v.me && v.hand.length === 1 && !v.unoOpen && !Object.keys(v.owe || {}).length,
        do: true, free: true,
        until: v => v.phase === 'over',
        auto: () => {
          const q = s => document.querySelector(s);
          const c = q('.hc[data-c="Fa"]'); if (c && !c.classList.contains('sel')) c.click();
          const p = q('[data-act="un-play"]'); if (p) p.click();
          const col = q('[data-act="un-color"]'); if (col) col.click();
        },
        also: '[data-act="un-play"]', vi: 'Bạn đã hô kịp. <b>Wild +4</b> làm người sau bốc 4 lá và mất lượt. Đánh làm lá cuối cũng vậy. Chạm lá này, bấm <b>Đánh</b>, chọn màu nào cũng được.',
        en: 'You called in time. <b>Wild +4</b> makes the next player draw four and skip a turn. It works even as your last card. Tap it, tap <b>Play</b> and pick any colour.'
      }
    ],
    win: {
      vi: 'Bạn hết bài trước nên được 172 điểm. Emma mất 11, Huy mất 66, Mít mất 95, tính luôn 4 lá Mít vừa bốc do Wild +4.',
      en: 'You went out first and won 172 points. Emma lost 11, Huy lost 66 and Mít lost 95, including the four cards from your Wild +4.'
    },
    lose: {
      vi: 'Người khác hết bài trước nên bạn mất số điểm còn trên tay. Đánh mấy lá nhiều điểm trước và nhớ bấm Unô! khi còn 1 lá.',
      en: 'Someone else went out first, so you lost the points left in your hand. Play high-value cards early and tap UNO! when you have one card left.'
    }
  };
})();
