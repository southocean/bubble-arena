/* Ván nháp: Pháo Nổ. Classic deck: Mở Quẻ spots a Pháo on top, Trốn Tiết pushes it onto a bot (boom!), Đéo! undoes an Attack, then Xô Nước douses a Pháo and hides it on top to win. */
(function () {
  const mk = (S, ts) => ts.map(t => ({ id: S.nid++, t }));

  window.Trials.phao = {
    bots: 2,
    pace: 2300,
    before: S => { S.expansion = false; S.packs = {}; },
    setup: S => {
      S.players[0].hand = mk(S, ['defuse', 'nope', 'skip', 'future']);
      S.players[1].hand = mk(S, ['banhmi', 'pho', 'trasua']);
      S.players[2].hand = mk(S, ['attack', 'banhmi', 'pho', 'trasua']);
      S.deck = mk(S, ['bomb', 'banhmi', 'pho', 'chagio', 'bomb', 'saurieng']);
      S.discard = [];
      S.turn = 0; S.turnsLeft = 1; S.again = false; S.dir = 1; S.turnNo = 1;
      S.pending = null; S.prompt = null; S.moments = []; S.firstGhost = null;
      S.players.forEach(p => { p.alive = true; p.place = null; p.blind = false; p.ghost = null; p.notices = []; });
    },
    bot: (S, name) => {
      const p = S.players.find(x => x.name === name);
      if (!p || p !== S.players[2] || S.pending || S.prompt) return null;
      const atk = p.hand.find(c => c.t === 'attack');
      return atk ? { type: 'play', ids: [atk.id] } : null;
    },
    tips: [
      { vi: '<b>Mục tiêu:</b> đừng bốc trúng <b>Pháo</b> khi hết <b>Xô Nước</b>. Người sống sót cuối cùng sẽ thắng.',
        en: '<b>Goal:</b> don’t draw a <b>Firecracker</b> without a <b>Water Bucket</b>. Last player standing wins.' },
      { at: '.ph-strip', after: 1500,
        vi: 'Đây là thứ tự chơi và số lá mỗi người cầm. Bình thường ai cũng có 1 <b>Xô Nước</b>. Ván nháp này chỉ bạn có.',
        en: 'Here’s the turn order and how many cards each player holds. Normally everyone starts with a <b>Water Bucket</b>. Only you have one this round.' },
      { at: '.ph-deck',
        vi: 'Cả bàn bốc chung một chồng bài. Trong 6 lá còn lại có 2 lá <b>Pháo</b>, nên tỉ lệ bốc trúng là <b>33%</b>.',
        en: 'Everyone draws from the same deck. There are 2 <b>Firecrackers</b> in 6 cards, so the chance of drawing one is <b>33%</b>.' },
      { do: '.fan-row .in-fan:last-child',
        vi: 'Tới lượt bạn! Chạm lá <b>Mở Quẻ</b> ngoài cùng bên phải để xem chi tiết.',
        en: 'Your turn! Tap <b>Fortune Teller</b> on the far right to inspect it.' },
      { do: '[data-act="playnow"]',
        vi: 'Tới lượt, bạn có thể đánh bài hoặc bốc luôn để hết lượt. Giờ bấm <b>Đánh luôn</b> để xem trộm 3 lá trên cùng.',
        en: 'On your turn, play as many cards as you like or draw right away to end your turn. Tap <b>Play now</b> to peek at the top 3 cards.' },
      { do: '.modal [data-act="close"]', when: () => !!document.querySelector('.modal-hand.peek'), after: 1500,
        vi: 'Lá <b>#1</b> là <b>Pháo</b>. Bốc giờ là trúng ngay! Bấm <b>Hiểu rồi</b> để quay lại.',
        en: 'Card <b>#1</b> is a <b>Firecracker</b>. Draw now and you’ll get it! Tap <b>Got it</b> to go back.' },
      { do: '.fan-row .in-fan:last-child', when: v => v.turn === v.me && !v.pending && !document.querySelector('.modal'),
        vi: 'Vẫn còn lượt của bạn. Chạm lá <b>Trốn Tiết</b> bên phải để xem cách né Pháo.',
        en: 'It’s still your turn. Tap <b>Ditch Class</b> on the right to see how to avoid the Firecracker.' },
      { do: '[data-act="playnow"]',
        vi: 'Bấm <b>Đánh luôn</b> để hết lượt mà khỏi bốc. Tới lượt người kế tiếp, lá Pháo vẫn nằm trên cùng.',
        en: 'Tap <b>Play now</b> to end your turn without drawing. The Firecracker stays on top for the next player.' },
      { at: '.ph-strip .chip.dead', when: v => !v.players[1].alive && !v.pending, after: 1500,
        vi: 'Người kế tiếp bốc trúng Pháo, không có Xô Nước nên thành <b>ma</b>. Ma có 3 phép, mỗi phép dùng 1 lần. Chỉ ma đầu tiên được thêm <b>Gài Pháo</b>.',
        en: 'The next player drew a Firecracker with no Water Bucket and became a <b>ghost</b>. Ghosts get 3 single-use powers. Only the first can also <b>Plant a Firecracker</b>.' },
      { at: '.ph-pending', do: '[data-act="nope"]', when: v => !!(v.pending && v.pending.card === 'attack' && v.pending.nopes === 0),
        vi: 'Đối thủ đánh <b>Tấn Công</b> để khỏi bốc và bắt bạn đi 2 lượt liền. Bạn có 4 giây để bấm <b>ĐÉO!</b> chặn lại.',
        en: 'Your opponent played <b>Hot Potato</b> to skip drawing and make you take 2 turns. You have 4 seconds to tap <b>HELL NO!</b> to block it.' },
      { at: '.ph-pending', when: v => !!(v.pending && v.pending.kind === 'attack' && v.pending.nopes === 1),
        vi: 'Bạn chặn được lá Tấn Công, Huy phải chơi tiếp lượt của mình. Ai khác cũng có thể đánh <b>Đéo!</b> để gỡ lá <b>Đéo!</b> của bạn.',
        en: 'You blocked the attack, so Huy’s turn goes on. Anyone else can play <b>Hell no!</b> to undo yours.' },
      { do: '[data-act="draw"]', when: v => v.turn === v.me && !v.pending && !v.prompt && v.hand.length === 1,
        vi: 'Đối thủ đã bốc bài, giờ tới bạn. Giữ <b>Xô Nước</b> để tự dập Pháo. Bấm <b>BỐC</b> để lấy 1 lá và hết lượt.',
        en: 'Your opponent drew a card. Now it’s your turn. Keep your <b>Water Bucket</b> for a Firecracker. Tap <b>DRAW</b> to take one card and end your turn.' },
      { at: '.fan-hand', when: v => v.turn === v.me && !v.pending && !v.prompt && v.hand.length === 2, after: 1500,
        vi: 'Bạn bốc được <b>Phở</b>. Đối thủ cũng bốc rồi, giờ tới bạn lại. Mấy lá món ăn như Phở không đánh lẻ được.',
        en: 'You drew <b>Pho</b>. Your opponent drew too, so it’s your turn again. You can’t play food cards like Pho on their own.' },
      { at: '.fan-hand',
        vi: 'Đánh <b>2 lá giống nhau</b> để lấy 1 lá úp của đối thủ. Đánh <b>3 lá giống nhau</b> thì gọi tên lá bạn muốn. Họ có thì bạn lấy được.',
        en: 'Play a <b>matching pair</b> to pick a face-down card from an opponent. With <b>three of a kind</b>, name a card and take it if they have it.' },
      { do: '[data-act="draw"]',
        vi: 'Còn 2 lá, trong đó có 1 lá Pháo. Bấm <b>BỐC</b>. Nếu trúng Pháo, <b>Xô Nước</b> sẽ tự dập cho bạn.',
        en: 'One of the 2 cards left is a Firecracker. Tap <b>DRAW</b>. If you get it, your <b>Water Bucket</b> will put it out automatically.' },
      { do: '[data-act="defuse"][data-pos="0"]', when: v => !!(v.prompt && v.prompt.kind === 'defuse' && v.prompt.player === v.me), after: 1500,
        vi: 'Bạn bốc trúng Pháo và dùng hết <b>Xô Nước</b> rồi. Bạn được giấu Pháo ở đâu tùy ý. Bấm <b>Trên cùng</b> để người kế tiếp bốc trúng.',
        en: 'You drew a Firecracker and used up your <b>Water Bucket</b>. Hide the Firecracker anywhere in the deck. Tap <b>Top</b> to make it the next card drawn.' }
    ],
    win: {
      vi: 'Đối thủ bốc trúng lá Pháo bạn giấu trên cùng, không có Xô Nước nên bị loại. Chỉ còn mình bạn nên bạn thắng!',
      en: 'Your opponent drew the Firecracker you put on top and had no Water Bucket. You win as the last player standing!'
    },
    lose: {
      vi: 'Bốc trúng Pháo khi không còn Xô Nước là nổ và bị loại.',
      en: 'Drawing a Firecracker with no Water Bucket left knocks you out.'
    }
  };
})();
