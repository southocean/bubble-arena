/* Ván nháp: Ai Là Gián Điệp. One 4-player game (Phở; the Spy only knows "Đồ ăn"): peek & describe, a tie + revote putting out a Civilian (role only, same words), then catching the Spy and surviving their last-chance guess. */
(function () {
  let B = [];
  window.Trials.spy = {
    bots: 3, pace: 1800,
    opts: { pack: 'food', spies: 1, blank: 0, spyGuess: 1, clue: 'topic', know: 1, descSec: 0, voteSec: 0 },
    setup: (S, me, bots) => {
      B = bots.slice();
      const t = S.sp;
      t.pair = ['Phở', 'Bún bò']; t.theme = 'Đồ ăn'; t.nSpy = 1; t.blank = 0;
      t.roles = { [me]: 'civ', [B[0]]: 'civ', [B[1]]: 'civ', [B[2]]: 'spy' };
      t.words = { [me]: 'Phở', [B[0]]: 'Phở', [B[1]]: 'Phở', [B[2]]: null }; t.clue = 'topic'; t.line = null; t.opener = me;
      t.order = [me, B[0], B[1], B[2]];
      t.first = 0; t.turn = 0; t.seen = []; t.spoken = []; t.votes = {}; t.revote = null;
      t.out = null; t.outs = []; t.guess = null; t.why = null; t.deadline = null; t.stage = 'see';
    },
    bot: (S, name) => {
      const t = S.sp; if (!t) return null;
      if (t.stage === 'vote') {
        if (t.round === 1 && !t.revote) return { type: 'vote', target: name === B[2] ? B[0] : B[2] };
        if (t.round === 1 && t.revote) return { type: 'vote', target: name === B[0] ? B[2] : B[0] };
        if (t.round === 2) return { type: 'vote', target: name === B[2] ? B[1] : B[2] };
      }
      if (t.stage === 'guess' && t.guess && t.guess.who === name) return { type: 'guess', text: 'Hủ tiếu' };
      return null;
    },
    tips: [
      { vi: '3 <b>Dân thường</b> có cùng một từ. <b>Gián điệp</b> chỉ biết chủ đề. Tìm ra người đó! Gián điệp thắng nếu còn 1 Dân thường hoặc bị bắt mà đoán trúng từ của họ.',
        en: '3 <b>Civilians</b> share a word. The <b>Spy</b> only knows the topic. Find them! The Spy wins if only 1 Civilian is left or they guess the word when caught.' },
      { do: '.sp-secret',
        vi: 'Nhấn giữ phong bì để xem từ của bạn. Thả tay ra là từ ẩn đi. Đừng cho ai thấy!',
        en: 'Hold the envelope to see your word. Let go to hide it. Keep it secret! On a computer, click to peek.' },
      { do: '[data-act="sp-seen"]',
        vi: 'Bạn là <b>Dân thường</b>, từ của bạn là <b>Phở</b>. Gián điệp chỉ được cho biết <b>Đồ ăn</b>, nên phải nghe cả bàn rồi giả vờ. Bấm <b>Đã xem</b>.',
        en: 'You’re a <b>Civilian</b>. Your word is <b>Pho</b>. The Spy is only told <b>Food</b>, so they have to listen and bluff. Tap <b>Seen</b>.' },
      { at: '.sp-table', when: v => v.stage === 'desc' && v.round === 1,
        vi: 'Tới phần <b>Tả</b>. Ai có hình micro thì nói một câu ngắn về từ của mình. Đừng nói luôn cái từ đó, cũng đừng tả mơ hồ quá kẻo bị nghi.',
        en: 'Time to <b>Talk</b>. Whoever has the mic gives one short clue. Keep your word secret, but don’t be so vague that people suspect you.' },
      { do: '[data-act="sp-done"]',
        vi: 'Bạn tả trước. Thử nói “Món này ăn nóng, có nước dùng”. Nói xong thì bấm <b>Xong</b> để tới lượt Mít.',
        en: 'You go first. Try saying “It’s served hot in broth.” Then tap <b>Done</b> to pass the turn to Mít.' },
      { at: '.sp-seatp.now', when: (v, _, R) => v.stage === 'desc' && v.speaker && v.speaker !== R.me,
        vi: 'Tới lượt Mít, rồi Huy, rồi Emma. Ván nháp này máy chỉ chuyển lượt. Khi chơi thật, nghe coi ai tả không giống <b>Phở</b>.',
        en: 'Mít goes next, then Huy and Emma. The bots skip the spoken clues in practice. In a real game, listen for clues that don’t fit <b>Pho</b>.' },
      { do: '.sp-vgrid .sp-vote:nth-child(1)', when: v => v.stage === 'vote' && v.round === 1 && !v.revote,
        vi: 'Cả bàn tả xong rồi, tới phần <b>Bầu</b>. Ai nhiều phiếu nhất thì bị loại. Bạn không được bầu cho mình. Thử chạm vào Mít.',
        en: 'Time to <b>Vote</b>. The player with the most votes is out. You can’t vote for yourself. Tap Mít to select them.' },
      { do: '[data-act="sp-cast"]',
        vi: 'Bạn mới chọn Mít thôi. Bấm <b>Bầu Mít</b> để gửi phiếu. Khi chưa đủ phiếu, bạn vẫn đổi được bằng cách chạm người khác.',
        en: 'You’ve selected Mít. Tap <b>Vote Mít</b> to cast your vote. You can tap someone else to switch until everyone has voted.' },
      { do: '.sp-vgrid .sp-vote:nth-child(1)', when: v => v.stage === 'vote' && !!v.revote,
        vi: '<b>Hoà phiếu!</b> Mít và Emma mỗi người 2 phiếu. Cả bàn chỉ được bầu lại giữa hai người này. Hoà nữa thì không ai bị loại. Chọn lại Mít.',
        en: '<b>Tied vote!</b> Mít and Emma got 2 votes each. Everyone votes again between those two. Another tie means nobody is out. Tap Mít again.' },
      { do: '[data-act="sp-cast"]',
        vi: 'Bấm <b>Bầu Mít</b> để gửi phiếu lần này.',
        en: 'Tap <b>Vote Mít</b> to cast your vote again.' },
      { at: '.sp-out', after: 1500, when: v => v.stage === 'out' && v.out && v.out.role === 'civ',
        vi: 'Mít bị loại với 3 phiếu, Emma có 1. Oan rồi! Mít là <b>Dân thường</b>. Chỉ lật vai thôi, từ vẫn giữ kín và không đổi suốt ván.',
        en: 'Mít is out by 3 votes to 1. Mít was a <b>Civilian</b>! Only the role is revealed. The words stay secret and don’t change all game.' },
      { do: '[data-act="sp-next"]',
        vi: 'Còn 2 Dân thường và 1 Gián điệp. Loại nhầm thêm 1 Dân thường là thua! Bấm <b>Vòng sau</b>.',
        en: '2 Civilians and 1 Spy are left. Vote out another Civilian and you lose! Tap <b>Next round</b>.' },
      { do: '[data-act="sp-done"]', when: (v, _, R) => v.stage === 'desc' && v.round === 2 && v.speaker === R.me,
        vi: 'Vòng 2 đổi người tả trước. Mít bị loại nên không tả hay bầu nữa. Huy và Emma tả xong rồi. Tới bạn tả <b>Phở</b>, rồi bấm <b>Xong</b>.',
        en: 'Round 2 has a new first speaker. Mít is out and can’t talk or vote. Huy and Emma have had their turns. Give another clue for <b>Pho</b>, then tap <b>Done</b>.' },
      { do: '.sp-vgrid button.sp-vote:nth-child(2)', when: v => v.stage === 'vote' && v.round === 2,
        vi: 'Giả sử Emma tả “Món này ai cũng thích”. Mơ hồ quá, chắc không biết là <b>Phở</b>. Thử chạm vào Emma.',
        en: 'Imagine Emma said “Everybody likes it.” That’s so vague, Emma may not know it’s <b>Pho</b>. Tap Emma to select her.' },
      { do: '[data-act="sp-cast"]',
        vi: 'Bạn đã chọn Emma. Bấm <b>Bầu Emma</b> rồi coi ai nhiều phiếu nhất.',
        en: 'You’ve picked Emma. Tap <b>Vote Emma</b> and see who gets the most votes.' },
      { at: '.sp-out', also: '.sp-gq', after: 1500, when: v => v.stage === 'guess',
        vi: 'Emma bị loại với 2 phiếu, Huy có 1. Emma đúng là <b>Gián điệp</b>! Emma còn được đoán từ của Dân thường. Đoán trúng là thắng ngay!',
        en: 'Emma is out by 2 votes to 1. She’s the <b>Spy</b>! She gets one last guess at the Civilians’ word. If she gets it right, she wins immediately.' },
      { at: '.sp-gq', after: 1500, when: v => v.stage === 'out' && v.guess && v.guess.ok === false,
        vi: 'Emma đoán <b>Hủ tiếu</b>. Sai rồi! Từ của Dân thường là <b>Phở</b>. Gián điệp duy nhất bị loại và đoán sai nên phe mình thắng.',
        en: 'Emma guessed <b>Hu tieu</b>. Wrong! The Civilians’ word was <b>Pho</b>. The only Spy is out and guessed wrong, so your team wins.' },
      { do: '[data-act="sp-next"]',
        vi: 'Hết ván. Bấm <b>Xem kết quả</b> để xem từ và vai của từng người.',
        en: 'That’s the end of the game. Tap <b>See result</b> to see everyone’s word and role.' }
    ],
    win: {
      vi: 'Bạn đã loại hết gián điệp và giữ kín từ của Dân thường. Phe Dân thường thua nếu chỉ còn 1 Dân thường hoặc gián điệp đoán trúng từ.',
      en: 'You caught every spy and kept the Civilians’ word safe. Civilians lose if only one Civilian is left or a caught spy guesses their word.'
    },
    lose: {
      vi: 'Gián điệp thắng khi chỉ còn 1 Dân thường hoặc đoán trúng từ lúc bị bắt.',
      en: 'Spies win when only one Civilian remains or a caught spy guesses the Civilians’ word.'
    }
  };
})();
