/* Ván nháp: Đồng Tâm. Three-stage cooperative run: sync & clean Màn 1, crack + bell vote + reward on Màn 2, free play Màn 3 win. */
(function () {
  function stageDeal(S, me, level, hands) {
    const g = S.dt, now = Date.now(), others = S.players.map(p => p.name).filter(n => n !== me);
    g.level = level; g.pile = []; g.top = 0; g.out = []; g.perfect = true;
    g.fail = null; g.reward = null; g.votes = {}; g.calmBy = null; g.calmCards = null;
    g.hands[me] = hands[0].slice();
    others.forEach((b, i) => { g.hands[b] = hands[i + 1].slice(); });
    g.stage = 'sync'; g.sync = []; g.stageAt = now; g.deadline = now + window.DongTam.SYNC_MS; g.lastAt = null; g.plan = {};
    others.forEach((b, i) => { g.plan[b] = { at: now + 450 + i * 300, type: 'ready' }; });
  }
  const meReady = v => v.stage !== 'sync' || !!(v.players.find(p => p.name === v.me) || {}).ready;

  window.Trials.dongtam = {
    bots: 2, opts: { run: 'short' }, realtime: true, pace: 1200,
    setup(S, me) {
      S.dt.levels = 3;
      stageDeal(S, me, 1, [[14], [48], [79]]);
    },
    tips: [
      { vi: 'Cả bàn cùng đặt hết bài lên mặt hồ <b>từ nhỏ đến lớn</b>. Bài có số từ 1 tới 100. Không nói chuyện, không ra hiệu, không chia lượt.',
        en: 'Work together to play all your cards on the pond <b>from low to high</b>. Cards run from 1 to 100. No talking, no signals, no turns.' },
      { at: '.dt-top',
        vi: 'Ván nháp có <b>3 màn</b>. Cả bàn xài chung <b>3 sen</b> và <b>1 chuông</b>. Mỗi sen là 1 mạng. Hết sen là cả bàn thua.',
        en: 'There are <b>3 stages</b> in practice. The team shares <b>3 lotus</b> and <b>1 bell</b>. Each lotus is a life. Run out and everyone loses.' },
      { do: '.dt-big.sync', until: meReady,
        vi: 'Chạm lá <b>14</b> để báo sẵn sàng. Lá này vẫn trên tay bạn. Khi đủ người hoặc hết giờ, màn chơi sẽ đếm ngược 3 · 2 · 1.',
        en: 'Tap <b>14</b> to say you’re ready. It stays in your hand. The countdown starts when everyone is ready or time runs out.' },
      { when: v => v.stage === 'play' && v.level === 1, at: '.dt-pile',
        vi: 'Đếm xong rồi. Mỗi người có 1 lá. Ai thấy lá mình nhỏ nhất bàn thì đặt lên <b>mặt hồ</b> trước. Bạn đâu có biết người khác cầm số mấy.',
        en: 'The countdown is over. You each have one card. Whoever thinks they have the lowest card can play it here on the <b>pond</b>. Other hands are hidden.' },
      { do: '.dt-big.can', until: v => v.pileN >= 1,
        vi: 'Chạm lá <b>14</b> để đặt lên mặt hồ. Bạn chỉ đặt được <b>lá nhỏ nhất</b> trên tay mình.',
        en: 'Tap <b>14</b> to lay it on the pond. You can only ever play your <b>lowest card</b>.',
        go(S, me) {
          const g = S.dt, now = Date.now(), others = S.players.map(p => p.name).filter(n => n !== me);
          if (g.stage === 'play' && g.level === 1) {
            if (g.hands[others[0]] && g.hands[others[0]].length) g.plan[others[0]] = { at: now + 800, type: 'play', c: g.hands[others[0]][0] };
            if (g.hands[others[1]] && g.hands[others[1]].length) g.plan[others[1]] = { at: now + 2200, type: 'play', c: g.hands[others[1]][0] };
          }
        } },
      { when: v => v.stage === 'clear' && v.level === 1, after: 1100, at: '.dt-clear',
        vi: '<b>Hoàn hảo!</b> Sau lá của bạn, hai người kia lần lượt đặt bài đúng thứ tự. Cả bàn qua màn mà không mất sen.',
        en: '<b>Perfect!</b> The other two players followed your card in order. Everyone cleared the stage without losing a lotus.',
        go(S, me) { stageDeal(S, me, 2, [[25, 68], [18, 52], [41, 86]]); } },
      { when: v => v.stage === 'sync' && v.level === 2, do: '.dt-big.sync', until: meReady,
        vi: 'Màn 2, mỗi người 2 lá. Lá nhỏ nhất của bạn hiện to bên trái. Chạm <b>25</b> để báo sẵn sàng, chưa đặt bài nha.',
        en: 'Stage 2 gives you two cards each. Your lowest card is the big one on the left. Tap <b>25</b> to get ready. It stays in your hand.' },
      { when: v => v.stage === 'play' && v.level === 2 && v.pileN === 0, do: '.dt-big.can', until: v => v.stage === 'fail',
        vi: 'Đặt vội quá thì sao? Thử đặt ngay lá <b>25</b> dù có thể ai đó đang cầm số nhỏ hơn.',
        en: 'What happens if you play too soon? Tap <b>25</b> now, even though someone else might have a lower card.' },
      { when: v => v.stage === 'fail', after: 1100, at: '.dt-fail',
        vi: '<b>Vỡ nhịp!</b> Bạn đặt 25 khi Mít còn <b>18</b>. Bỏ ngửa hết các lá nhỏ hơn 25. Dù bỏ mấy lá, cả bàn chỉ mất 1 sen. Còn 2 sen, chơi tiếp.',
        en: '<b>Out of sync!</b> You played 25 while Mít still had <b>18</b>. All lower cards go out face up. The team loses just 1 lotus, no matter how many cards go. 2 left.' },
      { when: v => v.stage === 'play' && v.level === 2 && v.pileN >= 1 && v.calm > 0, do: '.dt-bellbtn', until: v => v.stage === 'vote',
        vi: 'Còn bài trên tay mới gõ chuông được. Bấm <b>Gõ chuông</b> để hỏi cả bàn có chịu bỏ ngửa mỗi người 1 lá nhỏ nhất không.',
        en: 'You can only ring while you have cards. Tap <b>Ring bell</b> to ask everyone to drop their lowest card face up.',
        go(S, me) {
          const g = S.dt, now = Date.now(), others = S.players.map(p => p.name).filter(n => n !== me);
          others.forEach((b, i) => { g.plan[b] = { at: now + 550 + i * 450, type: 'vote', yes: true }; });
        } },
      { when: v => v.stage === 'vote', at: '.dt-vote',
        vi: 'Bạn gõ nên đã có dấu ✓, bấm <b>Thôi</b> là rút lại. Người khác gõ thì bạn bấm <b>Đồng ý</b> hoặc <b>Thôi</b>. Chỉ cần một người bấm Thôi hoặc hết giờ là huỷ, không tốn chuông.',
        en: 'Your ✓ is automatic; <b>Nope</b> takes it back. If someone else rings, tap <b>Agree</b> or <b>Nope</b>. One Nope or a timeout cancels the vote without spending a bell.' },
      { when: v => v.stage === 'calm', after: 1100, at: '.dt-calmshow',
        vi: '<b>Chuông vang!</b> Cả bàn đồng ý nên tốn 1 chuông, không mất sen. Huy bỏ 41, Mít bỏ 52, bạn bỏ 68. Trên mặt hồ vẫn là 25.',
        en: '<b>Bell rings!</b> Everyone agreed, so the team spent 1 bell and lost no lotus. Huy dropped 41, Mít dropped 52 and you dropped 68. The pond stays at 25.' },
      { when: v => v.stage === 'clear' && v.level === 2, after: 1200, at: '.dt-clear',
        vi: 'Qua màn 2, cả bàn được thêm <b>1 chuông</b>. Màn 3 là màn cuối của ván nháp. Qua màn cuối là thắng luôn, không có thưởng thêm.',
        en: 'Clearing stage 2 earned the team <b>1 bell</b>. Stage 3 is the final stage in practice. Clear it and you win. There’s no final-stage reward.',
        go(S, me) { stageDeal(S, me, 3, [[8, 42, 76], [20, 54, 88], [31, 65, 98]]); } },
      { when: v => v.stage === 'sync' && v.level === 3, do: '.dt-big.sync', until: meReady,
        vi: '<b>Màn cuối!</b> Mỗi người 3 lá. Chạm lá <b>8</b> để báo sẵn sàng.',
        en: '<b>Final stage!</b> Three cards each. Tap <b>8</b> to get ready.' },
      { when: v => v.stage === 'play' && v.level === 3, at: '.dt-pile',
        vi: 'Nếu suốt <b>55 giây</b> không ai đặt bài, lá nhỏ nhất của cả bàn sẽ tự đặt lên mặt hồ. Cả bàn không mất sen.',
        en: 'If nobody plays for <b>55 seconds</b>, the lowest card anyone holds plays itself on the pond. Nobody loses a lotus.' },
      { when: v => v.stage === 'play' && v.level === 3, at: '.dt-mine',
        vi: 'Lá <b>8</b> nhỏ, bạn có thể đặt sớm. Lá sau càng cách xa số trên mặt hồ thì càng nên chờ lâu. Cả bàn hết bài mà còn sen là thắng.',
        en: '<b>8</b> is low, so try playing it early. The bigger the gap from the card on the pond, the longer you should wait. Empty every hand with lotus left to win.' }
    ],
    win: {
      vi: 'Cả bàn qua hết 3 màn mà vẫn còn sen nên cùng thắng. Hết sen là cả bàn thua.',
      en: 'You cleared all 3 stages with lotus left, so everyone wins. If you run out of lotus, everyone loses.'
    },
    lose: {
      vi: 'Cả bàn hết sen nên cùng thua. Muốn thắng, cả bàn phải qua hết 3 màn mà vẫn còn sen.',
      en: 'The team ran out of lotus, so everyone lost. To win, clear all 3 stages with at least 1 lotus left.'
    }
  };
})();
