/* Ván nháp: Nỏ Thần. Play as Trong Thuy (Team Trieu): lead and sabotage Ring 1, watch the Golden Turtle give herself away through Nay votes and clean picks, then catch her in the Last Chance. */
(function () {
  const pickTeam = (g, want) => {
    if (g.team.length === want.length && want.every(x => g.team.indexOf(x) >= 0)) return { type: 'propose' };
    const bad = g.team.find(x => want.indexOf(x) < 0);
    if (bad) return { type: 'pick', who: bad };
    const add = want.find(x => g.team.indexOf(x) < 0);
    return add ? { type: 'pick', who: add } : null;
  };
  window.Trials.nothan = {
    bots: 4,
    opts: { roles2: 0, talkSec: 0, voteSec: 0 },
    pace: 600,
    setup: (S, me, bots) => {
      const g = S.nt;
      g.role = { [me]: 'tt', [bots[0]]: 'quan', [bots[1]]: 'gd', [bots[2]]: 'quan', [bots[3]]: 'rua' };
      g.side = { [me]: 'tr', [bots[0]]: 'al', [bots[1]]: 'tr', [bots[2]]: 'al', [bots[3]]: 'al' };
      g.lead = 0;
      g.ready = bots.slice();
    },
    bot: (S, name, me) => {
      const g = S.nt, [q1, gd, q2, rua] = S.players.map(p => p.name).filter(n => n !== me);
      if (g.stage === 'team') {
        if (g.mission === 1 && name === q1) return pickTeam(g, [q1, q2, rua]);
        if (g.mission === 2 && g.rejects === 0 && name === gd) return pickTeam(g, [gd, q2]);
        if (g.mission === 2 && g.rejects === 1 && name === q2) return pickTeam(g, [q1, q2]);
        if (g.mission === 3 && name === rua) return pickTeam(g, [q1, q2, rua]);
      }
      if (g.stage === 'vote') {
        if (g.mission === 0) return { type: 'vote', yes: name !== rua };
        if (g.mission === 1) return { type: 'vote', yes: name !== gd };
        if (g.mission === 2 && g.rejects === 0) return { type: 'vote', yes: name === gd };
        if (g.mission === 2 && g.rejects === 1) return { type: 'vote', yes: name !== gd };
        if (g.mission === 3) return { type: 'vote', yes: name !== gd };
      }
      if (g.stage === 'mission' && g.side[name] === 'al') return { type: 'play', card: 'x' };
      return null;
    },
    tips: [
      { vi: 'Có 5 vòng thành. <b>Triệu</b> phá được 3 vòng là thắng ngay. <b>Âu Lạc</b> xây được 3 vòng thì Triệu còn một cơ hội thắng nếu chỉ đúng <b>Rùa Vàng</b>.',
        en: 'There are 5 rings. <b>Trieu</b> wins as soon as 3 collapse. If <b>Au Lac</b> builds 3, Trieu has one last chance to win by finding the <b>Golden Turtle</b>.' },
      { at: '.nt-holdbtn',
        vi: 'Bạn là <b>Trọng Thủy</b>, phe Triệu. Giữ <b>Vai</b> để xem ai là Gián Điệp cùng phe. <b>Rùa Vàng</b> bên Âu Lạc biết cả hai bạn là phe Triệu.',
        en: 'You’re <b>Trong Thuy</b> on Team Trieu. Hold <b>Role</b> to see which player is your Spy teammate. Au Lac’s <b>Golden Turtle</b> knows you’re both on Team Trieu.' },
      { do: '[data-act="nt-ready"]',
        vi: 'Bấm <b>Đã xem</b> để bắt đầu. Bạn đang cầm ấn <b>Lạc Tướng</b>, chọn 2 người xây Vòng thành 1.',
        en: 'Tap <b>Seen</b> to start. You hold the <b>Lac Lord</b> token and pick 2 builders for Ring 1.' },
      { do: '.nt-seat.me', when: v => v.stage === 'team' && v.mission === 0 && v.leader === v.me,
        vi: 'Hãy trà trộn vào đội đầu tiên để phá! Chạm vào chính bạn trước.',
        en: 'Slip onto the first team to sabotage it! Tap yourself first.' },
      { do: '.nt-table > button.nt-seat:nth-of-type(2)', when: v => v.stage === 'team' && v.mission === 0 && v.team.length === 1,
        vi: 'Bạn đã có tên trong đội. Chạm người bên phải bạn để chọn thêm một người phe Âu Lạc.',
        en: 'You’re on the team. Tap the player on your right to add someone from Au Lac.' },
      { do: '[data-act="nt-go"]:not([disabled])',
        vi: 'Bấm <b>Chốt đội</b> để cả bàn bỏ phiếu duyệt.',
        en: 'Tap <b>Lock team</b> to put it to a vote.' },
      { do: '[data-act="nt-vote"][data-y="1"]', when: v => v.stage === 'vote' && v.mission === 0,
        vi: 'Cả bàn bỏ phiếu kín rồi lật cùng lúc. Hơn nửa chọn <b>Theo</b> thì đội được đi xây. Bấm <b>Theo</b> để duyệt đội mình.',
        en: 'Everyone votes in secret, then all votes are revealed together. More than half must vote <b>Aye</b> to approve the team. Tap <b>Aye</b>.' },
      { do: '.nt-mcard.p', after: 1500, when: v => v.stage === 'mission' && v.mission === 0 && v.onTeam && !v.myPlay,
        vi: 'Đội được duyệt rồi. Âu Lạc chỉ được <b>Xây</b>. Triệu được Xây hoặc <b>Phá</b>. Một thẻ Phá là đủ làm sụp vòng này. Chạm <b>Phá</b>.',
        en: 'Team approved. Au Lac can only <b>Build</b>. Trieu can Build or <b>Sabotage</b>. One Sabotage card brings down this ring. Tap <b>Sabotage</b>.' },
      { do: '[data-act="nt-play"]:not([disabled])',
        vi: 'Bạn đã chọn Phá. Bấm <b>Nộp thẻ</b>. Chỉ người trong đội mới nộp thẻ. Thẻ lật từng lá, chưa cho biết ai nộp lá nào.',
        en: 'You chose Sabotage. Tap <b>Hand in card</b>. Only team members play cards. They turn over one by one without showing who played which card.' },
      { at: '.nt-hist', after: 1500, when: v => v.stage === 'vote' && v.mission === 1,
        vi: 'Vòng 1 sụp vì có 1 thẻ Phá. Trong nhật ký, chỉ có một người sau dấu ✗ đầu tiên. Nhớ mặt người đó, họ đã bấm <b>Không</b>.',
        en: 'One Sabotage card brought down Ring 1. The face after the first ✗ in the log is the only player who voted <b>Nay</b>. Remember that face.' },
      { do: '[data-act="nt-vote"][data-y="0"]',
        vi: 'Đến lượt người kế bên làm Lạc Tướng. Đội Vòng 2 toàn phe Âu Lạc. Bạn vẫn được bỏ phiếu. Bấm <b>Không</b>.',
        en: 'The next player is now Lac Lord. Everyone on the Ring 2 team is from Au Lac. You still get a vote. Tap <b>Nay</b>.' },
      { do: '[data-act="nt-vote"][data-y="1"]', after: 1500, when: v => v.stage === 'vote' && v.mission === 2 && v.rejects === 0,
        vi: 'Đội vẫn được duyệt và xây xong Vòng 2. Hai phe hòa 1–1. Gián Điệp cùng phe tự đưa họ vào đội Vòng 3. Bấm <b>Theo</b>.',
        en: 'The team passed the vote and built Ring 2. It’s 1–1. Your Spy teammate picked a Ring 3 team that includes them. Tap <b>Aye</b>.' },
      { at: '.nt-rej', after: 1500, when: v => v.stage === 'team' && v.mission === 2 && v.rejects === 1,
        vi: 'Chỉ 2/5 người bấm Theo nên đội bị bác. Mỗi lần vậy sáng một chấm <b>Đéo</b>. Đủ 5 lần liền là Triệu thắng. Đội được duyệt thì xóa hết chấm.',
        en: 'Only 2 of 5 voted Aye, so the team was rejected. Each rejection lights one <b>Nope</b> dot. Five in a row give Trieu the win. Approval clears the dots.' },
      { do: '[data-act="nt-vote"][data-y="0"]', when: v => v.stage === 'vote' && v.mission === 2 && v.rejects === 1,
        vi: 'Vẫn là Vòng 3. Lạc Tướng kế tiếp chọn lại đội. Cả hai người đều bên Âu Lạc. Bấm <b>Không</b>.',
        en: 'It’s still Ring 3. The next Lac Lord picked a new team. Both players are from Au Lac. Tap <b>Nay</b>.' },
      { do: '[data-act="nt-vote"][data-y="0"]', after: 1500, when: v => v.stage === 'vote' && v.mission === 3,
        vi: 'Đội được duyệt, xây xong Vòng 3. Âu Lạc dẫn 2–1. Đội Vòng 4 cũng toàn Âu Lạc. Bấm <b>Không</b>. Bàn từ 7 người thì vòng này cần 2 thẻ Phá, bàn mình chỉ cần 1.',
        en: 'The team passed and built Ring 3. Au Lac leads 2–1 and has the whole Ring 4 team. Tap <b>Nay</b>. With 7 or more players this ring takes 2 Sabotage cards; at our table, 1.' },
      { at: '.nt-hist', after: 1500, when: v => v.stage === 'hunt' && v.hunter === v.me && !v.aim,
        vi: 'Âu Lạc xây xong Vòng 4, đủ 3 vòng. Phe Triệu lộ mặt. <b>Tony</b>, người duy nhất bấm <b>Không</b> ở Vòng 1, vừa chọn cả 3 người Âu Lạc ở Vòng 4. Có thể là <b>Rùa Vàng</b>!',
        en: 'Ring 4 gives Au Lac 3 rings. Trieu’s roles are revealed. <b>Tony</b>, the only <b>Nay</b> on Ring 1, picked all 3 Au Lac players for Ring 4. Could be the <b>Golden Turtle</b>!' },
      { do: '.nt-table > button.nt-seat:nth-of-type(3)',
        vi: 'Bạn là <b>Trọng Thủy</b> nên được đoán một lần. Chạm mặt người bạn nghi là <b>Rùa Vàng</b> để nhắm. Chưa nhắm ai mà hết giờ thì máy chọn đại.',
        en: 'As <b>Trong Thuy</b>, you get one guess. Tap the player you suspect is the <b>Golden Turtle</b> to aim. If time runs out before you aim, the game picks at random.' },
      { do: '[data-act="nt-stab"]:not([disabled])',
        vi: 'Bấm <b>🏹 Chỉ mặt</b> để chốt. Hết 90 giây, máy chốt người bạn đang nhắm. Đúng Rùa Vàng thì Triệu thắng, sai thì Âu Lạc thắng.',
        en: 'Tap <b>🏹 Point out</b> to confirm. When the 90 seconds run out, your current target is picked. Find the Golden Turtle and Trieu wins. Miss and Au Lac wins.' }
    ],
    win: {
      vi: 'Bạn chỉ đúng Rùa Vàng nên Triệu cướp được nỏ thần. Chỉ sai thì Âu Lạc thắng.',
      en: 'You found the Golden Turtle, so Trieu stole the magic crossbow. A wrong guess would have given Au Lac the win.'
    },
    lose: {
      vi: 'Bạn chỉ sai nên Âu Lạc giữ được nỏ thần. Để ý ai hay bấm Không khi có người phe Triệu trong đội.',
      en: 'You missed the Golden Turtle, so Au Lac keeps the crossbow. Watch who often votes Nay when a Trieu player is on the team.'
    }
  };
})();
