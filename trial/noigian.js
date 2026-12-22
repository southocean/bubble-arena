/* Ván nháp: Nội Gián. Play as a Rebel: reject a suspect team, succeed Raid 1, suffer a Sabotage on Raid 2, read a Secret Letter to spot a Mole, lead a clean Raid 3, and win 3-1. */
(function () {
  const pickTeam = (g, want) => {
    if (g.team.length === want.length && want.every(x => g.team.indexOf(x) >= 0)) return { type: 'propose' };
    const bad = g.team.find(x => want.indexOf(x) < 0);
    if (bad) return { type: 'pick', who: bad };
    const add = want.find(x => g.team.indexOf(x) < 0);
    return add ? { type: 'pick', who: add } : null;
  };
  window.Trials.noigian = {
    bots: 4,
    opts: { letter: 1, talkSec: 0, voteSec: 0 },
    pace: 650,
    setup: (S, me, bots) => {
      const g = S.ng;
      g.roles = { [me]: 'nq', [bots[0]]: 'nq', [bots[1]]: 'ng', [bots[2]]: 'nq', [bots[3]]: 'ng' };
      g.lead = 2;
      g.ready = bots.slice();
    },
    bot: (S, name, me) => {
      const g = S.ng, [b0, b1, b2, b3] = S.players.map(p => p.name).filter(n => n !== me);
      if (g.stage === 'team') {
        if (g.mission === 0 && g.rejects === 0 && name === b1) return pickTeam(g, [b1, b3]);
        if (g.mission === 0 && g.rejects === 1 && name === b2) return pickTeam(g, [me, b2]);
        if (g.mission === 1 && name === b3) return pickTeam(g, [me, b0, b3]);
        if (g.mission === 3 && name === b0) return pickTeam(g, [me, b0, b2]);
      }
      if (g.stage === 'vote') {
        if (g.mission === 0 && g.rejects === 0) return { type: 'vote', yes: name === b1 || name === b3 };
        if (g.mission === 0 && g.rejects === 1) return { type: 'vote', yes: name !== b3 };
        if (g.mission === 1) return { type: 'vote', yes: name !== b2 };
        if (g.mission === 2) return { type: 'vote', yes: name !== b3 };
        if (g.mission === 3) return { type: 'vote', yes: name === b0 || name === b2 };
      }
      if (g.stage === 'mission') {
        if (g.mission === 1 && name === b3) return { type: 'play', card: 'p' };
        if (g.roles[name] === 'nq') return { type: 'play', card: 't' };
      }
      if (g.stage === 'letter' && name === b0 && !g.letterRead) return { type: 'read', who: b1 };
      return null;
    },
    tips: [
      { vi: 'Có tối đa 5 phi vụ. <b>Nghĩa Quân</b> thắng nếu 3 phi vụ thành công. <b>Nội Gián</b> thắng nếu 3 phi vụ thất bại hoặc cả bàn bác 5 đội liên tiếp.',
        en: 'There are up to 5 raids. <b>Rebels</b> win if 3 succeed. <b>Moles</b> win if 3 fail or the table rejects 5 teams in a row.' },
      { at: '.ng-holdbtn',
        vi: 'Giữ nút <b>Vai</b> để xem phe mình. Bạn là <b>Nghĩa Quân</b>, chưa biết ai cùng phe. Bàn 5 người có 2 Nội Gián biết mặt nhau.',
        en: 'Hold <b>Role</b> to see your side. You’re a <b>Rebel</b>. You don’t know your teammates yet. The 2 Moles at this table of 5 know each other.' },
      { do: '[data-act="ng-ready"]',
        vi: 'Bấm <b>Đã xem</b> để bắt đầu. Người cầm đồng xu <b>Chỉ Huy</b> sẽ chọn đội đi Phi vụ 1.',
        en: 'Tap <b>Seen</b> to start. Whoever holds the <b>Commander</b> coin picks the team for Raid 1.' },
      { do: '[data-act="ng-vote"][data-y="0"]', when: v => v.stage === 'vote' && v.mission === 0 && v.rejects === 0,
        vi: 'Bạn không có trong đội nhưng vẫn được bỏ phiếu. Cả bàn chọn kín rồi cùng lật phiếu. Bấm <b>Không</b> nếu bạn nghi đội này.',
        en: 'You’re off the team, but you still get a vote. Everyone votes in secret, then all votes are revealed together. Tap <b>Nay</b> if you’re suspicious.' },
      { at: '.ng-rej', when: v => v.stage === 'team' && v.mission === 0 && v.rejects === 1,
        vi: '3 <b>Không</b>, 2 <b>Theo</b>. Đội bị bác, ô <b>Đéo</b> sáng lên. Hòa cũng bị bác. Người kế chọn lại. Bác 5 đội liền là Nội Gián thắng.',
        en: '3 <b>Nay</b>, 2 <b>Aye</b>. That’s one <b>Nope</b>. A tie also rejects the team. The next Commander picks again. Five Nopes in a row give the Moles the win.' },
      { do: '[data-act="ng-vote"][data-y="1"]', when: v => v.stage === 'vote' && v.mission === 0 && v.rejects === 1,
        vi: 'Chỉ Huy mới chọn bạn đi cùng. Bấm <b>Theo</b>. Nếu <b>Theo</b> nhiều hơn <b>Không</b>, đội được đi và số lần Đéo về 0.',
        en: 'The new Commander picked you. Tap <b>Aye</b>. If Aye gets more votes than Nay, the team goes and the Nope count resets to 0.' },
      { do: '.ng-mcard.t', when: v => v.stage === 'mission' && v.mission === 0 && v.onTeam && !v.myPlay,
        after: 1500,
        vi: 'Đội được duyệt rồi. Mỗi người trong đội nộp kín 1 thẻ. Nội Gián được chọn <b>Thành</b> hoặc <b>Phá</b>. Bạn là Nghĩa Quân, chỉ được chọn <b>Thành</b>. Chạm <b>Thành</b>.',
        en: 'Team approved. Each member plays 1 card in secret. Moles can play <b>Aid</b> or <b>Sabotage</b>. Rebels can only play <b>Aid</b>. Tap <b>Aid</b>.' },
      { do: '[data-act="ng-play"]:not([disabled])',
        vi: 'Bạn đã chọn Thành. Bấm <b>Nộp thẻ</b>. Thẻ sẽ lật từng lá, không hiện ai nộp lá nào.',
        en: 'You picked Aid. Tap <b>Hand in card</b>. The cards turn over one by one without showing who played each one.' },
      { at: '.ng-track', when: v => v.stage === 'vote' && v.mission === 1,
        after: 1500,
        vi: 'Phi vụ 1 thành công, mình dẫn 1–0. Dấu ✓ là thành công, hình bên dưới cho biết ai đã đi. Số 3 ở vòng kế là số người cần cho Phi vụ 2.',
        en: 'Raid 1 succeeded. We lead 1–0. The ✓ marks a success. The faces below show who went. The 3 in the next circle means Raid 2 needs 3 players.' },
      { do: '[data-act="ng-vote"][data-y="1"]',
        vi: 'Bạn có trong đội của Chỉ Huy mới. Bấm <b>Theo</b>. Nếu đội được duyệt, chọn <b>Thành</b> rồi bấm <b>Nộp thẻ</b> như hồi nãy.',
        en: 'The new Commander picked you. Tap <b>Aye</b>. If the team gets approved, pick <b>Aid</b> and tap <b>Hand in card</b> again.' },
      { at: '.ng-track', when: v => v.stage === 'letter' && v.mission === 2 && v.letterBy === v.me && !v.letterRead, after: 1500,
        vi: 'Phi vụ 2 thất bại, hòa 1–1. Chỉ cần 1 thẻ <b>Phá</b> là hỏng phi vụ. Riêng Phi vụ 4 ở bàn từ 7 người trở lên phải có 2 thẻ Phá mới hỏng.',
        en: 'Raid 2 failed. It’s 1–1. Just 1 <b>Sabotage</b> card makes a raid fail. The only exception is Raid 4 with 7 or more players, which takes 2.' },
      { do: '.ng-seat:nth-child(6)', when: v => v.stage === 'letter' && v.letterBy === v.me && !v.letterRead,
        vi: 'Nếu bật <b>Mật Thư</b>, sau Phi vụ 2 và 3, Chỉ Huy kế tiếp được xem phe của 1 người khác. Tới lượt bạn rồi. Chạm người vừa làm Chỉ Huy.',
        en: 'With <b>Secret Letter</b> on, the next Commander can check someone else’s side after Raids 2 and 3. You’re next. Tap the previous Commander.' },
      { do: '[data-act="ng-read"]:not([disabled])',
        vi: 'Bấm <b>Mở thư</b>. Chỉ bạn thấy người này thuộc phe nào. Cả bàn biết bạn đã chọn ai. Người đó không thể bị chọn để xem phe lần nữa.',
        en: 'Tap <b>Open letter</b>. Only you see their side. Everyone sees who you picked. Nobody can be checked twice.' },
      { at: '.ng-lread', when: v => v.stage === 'letter' && !!v.letterRead && v.letterBy === v.me,
        go: S => { S.ng.deadline = Date.now() + 600; },
        after: 1500,
        vi: 'Người này là <b>Nội Gián</b>. Giữ nút <b>Vai</b> để xem lại Mật Thư. Khi chọn đội cho Phi vụ 3, đừng chọn người này.',
        en: 'You found a <b>Mole</b>. Hold <b>Role</b> to check your Secret Letter again. Leave this player off your team for Raid 3.' },
      { do: '.ng-seat.me', when: v => v.stage === 'team' && v.mission === 2 && v.leader === v.me,
        vi: 'Bạn là <b>Chỉ Huy</b>. Phi vụ 3 cần 2 người. Bạn được chọn cả mình nữa. Chạm vào hình của bạn trước.',
        en: 'You’re the <b>Commander</b>. Pick 2 players for Raid 3. You can include yourself. Tap your own picture first.' },
      { do: '.ng-seat:nth-child(5)', when: v => v.stage === 'team' && v.mission === 2 && v.team.length === 1,
        vi: 'Còn thiếu 1 người. Chạm người đã đi Phi vụ 1 với bạn. Bạn ấy đã nộp Thành, nhưng vẫn có thể là Nội Gián.',
        en: 'One spot left. Tap your teammate from Raid 1. They played Aid, but they could still be a Mole.' },
      { do: '[data-act="ng-go"]:not([disabled])',
        vi: 'Đủ 2 người rồi. Bấm <b>Chốt đội</b>. Bạn cũng được bỏ phiếu cho đội mình chọn. Bấm <b>Theo</b>, rồi nộp <b>Thành</b> nếu đội được duyệt.',
        en: 'You’ve picked 2 players. Tap <b>Lock team</b>. You get to vote on your own team too. Tap <b>Aye</b>, then play <b>Aid</b> if the team is approved.' },
      { do: '[data-act="ng-vote"][data-y="1"]', when: v => v.stage === 'vote' && v.mission === 3,
        after: 1500,
        vi: 'Phi vụ 3 thành công, mình dẫn 2–1. Đội mới có bạn và không có Nội Gián bạn vừa tìm ra. Bấm <b>Theo</b> rồi nộp <b>Thành</b>. Thắng thêm 1 phi vụ là đủ.',
        en: 'Raid 3 succeeded. We lead 2–1. You’re on the new team and the Mole you found is out. Tap <b>Aye</b>, then play <b>Aid</b>. One more success wins the game.' }
    ],
    win: {
      vi: 'Nghĩa Quân thắng 3–1 nhờ 3 phi vụ thành công. Nội Gián thắng nếu 3 phi vụ thất bại hoặc cả bàn bác 5 đội liên tiếp.',
      en: 'The Rebels won 3–1 with 3 successful raids. The Moles win if 3 raids fail or the table rejects 5 teams in a row.'
    },
    lose: {
      vi: 'Nội Gián thắng khi 3 phi vụ thất bại hoặc cả bàn bác 5 đội liên tiếp. Nghĩa Quân cần 3 phi vụ thành công để thắng.',
      en: 'The Moles win if 3 raids fail or the table rejects 5 teams in a row. The Rebels need 3 successful raids to win.'
    }
  };
})();
