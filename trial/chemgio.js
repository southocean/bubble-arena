/* Ván nháp: Chém Gió. Round 1 teaches writing, 🎲, anonymous voting, Bão Gió and Trùng ý; Round 2 shows double points; Round 3 plays the Final with roses. */
(function () {
  const mkPrompt = (idx, by) => {
    const pr = window.ChemGio.PROMPTS[idx];
    return { text: pr[0], bot: [pr[1], pr[2]], by: by.slice(), ans: [null, null], flip: 0 };
  };
  const sendLine = (vi, en) => () => {
    const ta = document.getElementById('cg-ans'), b = document.querySelector('[data-act=cg-send]');
    if (!ta || !b) return;
    ta.value = typeof I18N !== 'undefined' && I18N.en ? en : vi;
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    b.click();
  };
  const toRound2 = (S, me) => {
    const g = S.cg, bots = S.players.map(p => p.name).filter(n => n !== me), now = Date.now();
    g.round = 2; g.stage = 'write'; g.beat = null; g.res = null; g.votes = {}; g.voters = []; g.gain = {};
    g.before = {}; S.players.forEach(p => { g.before[p.name] = p.score; });
    g.prompts = [mkPrompt(4, [bots[0], bots[2]]), mkPrompt(5, [me, bots[1]])];
    g.used.push(4, 5); g.order = [0, 1]; g.cur = 0;
    g.stageAt = now; g.deadline = now + 90000; S.seq++;
  };
  const toFinal = S => {
    const g = S.cg, pr = window.ChemGio.FINALS[0], now = Date.now();
    g.round = 3; g.stage = 'write'; g.beat = null; g.res = null; g.votes = {}; g.voters = []; g.gain = {};
    g.before = {}; S.players.forEach(p => { g.before[p.name] = p.score; });
    g.prompts = []; g.order = []; g.cur = 0; g.usedF.push(0);
    g.final = { text: pr[0], bot: pr.slice(1), ans: {}, order: [], roses: {}, sent: [], res: null, R: 0 };
    g.stageAt = now; g.deadline = now + 60000; S.seq++;
  };

  window.Trials.chemgio = {
    bots: 3, opts: { writeSec: 90, voteSec: 20 }, pace: 800,
    setup: (S, me, bots) => {
      const g = S.cg, now = Date.now();
      g.round = 1; g.stage = 'write'; g.beat = null; g.res = null; g.votes = {}; g.voters = []; g.gain = {};
      g.before = {}; S.players.forEach(p => { g.before[p.name] = 0; });
      g.prompts = [
        mkPrompt(2, [bots[0], bots[1]]),
        mkPrompt(0, [me, bots[2]]),
        mkPrompt(3, [bots[1], bots[2]]),
        mkPrompt(1, [me, bots[0]])
      ];
      g.used = [0, 1, 2, 3]; g.order = [0, 1, 2, 3]; g.cur = 0; g.pairs = {};
      g.prompts.forEach(pr => { g.pairs[pr.by.slice().sort().join('|')] = 1; });
      g.stageAt = now; g.deadline = now + 90000;
    },
    bot: (S, name, me) => {
      const g = S.cg; if (!g || g.beat) return null;
      const bots = S.players.map(p => p.name).filter(n => n !== me);
      if (g.stage === 'write' && g.round === 1) {
        const pr = g.prompts[2], k = pr && pr.by.indexOf(name);
        if (k >= 0 && !pr.ans[k]) return { type: 'answer', p: 2, text: pr.bot[0] };
      }
      if (g.stage === 'vote') {
        const pr = g.prompts[g.order[g.cur]], k = pr && pr.by.indexOf(me);
        if (k >= 0 && g.voters.indexOf(name) >= 0 && !(name in g.votes)) return { type: 'vote', pick: pr.flip ? 1 - k : k };
      }
      if (g.stage === 'fvote' && g.final) {
        const f = g.final; if (f.sent.indexOf(name) >= 0) return null;
        const mine = f.roses[name] || [], meIdx = f.order.indexOf(me);
        if (meIdx >= 0 && mine.indexOf(meIdx) < 0) return { type: 'rose', i: meIdx };
        if (mine.length < f.R) {
          const other = bots[(bots.indexOf(name) + 1) % bots.length], oi = f.order.indexOf(other);
          if (oi >= 0 && mine.indexOf(oi) < 0) return { type: 'rose', i: oi };
        }
        return { type: 'send' };
      }
      return null;
    },
    tips: [
      { vi: '<b>Mục tiêu:</b> viết câu trả lời bá đạo nhất để cả phòng cười và bầu chọn. Ai nhiều điểm nhất sau 3 vòng thắng.',
        en: '<b>The goal:</b> write the funniest answers so the room votes for you. Most points after 3 rounds wins.' },
      { at: '.cg-qcard',
        vi: 'Vòng 1, bạn có <b>2 câu hỏi</b>. Mỗi câu có thêm một người trả lời. Lát nữa cả phòng sẽ bầu xem câu nào hay hơn.',
        en: 'You get <b>2 prompts</b> in Round 1. One other player answers each one. The room then votes for the funnier answer.' },
      { do: '[data-act=cg-dice]',
        vi: 'Mỗi câu trả lời dài tối đa 60 ký tự. Bấm <b>🎲 Bí quá</b> để máy gợi ý một câu.',
        en: 'Each answer can be up to 60 characters. Tap <b>🎲 Stuck</b> to get a suggested answer.' },
      { when: v => v.stage === 'write' && v.round === 1 && !document.querySelector('[data-act=cg-send][data-empty]'),
        do: '[data-act=cg-send]',
        vi: 'Máy điền sẵn câu trả lời rồi. Bấm <b>✍️ Gửi</b> để chốt câu đầu. Gửi rồi là hết sửa được nha.',
        en: 'The suggestion is in the box. Tap <b>✍️ Send</b> to submit your first answer. Once you send it, you can’t edit it.' },
      { when: v => v.stage === 'write' && v.round === 1 && (v.mine || []).filter(x => !x.ans).length === 1,
        at: '.cg-in, [data-act=cg-send]', do: true, free: true,
        until: v => v.stage !== 'write' || v.beat || !(v.mine || []).some(x => !x.ans),
        auto: sendLine('Phở Tái Không Tồn Tại', 'Pho That Never Existed'),
        vi: 'Đã gửi câu đầu. Câu hai: <b>tên quán phở nghe là biết không nên ăn</b>. Hai câu chung đồng hồ, hết giờ máy điền giùm. Gõ rồi bấm <b>✍️ Gửi</b>.',
        en: 'First answer sent. Next: <b>a pho shop you’d never eat at</b>. Both share one timer; blanks get filled in. Type a name and tap <b>✍️ Send</b>.' },
      { when: v => v.stage === 'vote' && v.round === 1 && v.match && v.match.canVote,
        do: '.cg-bub.can.b0',
        also: '.cg-bub.can', vi: '<b>Đối đầu!</b> Hai câu đều giấu tên. Chạm “Bánh quy Cosy” để bầu. Muốn đổi thì chạm câu kia trước khi đủ phiếu hoặc hết giờ.',
        en: '<b>Duel!</b> Both names are hidden. Tap “A Cosy biscuit” to vote. You can switch until everyone votes or time runs out.' },
      { when: v => v.stage === 'show' && v.round === 1 && v.match && v.match.k === 0,
        at: '.cg-bub.b0', after: 4600,
        vi: 'Bạn vừa bầu cho câu này. Người viết được <b>100 điểm mỗi phiếu</b>. Ai nhiều phiếu hơn được thêm 100. Hoà thì chỉ tính điểm từng phiếu.',
        en: 'You voted for this answer. Its author gets <b>100 points per vote</b>. The winner gets 100 more. In a tie, both keep just their vote points.' },
      { when: v => v.stage === 'vote' && v.round === 1 && v.match && v.match.ans.some(a => a.mine),
        at: '.cg-bub.mine',
        vi: 'Tới câu của bạn rồi! Hai người viết không được bầu. Mấy người còn lại sẽ chọn câu họ thích hơn.',
        en: 'Your answer is up! Neither author can vote. Everyone else picks the answer they like better.' },
      { when: v => v.stage === 'show' && v.round === 1 && v.match && v.match.res && v.match.res.sweep,
        at: '.cg-bub.mine', after: 4600,
        vi: '<b>Bão Gió!</b> Bạn ăn trọn 2 phiếu, được 200 điểm, thêm 100 vì thắng và 250 vì lấy hết phiếu. Tổng cộng <b>550 điểm</b>!',
        en: '<b>Gale!</b> You got both votes. That’s 200 for the votes, 100 for winning and 250 for taking every vote. <b>550 points</b> in all!'  },
      { when: v => v.stage === 'show' && v.round === 1 && v.match && v.match.res && v.match.res.jinx,
        at: '.cg-mid.show', after: 1500,
        also: '.cg-bub', vi: '<b>Trùng ý!</b> Máy bỏ qua dấu, chữ hoa, dấu câu và khoảng trắng. Hai câu vẫn giống nhau thì khỏi bầu, cả hai đều 0 điểm.',
        en: '<b>Same Thought!</b> The game ignores accents, case, punctuation and spaces. If the answers match, there’s no vote and both score zero.' },
      { when: v => v.stage === 'board' && v.round === 1,
        at: '.cg-board li.me', after: 3400,
        go: toRound2,
        vi: 'Đây là tổng điểm của bạn sau vòng 1. <b>Vòng 2</b> tính gấp đôi. Mỗi phiếu 200 điểm, thắng thêm 200, Bão Gió thêm 500.',
        en: 'Here’s your total after Round 1. <b>Round 2</b> doubles the points. Each vote earns 200, a win adds 200 and a Gale adds 500.' },
      { when: v => v.stage === 'write' && v.round === 2 && (v.mine || []).some(x => !x.ans),
        at: '.cg-in, [data-act=cg-send]', do: true, free: true,
        until: v => v.stage !== 'write' || v.beat || !(v.mine || []).some(x => !x.ans),
        auto: sendLine('Bánh tráng trộn ba túi tương ớt', 'Rice paper salad with triple chili sauce'),
        vi: '<b>Vòng 2</b> chơi thật có 2 câu, ván nháp 1 câu: <b>món ăn vặt cổng trường đáng được UNESCO công nhận</b>. Gõ rồi bấm <b>✍️ Gửi</b>.',
        en: 'A real <b>Round 2</b> has 2 prompts. Practice has one: <b>a school-gate snack that deserves UNESCO status</b>. Type it and tap <b>✍️ Send</b>.' },
      { when: v => v.stage === 'board' && v.round === 2,
        at: '.cg-board li.me', after: 3400,
        go: toFinal,
        vi: 'Đây là tổng điểm sau 2 vòng. Tới <b>👑 Chung kết</b>, cả phòng trả lời chung một câu rồi tặng hoa cho những câu mình thích.',
        en: 'Here’s your total after 2 rounds. In the <b>👑 Final</b>, everyone answers the same prompt and gives roses to their favourites.' },
      { when: v => v.stage === 'write' && v.round === 3 && (v.mine || []).some(x => !x.ans),
        at: '.cg-in, [data-act=cg-send]', do: true, free: true,
        until: v => v.stage !== 'write' || v.beat || !(v.mine || []).some(x => !x.ans),
        auto: sendLine('Chủ nhà mất tích cùng nồi lẩu', 'Host vanishes with the hotpot'),
        vi: 'Thử đặt tít báo cho buổi tụ tập tối nay rồi bấm <b>✍️ Gửi</b>.',
        en: 'Write a headline about tonight’s get-together and tap <b>✍️ Send</b>.' },
      { when: v => v.stage === 'fvote' && v.final && !v.final.sent && !(v.final.myRoses || []).length,
        do: 'button.cg-fans.can:nth-of-type(1)',
        vi: 'Bàn 4 người, bạn có <b>2 bông hồng</b>. Bàn 3 người có 1 bông, từ 5 người có 3 bông mỗi người. Chạm câu này để tặng bông đầu.',
        en: 'With 4 players, you get <b>2 roses</b> each. With 3 players you get 1 each, and with 5 or more you get 3 each. Tap here to give your first rose.' },
      { when: v => v.stage === 'fvote' && v.final && !v.final.sent && (v.final.myRoses || []).length === 1,
        do: 'button.cg-fans.can:nth-of-type(2)',
        vi: 'Bạn đã tặng 1 bông. Mỗi câu chỉ nhận được 1 bông từ bạn, và bạn không được tự tặng. Chạm câu này để tặng bông thứ hai.',
        en: 'You’ve placed one rose. You can give each answer only one, and you can’t give yourself a rose. Tap here to place the second.' },
      { when: v => v.stage === 'fvote' && v.final && !v.final.sent && (v.final.myRoses || []).length >= v.final.R,
        do: '[data-act=cg-sendr]:not(:disabled)',
        vi: 'Bạn đã chọn đủ 2 câu. Khi chơi thật, chạm lại câu đã chọn để lấy hoa về. Giờ bấm <b>🌹 Tặng hoa</b> để chốt.',
        en: 'Both roses are placed. In a real game, tap a selected answer again to take a rose back. Now tap <b>🌹 Give roses</b> to lock in.' },
      { when: v => v.stage === 'fshow' && v.final && v.final.res,
        at: '.cg-fans.mine', after: 7400,
        vi: 'Mỗi bông bạn nhận được <b>200 điểm</b>. Nhiều hoa nhất thêm 300. Hoà nhất thì chỉ câu tự gõ được thưởng, câu 🎲 để nguyên hay ⏰ hết giờ thì không.',
        en: 'Each rose earns you <b>200 points</b>. Most roses adds 300. In a tie, only typed answers get it, not untouched 🎲 or ⏰ ones.' }
    ],
    win: { vi: 'Bạn là Vua Chém Gió vì có tổng điểm cao nhất sau 3 vòng. Ai bằng điểm nhất thì cùng thắng.',
      en: 'You’re the Quiplash King! You had the highest total after 3 rounds. Everyone tied for first wins.' },
    lose: { vi: 'Sau 3 vòng, có người nhiều điểm hơn bạn nên bạn thua. Vòng 2 tính điểm gấp đôi, còn mỗi bông hồng ở chung kết được 200 điểm.',
      en: 'You lost because someone scored more over 3 rounds. Round 2 is worth double, and each rose you receive in the Final earns 200 points.' }
  };
})();
