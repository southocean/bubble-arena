/* Ván nháp: Ma Sói (online mode). Two nights and two days as the Seer: check a wolf, watch the comic, pin, vote out both wolves after the Witch heals you on night 2. */
(function () {
  window.Trials.masoi = {
    bots: 5,
    opts: { auto: 1, wolves: 2, seer: 1, guard: 1, witch: 1, hunter: 0, vote: 'half', talk: 180, reveal: 0 },
    pace: 700,
    setup: (S, me, bots) => {
      const t = S.ms;
      t.roles = { [me]: 'seer', [bots[0]]: 'wolf', [bots[1]]: 'wolf', [bots[2]]: 'guard', [bots[3]]: 'witch', [bots[4]]: 'villager' };
      t.setup = { wolf: 2, seer: 1, guard: 1, witch: 1, villager: 1 };
      t.ready = bots.slice();
    },
    bot: (S, name, me) => {
      const t = S.ms, bots = S.players.map(p => p.name).filter(n => n !== me);
      const [w1, w2, gd, wt, vil] = bots;
      if (t.stage === 'act') {
        if (t.night === 1) {
          if (name === gd && !t.n.guard) return { type: 'night', key: 'guard', val: me };
          if (name === w1 || name === w2) {
            if (t.wp[name] !== vil) return { type: 'night', key: 'wolf', val: vil };
            if (t.wp[w1] === vil && t.wp[w2] === vil && t.bites.length < t.need) return { type: 'night', key: 'bite' };
          }
        } else if (t.night === 2) {
          if (name === gd && !t.n.guard) return { type: 'night', key: 'guard', val: wt };
          if (name === w2) {
            if (t.wp[w2] !== me) return { type: 'night', key: 'wolf', val: me };
            if (t.bites.length < t.need) return { type: 'night', key: 'bite' };
          }
        }
      }
      if (t.stage === 'witch' && name === wt) {
        if (t.n.heal === undefined) return { type: 'night', key: 'heal', val: t.night === 2 };
        if (t.n.poison === undefined) { t.witchMin = Date.now(); return { type: 'night', key: 'poison', val: null }; }
      }
      if (t.stage === 'day') return { type: 'vready' };
      if (t.stage === 'vote') {
        if (t.day === 1) return { type: 'vote', target: name === gd || name === wt ? w1 : gd };
        if (t.day === 2) return { type: 'vote', target: name === gd || name === wt ? w2 : gd };
      }
      if (t.stage === 'verdict') return { type: 'sleep' };
      return null;
    },
    tips: [
      { vi: '<b>Mục tiêu:</b> <b>Dân làng</b> tìm và loại hết Ma Sói. <b>Ma Sói</b> thắng khi số Sói bằng số người còn lại.',
        en: '<b>The goal:</b> the <b>village</b> must vote out every werewolf. <b>Werewolves</b> win when they equal everyone else.' },
      { at: '.ms-holdbtn',
        vi: 'Vai được giấu kín để khỏi lộ. Giữ <b>Xem vai</b> bất cứ lúc nào để lén xem. Ván này bạn là <b>Tiên Tri</b>.',
        en: 'Roles stay hidden on screen. Hold <b>My role</b> anytime to peek. This round you are the <b>Seer</b>.' },
      { do: '[data-act="ms-ready"]',
        vi: 'Bấm <b>Đã xem</b> để vào Đêm 1. Chơi thật có thể chọn người dẫn truyện hoặc để máy dẫn.',
        en: 'Tap <b>Seen it</b> to start Night 1. In a real room you can pick a narrator or let the game narrate.' },
      { at: '.ms-task', when: v => v.stage === 'act' && v.night === 1 && v.task && v.task.kind === 'seer' && !v.task.pick,
        vi: 'Ban đêm các vai hành động kín: <b>Bảo Vệ</b> canh 1 người, <b>Sói</b> chọn chung cắn 1, <b>Phù Thủy</b> có 1 cứu 1 độc cả ván, <b>Tiên Tri</b> soi 1.',
        en: 'At night roles act secretly: <b>Bodyguard</b> protects 1, <b>Wolves</b> agree to eat 1, <b>Witch</b> has 1 heal & 1 poison all game, <b>Seer</b> checks 1.' },
      { do: '.ms-vil .ms-v:nth-child(2)',
        vi: 'Thử soi người này xem có phải Ma Sói không. Chạm vào thẻ của họ.',
        en: 'Check whether this player is a werewolf. Tap their card.' },
      { at: '.ms-vil .ms-v:nth-child(2)', when: v => v.stage === 'act' && v.night === 1 && v.task && !!v.task.pick,
        go: S => { S.ms.stageAt = Date.now() - 12000; },
        vi: 'Trúng <b>Ma Sói</b>! Dấu 🐺 lưu riêng trên máy bạn để sáng mai suy luận. Đợi các vai khác xong là trời sáng.',
        en: 'A <b>werewolf</b>! The 🐺 mark stays on your phone only. Once the other night roles finish, dawn arrives.' },
      { at: '.mc-p:first-child', when: v => v.stage === 'dawn' && v.day === 1,
        vi: 'Trời sáng! Truyện tranh kể lại đêm qua nhưng không lộ vai hay cách chết. Chạm trang để tua nhanh.',
        en: 'Morning! The comic tells last night’s story without revealing roles or causes. Tap to skip ahead.' },
      { do: '.ms-vil .ms-v:nth-child(2)', when: v => v.stage === 'day' && v.day === 1,
        vi: 'Đêm qua có 1 người chết; ai chết giữ im lặng và không bỏ phiếu. Bạn đã soi ra người đang sáng là Sói: chạm thẻ để cắm <b>Ghim Sói</b> (cả làng thấy, ẩn danh).',
        en: 'One player died; the dead stay quiet and cannot vote. You found that the lit player is a wolf. Tap to place a <b>Wolf pin</b> (shown to all, anonymous).' },
      { do: '[data-act="ms-vready"]',
        vi: 'Ghim đã lên thẻ! Bàn xong thì bấm <b>Bỏ phiếu ngay</b>. Mọi người cùng bấm (hoặc hết giờ) sẽ mở bỏ phiếu.',
        en: 'Pin placed! Done talking? Tap <b>Vote now</b>. Once everyone is ready (or time runs out), voting opens.' },
      { do: '.ms-vil .ms-v:nth-child(2)', when: v => v.stage === 'vote' && v.day === 1,
        vi: 'Phải <b>quá bán</b> (3/5 phiếu) mới bị loại; hòa hay thiếu phiếu thì không ai bị loại. Chạm con Sói bạn vừa soi.',
        en: 'It takes <b>more than half</b> (3 of 5) to vote someone out; ties or short votes spare everyone. Tap that wolf.' },
      { do: '[data-act="ms-vote"]',
        vi: 'Bấm <b>Chốt</b> để khóa phiếu. Phiếu được giấu kín tới khi cả làng bầu xong.',
        en: 'Tap <b>Lock in</b>. Votes stay hidden until everyone has voted.' },
      { do: '[data-act="ms-sleep"]', when: v => v.stage === 'verdict' && v.day === 1,
        go: S => { S.ms.verdictAt = Date.now() - 6000; },
        vi: 'Đủ quá bán: người này bị loại! Vai không lộ giữa ván, ván 6 người có 2 Sói nên còn 1 con nữa. Bấm <b>Đi ngủ</b> sang Đêm 2.',
        en: 'More than half: voted out! Roles stay hidden, and a 6-player game has 2 wolves, so 1 remains. Tap <b>Go to sleep</b> for Night 2.' },
      { do: '.ms-vil .ms-v:nth-child(3)', when: v => v.stage === 'act' && v.night === 2 && v.task && v.task.kind === 'seer' && !v.task.pick,
        vi: 'Đêm 2! Soi thêm một người nữa để tìm con Sói cuối cùng.',
        en: 'Night 2! Check someone else to find the last werewolf.' },
      { at: '.ms-sign', when: v => v.stage === 'act' && v.night === 2 && v.task && !!v.task.pick,
        go: S => { S.ms.stageAt = Date.now() - 12000; },
        vi: 'Lại là <b>Ma Sói</b>! Đêm nay Sói sẽ cắn bạn, nhưng Phù Thủy vẫn còn bình cứu.',
        en: 'Another <b>werewolf</b>! Tonight the wolf attacks you, but the Witch still has her heal potion.' },
      { do: '[data-act="ms-vready"]', when: v => v.stage === 'day' && v.day === 2,
        vi: 'Đêm qua bình yên vì Phù Thủy đã cứu bạn! Bảo Vệ cũng cứu được, nhưng không bảo vệ 1 người hai đêm liền. Bấm <b>Bỏ phiếu ngay</b>.',
        en: 'A quiet night: the Witch healed you! The Bodyguard can save too, never the same person two nights running. Tap <b>Vote now</b>.' },
      { do: '.ms-vil .ms-v:nth-child(3)', when: v => v.stage === 'vote' && v.day === 2,
        vi: 'Chạm con Sói cuối cùng bạn vừa soi đêm qua.',
        en: 'Tap the last werewolf you found last night.' },
      { do: '[data-act="ms-vote"]',
        vi: 'Bấm <b>Chốt</b> để khóa phiếu loại nốt con Sói cuối.',
        en: 'Tap <b>Lock in</b> to vote out the last werewolf.' },
      { do: '[data-act="ms-sleep"]', when: v => v.stage === 'verdict' && v.day === 2,
        go: S => { S.ms.verdictAt = Date.now() - 6000; },
        vi: 'Đủ quá bán rồi! Bấm <b>Đi ngủ</b> để kết thúc ván và lật toàn bộ vai.',
        en: 'More than half! Tap <b>Go to sleep</b> to end the game and reveal every role.' }
    ],
    win: {
      vi: 'Cả hai con Sói đã bị loại, Dân làng thắng! Nếu để số Sói bằng số người còn lại là Sói thắng.',
      en: 'Both werewolves were voted out, so the village wins! If the wolves ever equal everyone else, the wolves win.'
    },
    lose: {
      vi: 'Số Sói bằng số người còn lại là Sói thắng. Dùng Ghim Sói và bỏ phiếu quá bán để loại hết Sói trước.',
      en: 'When the wolves equal everyone else, they win. Use pins and majority votes to eliminate every wolf first.'
    }
  };
})();
