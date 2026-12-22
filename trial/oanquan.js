/* Ván nháp: Ô Ăn Quan. Three set boards: a plain sow, a capture chain that takes a quan, and the last move of the game. */
(function () {
  const board = (S, d, q, cap) => { const t = S.oq; t.d = d.slice(); t.q = q.slice(); t.cap = cap.map(c => ({ d: c[0], q: c[1] })); t.debt = [0, 0]; t.turn = 0; t.stage = 'move'; t.beat = null; t.last = null; t.hint = null; t.deadline = null; };
  const Q = [0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1];
  window.Trials.oanquan = {
    bots: 1, opts: { turnSec: 0 },
    setup: S => { S.oq.turn = 0; S.oq.hint = null; S.oq.stage = 'move'; S.oq.beat = null; },
    tips: [
      { vi: 'Ai nhiều điểm hơn thì thắng. Viên nhỏ gọi là <b>dân</b>, được 1 điểm. Viên lớn gọi là <b>quan</b>, được 10 điểm.', en: 'Score more points than your opponent to win. Each small <b>pebble</b> is worth 1 point and each big <b>mandarin stone</b> is worth 10.' },
      { at: '.oq-pit.mine', vi: 'Năm ô dân hàng dưới là của bạn. Tới lượt, bạn chọn một ô còn sỏi ở hàng này để rải.', en: 'These five bottom squares are yours. Start your turn by choosing one that still has pebbles.' },
      { at: '.oq-pit.q[data-p="5"]', vi: 'Mỗi đầu bàn có một <b>ô quan</b>. Lúc đầu, mỗi ô có một viên quan. Không ai được bốc sỏi từ ô quan để rải.', en: 'Each end has a <b>mandarin pit</b> that starts with one mandarin stone. Neither player can pick up stones from these pits to sow.' },
      { do: '.oq-pit.can[data-p="1"]', vi: 'Chạm ô có 5 viên này để chọn. Rồi bạn chọn rải sang trái hay sang phải.', en: 'Tap this square to select its 5 pebbles. Then choose whether to sow left or right.' },
      { do: '.oq-go.r', vi: 'Bấm <b>Rải ➡</b> để bốc hết 5 viên, rải sang phải mỗi ô một viên, kể cả ô quan. Viên cuối rơi vào ô viền vàng.', en: 'Tap <b>Sow ➡</b> to pick up all 5 pebbles and drop one in each pit to the right, including the mandarin pit. The last lands in the gold outline.' },
      { at: '.oq-pl.bot', when: v => !v.beat && v.last && v.last.seat === v.mySeat && v.last.haul === 6, vi: 'Bạn vừa ăn được <b>6 điểm</b>. Rải hết 5 viên mà ô kế còn sỏi thì bốc rải tiếp. Rải hết mà ô kế <b>trống</b> thì ăn ô sau nó.', en: 'You scored <b>6 points</b>. After your first 5 pebbles, the next square still had pebbles, so you picked them all up and kept sowing before taking 6.' },
      { at: '.oq-pl.top', when: v => !v.myTurn && !v.beat, vi: 'Giờ tới lượt đối thủ. Họ chọn một ô còn sỏi ở hàng trên rồi rải sang trái hoặc phải, y như bạn.', en: 'Now your opponent picks a square with pebbles in the top row and sows left or right, just like you.',
        go: undefined },
      { at: '.oq-bwrap', when: v => v.myTurn && v.turnNo > 1, vi: 'Tới lượt bạn lại rồi. Sau viên cuối, gặp ô quan còn sỏi hoặc <b>hai ô trống liền nhau</b> thì hết lượt.', en: 'Your turn again. After the last pebble, your turn ends if the next pit is a mandarin pit with stones or the next <b>two pits are empty</b>.',
        go: S => board(S, [3, 2, 4, 3, 1, 0, 2, 0, 6, 5, 4, 0], Q, [[10, 0], [10, 0]]) },
      { do: '.oq-pit.can[data-p="3"]', vi: 'Bàn đã xếp lại để bạn tập <b>ăn</b>. Chạm ô có 3 viên này.', en: 'The board has been reset to show how to <b>capture</b>. Tap this square with 3 pebbles.' },
      { do: '.oq-go.r', vi: 'Bấm <b>Rải ➡</b>. Sau viên cuối là một <b>ô trống</b>, kế đó là ô có 6 viên. Bạn ăn hết 6 viên đó.', en: 'Tap <b>Sow ➡</b>. The last pebble lands just before an <b>empty pit</b>. The pit beyond it holds 6 pebbles, so you take all 6.' },
      { at: '.oq-pl.bot', when: v => !v.beat && v.last && v.last.seat === v.mySeat && v.last.haul === 6, vi: 'Bạn ăn thêm 6 dân, từ 10 lên <b>16 điểm</b>. Chỗ này hiện số điểm, sỏi đã ăn và cơ hội thắng của bạn.', en: 'You took 6 pebbles, bringing your score from 10 to <b>16</b>. Here you can see your score, captured stones and chance to win.' },
      { at: '.oq-bwrap', when: v => v.myTurn, vi: 'Ăn ô quan thì lấy cả quan lẫn dân trong ô. Sau ô vừa ăn, nếu lại có một ô trống rồi tới ô có sỏi, bạn được <b>ăn tiếp</b>.', en: 'Taking a mandarin pit gets you its mandarin stone and all its pebbles. If an empty pit and then a pit with stones come next, you <b>capture again</b>.',
        go: S => board(S, [2, 0, 1, 0, 0, 2, 0, 4, 3, 5, 2, 0], Q, [[17, 0], [14, 0]]) },
      { do: '.oq-pit.can[data-p="2"]', vi: 'Bàn đã xếp lại để bạn tập ăn liền hai ô. Chạm ô có một viên này.', en: 'The board has been reset for a chain of two captures. Tap this square with one pebble.' },
      { do: '.oq-go.r', vi: 'Bấm <b>Rải ➡</b>. Qua một ô trống, bạn ăn ô quan bên phải. Qua thêm một ô trống nữa, bạn ăn tiếp 4 dân ở hàng trên.', en: 'Tap <b>Sow ➡</b>. Skip one empty square to take the right mandarin pit. Skip another empty square to take 4 more pebbles in the top row.' },
      { at: '.oq-pl.bot', when: v => v.myTurn, vi: 'Bạn vừa ăn liền hai ô, được 1 quan và 6 dân, thêm <b>16 điểm</b>. Tới lượt mà cả 5 ô của bạn đều trống thì bạn lấy 5 dân đã ăn, bỏ mỗi ô một viên.', en: 'Your two captures earned <b>16 points</b> from 1 mandarin and 6 pebbles. If all 5 of your squares are empty when your turn starts, refill each with 1 captured pebble.',
        go: S => board(S, [0, 0, 1, 0, 2, 0, 3, 0, 0, 0, 2, 1], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1], [[20, 1], [21, 0]]) },
      { at: '.oq-pit.q[data-p="11"]', vi: 'Bàn đã xếp lại. Chỉ ô quan bên trái còn sỏi. Khi <b>cả hai ô quan trống</b>, ván kết thúc. Dân còn bên nào thì bên đó lấy.', en: 'The board has been reset. Only the left mandarin pit still has stones. When <b>both pits are empty</b>, each player takes the pebbles on their side.' },
      { do: '.oq-pit.can[data-p="2"]', vi: 'Chạm ô có một viên này để chọn nước cuối.', en: 'Tap this square with one pebble to set up your last move.' },
      { do: '.oq-go.l', vi: 'Bấm <b>⬅ Rải</b> để ăn viên quan cuối và 1 dân trong ô đó.', en: 'Tap <b>⬅ Sow</b> to take the last mandarin stone and the pebble in its pit.' }
    ],
    win: { vi: 'Thu quân xong, bạn được 44 điểm, đối thủ được 26. Nhiều điểm hơn thì thắng, ít hơn thì thua, bằng điểm thì hoà.', en: 'After the sweep, you won 44 to 26. A higher score wins, a lower score loses, and equal scores mean a draw.' },
    lose: { vi: 'Thu quân xong, bạn ít điểm hơn nên thua. Nhiều điểm hơn thì thắng, bằng điểm thì hoà.', en: 'You lost because you had fewer points after the sweep. A higher score wins and equal scores mean a draw.' }
  };
})();
