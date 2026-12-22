/* Ván nháp: Câu Chốt. Round 1 you play a 1-blank card and win +1; Round 2 you are the Judge; Round 3 jumps to match point (4/5) with a 2-blank prompt to win. */
(function () {
  const isEn = () => typeof I18N !== 'undefined' && !!I18N.en;
  const deck = () => window.CauChot.DECK[isEn() ? 'safe' : 'viSafe'];

  window.Trials.cauchot = {
    bots: 3, opts: { target: 5, deck: isEn() ? 'safe' : 'vi', pickSec: 75, judgeSec: 45 }, pace: 800,
    setup: (S, me, bots) => {
      const g = S.cc, D = deck(), now = Date.now();
      const p1 = D.prompts.filter(t => window.CauChot.blanks(t) === 1);
      if (!isEn()) {
        const i = p1.findIndex(t => t.startsWith('Thứ khiến người Việt ở Thụy Điển'));
        if (i > 0) p1.unshift(p1.splice(i, 1)[0]);
      }
      const pool = D.answers.slice();
      S.players.forEach(p => { p.hand = pool.splice(0, 7); p.score = 0; p.chips = 0; p.swapped = false; });
      g.aPile = pool; g.pPile = p1.slice(1);
      g.round = 1; g.judge = bots[2]; g.prompt = p1[0]; g.n = 1;
      g.plays = {}; g.order = []; g.win = null; g.beat = null; g.pick = null;
      g.stage = 'pick'; g.stageAt = now; g.deadline = now + 75000;
    },
    bot: (S, name, me) => {
      const g = S.cc; if (!g || g.beat) return null;
      if (g.stage === 'judge' && name === g.judge) {
        const i = g.order.indexOf(me);
        if (i >= 0) return { type: 'crown', i };
      }
      return null;
    },
    tips: [
      { vi: 'Mỗi vòng, <b>Giám khảo</b> chọn câu mắc cười nhất. Ai ghép câu đó được <b>1 điểm</b>. Ai đủ <b>5 điểm</b> trước thì thắng.',
        en: 'Each round, the <b>Judge</b> picks the funniest answer. Whoever played it gets <b>1 point</b>. First to <b>5 points</b> wins.' },
      { at: '.cc-pcard',
        vi: 'Đây là <b>lá đề</b>. Bạn và hai người chơi khác mỗi người có 7 lá để chọn ra một lá điền vào chỗ trống.',
        en: 'This red card is the <b>prompt</b>. You pick one of your 7 answer cards to fill the blank. The other two pick from theirs.' },
      { do: '.cc-acard[data-i="0"]',
        vi: 'Chạm lá này để thử ghép vào chỗ trống trên lá đề.',
        en: 'Tap this answer card to try it in the blank above.' },
      { at: '.cc-pcard',
        vi: 'Lá bạn chọn đã điền vào chỗ trống. Muốn sửa thì chạm lá khác.',
        en: 'Your answer now fills the blank. Tap another card to change it.' },
      { at: '.cc-swap',
        vi: 'Trước khi Chốt, bạn có thể bấm <b>Đổi hết bài</b> để lấy 7 lá mới. Mỗi ván chỉ được đổi một lần.',
        en: 'Before you lock in, you can tap <b>Swap my whole hand (once)</b> to get 7 new cards. You can only do this once per game.' },
      { do: '[data-act=cc-play]:not(:disabled)',
        vi: 'Bấm <b>🔒 Chốt</b> để gửi câu trả lời. Hết giờ mà chưa Chốt thì máy chọn bài ngẫu nhiên cho bạn.',
        en: 'Tap <b>🔒 Lock in</b> to submit your answer. If time runs out first, the game picks cards at random for you.' },
      { when: v => v.round === 1 && v.stage === 'judge',
        at: '.cc-play.mine',
        vi: 'Các câu đã được xáo trộn và <b>giấu tên</b>. Chỉ bạn thấy chữ “Của bạn” ở câu này. Giám khảo đọc từng câu rồi chọn câu mắc cười nhất.',
        en: 'The answers are shuffled and <b>anonymous</b>. Only you see “Yours” on this one. The Judge reads them aloud and picks the funniest.' },
      { when: v => v.round === 1 && v.stage === 'show',
        at: '.cc-play.win', after: 1500,
        vi: 'Giám khảo chọn câu của bạn nên bạn được <b>1 điểm</b>. Giờ mới thấy ai ghép câu nào. Qua vòng sau, mỗi người lại có đủ 7 lá.',
        en: 'The Judge picked your answer, so you get <b>1 point</b>. Now you can see who played what. Everyone starts the next round with 7 cards.' },
      { when: v => v.round === 2 && v.stage === 'pick' && v.judge === v.me,
        at: '.cc-jwait .cc-pcard',
        vi: 'Mỗi vòng tới lượt một người làm <b>Giám khảo</b>. Vòng này bạn chấm nên khỏi chọn bài. Đọc to lá đề rồi đợi ba người kia Chốt.',
        en: 'Players take turns as <b>Judge</b>. This round you judge, so you sit out of answering. Read the prompt aloud while the other three lock in.' },
      { when: v => v.round === 2 && v.stage === 'judge' && v.judge === v.me,
        do: '.cc-play[data-i="0"]',
        vi: 'Chạm câu này để đánh dấu. Cả bàn thấy bạn đang chỉ câu nào. Nếu hết giờ mà bạn chưa đánh dấu câu nào, máy chọn ngẫu nhiên.',
        en: 'Tap this answer to highlight it for everyone. If time runs out with nothing highlighted, the game picks a winner at random.' },
      { when: v => v.round === 2 && v.stage === 'judge' && v.judge === v.me,
        do: '[data-act=cc-crown]:not(:disabled)',
        vi: 'Bạn đã đánh dấu câu này. Bấm <b>👑 Chọn câu này</b> để người ghép câu đó được 1 điểm. Hết giờ thì câu đang đánh dấu cũng thắng.',
        en: 'You’ve highlighted an answer. Tap <b>👑 Crown this one</b> to give its player 1 point. If time runs out, the highlighted answer wins.' },
      { when: v => v.round === 2 && v.stage === 'show',
        at: '.cc-play.win', after: 1500,
        vi: 'Đây là câu bạn vừa chọn. Người ghép câu này được <b>1 điểm</b>. Làm Giám khảo thì bạn không được điểm vòng này.',
        en: 'Here’s the answer you picked. The player who submitted it gets <b>1 point</b>. As Judge, you score no points this round.' },
      { when: v => v.round === 2 && v.stage === 'show',
        at: '.cc-score',
        go: (S, me) => {
          const g = S.cc, winBy = g.win && g.win.by;
          S.players.forEach(p => { const sc = p.name === me ? 4 : p.name === winBy ? 3 : 2; p.score = sc; p.chips = sc; });
          const p2 = deck().prompts.find(t => window.CauChot.blanks(t) === 2);
          if (p2) g.pPile.push(p2);
          g.deadline = Date.now() + 1400; S.seq++;
        },
        vi: 'Bạn vẫn có <b>1/5</b> điểm. Để tập chơi vòng quyết định, mình sẽ chỉnh điểm cả bàn, cho bạn lên <b>4/5</b>.',
        en: 'Your score is still <b>1/5</b>. For practice, we’ll adjust everyone’s scores and put you at <b>4/5</b>, one point from winning.' },
      { when: v => v.round === 3 && v.stage === 'pick' && v.n === 2,
        at: '.cc-pcard',
        vi: 'Lá đề có <b>2 chỗ trống</b>. Lá bạn chạm trước điền vào ô đầu, lá chạm sau điền vào ô thứ hai. Thắng vòng này là đủ 5 điểm.',
        en: 'This prompt has <b>2 blanks</b>. The first card you tap fills the first blank, and the second fills the next. Win this round to reach 5 points.' },
      { when: v => v.round === 3 && v.stage === 'pick' && v.n === 2,
        do: '.cc-acard[data-i="0"]',
        vi: 'Chạm lá này cho chỗ trống số <b>1</b>.',
        en: 'Tap this card for blank <b>1</b>.' },
      { when: v => v.round === 3 && v.stage === 'pick' && v.n === 2,
        do: '.cc-acard[data-i="1"]',
        vi: 'Ô đầu đã có lá số 1. Chạm lá này để điền vào ô số <b>2</b>.',
        en: 'The first blank is filled. Tap this card for blank <b>2</b>.' },
      { when: v => v.round === 3 && v.stage === 'pick' && v.n === 2,
        do: '[data-act=cc-play]:not(:disabled)',
        vi: 'Bạn đã điền đủ hai chỗ trống. Bấm <b>🔒 Chốt</b> để gửi câu này. Nếu Giám khảo chọn câu của bạn, bạn được điểm thứ 5.',
        en: 'Both blanks are filled. Tap <b>🔒 Lock in</b> to submit your answer. If the Judge picks it, you get your fifth point.' }
    ],
    win: { vi: 'Giám khảo chọn câu bạn ghép từ hai lá. Bạn được thêm 1 điểm và đủ 5 điểm trước cả bàn.',
      en: 'The Judge picked your two-card answer. That earned you 1 more point and made you the first to reach 5.' },
    lose: { vi: 'Người khác đủ 5 điểm trước bạn nên bạn thua ván này.',
      en: 'Another player reached 5 points before you, so you lost the game.' }
  };
})();
