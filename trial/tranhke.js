/* Ván nháp: Tranh Kể. Three real rounds to 10 points: Round 1 as Narrator (+3), Round 2 everyone guesses it (Narrator 0, others +2), Round 3 guess right + fool both bots (+5) to cross the Dragon Gate. */
(function () {
  let B = [];
  function putCard(S, pi, cid) {
    const p = S.players[pi];
    if (p.hand.indexOf(cid) >= 0) return;
    const out = p.hand[0];
    for (const q of S.players) {
      const j = q.hand.indexOf(cid);
      if (j >= 0) { q.hand[j] = out; p.hand[0] = cid; return; }
    }
    const k = S.tk.deck.indexOf(cid);
    if (k >= 0) { S.tk.deck[k] = out; p.hand[0] = cid; }
  }
  const canVoteNow = v => v.revealMs != null && v.revealMs >= Math.max(0, v.table.length - 1) * (v.revealEach || 600) + 700;
  window.Trials.tranhke = {
    bots: 3, pace: 900, finaleMs: 9200,
    opts: { target: 10, tellSec: 120, pickSec: 90, voteSec: 60 },
    setup: (S, me, bots) => {
      B = bots.slice();
      putCard(S, 1, 'c12');
      putCard(S, 2, 'c33');
    },
    bot: (S, name, me) => {
      const t = S.tk, p = S.players.find(q => q.name === name);
      if (!t || !p) return null;
      if (t.stage === 'tell') {
        if (t.round === 2 && name === B[0]) return { type: 'tell', card: 'c12', clue: 'Trăng tròn' };
        if (t.round === 3 && name === B[1]) return { type: 'tell', card: 'c33', clue: 'Giấc mơ trưa hè' };
      }
      if (t.stage === 'pick') {
        const keep = name === B[0] ? 'c12' : name === B[1] ? 'c33' : null;
        const c = p.hand.find(x => x !== keep) || p.hand[0];
        return { type: 'pick', card: c };
      }
      if (t.stage === 'vote') {
        if (Date.now() < (t.revealAt || 0) + Math.max(0, t.table.length - 1) * 600 + 700) return null;
        if (t.round === 1) {
          if (name === B[0]) return { type: 'vote', card: t.card };
          if (name === B[1]) return { type: 'vote', card: t.played[B[2]][0] };
          if (name === B[2]) return { type: 'vote', card: t.played[B[1]][0] };
        }
        if (t.round === 2) return { type: 'vote', card: 'c12' };
        if (t.round === 3) return { type: 'vote', card: t.played[me][0] };
      }
      return null;
    },
    tips: [
      { at: '.tk-mini',
        vi: 'Kể chuyện và đoán tranh để đưa cá chép tới Long Môn. Có ai đủ <b>10 điểm</b> là hết ván nháp. Ai cao điểm nhất thì hoá rồng!',
        en: 'Tell stories and guess pictures to move your carp. Practice ends when someone reaches <b>10 points</b>. The highest score wins!'  },
      { do: '.tk-grid .tk-card[data-act="tk-pick"]:first-child',
        vi: 'Vòng này bạn làm <b>Bà kể</b>. Chạm tranh này rồi gợi ý cho người khác đoán bạn đã chọn tranh nào.',
        en: 'You’re the <b>Narrator</b> this round. Tap this picture, then give the others a hint so they can guess which picture you picked.' },
      { at: '.tk-input',
        vi: 'Nói một câu gợi ý sao cho <b>có người đoán đúng, có người đoán sai</b>. Khi chơi thật, bạn có thể gõ vào đây cho cả bàn đọc.',
        en: 'Say a hint out loud. Aim for <b>some right guesses and some wrong ones</b>. In a real game, you can also type it here for everyone to read.' },
      { do: '.pk-act [data-act="tk-tell"]',
        vi: 'Bấm <b>Kể</b> để úp tranh xuống bàn. Hết giờ mà chưa kể thì mất lượt kể.',
        en: 'Tap <b>Tell</b> to play your picture face down. If time runs out first, you lose your turn as Narrator.' },
      { when: v => v.stage === 'pick' && v.round === 1,
        vi: 'Bạn kể xong rồi. Ba người kia mỗi người góp một tranh hợp với gợi ý để <b>đánh lừa</b> người khác.',
        en: 'Your picture is in. Each of the other three players adds a picture that fits your hint to fool the others.' },
      { when: v => v.stage === 'vote' && v.round === 1,
        vi: 'Máy xáo rồi lật tranh lên. Ba người kia bầu xem tranh nào là của bạn. <b>Bà kể không bầu</b>.',
        en: 'The pictures are shuffled and turned over. The other three players vote for the picture they think is yours. <b>The Narrator doesn’t vote.</b>' },
      { at: '.tk-board', when: v => v.stage === 'result' && v.round === 1, after: 1500,
        vi: 'Có một người đoán đúng nên bạn và người đó mỗi người được <b>3 điểm</b>. Ai góp tranh cũng được thêm <b>1 điểm mỗi phiếu</b> bầu cho tranh mình.',
        en: 'One player guessed right, so you both get <b>3 points</b>. Players who added pictures also get <b>1 point per vote</b> for their own picture.' },
      { do: '[data-act="tk-ready"]',
        vi: 'Bấm <b>Vòng sau</b> khi bạn sẵn sàng. Qua vòng mới, mỗi người được bù đủ 6 tranh và tới lượt người kế bên làm Bà kể.',
        en: 'Tap <b>Next round</b> when you’re ready. Everyone draws back up to six pictures, and the next player becomes the Narrator.' },
      { do: '.tk-grid .tk-card[data-act="tk-pick"]:first-child', when: v => v.stage === 'pick' && v.round === 2,
        vi: 'Giờ bạn góp tranh để người khác tưởng đó là tranh của Bà kể. Gợi ý là “Trăng tròn”. Thử chạm tranh này.',
        en: 'The hint is “Full moon”. Add a picture that might make others think it’s the Narrator’s. Try tapping this one.' },
      { do: '[data-act="tk-give"]',
        vi: 'Bấm <b>Góp tranh</b> để úp tranh xuống bàn. Nếu hết giờ, máy chọn ngẫu nhiên một tranh giùm bạn.',
        en: 'Tap <b>Add picture</b> to play it face down. If time runs out, the game picks a picture for you at random.' },
      { do: '.tk-slot[data-act="tk-vote"][data-c="c12"]', when: v => v.stage === 'vote' && v.round === 2 && canVoteNow(v),
        vi: 'Tranh bạn góp nằm lẫn trong 4 tranh này. Bạn phải đoán tranh của Bà kể, <b>không được bầu tranh mình</b>. Thử chạm tranh này.',
        en: 'Your picture is mixed in with the other three. Find the Narrator’s picture. <b>You can’t vote for your own.</b> Try this one.' },
      { do: '[data-act="tk-cast"]',
        vi: 'Bấm nút <b>Bầu số</b> có số của tranh bạn vừa chọn. Hết giờ mà chưa bầu thì máy bầu ngẫu nhiên giùm bạn.',
        en: 'Tap <b>Vote</b> with the number of your chosen picture. If time runs out before you vote, the game votes at random for you.' },
      { do: '[data-act="tk-ready"]', when: v => v.stage === 'result' && v.round === 2, after: 1500,
        vi: '<b>Ai cũng đoán ra!</b> Bà kể được 0 điểm, mỗi người còn lại được 2. Không ai đoán ra cũng tính vậy, vẫn cộng điểm theo phiếu. Bấm <b>Vòng sau</b>.',
        en: '<b>Everyone guessed it!</b> The Narrator gets 0. Everyone else gets 2. Same if nobody gets it, plus any votes on added pictures. Tap <b>Next round</b>.' },
      { do: '.tk-grid .tk-card[data-act="tk-pick"]:first-child', when: v => v.stage === 'pick' && v.round === 3,
        vi: 'Bạn có <b>5 điểm</b>, còn thiếu 5. Gợi ý là “Giấc mơ trưa hè”. Thử góp tranh này xem có ai bầu cho mình không.',
        en: 'You have <b>5 points</b> and need 5 more. The hint is “A summer noon dream”. Try this picture and see if anyone votes for it.' },
      { do: '[data-act="tk-give"]',
        vi: 'Bấm <b>Góp tranh</b>.',
        en: 'Tap <b>Add picture</b>.' },
      { do: '.tk-slot[data-act="tk-vote"][data-c="c33"]', when: v => v.stage === 'vote' && v.round === 3 && canVoteNow(v),
        vi: 'Thử chọn tranh này. Nếu bạn đoán đúng mà có người đoán sai, bạn được <b>3 điểm</b>. Còn thiếu 2 điểm thì kiếm ở đâu?',
        en: 'Try this picture. If you guess right and someone else misses, you get <b>3 points</b>. Where could the other 2 come from?'  },
      { do: '[data-act="tk-cast"]',
        vi: 'Bấm nút <b>Bầu số</b> để gửi phiếu. Đủ phiếu rồi mới tính điểm.',
        en: 'Tap the numbered <b>Vote</b> button. Scores are calculated once everyone has voted.' },
      { do: '[data-act="tk-ready"]', when: v => v.stage === 'result' && v.round === 3, after: 1500,
        vi: 'Bạn đoán đúng được 3 điểm, hai người bầu tranh bạn nên được thêm 2. Vậy là đủ <b>10 điểm</b>! Bấm <b>Xem ai hoá rồng</b>.',
        en: 'You got 3 points for guessing right and 2 more for the two votes on your picture. That makes <b>10</b>! Tap <b>See who becomes a dragon</b>.' }
    ],
    win: {
      vi: 'Bạn thắng vì có nhiều điểm nhất. Nếu bằng điểm nhất thì cùng thắng. Chơi thật, mục tiêu mặc định là 30 điểm.',
      en: 'You won with the highest score. Players tied for first win together. The default target in a real game is 30 points.'
    },
    lose: {
      vi: 'Bạn thua vì có người cao điểm hơn khi hết ván. Ai cao điểm nhất thì hoá rồng. Bằng điểm nhất thì cùng thắng.',
      en: 'You lost because someone finished with more points. The highest score wins, and players tied for first win together.'
    }
  };
})();
