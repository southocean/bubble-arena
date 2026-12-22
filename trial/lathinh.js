/* Ván nháp: Lật Hình. Staged 4x4 board: a miss, opponents flipping and scoring from memory, a x2 streak, and the last two pairs to win. */
(function () {
  const FACES = ['pho', 'banhmi', 'nonla', 'aodai', 'caphe', 'pho', 'hoasen', 'nonla',
    'banhmi', 'denlong', 'aodai', 'caphe', 'hoasen', 'trau', 'denlong', 'trau'];
  function endgame(S) {
    const E = window.LatHinh, g = S.lh;
    // Play the skipped turns without replaying their sounds and animations.
    const room = Object.assign({}, S, { events: [] });
    const moves = [[9, 13], [3, 10], [4, 11], [14, 15], [6, 12], [9, 15]];
    let now = Date.now() - 3 * (E.MISS_MS + E.PAIR_MS);
    for (const pair of moves) {
      const name = S.players[g.turn].name;
      for (const i of pair) E.act(room, name, { type: 'flip', i }, now);
      now = g.deadline;
      E.tick(room, now);
    }
  }
  window.Trials.lathinh = {
    bots: 2, opts: { size: 16, turnSec: 20 }, pace: 900,
    setup: S => {
      const g = S.lh, now = Date.now();
      g.faces = FACES.slice();
      g.taken = new Array(16).fill(null);
      g.seen = new Array(16).fill(0);
      g.up = []; g.autoUp = []; g.hist = []; g.last = null;
      g.turn = 0; g.flipNo = 0; g.turns = 1; g.auto = false;
      g.stage = 'play'; g.stageAt = now; g.deadline = now + 20000;
    },
    bot: (S, name) => {
      const g = S.lh;
      if (!g || g.stage !== 'play') return null;
      if (name === S.players[1].name) {
        if (!g.up.length && g.taken[5] === null) return { type: 'flip', i: 5 };
        if (g.up.length === 1 && g.taken[2] === null && g.up[0] !== 2) return { type: 'flip', i: 2 };
      }
      if (name === S.players[2].name) {
        if (g.taken[8] === null && g.taken[1] === null) {
          if (!g.up.length) return { type: 'flip', i: 8 };
          if (g.up.length === 1 && g.up[0] === 8) return { type: 'flip', i: 1 };
        } else {
          if (!g.up.length && g.taken[7] === null) return { type: 'flip', i: 7 };
          if (g.up.length === 1 && g.taken[3] === null && g.up[0] !== 3) return { type: 'flip', i: 3 };
        }
      }
      return null;
    },
    tips: [
      { vi: 'Ván này có 16 lá úp, mỗi hình có 2 lá. Tới lượt, bạn lật 2 lá tìm hình giống nhau. Hết lá, ai có <b>nhiều cặp nhất</b> thì thắng.',
        en: 'There are 16 cards, two of each picture. Flip 2 cards on your turn to find a match. When the board is clear, whoever has the <b>most pairs</b> wins.' },
      { at: '.lh-ban', vi: '<b>Lượt bạn</b> thì lật 2 lá. Hết giờ, máy lật giùm một lá ngẫu nhiên. Nếu máy lật lá đầu, bạn còn 3 giây để lật lá thứ hai.',
        en: '<b>Your turn</b> means you flip 2 cards. If time runs out, the table flips a random card for you. If it flips the first card, you have 3 seconds to flip the second.' },
      { at: '.lh-strip', vi: 'Số bên cạnh mỗi người là số cặp đã ăn. Tới lượt ai thì ô của người đó có viền vàng.',
        en: 'The number by each player shows how many pairs they’ve collected. The gold border shows whose turn it is.' },
      { do: '.lh-card.can[data-i="0"]', vi: 'Đến lượt bạn rồi! Chạm lá đầu tiên này để lật lên.',
        en: 'Your turn! Tap this first card to flip it over.' },
      { when: v => v.myTurn && v.up.length === 1, after: 1500, do: '.lh-card.can[data-i="1"]',
        vi: 'Lá <b>Phở</b>! Cả bàn đều thấy lá vừa lật. Giờ chạm lá kế bên để lật lá thứ hai.',
        en: '<b>Pho</b>! Everyone sees what you flip. Now tap the card next to it for your second flip.' },
      { when: v => v.stage === 'miss', during: true, after: 600, at: '.lh-card.miss',
        vi: 'Phở với Bánh mì khác hình nên <b>trượt</b>. Nhớ chỗ hai lá này nha. Hai lá úp lại rồi tới lượt Mít.',
        en: 'Pho and Banh mi don’t match. That’s a <b>miss</b>. Remember where they are. Both cards turn face down, then it’s Mít’s turn.' },
      { when: v => v.myTurn && v.flipNo >= 8, after: 1500, do: '.lh-card.can[data-i="0"]',
        vi: 'Mít trượt. Huy nhớ chỗ lá Bánh mì bạn lật nên ăn được một cặp, rồi lật tiếp mà trượt. Tới bạn, chạm lá <b>Phở</b> hồi nãy.',
        en: 'Mít missed. Huy remembered your Banh mi, took the pair, then missed on his next try. Your turn. Tap the <b>Pho</b> you saw earlier.' },
      { when: v => v.myTurn && v.up.length === 1 && v.up[0] === 0, after: 1500, do: '.lh-card.can[data-i="5"]',
        vi: 'Đúng là <b>Phở</b>. Hồi nãy Mít lật lá Phở còn lại ở hàng thứ hai. Chạm lá đó để ăn cặp.',
        en: 'That’s <b>Pho</b>. Mít flipped the other Pho in the second row. Tap it to take the pair.' },
      { when: v => v.myTurn && v.players[0].pairs === 1 && v.up.length === 0, after: 1500, do: '.lh-card.can[data-i="2"]',
        vi: 'Hai lá Phở trùng hình nên bạn lấy cả cặp ra khỏi bàn và được <b>lật tiếp</b>. Chạm lá <b>Nón lá</b> Mít đã lật.',
        en: 'The two Pho cards match. You take the pair off the board and <b>flip again</b>. Tap the <b>Conical hat</b> that Mít flipped.' },
      { when: v => v.myTurn && v.up.length === 1 && v.up[0] === 2, after: 1500, do: '.lh-card.can[data-i="7"]',
        vi: 'Đây là <b>Nón lá</b>. Huy đã lật lá Nón lá còn lại ở cuối hàng thứ hai. Chạm lá đó để ăn thêm một cặp.',
        en: 'That’s a <b>Conical hat</b>. Huy flipped the other one at the end of the second row. Tap it to take another pair.' },
      { when: v => v.myTurn && v.players[0].pairs === 2 && v.up.length === 0, after: 1500, at: '.lh-pl.me',
        vi: 'Bạn ăn 2 cặp liền nên có <b>Chuỗi ×2</b> 🔥. Mỗi cặp vẫn chỉ tính 1 điểm. Trượt là hết chuỗi. Giờ mình tua qua vài lượt.',
        en: 'Two pairs in a row give you a <b>Streak ×2</b> 🔥. Each pair still counts as one point. A miss ends your streak. Let’s skip ahead a few turns.',
        go: S => endgame(S) },
      { at: '.lh-ban', vi: '<b>Còn 2 cặp cuối</b>. Mỗi người đang có 2 cặp. Tới lượt bạn, ăn hết 2 cặp này là thắng.',
        en: '<b>Last 2 pairs</b>. Everyone has 2 pairs so far. It’s your turn. Take both remaining pairs to win.' },
      { do: '.lh-card.can[data-i="9"]', vi: 'Chạm lá này để coi hình gì.',
        en: 'Tap this card to see what’s on it.' },
      { when: v => v.myTurn && v.up.length === 1 && v.up[0] === 9, after: 1500, do: '.lh-card.can[data-i="14"]',
        vi: 'Lá <b>Đèn lồng</b>. Chạm lá thứ ba từ trái qua ở hàng cuối để ghép cặp.',
        en: 'It’s a <b>Lantern</b>. Tap the third card from the left in the bottom row to make a match.' },
      { when: v => v.myTurn && v.left === 1 && v.up.length === 0, after: 1500, do: '.lh-card.can[data-i="13"]',
        vi: 'Ăn cặp Đèn lồng là bạn có 3 cặp và được lật tiếp. Còn <b>cặp cuối</b>! Chạm lá bên trái trước.',
        en: 'The Lantern pair brings you to 3 pairs, so you flip again. <b>Last pair!</b> Tap the card on the left first.' },
      { when: v => v.myTurn && v.left === 1 && v.up.length === 1, after: 1500, do: '.lh-card.can[data-i="15"]',
        vi: 'Lá <b>Con trâu</b>. Mỗi hình có đúng 2 lá nên lá cuối cũng là Con trâu. Chạm lá đó để ăn cặp thứ tư.',
        en: 'It’s a <b>Buffalo</b>. Each picture appears twice, so the last card must be a Buffalo too. Tap it to take your fourth pair.' }
    ],
    win: { vi: 'Bạn thắng với 4 cặp, Mít và Huy mỗi người có 2 cặp. Ai ít cặp hơn người dẫn đầu thì thua, ai cùng đứng nhất thì cùng thắng.',
      en: 'You won with 4 pairs. Mít and Huy had 2 each. Players tied for first share the win. Everyone else loses.' },
    lose: { vi: 'Hết lá, bạn có ít cặp hơn người dẫn đầu nên thua. Ai có nhiều cặp nhất thì thắng, kể cả khi có nhiều người cùng đứng nhất.',
      en: 'You finished with fewer pairs than the leader. Whoever has the most pairs wins. Players tied for first share the win.' }
  };
})();
