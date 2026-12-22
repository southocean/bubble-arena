/* Ván nháp: Bảng Màu. 3 players, 1 turn each: Round 0 you guess a staged green (hitting exact + inside frame), Round 1 you are the Hinter, Round 2 you play freely to win. */
(function () {
  const shift = (i, dr, dc) => {
    const r = Math.max(0, Math.min(15, Math.floor(i / 30) + dr));
    const c = Math.max(0, Math.min(29, (i % 30) + dc));
    return r * 30 + c;
  };
  const pickCue = (S, t, k) => {
    const B = window.BangMau, en = typeof I18N !== 'undefined' && !!I18N.en;
    const list = B.WORDS.filter(x => x.tieng <= 2).slice().sort((a, b) => B.dist(a.home, t) - B.dist(b.home, t));
    for (const x of list) {
      const w = en ? I18N.t(x.w) : x.w;
      const back = en ? I18N.back(w, 'bangmau') : w;
      if (!B.checkCue(S, w, k) && !B.checkCue(S, back, k)) return w;
    }
    return k ? 'mùa thu' : 'bình minh';
  };
  const sendCue = k => R => {
    const inp = document.getElementById('bm-word'), btn = document.querySelector('[data-act=bm-send]');
    if (!inp || !btn || inp.disabled) return;
    const g = R.S.bm, t = g.target != null ? g.target : g.cards[0];
    inp.value = pickCue(R.S, t, k);
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    btn.click();
  };

  window.Trials.bangmau = {
    bots: 2, opts: { turns: 1, cueSec: 0, guessSec: 0 }, pace: 800,
    setup: (S, me, bots) => {
      const g = S.bm, now = Date.now();
      g.first = 2; g.round = 0; g.rounds = 3; g.giver = bots[1];
      g.cards = [253, 62, 338, 412]; g.pick = 0; g.target = 253;
      g.cues = ['lá']; g.auto = [false, false]; g.used = ['lá'];
      g.pawns = {}; g.pawns[me] = [null, null]; g.pawns[bots[0]] = [null, null];
      g.stage = 'guess1'; g.beatEnd = null; g.last = null; g.deadline = null; g.stageAt = now;
    },
    bot: (S, name, me) => {
      const g = S.bm; if (!g || g.beatEnd) return null;
      const bots = S.players.map(p => p.name).filter(n => n !== me);
      if (g.round === 0) {
        if (g.stage === 'cue2' && name === bots[1]) return { type: 'cue', word: 'lá đậm' };
        if (g.stage === 'guess1' && name === bots[0]) return { type: 'place', i: shift(253, -2, -2) };
        if (g.stage === 'guess2' && name === bots[0]) return { type: 'place', i: shift(253, 2, 2) };
      }
      if (g.round === 1 && g.giver === me) {
        const t = g.target, r = Math.floor(t / 30), c = t % 30;
        if (g.stage === 'guess1') {
          if (name === bots[0]) return { type: 'place', i: shift(t, 0, c < 29 ? 1 : -1) };
          if (name === bots[1]) return { type: 'place', i: shift(t, r > 0 ? -1 : 1, 0) };
        }
        if (g.stage === 'guess2') {
          if (name === bots[0]) return { type: 'place', i: shift(t, r < 15 ? 1 : -1, 0) };
          if (name === bots[1]) return { type: 'place', i: shift(t, 0, c > 0 ? -1 : 1) };
        }
      }
      if (g.round === 2 && name === bots[1]) {
        const t = g.target, r = Math.floor(t / 30), c = t % 30;
        if (g.stage === 'guess1') return { type: 'place', i: shift(t, r < 14 ? 2 : -2, 0) };
        if (g.stage === 'guess2') return { type: 'place', i: shift(t, 0, c < 28 ? 2 : -2) };
      }
      return null;
    },
    tips: [
      { vi: '<b>Mục tiêu:</b> đoán ô màu bí mật từ gợi ý, hoặc gợi ý thật khéo khi tới lượt. Nhiều điểm nhất thắng.',
        en: '<b>The goal:</b> guess the secret colour from clues, or give sharp clues on your turn. Most points wins.' },
      { at: '.bm-cue',
        vi: 'Quân đội vương miện là <b>Người Gợi Ý</b> lượt này. Gợi ý đầu là “lá”. Bạn và người còn lại đoán xem đó là ô màu nào.',
        en: 'The player with the crown is the <b>Hinter</b> this turn. The first clue is “leaf”. You and the other player each guess a square.' },
      { at: '.bm-ov',
        also: '.bm-lens', vi: 'Bảng có <b>480 ô màu</b>. Đi ngang thì đổi màu, càng xuống càng đậm. Vùng trong khung trắng được phóng to bên dưới.',
        en: '<b>480 colour squares</b>: the colour changes across, and gets darker going down. The white box is enlarged below.' },
      { do: '[data-act=bm-pick][data-i="222"]',
        vi: 'Nghe “lá” thì thử ô xanh này. Chạm <b>H13</b>, hàng H, cột 13. Chọn ô xong còn phải bấm Đặt mới chốt.',
        en: 'For “leaf”, try this green square. Tap <b>H13</b>, row H, column 13. You’ll still need to tap Place to confirm.' },
      { do: '[data-act=bm-place]',
        vi: 'Quân đặt bí mật tới khi cả bàn xong. Bấm <b>Đặt ở H13</b> để chốt quân đầu tiên.',
        en: 'Pawns stay hidden until everyone is in. Tap <b>Place on H13</b> to lock in your first pawn.' },
      { when: v => v.round === 0 && v.stage === 'guess2',
        at: '.bm-cue', after: 1500,
        vi: 'Hai quân đầu đã lật. Người Gợi Ý thêm <b>“lá đậm”</b> để bạn đoán lần nữa. Cả hai gợi ý đều chỉ cùng một ô.',
        en: 'Both first pawns are now visible. The Hinter added <b>“deep leaf”</b> for your second guess. Both clues point to the same square.' },
      { when: v => v.round === 0 && v.stage === 'guess2',
        do: '[data-act=bm-pick][data-i="253"]',
        also: '.bm-lens i.no', vi: 'Bạn được đặt chung ô với người khác, chỉ tránh ô đầu của mình có gạch chéo. Nghe “lá đậm” thì chạm ô <b>I14</b>.',
        en: 'You can share a square with another player. Only your own first square is off limits. For “deep leaf”, tap <b>I14</b>.' },
      { when: v => v.round === 0 && v.stage === 'guess2',
        do: '[data-act=bm-place]',
        vi: 'Bấm <b>Đặt ở I14</b> để chốt quân thứ hai.',
        en: 'Tap <b>Place on I14</b> to lock in your second pawn.' },
      { when: v => v.round === 0 && v.stage === 'reveal',
        at: '.bm-lens', after: 4500,
        vi: 'I14 giữa khung 3×3 trúng phóc, 3 điểm. H13 trong khung, kể cả chéo, được 2. Bạn được <b>5 điểm</b>. Vòng nét đứt được 1, xa hơn được 0.',
        en: 'I14 is the centre of the 3×3 frame. Bullseye, 3 points! H13 is diagonally inside for 2. You got <b>5</b>. The dashed ring scores 1, farther out 0.' },
      { when: v => v.round === 0 && v.stage === 'reveal',
        at: '.bm-seat.giver', after: 1500,
        vi: 'Bàn 3 người, <b>Người Gợi Ý</b> được 2 điểm mỗi quân trong khung, kể cả ô giữa. Hai quân được 4 điểm. Bàn đông hơn tính 1 điểm mỗi quân, tối đa 9 mỗi lượt.',
        en: 'With 3 players, the <b>Hinter</b> gets 2 points per pawn in the frame, including the centre. Two pawns earn 4. With 4–10 players, it’s 1 each, up to 9 per turn.' },
      { when: v => v.round === 1 && v.stage === 'cue1' && v.giverMe,
        do: '[data-act=bm-card][data-n="0"]',
        vi: 'Tới lượt bạn làm <b>Người Gợi Ý</b>! Chỉ bạn thấy 4 thẻ màu này (đánh số 1–4 trên bảng). Chạm thẻ 1 để chọn.',
        en: 'Your turn as <b>Hinter</b>! Only you see these 4 cards (numbered 1–4 on the board). Tap card 1 to pick it.' },
      { when: v => v.round === 1 && v.stage === 'cue1' && v.giverMe && !document.querySelector('#bm-word:disabled'),
        at: '.bm-cin', do: true, free: true,
        until: v => v.stage !== 'cue1',
        auto: sendCue(0),
        also: '.bm-card.on', vi: 'Gợi ý cho ô vừa chọn bằng <b>một từ</b> rồi bấm <b>Gửi</b>. Cả hai lần đều cấm tên màu, số, tọa độ, “hơn” và gợi ý đã dùng trong ván.',
        en: 'Type <b>one word</b> for your square and tap <b>Send</b>. For both clues, avoid colour names, numbers, coordinates, “lighter”, “darker” and any clue used this game.' },
      { when: v => v.round === 1 && v.stage === 'cue2' && v.giverMe,
        at: '.bm-cin', do: true, free: true,
        until: v => v.stage !== 'cue2',
        auto: sendCue(1), after: 1500,
        also: '.bm-lens', vi: 'Hai người kia đã đoán xong, quân đầu đã lật. Nhìn chỗ họ đặt rồi gõ <b>gợi ý thứ hai</b> cho cùng ô đó, tối đa hai từ. Bấm <b>Gửi</b>.',
        en: 'Both players have made their first guess. Look where their pawns landed. Give a <b>second clue</b> for the same square in up to two words, then tap <b>Send</b>.' },
      { when: v => v.round === 1 && v.stage === 'reveal',
        at: '.bm-seat.me', after: 4500,
        vi: 'Cả 4 quân đều trong khung. Bạn làm <b>Người Gợi Ý</b> nên được thêm 4 × 2 = <b>8 điểm</b>, từ 5 lên 13.',
        en: 'All 4 pawns landed in the frame. As the <b>Hinter</b>, you earned 4 × 2 = <b>8 points</b>. Your score went from 5 to 13.' },
      { when: v => v.round === 2 && v.stage === 'guess1',
        at: '.bm-rnd',
        vi: 'Đây là lượt 3/3. Ván nháp mỗi người gợi ý 1 lượt. Chọn <b>Tự động</b> thì bàn 3–6 người mỗi người gợi ý 2 lượt, bàn 7–10 người 1 lượt.',
        en: 'Turn 3 of 3. Everyone gets one turn as Hinter in practice. On <b>Auto</b>, each player gets two turns with 3–6 players or one with 7–10.' },
      { when: v => v.round === 2 && v.stage === 'guess1',
        at: '.bm-cue',
        vi: 'Đọc gợi ý, chạm bảng để chọn ô và phóng to. Chạm ô khác để đổi rồi bấm <b>Đặt</b>. Chờ gợi ý thứ hai rồi đặt quân còn lại.',
        en: 'Read the clue. Tap the board to pick a square and zoom in. Tap another square to change your pick, then tap <b>Place</b>. Wait for clue two before placing again.' }
    ],
    win: { vi: 'Hết lượt, cộng điểm đoán với điểm gợi ý, bạn được nhiều điểm nhất. Ai bằng điểm cao nhất thì cùng thắng.',
      en: 'Your points from guessing and giving clues added up to the highest score. Everyone tied for first wins.' },
    lose: { vi: 'Hết lượt, có người được nhiều điểm hơn bạn. Cố đoán trúng ô giữa và gợi ý sao cho nhiều quân vào khung.',
      en: 'Someone finished with more points than you. Aim for the centre when guessing and help others land inside the frame when giving clues.' }
  };
})();
