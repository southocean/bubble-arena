/* Ván nháp: Đua Trâu. Real roll, stage bet + leg scoring, lotus pond tile, final First & Last bets, and the finishing roll. */
(function () {
  const C = ['red', 'blue', 'green', 'yellow', 'purple'];
  const mkTrack = m => { const t = Array.from({ length: 22 }, () => []); Object.keys(m).forEach(k => { t[+k] = m[k].slice(); }); return t; };
  const freshTiles = () => { const o = {}; C.forEach(c => { o[c] = [5, 3, 2, 2]; }); return o; };
  const giveTicket = (g, who, c) => { if (!g.tiles[c].length) return; g.tickets[who].push({ c, v: g.tiles[c].shift() }); };
  const setCoins = (S, map) => {
    const g = S.dl; let sum = 0;
    S.players.forEach(p => { const n = map[p.name] != null ? map[p.name] : g.coins[p.name]; g.coins[p.name] = n; p.chips = n; sum += n; });
    g.ledger = sum - 3 * S.players.length;
  };
  const clear = g => { g.stage = 'turn'; g.beat = null; g.deadline = null; g.last = null; g.legNow = null; };
  const outFor = (cols, by) => cols.map(c => ({ c, v: 2, by, named: c, mover: c }));

  window.Trials.duatrau = {
    bots: 2, opts: { turnSec: 0, crazy: 0 }, pace: 900, finaleMs: 4200,
    setup: S => {
      const g = S.dl;
      clear(g); g.turn = 0; g.turnNo = 1; g.leg = 1;
      g.track = mkTrack({ 1: ['purple'], 2: ['yellow', 'green'], 3: ['blue', 'red'] });
      g.startRank = ['red', 'blue', 'green', 'yellow', 'purple'];
      g.tower = C.slice(); g.out = []; g.spect = {}; g.piles = { win: [], lose: [] };
    },
    bot: (S, name, me) => {
      const g = S.dl;
      if (g.leg <= 2) return { type: 'roll' };
      if (g.leg === 3) {
        if (g.tiles.yellow.length) return { type: 'bet', c: 'yellow' };
        if (g.tiles.green.length) return { type: 'bet', c: 'green' };
      }
      return null;
    },
    tips: [
      { vi: '5 con trâu đua quanh ruộng. Bạn <b>đặt cược</b> chứ không lái trâu. Tính tiền xong, ai nhiều <b>xu</b> nhất thì thắng. Bằng nhau ở hạng nhất thì cùng thắng.', en: 'Five buffalo race round the paddy. You <b>bet</b> on them. Nobody steers. Whoever has the most <b>coins</b> after all bets are paid wins. Tied leaders share the win.' },
      { at: '.dl-pl.me', vi: 'Đây là số xu của bạn. Ai cũng có <b>3 xu</b> lúc đầu. Ô tên ai sáng thì tới lượt người đó.', en: 'These are your coins. Everyone starts with <b>3 coins</b>. The highlighted name shows whose turn it is.' },
      { at: '.dl-b.c-red, .dl-b.c-blue', vi: 'Trâu tới ô có trâu khác thì leo lên lưng. Con nào chạy cũng cõng hết mấy con trên lưng. Cùng ô, con ở trên xếp trước. <b>Đỏ</b> đang nhất, <b>Lam</b> nhì.', en: 'A buffalo lands on top of any others there and carries everyone above it when it moves. Higher up ranks ahead. <b>Red</b> is first, <b>Blue</b> second.' },
      { do: '.dl-gieo', vi: 'Mỗi lượt làm <b>1 việc</b>. Bấm <b>🎲 Gieo</b> lấy ngẫu nhiên 1 xúc xắc trong tháp. Trâu cùng màu chạy 1–3 ô, bạn được ngay <b>1 xu</b>.', en: 'Take <b>one action</b> per turn. Tap <b>🎲 Roll</b> to draw a random die from the tower. The matching buffalo moves 1–3 squares. You get <b>1 coin</b> right away.' },
      { at: '.dl-tray', when: v => v.myTurn && v.turnNo > 1, after: 1500,
        vi: 'Bạn được 1 xu. Hai người kia cũng vừa gieo. Mỗi màu ra 1 lần. Đủ 5 viên là hết <b>chặng</b>, trừ khi có trâu về đích sớm. Giờ thử thế khác để cược.',
        en: 'You got 1 coin. Both opponents rolled too. Each colour comes out once. Five dice end a <b>stage</b> unless the race ends sooner. Try a new setup for betting.',
        go: (S, me) => {
          const g = S.dl, b0 = S.players[1].name, b1 = S.players[2].name;
          clear(g); g.turn = 0; g.turnNo++; g.leg = 1;
          g.track = mkTrack({ 1: ['purple'], 4: ['green', 'yellow'], 5: ['blue', 'red'] });
          g.tower = ['red', 'purple'];
          g.out = [...outFor(['blue'], me), ...outFor(['green'], b0), ...outFor(['yellow'], b1)];
          g.tiles = freshTiles(); g.spect = {}; S.players.forEach(p => { g.tickets[p.name] = []; });
        } },
      { do: '.dl-bet.c-red.can', vi: 'Đỏ đang nhất, xúc xắc Đỏ chưa ra. Cược chặng là đoán con nào dẫn đầu lúc hết chặng. Vé mỗi màu lấy từ trên xuống <b>5, 3, 2, 2</b>. Chạm <b>vé Đỏ 5</b>.', en: 'Red leads and its die is still in the tower. Bet on who will lead at stage end. Each stack pays out tickets in order <b>5, 3, 2, 2</b>. Tap the <b>Red 5 ticket</b>.' },
      { do: '[data-act="dl-go"]', vi: 'Bấm <b>Cược chặng</b> lấy vé Đỏ 5. Hết chặng, Đỏ nhất thì ăn <b>5 xu</b> như ghi trên vé, nhì ăn 1 xu, còn lại mất 1 xu. Hết xu thì khỏi trừ.', en: 'Tap <b>Stage bet</b> for the Red 5 ticket. If Red finishes the stage first, you get the ticket value, <b>5 coins</b>. Second pays 1. Otherwise lose 1, down to 0.' },
      { at: '.dl-pl.me', when: v => v.myTurn && v.leg === 2, after: 1500,
        vi: 'Đỏ nhất chặng 1. Vé Đỏ 5 giúp bạn từ 4 lên <b>9 xu</b>. Qua chặng mới, thu hết vé và thẻ trên đường, bỏ xúc xắc lại vô tháp.',
        en: 'Red won stage 1. Your Red 5 ticket took you from 4 to <b>9 coins</b>. Each new stage clears the tickets and track tiles and refills the tower.' },
      { do: '.dl-cell.can[data-sp="10"]', vi: 'Chạm ô trống <b>số 10</b> để đặt thẻ đường (Ao sen hay Bùn lầy), tính là 1 việc. Tránh ô 1, ô có trâu, ô có thẻ người khác và hai ô sát thẻ đó. Đặt lại là dời thẻ của bạn.', en: 'Tap empty <b>square 10</b> to place a tile (Lotus pond or Mud); it’s your action. Avoid square 1, buffalo, other players’ tiles and squares next to their tiles. Placing again moves your tile.' },
      { do: '[data-act="dl-go"][data-side="1"]', vi: 'Cả chồng dừng ở thẻ bạn thì bạn ăn <b>1 xu</b>. Ao sen đẩy tới 1 ô, leo lên trên. Bùn lầy kéo lùi 1 ô, chui xuống dưới. Bấm <b>🪷 Ao sen</b>.', en: 'You get <b>1 coin</b> per stack that lands here. Lotus pond moves it forward 1 square on top. Mud moves it back 1 underneath. Tap <b>🪷 Lotus</b>.' },
      { do: '.dl-gieo', when: v => v.myTurn && v.leg === 2 && v.out.length === 2, after: 1500,
        vi: 'Ao sen của bạn ở ô 10. Hai người kia vừa gieo. Mỗi lần trâu đáp đúng ô 10, bạn được 1 xu. Bấm <b>🎲 Gieo</b> tiếp.',
        en: 'Your Lotus pond is on square 10. Both opponents rolled. You get 1 coin each time a buffalo lands on 10. Tap <b>🎲 Roll</b> again.' },
      { at: '.dl-cards', when: v => v.myTurn && v.leg === 3, after: 1500,
        vi: 'Hết chặng 2 rồi. Đây là 5 <b>thẻ cược cuối</b> để đoán trâu về nhất hay về bét cả cuộc đua. Mỗi màu chỉ được úp 1 lần cả ván. Giờ tới cảnh gần đích.',
        en: 'Stage 2 is over. Use these 5 <b>final bet</b> cards to pick who finishes First or Last in the race. Use each colour once per game. Let’s skip ahead near the finish.',
        go: (S, me) => {
          const g = S.dl, b0 = S.players[1].name, b1 = S.players[2].name;
          clear(g); g.turn = 0; g.turnNo++; g.leg = 3;
          g.track = mkTrack({ 9: ['purple'], 11: ['yellow'], 12: ['green'], 16: ['blue', 'red'] });
          g.tower = ['red'];
          g.out = [...outFor(['yellow'], b0), ...outFor(['purple'], b1), ...outFor(['green'], me), ...outFor(['blue'], b0)];
          g.tiles = freshTiles(); g.spect = {}; g.piles = { win: [], lose: [] }; S.players.forEach(p => { g.tickets[p.name] = []; });
          giveTicket(g, me, 'red'); giveTicket(g, b1, 'yellow');
          g.st[me].bets++; g.st[b1].bets++;
          g.st[me].rolls++; g.st[b0].rolls += 2; g.st[b1].rolls++;
          g.turnNo += 5;
          setCoins(S, { [me]: g.coins[me] + 1, [b0]: g.coins[b0] + 2, [b1]: g.coins[b1] + 1 });
        } },
      { at: '.dl-mytix', vi: 'Đã qua vài lượt chặng 3. Bạn gieo thêm 1 lần và lấy <b>vé Đỏ 5</b>. Vé này tính riêng với thẻ cược cuối.', en: 'A few turns into stage 3, you’ve rolled once more and taken a <b>Red 5 ticket</b>. It pays separately from your final bets.' },
      { do: '.dl-card.c-red.can', also: '.dl-b.c-red', vi: '<b>Đỏ</b> đang nhất. Chạm thẻ <b>Đỏ</b> để đoán Đỏ về nhất cả cuộc đua.', en: '<b>Red</b> leads. Tap your <b>Red</b> card to bet that Red will win the race.' },
      { do: '[data-act="dl-go"][data-pile="win"]', vi: 'Bấm <b>🏆 Về nhất</b> để úp thẻ Đỏ. Tính theo thứ tự úp, ai đoán đúng đầu tiên ăn <b>8 xu</b>, kế tới 5, 3, 2, rồi 1 xu mỗi người. Sai mất 1 xu.', en: 'Tap <b>🏆 First</b> to play Red face down. In betting order, correct picks earn <b>8 coins</b>, then 5, 3, 2 and 1 each after that. A wrong pick costs 1.' },
      { do: '.dl-card.c-purple.can', when: v => v.myTurn, vi: 'Bạn đã úp Đỏ vào Về nhất. <b>Tím</b> đang cuối ở ô 9. Chạm thẻ <b>Tím</b> để đoán Tím về bét.', en: 'You’ve bet on Red to finish First. <b>Purple</b> trails on square 9. Tap your <b>Purple</b> card to bet on Last.' },
      { do: '[data-act="dl-go"][data-pile="lose"]', vi: 'Bấm <b>🐢 Về bét</b> để úp thẻ Tím. Chồng này tính riêng, cũng trả 8, 5, 3, 2 rồi 1 xu. Bạn úp đầu tiên nên Tím về bét là ăn thêm <b>8 xu</b>.', en: 'Tap <b>🐢 Last</b> to play Purple. This pile pays separately, also 8, 5, 3, 2, then 1 coin. You’re first to bet here, so Purple finishing last earns you <b>8 more</b>.' },
      { do: '.dl-gieo', when: v => v.myTurn, vi: 'Đã úp Tím. Đỏ ở ô 16, chỉ còn xúc xắc Đỏ. Bấm <b>🎲 Gieo</b>. Đỏ chạy <b>qua ô 16</b> là hết đua ngay. Tính chặng cuối rồi lật thẻ cược cuối.', en: 'Purple is in. Red is on 16 with only Red’s die left. Tap <b>🎲 Roll</b>. Passing <b>square 16</b> ends the race immediately. Score the last stage, then reveal final bets.' }
    ],
    win: { vi: 'Đỏ về nhất, Tím về bét. Bạn ăn 5 xu từ vé Đỏ và 8 xu mỗi thẻ cược cuối, tổng cộng 21 xu tiền cược. Bạn có nhiều xu nhất.', en: 'Red finished first and Purple last. Your Red ticket paid 5 coins and your two final bets paid 8 each. That’s 21 coins from bets. You had the most coins.' },
    lose: { vi: 'Tính hết vé và thẻ cược cuối, có người nhiều xu hơn bạn. Mỗi vé hạng ba trở xuống và mỗi thẻ đoán sai làm bạn mất 1 xu nếu còn xu.', en: 'Someone had more coins after all bets were settled. Each ticket below second place and each wrong final bet costs 1 coin if you have one left.' }
  };
})();
