/* Ván nháp: Cờ Cá Ngựa. Real roll, leaving the stable, switching horses, kicking an opponent home, exact gate, and climbing to win. */
(function () {
  const stageMove = (S, me, h0, h1, dice, pickFn) => {
    const t = S.cn;
    S.players[0].horses = h0.slice();
    S.players[1].horses = h1.slice();
    t.turn = 0; t.turnNo++; t.stage = 'move'; t.beat = null; t.deadline = null; t.last = null;
    t.dice = dice.slice(); t.prev = null; t.used = [false, false]; t.rolls = 1; t.forced = false;
    t.rollAt = Date.now() - 2000;
    const moves = [], seen = {};
    dice.forEach((d, di) => {
      if (seen[d]) return; seen[d] = 1;
      CaNgua._t.legal(S, me, d).forEach(m => moves.push(Object.assign(m, { di, d })));
    });
    t.moves = moves;
    t.auto = false;
    t.hint = (pickFn && pickFn(moves)) || CaNgua._t.best(S, me, moves);
  };

  window.Trials.cangua = {
    bots: 1, opts: { horses: 2, start: 16, turnSec: 0 }, pace: 1100,
    setup: S => {
      const t = S.cn;
      S.players[0].ci = 0; S.players[1].ci = 2;
      S.players[0].horses = [-1, -1]; S.players[1].horses = [-1, -1];
      t.turn = 0; t.stage = 'roll'; t.beat = null; t.deadline = null; t.dice = null; t.prev = null;
      t.last = null; t.used = [false, false]; t.rolls = 0; t.moves = []; t.auto = false; t.rollAt = null;
    },
    tips: [
      { vi: 'Mỗi bên có 2 ngựa. Cho ngựa chạy một vòng ngược chiều kim đồng hồ rồi lên chuồng. Ai chiếm đủ <b>bậc 5 và 6</b> trước thì thắng.', en: 'You each have 2 horses. Race them counterclockwise around the board and up the home steps. First to fill <b>steps 5 and 6</b> wins.' },
      { at: '.cn-pl.me', vi: 'Bạn cầm ngựa <b>đỏ</b>, chuồng ở góc dưới bên trái. Mỗi ngựa có một dấu dưới tên bạn. Vòng tròn rỗng là còn trong chuồng, chấm đặc là đang chạy, sao là đã lên bậc.', en: 'You’re <b>red</b>. Your stable is at the bottom left. Each horse has a marker under your name. A ring means waiting, a dot means racing, a star means home.' },
      { do: '.cn-rollb', vi: 'Tới lượt bạn. Bấm <b>Gieo xúc xắc</b>. Dùng từng con xúc xắc riêng. Bạn có thể cho một ngựa đi hai lần hoặc mỗi ngựa đi một lần.', en: 'Your turn. Tap <b>Roll the dice</b>. Use each die separately. You can move one horse twice or move two horses once each.' },
      { at: '.cn-bar .cn-dice', when: v => v.myTurn && v.turnNo === 1 && v.rolls === 1 && !!v.dice, during: true, after: 1100,
        vi: 'Ra <b>1 hoặc 6</b> mới đưa ngựa ra ô ★ được. Chỉ có một nước thì ngựa tự đi. Xúc xắc nào không dùng được thì bỏ qua.',
        en: 'You need a <b>1 or 6</b> to leave the stable onto ★. If there’s only one move, it plays automatically. You lose any die you can’t use.' },
      { when: v => v.myTurn && !v.auto && (v.turnNo > 1 || (v.stage === 'roll' && v.rolls > 0) || (v.stage === 'move' && v.rollAgo >= 950)),
        vi: 'Hai con cùng số là <b>đổ đôi</b>. Bạn được gieo tiếp, tổng cộng tối đa 3 lần mỗi lượt. Giờ mình xếp sẵn bàn với <b>6 và 4</b> cho bạn tập.',
        en: 'Two matching dice are <b>doubles</b>. Roll again, up to 3 rolls total per turn. Next, we’ll set up a practice position with a <b>6 and 4</b>.',
        go: (S, me) => stageMove(S, me, [-1, 5], [-1, 10], [6, 4], mv => mv.find(m => m.leave)) },
      { do: '.cn-gob', also: '.cn-ghost', vi: 'Bóng ngựa mờ cho biết ngựa sẽ tới đâu. Con 6 đang được chọn. Bấm <b>Ra quân</b> để đưa ngựa ra ô ★ đỏ.', en: 'The ghost shows where your horse will land. The 6 is selected. Tap <b>Leave stable</b> to put a horse on the red ★.' },
      { do: '.cn-h.can:not(.sel)', when: v => v.myTurn && v.stage === 'move' && v.used[0] && !v.used[1],
        also: '.cn-h.can', vi: 'Một ngựa vừa ra quân. Còn con 4, cả hai ngựa đều đi được. Máy chọn sẵn một con. Chạm <b>ngựa đang sáng</b> để đổi sang con kia.',
        en: 'One horse just left the stable. Either horse can use the 4. One is already selected. Tap the <b>highlighted horse</b> to switch.' },
      { do: '.cn-gob', also: '.cn-ghost', vi: 'Bạn đã đổi ngựa nên bóng mờ cũng đổi chỗ. Bấm <b>Đi 4</b> để ngựa vừa chọn chạy 4 ô.', en: 'The ghost moved to show where your new pick will land. Tap <b>Move 4</b> to go 4 squares.' },
      { at: '.cn-wait', when: v => !v.myTurn && v.stage === 'roll',
        vi: 'Ngựa bạn đã đi 4 ô. Giờ tới lượt bên vàng gieo và đi như bạn. Nếu họ chiếm đủ bậc 5 và 6 trước thì bạn thua.',
        en: 'Your horse moved 4 squares. Now Yellow rolls and moves just like you. If Yellow fills steps 5 and 6 first, you lose.' },
      { when: v => v.myTurn && v.stage === 'roll',
        vi: 'Không được nhảy qua ngựa nào hay đứng chung ô với ngựa mình. Tới đúng ô ngựa bên kia thì <b>đá</b> nó về chuồng. Giờ tập đá với con 4.',
        en: 'You can’t jump over any horse or land on your own. Land on an opponent’s horse to <b>kick</b> it back to its stable. Next, try a kick with a 4.',
        go: (S, me) => stageMove(S, me, [12, 20], [42, -1], [4, 2], mv => mv.find(m => m.kick)) },
      { do: '.cn-gob', also: '.cn-ghost', vi: 'Ngựa vàng ở trước ngựa bạn đúng 4 ô. Bấm <b>💥 Đá!</b> để đưa nó về chuồng xuất phát.', en: 'The yellow horse stands on the lit square, exactly 4 ahead. Tap <b>💥 Kick!</b> to send it back to its stable.' },
      { do: '.cn-gob', when: v => v.myTurn && v.stage === 'move' && v.used[0] && !v.used[1],
        vi: 'Ngựa vàng bị đá về chuồng, phải ra quân lại từ đầu. Bạn còn con 2. Bấm <b>Đi 2</b>.',
        en: 'The yellow horse is back in its stable and has to start over. You still have the 2. Tap <b>Move 2</b>.' },
      { at: '.cn-board .cn-svg > circle[fill="#d8352c"]', when: v => v.myTurn && v.stage === 'roll',
        vi: 'Bạn đã đi thêm 2 ô. Chấm đỏ là <b>cửa chuồng</b>. Chạy hết vòng phải dừng đúng đây, không được đi lố. Giờ mình xếp ngựa gần cửa cho bạn tập.',
        en: 'You moved 2 more squares. The red dot is your <b>gate</b>. You must land exactly here at the end of a lap. Next, we’ll put a horse near the gate.',
        go: (S, me) => stageMove(S, me, [47, 53], [5, -1], [3, 6], mv => mv.find(m => m.gate)) },
      { at: '.cn-h.c-red.col', vi: 'Ngựa này đang ở bậc 3. Muốn lên cao hơn phải gieo đúng số bậc muốn tới. Ra 6 thì lên bậc 6, miễn là đường trống.', en: 'This horse is on step 3. To climb higher, roll the number of the step you want. A 6 takes it to step 6 if the way is clear.' },
      { do: '.cn-gob', vi: 'Ngựa ngoài đường còn cách cửa 3 ô. Bấm <b>Tới cửa chuồng</b> để dùng con 3. Còn con 6 cho ngựa trên bậc.', en: 'Your horse on the track is 3 squares from the gate. Tap <b>To the gate</b> to use the 3. That leaves the 6 for the horse on the steps.' },
      { at: '.cn-h.c-red.col', when: v => v.myTurn && v.stage === 'roll',
        vi: 'Một ngựa đã tới cửa. Ngựa ở bậc 3 tự lên <b>bậc 6</b> vì chỉ còn nước đó. Giờ mình xếp sẵn con 5 cho bạn tập về đích.',
        en: 'One horse reached the gate. The other moved from step 3 to <b>step 6</b> automatically because it was the only move. Next, we’ll set up a 5 to finish.',
        go: (S, me) => stageMove(S, me, [50, 56], [8, -1], [5, 1], mv => mv.find(m => m.d === 5)) },
      { do: '.cn-gob', vi: 'Từ cửa, gieo số mấy thì lên bậc đó, không được nhảy qua ngựa mình. Bấm <b>Lên bậc 5</b> để chiếm đủ bậc 5 và 6.', en: 'From the gate, the die gives your destination step. You can’t jump over your own horse. Tap <b>Up to step 5</b> to fill steps 5 and 6.' }
    ],
    win: { vi: 'Bạn chiếm đủ bậc 5 và 6 trước. Để Số ngựa ở Tự động thì bàn 2 người có 4 ngựa mỗi bên (bậc 3–6), bàn 3–4 người có 3 ngựa mỗi bên (bậc 4–6).', en: 'You filled steps 5 and 6 first. With Horses on Auto, 2 players get 4 horses each (steps 3–6), and 3–4 players get 3 each (steps 4–6).' },
    lose: { vi: 'Bên vàng chiếm đủ bậc 5 và 6 trước bạn. Đưa cả hai ngựa lên chuồng mà chưa đứng đủ hai bậc đó thì vẫn chưa thắng.', en: 'Yellow filled steps 5 and 6 first. Getting both horses onto the home steps only wins if they’re on those two steps.' }
  };
})();
