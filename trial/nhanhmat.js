/* Ván nháp: Nhanh Mắt. Short 5-card Gom bài race: tap your card, tap the centre card, wrong tap freeze + steal, free race, last card win. */
(function () {
  const planBot = (g, b, at) => {
    const t = g.piles[b][g.piles[b].length - 1];
    g.plan[b] = { at, sym: window.NhanhMat.shared(t, g.centre)[0], c: g.centre, t };
  };
  window.Trials.nhanhmat = {
    bots: 2, opts: { mode: 'gom' }, realtime: true, pace: 1200,
    setup(S, me, bots) {
      const g = S.nm, now = Date.now();
      // 8 unique cards from the order-5 projective plane:
      // shared(0,5)='bong', shared(5,1)='meo', shared(1,6)='co4la' ('denlong' on 1, not on 6)
      g.piles[me] = [0]; g.piles[bots[0]] = [10]; g.piles[bots[1]] = [15];
      g.centre = 5; g.deck = [22, 18, 6, 1];
      g.stage = 'race'; g.round = 1; g.flipAt = now; g.stageAt = now; g.deadline = null;
      g.frozen = {}; g.last = null; g.wins = []; g.misses = {}; g.final = false; g.plan = {};
      S.players.forEach(p => { g.misses[p.name] = 0; g.dealt[p.name] = 1; });
      bots.forEach(b => planBot(g, b, now + 60000));
    },
    tips: [
      { vi: '<b>Mục tiêu:</b> tìm nhanh hình giống nhau giữa lá của bạn và lá giữa bàn. Ai gom được nhiều lá nhất khi hết bài là thắng.',
        en: '<b>The goal:</b> spot the picture shared by your card and the middle card. Collect the most cards by the end to win.' },
      { at: '.nm-mycard',
        vi: 'Đây là lá của bạn, gồm 6 hình. Hai lá bất kỳ luôn có <b>đúng một hình giống nhau</b>, dù to nhỏ hay xoay ngược.',
        en: 'Your card has 6 pictures. Any two cards always share <b>exactly one match</b>, even if resized or rotated.' },
      { at: '.nm-mid',
        vi: 'Đây là lá giữa bàn. Ai cũng chơi cùng lúc, mỗi người so lá của mình với lá này. Ai chạm đúng hình giống nhau trước thì gom được lá này.',
        en: 'Everyone plays at once. Compare your own card with this middle card. The first person to tap their match takes the middle card.' },
      { do: '.nm-mycard [data-nm-sym="bong"]', until: v => v.stage === 'won' && v.last && v.last.who === v.me,
        vi: 'Hai lá đều có <b>Quả bóng</b>. Chạm Quả bóng trên lá của bạn.',
        en: 'Both cards have the <b>Ball</b>. Tap it on yours.' },
      { when: v => v.stage === 'race' && v.round >= 2, after: 500, at: '.nm-me',
        vi: 'Bạn gom được <b>1 lá</b>. Lá vừa gom thành lá mới của bạn. Giữa bàn đã lật lá khác lên.',
        en: 'You collected <b>1 card</b>. It’s now your card, and a new card has flipped over in the middle.' },
      { do: '.nm-ccard [data-nm-sym="meo"]', until: v => v.stage === 'won' && v.last && v.last.who === v.me,
        vi: 'Bạn chạm ở <b>lá nào cũng được</b>. Lần này chạm <b>Con mèo</b> ngay trên lá giữa bàn nhé.',
        en: 'You can tap <b>either card</b>. This time, tap the <b>Cat</b> right on the middle card.' },
      { when: v => v.stage === 'race' && v.round >= 3, after: 500, do: '.nm-mycard [data-nm-sym="denlong"]', until: v => v.myFrozen > 0,
        vi: 'Chạm đúng Con mèo, bạn gom được 2 lá rồi. Giờ thử chạm sai vào <b>Đèn lồng</b>. Lá giữa bàn không có hình này.',
        en: 'The Cat got you your second card. Now try a wrong tap. Tap the <b>Lantern</b>. It’s missing from the middle card.' },
      { when: v => v.myFrozen > 0, at: '.nm-s.miss',
        vi: 'Chạm sai nên bạn bị <b>khựng 1 giây</b>. Trong lúc đó, bạn không chạm được hình nào, còn người khác vẫn có thể gom lá giữa bàn.',
        en: 'That wrong tap <b>froze you for 1 second</b>. You can’t tap any pictures while frozen, but everyone else can still take the middle card.',
        go(S, me) {
          const g = S.nm, now = Date.now(), others = S.players.filter(p => p.name !== me);
          others.forEach((p, i) => planBot(g, p.name, now + (i === 0 ? 350 : 90000)));
        } },
      { when: v => v.stage === 'race' && v.round >= 4, after: 500, at: '.nm-side.l .nm-seat',
        vi: 'Người bên trái vừa gom được <b>1 lá</b> lúc bạn khựng. Bạn vẫn giữ 2 lá. Hai bên bàn là số lá mỗi người kia đã gom.',
        en: 'The player on the left took <b>1 card</b> while you were frozen. You still have 2. Each opponent’s total is beside their picture.' },
      { at: '.nm-mode',
        vi: '<b>Còn 1 lá</b> là còn 1 lá chưa lật, chưa tính lá giữa bàn. Chơi hết, ai gom nhiều nhất thì thắng. Bằng nhau ở hạng nhất thì hòa.',
        en: 'There’s <b>1 card left</b> to flip, plus the one in the middle. Whoever collects the most wins. Players tied for first share the win.' },
      { vi: 'Giờ bạn tự tìm hình giống nhau trên hai lá rồi chạm trước mọi người.',
        en: 'Find the match on your own and tap it before anyone else does.' },
      { when: v => v.stage === 'race' && v.deckLeft === 0, after: 500, at: '.nm-mid .nm-ccard',
        vi: '<b>Lá cuối!</b> Gom được lá giữa bàn này là bạn nhiều lá nhất, thắng ván.',
        en: '<b>Last card!</b> The middle card gives you the most cards, so you win.',
        go(S, me) {
          const g = S.nm, now = Date.now();
          planBot(g, me, now + 700);
          S.players.filter(p => p.name !== me).forEach((p, i) => planBot(g, p.name, now + 6000 + i * 1200));
        } }
    ],
    win: {
      vi: 'Bạn gom được nhiều lá nhất. Ai bằng bạn thì cùng hạng nhất, ai gom ít hơn thì thua.',
      en: 'You collected the most cards. Anyone tied with you shares first place. Anyone with fewer cards loses.'
    },
    lose: {
      vi: 'Bạn gom ít lá hơn người dẫn đầu nên thua. Ai gom nhiều nhất thì thắng, bằng nhau ở hạng nhất thì hòa.',
      en: 'You lost because you collected fewer cards than the leader. Whoever collects the most wins. Players tied for first share the win.'
    }
  };
})();
