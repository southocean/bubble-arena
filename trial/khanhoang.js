/* Ván nháp: Khẩn Hoang. Setup 2nd Village + Canal, roll & build Canal, rival trade offer, staged 7 / Raider Boat, winning Town upgrade. */
(function () {
  const KH = window.KhanHoang;
  const vOf = (a, b, c) => (KH ? KH.VX.findIndex(v => v.h.indexOf(a) >= 0 && v.h.indexOf(b) >= 0 && v.h.indexOf(c) >= 0) : 0);
  const eOf = (u, w) => (KH ? KH.ED.findIndex(e => (e.a === u && e.b === w) || (e.a === w && e.b === u)) : 0);

  // Valid 19-tile island (4 lua, 4 go, 3 dat, 4 trau, 3 da, 1 dam; no adjacent 6/8; Swamp at hex 16)
  const TILES = [
    { t: 'da', n: 10 }, { t: 'trau', n: 2 }, { t: 'go', n: 9 },
    { t: 'lua', n: 12 }, { t: 'go', n: 6 }, { t: 'dat', n: 5 }, { t: 'trau', n: 10 },
    { t: 'da', n: 3 }, { t: 'lua', n: 9 }, { t: 'lua', n: 5 }, { t: 'da', n: 8 }, { t: 'trau', n: 11 },
    { t: 'go', n: 4 }, { t: 'dat', n: 6 }, { t: 'trau', n: 4 }, { t: 'go', n: 3 },
    { t: 'dam', n: null }, { t: 'dat', n: 11 }, { t: 'lua', n: 8 }
  ];

  const V_ME1 = vOf(9, 13, 14);
  const V_P1 = vOf(8, 9, 13);
  const V_P2 = vOf(4, 8, 9);
  const V_ME2 = vOf(4, 5, 9);
  const V_NEXT = vOf(5, 9, 10);
  const V_LANG_BUILD = vOf(5, 6, 10);
  const V_B0_1 = vOf(0, 1, 4);
  const V_B0_2 = vOf(10, 11, 15);
  const V_B1_1 = vOf(7, 8, 12);
  const V_B1_2 = vOf(14, 15, 18);

  const E_ME1 = eOf(V_ME1, V_P1);
  const E_LINK1 = eOf(V_P1, V_P2);
  const E_LINK2 = eOf(V_P2, V_ME2);
  const E_SETUP = eOf(V_ME2, V_NEXT);
  const E_KENH_BUILD = eOf(V_NEXT, V_LANG_BUILD);

  const zero = () => ({ lua: 0, go: 0, dat: 0, trau: 0, da: 0 });
  function syncBank(k) {
    KH.RES.forEach(r => {
      let used = 0;
      k.order.forEach(n => { used += k.hands[n][r] || 0; });
      k.bank[r] = Math.max(0, 19 - used);
    });
  }
  function giveFromBank(k, n, r, need) {
    const add = Math.max(0, need - (k.hands[n][r] || 0));
    const take = Math.min(add, k.bank[r] || 0);
    if (take > 0) { k.hands[n][r] += take; k.bank[r] -= take; }
  }
  function makeDeck(used) {
    const cnt = Object.assign({}, KH.CARDS);
    used.forEach(c => { if (cnt[c] > 0) cnt[c]--; });
    const d = [];
    Object.keys(cnt).forEach(c => { for (let i = 0; i < cnt[c]; i++) d.push(c); });
    return d;
  }
  function placeBotRoads(k, verts, who) {
    verts.forEach(v => {
      const e = KH.VX[v].e.find(x => !k.road[x]);
      if (e != null) k.road[e] = who;
    });
  }

  function stageMidgame(S, me) {
    const k = S.kh, b0 = k.order[1], b1 = k.order[2];
    k.bld = KH.VX.map(() => null);
    k.bld[V_ME1] = { o: me, k: 'town' };
    k.bld[V_ME2] = { o: me, k: 'lang' };
    k.bld[V_LANG_BUILD] = { o: me, k: 'lang' };
    k.bld[V_B0_1] = { o: b0, k: 'town' };
    k.bld[V_B0_2] = { o: b0, k: 'lang' };
    k.bld[V_B1_1] = { o: b1, k: 'lang' };
    k.bld[V_B1_2] = { o: b1, k: 'lang' };
    k.road = KH.ED.map(() => null);
    [E_ME1, E_LINK1, E_LINK2, E_SETUP, E_KENH_BUILD].forEach(e => { k.road[e] = me; });
    placeBotRoads(k, [V_B0_1, V_B0_2], b0);
    placeBotRoads(k, [V_B1_1, V_B1_2], b1);
    k.order.forEach(n => { k.roadLen[n] = KH._t.roadLength(k, n); });
    k.longest = me;
    k.mightiest = null;
    k.order.forEach(n => { k.army[n] = 0; });
    k.hands[me] = { lua: 2, go: 1, dat: 1, trau: 0, da: 3 };
    k.hands[b0] = { lua: 2, go: 1, dat: 1, trau: 0, da: 2 };
    k.hands[b1] = { lua: 1, go: 1, dat: 1, trau: 1, da: 0 };
    syncBank(k);
    k.dev[me] = [{ k: 'diem', born: 1 }, { k: 'danquan', born: 1 }];
    k.dev[b0] = [];
    k.dev[b1] = [];
    k.deck = makeDeck(['diem', 'danquan']);
    k.robber = 16;
    k.turn = 0;
    k.stage = 'roll';
    k.rolled = false;
    k.playedDev = false;
    k.free = 0;
    k.after = null;
    k.discard = {};
    k.discardWho = [];
    k.trade = null;
    k.beat = null;
    k.deadline = null;
    k.offers = 0;
    KH._t.roll(S, Date.now(), [3, 4]);
  }

  window.Trials.khanhoang = {
    bots: 2,
    opts: { target: 8, turnSec: 0, friendly: 1 },
    pace: 900,
    setup: (S, me, bots) => {
      const k = S.kh, b0 = bots[0], b1 = bots[1];
      k.order = [me, b0, b1];
      S.players = k.order.map(n => S.players.find(p => p.name === n));
      k.order.forEach((n, i) => { k.color[n] = KH.COLORS[i]; });
      k.tiles = TILES.map(t => ({ t: t.t, n: t.n }));
      k.robber = 16;
      k.bld = KH.VX.map(() => null);
      k.bld[V_ME1] = { o: me, k: 'lang' };
      k.bld[V_B0_1] = { o: b0, k: 'lang' };
      k.bld[V_B0_2] = { o: b0, k: 'lang' };
      k.bld[V_B1_1] = { o: b1, k: 'lang' };
      k.bld[V_B1_2] = { o: b1, k: 'lang' };
      k.road = KH.ED.map(() => null);
      k.road[E_ME1] = me;
      placeBotRoads(k, [V_B0_1, V_B0_2], b0);
      placeBotRoads(k, [V_B1_1, V_B1_2], b1);
      k.order.forEach(n => { k.roadLen[n] = KH._t.roadLength(k, n); });
      k.hands[me] = zero();
      k.hands[b0] = { lua: 0, go: 1, dat: 0, trau: 1, da: 1 };
      k.hands[b1] = { lua: 1, go: 1, dat: 0, trau: 1, da: 0 };
      syncBank(k);
      k.setupStep = 5;
      k.setupWant = 'lang';
      k.setupV = null;
      k.turn = 0;
      k.beat = null;
      k.deadline = null;
      k.trade = null;
    },
    bot: (S, name, me) => {
      const k = S.kh;
      if (!k || k.beat) return null;
      const b0 = k.order[1], b1 = k.order[2];
      if (k.trade) {
        if (name === b1 && !k.trade.resp[name]) return { type: 'answer', yes: false };
        if (name === b0 && k.trade.by === b0 && k.trade.resp[me] === 'yes') return { type: 'deal', with: me };
        return null;
      }
      if (k.stage === 'roll') return { type: 'roll' };
      if (k.stage === 'main') {
        if (name === b0 && k.turnNo === 2 && k.offers === 0 && k.hands[b0].da >= 2 && k.hands[me].go >= 1) {
          return { type: 'offer', give: { lua: 0, go: 0, dat: 0, trau: 0, da: 2 }, want: { lua: 0, go: 1, dat: 0, trau: 0, da: 0 } };
        }
        return { type: 'end' };
      }
      return null;
    },
    tips: [
      { at: '.kh-chip.me',
        vi: 'Bạn đang có 1 điểm. Ai đủ <b>8 điểm</b> trước trong lượt mình thì thắng. Bàn thường chơi tới 10 điểm. Làng được 1 điểm, Thị Trấn được 2.',
        en: 'You have 1 point. First to reach <b>8 points</b> on their own turn wins. The usual goal is 10. A Village is worth 1 point, a Town 2.' },
      { do: '.kh-tgv[data-i="' + V_ME2 + '"]', when: v => v.stage === 'setup' && v.setupWant === 'lang',
        vi: 'Bạn màu đỏ. Mỗi người đặt 1 Làng và 1 Kênh, rồi đảo thứ tự đặt thêm một lần. Chạm góc sáng để lập <b>Làng</b> thứ hai.',
        en: 'You’re red. Everyone places a Village and a Canal, then goes again in reverse order. Tap the lit corner for your second <b>Village</b>.' },
      { do: '[data-act="kh-ok"]:not([disabled])', when: v => v.stage === 'setup' && v.setupWant === 'lang',
        vi: 'Làng phải cách Làng hay Thị Trấn khác ít nhất 2 cạnh. Bấm <b>✓ Lập Làng</b> để nhận tài nguyên quanh Làng thứ hai.',
        en: 'Leave at least 2 edges between your Village and any other Village or Town. Tap <b>✓ Found Village</b> to collect from the nearby tiles.' },
      { do: '.kh-tge[data-i="' + E_SETUP + '"]', when: v => v.stage === 'setup' && v.setupWant === 'kenh',
        after: 1500,
        vi: 'Làng thứ hai cho bạn 1 Lúa, 1 Gỗ và 1 Đất. Chạm cạnh sáng để đào <b>Kênh</b> nối với Làng vừa lập.',
        en: 'Your second Village gave you 1 Rice, 1 Wood and 1 Clay. Tap the lit edge to dig a <b>Canal</b> from that Village.' },
      { do: '[data-act="kh-ok"]:not([disabled])', when: v => v.stage === 'setup' && v.setupWant === 'kenh',
        vi: 'Bấm <b>✓ Đặt Kênh</b> để xong phần đầu ván và bắt đầu lượt đầu tiên của bạn.',
        en: 'Tap <b>✓ Place Canal</b> to finish setup and begin your first turn.' },
      { do: '[data-act="kh-roll"]', when: v => v.myTurn && v.stage === 'roll',
        vi: 'Bấm <b>Tung xúc xắc</b>. Cộng hai số lại. Mỗi Làng cạnh ô trùng tổng được 1 lá, kể cả trong lượt người khác.',
        en: 'Tap <b>Roll the dice</b>. Add the dice. Each Village by a matching tile gets 1 card, even on other turns.',
        go: (S, me) => {
          const k = S.kh;
          if (k.stage === 'robber') KH.act(S, me, { type: 'robber', h: 3 }, Date.now());
          giveFromBank(k, me, 'go', 1);
          giveFromBank(k, me, 'dat', 1);
        } },
      { do: '.kh-bt.b-kenh.on', when: v => v.myTurn && v.stage === 'main',
        after: 1500,
        also: '.kh-hand', vi: 'Hàng trên là tài nguyên của bạn. Tung xong được xây, đổi hoặc dùng thẻ; nút sáng là xây được. Chạm <b>Kênh</b>, tốn 1 Gỗ và 1 Đất.',
        en: 'The lit row is what you own. After rolling you can build, trade or play a card. Bright buttons are ready to build. Tap <b>Canal</b>. It costs 1 Wood and 1 Clay.' },
      { do: '.kh-tge[data-i="' + E_KENH_BUILD + '"]', when: v => v.myTurn && v.stage === 'main',
        vi: 'Chạm cạnh sáng để nối dài Kênh. Sau phần đặt đầu ván, muốn lập Làng mới thì phải nối với Kênh của mình.',
        en: 'Tap the lit edge to extend your Canal. After setup, every new Village must connect to one of your Canals.' },
      { do: '[data-act="kh-ok"]:not([disabled])', when: v => v.myTurn && v.stage === 'main',
        vi: 'Bấm <b>✓ Đặt Kênh</b>. Nối ít nhất 5 Kênh và dài nhất bàn thì được <b>Kênh Dài Nhất</b> (+2 điểm). Muốn giành lại phải nối dài hơn.',
        en: 'Tap <b>✓ Place Canal</b>. The longest chain of at least 5 Canals wins <b>Grand Canal</b> (+2 points). Beat the holder’s length to take it.' },
      { do: '[data-act="kh-end"]', when: v => v.myTurn && v.stage === 'main',
        vi: 'Bấm <b>Hết lượt</b>. Hai người kia lần lượt tung, xây hoặc đổi. Tới lượt mình, bấm <b>⇄ Đổi</b> để đổi 4 lá cùng loại lấy 1 lá ở kho. Có Bến thì rẻ hơn.',
        en: 'Tap <b>End turn</b>. The others take turns rolling, building or trading. On your turn, <b>⇄ Trade</b> swaps 4 of a kind for 1 at the bank. Docks cost less.',
        go: (S, me) => {
          const k = S.kh, b0 = k.order[1];
          k.hands[b0] = { lua: 1, go: 1, dat: 0, trau: 0, da: 2 };
          // Stage the trade with at most 3 cards before the two bot rolls.
          const h = k.hands[me];
          h.go = Math.max(1, h.go);
          let spare = 2;
          ['lua', 'dat', 'trau', 'da', 'go'].forEach(r => {
            const keep = r === 'go' ? 1 : 0;
            const n = Math.min(spare, h[r] - keep);
            h[r] = keep + n;
            spare -= n;
          });
          syncBank(k);
        } },
      { do: '[data-act="kh-yes"]', when: v => !!(v.trade && v.trade.by !== v.me && !v.trade.resp[v.me] && v.trade.canYes),
        also: '.kh-offer', vi: 'Ván nháp đã để sẵn Gỗ cho bạn tập đổi. Bạn đưa 1 Gỗ, nhận 2 Đá. Bấm <b>✓ Đồng ý</b>, rồi chờ người mời chọn bạn.',
        en: 'This is a trade offer. You give 1 Wood and get 2 Stone. Tap <b>✓ Accept</b>, then wait for the player who made the offer to pick you.' },
      { at: '.kh-robber', when: v => v.myTurn && v.stage === 'roll' && v.turnNo >= 4,
        vi: 'Bạn đã đổi 1 Gỗ lấy 2 Đá. Giờ chuyển tới cuối ván để tập dời <b>Ghe Cướp</b>. Ra 7, ai có hơn 7 lá tài nguyên phải bỏ một nửa, làm tròn xuống.',
        en: 'You traded 1 Wood for 2 Stone. Skip ahead to practise moving the <b>Raider Boat</b>. On a 7, anyone with over 7 resource cards discards half, rounded down.',
        go: (S, me) => stageMidgame(S, me) },
      { do: '.kh-tgh[data-i="11"]', when: v => v.myTurn && v.stage === 'robber',
        after: 1500,
        vi: 'Ván nháp tung giùm bạn: ra 7. Bạn có đúng 7 lá nên khỏi bỏ. Người tung dời <b>Ghe Cướp</b>. Chạm ô Đồng Cỏ số 11 cạnh Làng màu xanh.',
        en: 'The practice game rolled a 7 for you. You have exactly 7 resource cards, so you keep them all. The roller moves the <b>Raider Boat</b>. Tap Meadow 11 by the blue Village.' },
      { do: '[data-act="kh-ok"]:not([disabled])', when: v => v.myTurn && v.stage === 'robber',
        vi: 'Bấm <b>✓ Đặt Ghe Cướp</b> để chặn ô này và cướp ngẫu nhiên 1 lá của người màu xanh. Ghe Cướp hiền tha ai có từ 2 điểm công khai trở xuống.',
        en: 'Tap <b>✓ Place Boat</b> to stop this tile paying and take 1 random card from blue. Gentle Raiders spare players with 2 or fewer visible points.' },
      { at: '.kh-devs', when: v => v.myTurn && v.stage === 'main' && (v.dev || []).length > 0,
        after: 1500,
        vi: 'Bạn vừa cướp 1 lá. Thẻ <b>Điểm</b> tự cộng 1 điểm kín. Thẻ <b>Quân</b> dời Ghe Cướp; dùng từ 3 lá và nhiều nhất bàn thì +2 điểm. Mỗi lượt dùng 1 Thẻ Vận May, thẻ mới mua phải chờ lượt sau.',
        en: 'You stole 1 card. <b>Point</b> adds 1 hidden point automatically. <b>Militia</b> moves the Raider Boat; the most played, at least 3, earns +2. Play 1 Luck Card per turn, never one you just bought.' },
      { do: '.kh-bt.b-town.on', when: v => v.myTurn && v.stage === 'main',
        vi: 'Bạn có 7 điểm gồm 2 Làng, 1 Thị Trấn, 2 điểm Kênh Dài Nhất và 1 điểm thẻ. Chạm <b>Thị Trấn</b> để nâng cấp với 2 Lúa và 3 Đá.',
        en: 'Your 7 points come from 2 Villages, 1 Town, Grand Canal and a Point card. Tap <b>Town</b> to upgrade a Village for 2 Rice and 3 Stone.' },
      { do: '.kh-tgv[data-i="' + V_ME2 + '"]', when: v => v.myTurn && v.stage === 'main',
        vi: 'Chạm Làng này. <b>Thị Trấn</b> thay cho Làng, tăng thêm 1 điểm. Mỗi ô cạnh đó ra số thì bạn nhận 2 lá thay vì 1.',
        en: 'Tap this Village. A <b>Town</b> replaces it and adds 1 point. Each adjacent tile that pays out gives you 2 cards instead of 1.' },
      { do: '[data-act="kh-ok"]:not([disabled])', when: v => v.myTurn && v.stage === 'main',
        vi: 'Bấm <b>✓ Lên Thị Trấn</b> để đạt <b>8 điểm</b> và thắng ván!',
        en: 'Tap <b>✓ Upgrade</b> to reach <b>8 points</b> and win!' }
    ],
    win: {
      vi: 'Bạn đủ 8 điểm trong lượt mình. 1 Làng được 1 điểm, 2 Thị Trấn được 4, Kênh Dài Nhất thêm 2 và thẻ Điểm thêm 1. Ai đủ điểm trước trong lượt họ thì thắng.',
      en: 'You reached 8 on your turn. Your Village scored 1, two Towns scored 4, Grand Canal added 2 and your Point card added 1. First to the goal on their turn wins.'
    },
    lose: {
      vi: 'Bạn thua vì người khác đủ điểm trước trong lượt của họ. Nhớ tính cả điểm thưởng và thẻ Điểm còn giấu.',
      en: 'You lost because another player reached the goal first on their turn. Bonuses and hidden Point cards count too.'
    }
  };
})();
