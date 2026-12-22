/* Ván nháp: Chợ Ngọc (MegaGem). 4 staged rounds: One Lap win + display, One Lap as caller selling for coins, Sealed Bid win, and closing the market at 4 Rubies. */
(function () {
  const GEMS = ['ruby', 'sapphire', 'emerald', 'amethyst', 'topaz'];
  window.Trials.chongoc = {
    bots: 2, finaleMs: 7000, opts: { bidSec: 0 }, pace: 1000,
    setup: (S, me, bots) => {
      const g = S.cq, [b0, b1] = bots;
      g.market = { ruby: 1, sapphire: 0, emerald: 0, amethyst: 0, topaz: 0 };
      g.startMarket = Object.assign({}, g.market);
      g.hands = {
        [me]: { ruby: 2, sapphire: 1, emerald: 0, amethyst: 0, topaz: 0 },
        [b0]: { ruby: 0, sapphire: 0, emerald: 2, amethyst: 0, topaz: 1 },
        [b1]: { ruby: 0, sapphire: 1, emerald: 0, amethyst: 2, topaz: 0 }
      };
      g.coins = { [me]: 20, [b0]: 20, [b1]: 20 }; g.bank = 0;
      g.deck = [
        { t: 'round', n: 2 }, { t: 'round', n: 1 }, { t: 'sealed', n: 2 }, { t: 'round', n: 1 },
        { t: 'round', n: 2 }, { t: 'sealed', n: 1 }, { t: 'sealed', n: 2 }, { t: 'round', n: 1 },
        { t: 'sealed', n: 1 }, { t: 'round', n: 1 }, { t: 'sealed', n: 1 }, { t: 'sealed', n: 1 }
      ];
      g.cards = 12; g.cardNo = 1; g.auc = 2;
      g.lot = { t: 'round', n: 2, gems: ['ruby', 'sapphire'], by: b1, no: 1 };
      g.order = [me, b0, b1]; g.turnIx = 0;
      g.bids = {}; g.high = null; g.moves = []; g.sale = null; g.last = null; g.sales = []; g.reveals = [];
      // rebuild bag with exact 6-per-colour conservation; tail feeds rounds 2 ('emerald'), 3 ('ruby','topaz'), 4 ('ruby')
      const tail = ['ruby', 'ruby', 'topaz', 'emerald'];
      const used = { ruby: 0, sapphire: 0, emerald: 0, amethyst: 0, topaz: 0 };
      GEMS.forEach(c => { used[c] += g.market[c] + g.hands[me][c] + g.hands[b0][c] + g.hands[b1][c]; });
      g.lot.gems.concat(tail).forEach(c => { used[c]++; });
      const head = [];
      GEMS.forEach(c => { for (let k = used[c]; k < 6; k++) head.push(c); });
      g.bag = head.concat(tail);
      g.stage = 'show'; g.stageAt = Date.now(); g.deadline = Date.now() + 1700;
    },
    bot: (S, name) => {
      const g = S.cq; if (!g) return null;
      if (g.cardNo === 1 && g.stage === 'turn') return { type: 'pass' };
      if (g.cardNo === 2 && g.stage === 'turn') return name === S.players[1].name ? { type: 'bid', amt: 7 } : { type: 'pass' };
      if (g.cardNo === 2 && g.stage === 'reveal') return { type: 'lay', c: 'emerald' };
      if (g.cardNo === 3 && g.stage === 'bid') return { type: 'bid', amt: name === S.players[1].name ? 2 : 1 };
      if (g.cardNo === 4 && g.stage === 'turn') return { type: 'pass' };
      return null;
    },
    tips: [
      { vi: 'Chợ tan, bạn bán hết ngọc giữ kín rồi cộng với xu còn trong túi. Ai có <b>nhiều xu nhất</b> thì thắng.',
        en: 'When the market closes, sell your hidden gems and add the proceeds to your remaining coins. Whoever has the <b>most coins</b> wins.' },
      { at: '.cq-chart', vi: 'Bày càng nhiều viên cùng màu, mỗi viên màu đó càng đắt: <b>0→2→5→10→16 xu</b>. Cột <b>Bạn</b> cho biết bạn giữ kín mấy viên.',
        en: 'The more gems of one colour on the market, the more each is worth: <b>0→2→5→10→16 coins</b>. The <b>You</b> column shows how many you hold.' },
      { at: '.cq-purse, .cq-worth', vi: 'Chỉ bạn thấy túi <b>20 xu</b> của mình. Ngọc bạn giữ đang đáng <b>4 xu</b>: 2 Hồng ngọc mỗi viên 2 xu, 1 Lam ngọc chưa có giá.',
        en: 'Only you can see your <b>20 coins</b>. Your gems are worth <b>4 coins</b> right now. Your two Rubies are worth 2 each and your Sapphire is worth 0.' },
      { do: '[data-act="cq-step"][data-d="5"]', when: v => v.cardNo === 1 && v.stage === 'turn' && v.turn === v.me,
        vi: 'Huy rao 2 viên. Trong <b>Một vòng</b>, mỗi người có một lượt trả cao hơn hoặc bỏ. Bạn trả trước. Bấm <b>+5</b> để tăng từ 1 lên 6 xu.',
        en: 'Huy offers two gems. In <b>One Lap</b>, each player gets one turn to bid higher or pass. You go first. Tap <b>+5</b> to raise your bid from 1 to 6.' },
      { do: '[data-act="cq-bid"]', vi: 'Bấm <b>Trả 6</b>. Nếu Mít và Huy đều bỏ, bạn mua cả 2 viên. Còn nếu không ai trả giá thì người rao lấy không.',
        en: 'Tap <b>Bid 6</b>. If Mít and Huy both pass, you get both gems. In any auction, if nobody bids, the caller gets the gems free.' },
      { at: '.cq-picks', when: v => v.cardNo === 1 && v.stage === 'reveal' && v.sale && v.sale.who === v.me,
        after: 1500,
        vi: 'Mít và Huy đều bỏ. Bạn trả Huy 6 xu, lấy cả 2 viên. Giờ phải bày <b>1 viên bất kỳ mình có</b> lên chợ. Hồng ngọc đã được chọn sẵn.',
        en: 'Mít and Huy passed. You paid Huy 6 coins and got both gems. Now put <b>any one gem you own</b> on the market. Ruby is already selected.' },
      { do: '[data-act="cq-lay"]', vi: 'Bấm <b>Bày lên chợ</b> để đặt Hồng ngọc lên bảng giá.',
        en: 'Tap <b>Put on market</b> to place Ruby on the chart.' },
      { at: '.cq-crow[data-row="ruby"]', when: v => v.cardNo === 1 && v.stage === 'market',
        after: 1500,
        vi: 'Bày 1 viên, bạn còn 2 Hồng ngọc, mỗi viên <b>5 xu</b>. Từ 3 × 2 lên 2 × 5 là thêm <b>4 xu</b> tiền ngọc. Túi xu vẫn vậy.',
        en: 'You gave up one Ruby. Your two remaining Rubies are worth <b>5 each</b>. Going from 3 × 2 to 2 × 5 adds <b>4</b> to their value. Your coins stay put.' },
      { at: '.cq-ladder', when: v => v.cardNo === 2 && v.stage === 'turn' && v.turn === v.me,
        vi: 'Mỗi phiên đổi người rao theo vòng ghế. Phiên này <b>bạn rao</b>. Mít trả 7 xu, Huy bỏ. Trong <b>Một vòng</b>, người rao nói cuối.',
        en: 'Players take turns as caller. This round <b>you call</b>. Mít bid 7 and Huy passed. In <b>One Lap</b>, the caller goes last.' },
      { do: '[data-act="cq-pass"]', vi: 'Bấm <b>Bán 7</b> để bán cho Mít và nhận 7 xu. Nếu bạn bấm <b>Trả 8</b> thì bạn mua và trả 8 xu cho chợ.',
        en: 'Tap <b>Sell 7</b> to sell to Mít and collect 7 coins. If you tap <b>Bid 8</b>, you buy the gem and pay the market 8 coins.' },
      { at: '.cq-purse', when: v => v.cardNo === 2 && v.stage === 'market', after: 1500,
        vi: 'Mít trả bạn 7 xu nên túi bạn tăng từ 14 lên <b>21 xu</b>. Mít mua xong cũng phải bày 1 viên. Mít vừa bày Lục bảo.',
        en: 'Mít paid you 7 coins, bringing your purse from 14 to <b>21</b>. Like every buyer, Mít had to display a gem and chose Emerald.' },
      { at: '.cq-type', when: v => v.cardNo === 3 && v.stage === 'bid',
        vi: '<b>Giá kín</b> ai cũng trả kín một lần. Mở hết ra, ai trả cao nhất thì mua và trả cho chợ. Bằng giá thì xét theo vòng ghế, bắt đầu từ người rao.',
        en: 'In <b>Sealed Bid</b>, everyone bids once in secret. Highest bid wins and pays the market. Ties go in seat order, starting with the caller.' },
      { do: '[data-act="cq-bid"]', vi: 'Phiên này có Hồng ngọc và Hoàng ngọc. Bấm <b>Trả 3</b> để trả kín 3 xu cho cả 2 viên.',
        en: 'A Ruby and a Topaz are up for sale. Tap <b>Bid 3</b> to bid 3 coins for both in secret.' },
      { do: '[data-act="cq-lay"]', when: v => v.cardNo === 3 && v.stage === 'reveal' && v.sale && v.sale.who === v.me,
        after: 1500,
        vi: 'Bạn trả 3 xu, cao hơn Mít và Huy. Bạn trả cho chợ, còn 18 xu. Bấm <b>Bày lên chợ</b> để Hồng ngọc lên <b>10 xu</b> mỗi viên.',
        en: 'Your bid of 3 beat both other bids. You paid the market and have 18 coins left. Tap <b>Put on market</b> to raise Ruby to <b>10 coins</b> each.' },
      { at: '.cq-crow[data-row="ruby"]', when: v => v.cardNo === 3 && v.stage === 'market' && v.market.ruby === 3,
        after: 1500,
        vi: 'Đã bày 3 Hồng ngọc. Màu nào đủ <b>4 viên</b> là chợ tan ngay. Chợ cũng tan khi hết 12 phiên hoặc không còn đủ ngọc để rao phiên sau.',
        en: 'Three Rubies are on the market. <b>Four of any colour</b> ends the game. It also ends after 12 rounds or if there aren’t enough gems left for the next one.' },
      { do: '[data-act="cq-bid"]', when: v => v.cardNo === 4 && v.stage === 'turn' && v.turn === v.me,
        vi: 'Bấm <b>Trả 1</b>. Nếu Mít và Huy bỏ, bạn mua được Hồng ngọc này. Bày thêm 1 Hồng ngọc là chốt chợ.',
        en: 'Tap <b>Bid 1</b>. If Mít and Huy pass, you get this Ruby. Putting one more Ruby on the market will close it.' },
      { do: '[data-act="cq-lay"]', when: v => v.cardNo === 4 && v.stage === 'reveal' && v.sale && v.sale.who === v.me,
        after: 1500,
        vi: 'Cả hai đều bỏ. Bạn mua giá 1 xu, còn 17 xu. Bấm <b>🔔 Chốt chợ</b> để bày viên thứ 4. Hai Hồng ngọc bạn giữ sẽ bán được <b>32 xu</b>.',
        en: 'Both passed. You paid 1 coin and have 17 left. Tap <b>🔔 Close market</b> to display the fourth Ruby. Your two remaining Rubies will sell for <b>32 coins</b>.' }
    ],
    win: { vi: 'Bạn có 17 xu, bán 2 Hồng ngọc được 32 xu, tổng cộng 49 xu. Ai ít hơn thì thua. Bằng tổng thì ai còn nhiều xu hơn thắng, bằng nữa thì cùng thắng.',
      en: 'Your 17 coins plus 32 for two Rubies make 49. Lower totals lose. Ties go to whoever had more coins before selling gems. Still tied? Share the win.' },
    lose: { vi: 'Cộng xu trong túi với tiền bán ngọc. Tổng thấp hơn người dẫn đầu là thua. Bằng tổng thì ai còn nhiều xu hơn thắng, bằng nữa thì cùng thắng.',
      en: 'Add your coins and gem sales. A lower total loses. Ties go to whoever had more coins before selling gems. If both match, the tied leaders share the win.' }
  };
})();
