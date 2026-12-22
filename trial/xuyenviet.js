/* Ván nháp: Xuyên Việt. Ticket drop & keep, draw 2 cards (face-up + deck with Engine rule), claim via hand helper, staged endgame (Engine wild + ticket finish + Last round), final winning leg. */
(function () {
  const XV = window.XuyenViet;
  const M = XV ? XV.MAPS.vn : null;
  const rt = (a, b, col) => {
    if (!M) return 'r1';
    const r = M.ROUTES.find(x => ((x.a === a && x.b === b) || (x.a === b && x.b === a)) && (!col || x.color === col));
    return r ? r.id : 'r1';
  };
  const tk = (a, b) => {
    if (!M) return 't1';
    const t = M.TICKETS.find(x => (x.a === a && x.b === b) || (x.a === b && x.b === a));
    return t ? t.id : 't1';
  };

  const T_LS_NB = tk('langson', 'ninhbinh');
  const T_HN_HUE = tk('hanoi', 'hue');
  const T_LC_CM = tk('laocai', 'camau');
  const T_B0_1 = tk('phanthiet', 'quangngai');
  const T_B0_2 = tk('hoian', 'hcm');
  const T_B1_1 = tk('cantho', 'dalat');
  const T_B1_2 = tk('phnompenh', 'camau');

  const R_VINH_DH = rt('vinh', 'donghoi', 'tim');
  const R_DH_HUE = rt('donghoi', 'hue', 'lam');
  const R_CB_LS = rt('caobang', 'langson', 'luc');

  const emptyHand = () => {
    const h = { loco: 0 };
    if (XV) XV.COLORS.forEach(c => { h[c] = 0; });
    return h;
  };
  const makeHand = obj => Object.assign(emptyHand(), obj);

  function buildDeck(x, topCards) {
    const cnt = { loco: 14 };
    XV.COLORS.forEach(c => { cnt[c] = 12; });
    x.order.forEach(n => {
      Object.keys(cnt).forEach(c => { cnt[c] -= (x.hands[n][c] || 0); });
    });
    x.row.forEach(c => { if (c) cnt[c]--; });
    (topCards || []).forEach(c => { cnt[c]--; });
    const d = [];
    Object.keys(cnt).forEach(c => { for (let i = 0; i < cnt[c]; i++) d.push(c); });
    for (let i = d.length - 1; i > 0; i--) { const j = (i * 7 + 3) % (i + 1); [d[i], d[j]] = [d[j], d[i]]; }
    (topCards || []).forEach(c => d.push(c));
    x.deck = d;
    x.discard = [];
  }

  function stageMidgame(S, me) {
    const x = S.xv, b0 = x.order[1], b1 = x.order[2];
    x.owner = {};
    [
      rt('langson', 'hanoi', 'tim'),
      rt('hanoi', 'ninhbinh', 'do'),
      rt('ninhbinh', 'thanhhoa', 'vang'),
      rt('thanhhoa', 'vinh', 'cam'),
      R_VINH_DH,
      rt('sonla', 'thanhhoa', 'luc'),
      rt('laocai', 'hanoi', 'trang'),
      rt('dienbien', 'vientiane', 'trang'),
      rt('laocai', 'dienbien', 'do')
    ].forEach(id => { x.owner[id] = me; });
    [
      rt('hue', 'danang', 'xam'),
      rt('danang', 'quangngai', 'do'),
      rt('quangngai', 'quynhon', 'luc'),
      rt('quynhon', 'nhatrang', 'den'),
      rt('nhatrang', 'phanthiet', 'lam'),
      rt('phanthiet', 'hcm', 'tim')
    ].forEach(id => { x.owner[id] = b0; });
    [
      rt('caobang', 'thainguyen', 'xam'),
      rt('thainguyen', 'hanoi', 'xam'),
      rt('hcm', 'cantho', 'vang'),
      rt('cantho', 'camau', 'trang'),
      rt('rachgia', 'phnompenh', 'luc'),
      rt('tayninh', 'phnompenh', 'do')
    ].forEach(id => { x.owner[id] = b1; });

    x.order.forEach(n => { x.cars[n] = x.carsStart; x.score[n] = 0; x.done[n] = {}; x.offer[n] = null; });
    x.hist = [];
    Object.keys(x.owner).forEach(id => {
      const r = M.RT[id], n = x.owner[id];
      x.cars[n] -= r.len;
      x.score[n] += XV.PTS[r.len];
      x.hist.push({ k: 'claim', who: n, r: id, len: r.len, pts: XV.PTS[r.len], turn: 4, blocked: [], done: [] });
    });

    x.tickets[me] = [T_LS_NB, T_HN_HUE];
    x.tickets[b0] = [T_B0_1, T_B0_2];
    x.tickets[b1] = [T_B1_1, T_B1_2];
    x.done[me][T_LS_NB] = 4;
    x.done[b0][T_B0_1] = 4;
    const usedT = {};
    x.order.forEach(n => x.tickets[n].forEach(id => { usedT[id] = 1; }));
    x.tdeck = M.TICKETS.map(t => t.id).filter(id => !usedT[id]);

    x.hands[me] = makeHand({ lam: 1, loco: 1, luc: 2 });
    x.hands[b0] = makeHand({ cam: 2, do: 1, vang: 1 });
    x.hands[b1] = makeHand({ den: 2, trang: 1, tim: 1 });
    x.row = ['do', 'cam', 'vang', 'den', 'trang'];
    buildDeck(x);

    x.stage = 'play';
    x.turn = 0;
    x.drew = 0;
    x.drewRow = [];
    x.last = null;
    x.passes = 0;
    x.tsel = {};
    x.deadline = null;
  }

  window.Trials.xuyenviet = {
    bots: 2,
    opts: { cars: 30, turnSec: 0, map: 'vn' },
    pace: 950,
    setup: (S, me, bots) => {
      const x = S.xv, b0 = bots[0], b1 = bots[1];
      x.turn = 0;
      x.deadline = null;
      x.offer[me] = [T_LS_NB, T_HN_HUE, T_LC_CM];
      const used = { [T_LS_NB]: 1, [T_HN_HUE]: 1, [T_LC_CM]: 1 };
      const pool = M.TICKETS.map(t => t.id).filter(id => !used[id]);
      x.offer[b0] = pool.splice(0, 3);
      x.offer[b1] = pool.splice(0, 3);
      x.tdeck = pool;
      x.hands[me] = makeHand({ tim: 2, lam: 1, do: 1 });
      x.hands[b0] = makeHand({ cam: 2, vang: 1, den: 1 });
      x.hands[b1] = makeHand({ luc: 2, trang: 1, do: 1 });
      x.row = ['tim', 'loco', 'cam', 'luc', 'vang'];
      buildDeck(x, ['cam', 'do']);
    },
    bot: (S, name) => {
      const x = S.xv;
      if (!x || x.stage === 'fin') return null;
      if (x.offer[name]) return { type: 'keep', ids: x.offer[name].slice(0, x.minKeep[name] || 2) };
      if (x.stage === 'play' && x.order[x.turn] === name) return { type: 'draw', from: 'deck' };
      return null;
    },
    tips: [
      { vi: '<b>Mục tiêu:</b> ghi nhiều điểm nhất bằng cách chiếm các chặng đường sắt và nối hai thành phố trên <b>vé bí mật</b>.',
        en: '<b>Goal:</b> score the most points by claiming railway legs and linking the cities on your secret <b>tickets</b>.' },
      { at: '.xv-offer', when: v => !!v.offer,
        vi: 'Đầu ván mỗi người chọn giữ ít nhất 2 trong 3 vé. Cuối ván, nối được hai thành phố bằng toa của mình thì <b>cộng</b> điểm vé, còn thiếu thì <b>trừ</b>.',
        en: 'Keep at least 2 of your 3 starting tickets. At the end, link both cities with your own wagons to <b>gain</b> the ticket points. Otherwise you <b>lose</b> them.' },
      { do: '.xv-otk.o2', when: v => !!v.offer,
        vi: 'Vé <b>Cà Mau – Lào Cai</b> xa quá. Nối không xong là mất 22 điểm. Chạm vé này để <b>bỏ</b>.',
        en: '<b>Ca Mau – Lao Cai</b> is a long way. Leave it unfinished and you lose 22 points. Tap it to <b>drop</b> it.' },
      { do: '[data-act="xv-keepgo"]', when: v => !!v.offer,
        vi: 'Bấm <b>✓ Giữ 2 vé</b>. Cả bàn chọn xong thì ván bắt đầu từ lượt bạn.',
        en: 'Tap <b>✓ Keep 2 tickets</b>. Once everyone picks, play starts with your turn.' },
      { at: '.xv-tix', when: v => v.stage === 'play' && v.turn === v.me && v.turnNo === 1,
        vi: 'Đây là 2 vé bạn vừa giữ. Khi chơi thật, chạm vào vé là bản đồ khoanh tròn hai thành phố cần nối.',
        en: 'Here are the 2 tickets you kept. In a real game, tapping a ticket circles both cities on the map.' },
      { do: '.xv-slot[data-i="0"]', when: v => v.stage === 'play' && v.turn === v.me && v.drew === 0,
        vi: 'Mỗi lượt chọn rút 2 thẻ toa, chiếm 1 chặng hoặc <b>Rút vé</b> (rút tối đa 3, giữ ít nhất 1). Giờ chạm thẻ <b>Tím</b> ngửa.',
        en: 'Each turn, draw 2 wagon cards, claim 1 leg or tap <b>Tickets</b> to draw up to 3 and keep at least 1. Tap the face-up <b>Purple</b> card.' },
      { do: '.xv-slot.deck', when: v => v.stage === 'play' && v.turn === v.me && v.drew === 1,
        vi: 'Bạn đã lấy 1 thẻ Tím. <b>Đầu Máy</b> (thay mọi màu) đang ngửa thì chỉ lấy được ở lá đầu, và hết lượt luôn. Chạm <b>chồng bài</b> để rút lá thứ hai.',
        en: 'You took a Purple card. A face-up <b>Engine</b> (any colour) can only be your first draw, and ends your turn. Tap the <b>Deck</b> for your second card.' },
      { at: '.xv-top', when: v => v.stage === 'play' && v.turn === v.me && v.turnNo === 4, after: 1500,
        vi: 'Bạn rút trúng thẻ Cam. Hai người kia lần lượt rút 2 lá úp mỗi người, giờ ai cũng có 6 thẻ. Họ cũng có thể chiếm chặng hoặc rút vé.',
        en: 'You drew Orange. The other players each drew 2 from the deck, so everyone now has 6 cards. They can also claim legs or draw tickets.' },
      { do: '.xv-hc.c-tim', when: v => v.stage === 'play' && v.turn === v.me && v.turnNo >= 4,
        vi: 'Tới lượt bạn. Chạm chồng 3 thẻ <b>Tím</b> trên tay để thấy dấu <b>✚</b> ở chặng trả được bằng Tím. Chặng Xám cho chọn một màu bất kỳ.',
        en: 'Your turn. Tap your stack of 3 <b>Purple</b> cards to see a <b>✚</b> on legs you can pay for in Purple. Grey legs take any one colour.' },
      { do: '.xv-mk.one[data-r="' + R_VINH_DH + '"]', when: v => v.stage === 'play' && v.turn === v.me && v.turnNo >= 4,
        vi: 'Chạm <b>✚</b> ở <b>Vinh – Đồng Hới</b>. Mỗi ô cần 1 thẻ đúng màu và 1 toa. Bàn 2–3 người, ai chiếm một bên thì bên kia bị khóa.',
        en: 'Tap <b>✚</b> on <b>Vinh – Dong Hoi</b>. Each space costs 1 matching card and 1 wagon. With 2–3 players, claiming one side closes the other.' },
      { do: '[data-act="xv-claim"]:not([disabled])', when: v => v.stage === 'play' && v.turn === v.me && v.turnNo >= 4,
        vi: 'Bấm <b>🚂 Chiếm</b> để trả 3 thẻ Tím, đặt 3 toa và lấy 4 điểm. Chặng từ 1 tới 6 toa lần lượt được 1, 2, 4, 7, 10, 15 điểm.',
        en: 'Tap <b>🚂 Claim</b> to spend 3 Purple cards, place 3 wagons and score 4 points. Legs of 1 to 6 wagons score 1, 2, 4, 7, 10 and 15 points.' },
      { at: '.xv-top', when: v => v.stage === 'play' && v.turn === v.me && v.turnNo >= 7,
        vi: 'Bạn vừa được <b>4 điểm</b>. Dưới tên bạn là 3 thẻ, 2 vé và 27 toa còn lại. Hai người kia vừa rút thêm 2 thẻ mỗi người.',
        en: 'You scored <b>4 points</b>. Under your name you have 3 cards, 2 tickets and 27 wagons left. The other players drew 2 more cards each.',
        go: (S, me) => stageMidgame(S, me) },
      { do: '.xv-hc.c-lam', when: v => v.stage === 'play' && v.turn === v.me && v.hand && v.hand.loco >= 1 && v.hand.lam >= 1,
        vi: 'Tua tới gần cuối ván. Vé Lạng Sơn – Ninh Bình đã có dấu ✓. Vé Huế – Hà Nội còn thiếu chặng Đồng Hới – Huế. Chạm <b>Xanh dương</b>.',
        en: 'Skip ahead. Lang Son – Ninh Binh is complete ✓. You need Dong Hoi – Hue to finish your Hue – Hanoi ticket. Tap <b>Blue</b>.' },
      { do: '.xv-mk.one[data-r="' + R_DH_HUE + '"]', when: v => v.stage === 'play' && v.turn === v.me,
        vi: 'Chạm <b>✚</b> ở <b>Đồng Hới – Huế</b>. Chặng này cần 2 thẻ Xanh dương. Bạn có 1, game tự bù 1 <b>Đầu Máy</b>. Đầu Máy thay được mọi màu.',
        en: 'Tap <b>✚</b> on <b>Dong Hoi – Hue</b>. You need 2 Blue cards. You have 1, so the game adds an <b>Engine</b>. Engines can replace any colour.' },
      { do: '[data-act="xv-claim"]:not([disabled])', when: v => v.stage === 'play' && v.turn === v.me,
        vi: 'Bấm <b>🚂 Chiếm</b> để lấy 2 điểm và còn 2 toa. Ai hết lượt mà còn 2 toa trở xuống thì cả bàn, kể cả người đó, đi thêm 1 lượt.',
        en: 'Tap <b>🚂 Claim</b> to score 2 points and leave 2 wagons. When someone ends a turn with 2 or fewer wagons, everyone gets one last turn, including them.' },
      { do: '.xv-hc.c-luc', after: 2500, when: v => v.stage === 'play' && v.turn === v.me && !!(v.last && v.last.left === 1),
        vi: 'Vé <b>Huế – Hà Nội</b> xong rồi, cuối ván được cộng 11 điểm. Hai người kia đi xong rồi. Tới <b>Lượt cuối</b> của bạn, chạm <b>Xanh lá</b>.',
        en: 'You finished <b>Hue – Hanoi</b> for 11 points at the end. Both opponents took their last turns. Yours is the last turn of the game. Tap <b>Green</b>.' },
      { do: '.xv-mk.one[data-r="' + R_CB_LS + '"]', when: v => v.stage === 'play' && v.turn === v.me && !!(v.last && v.last.left === 1),
        vi: 'Chạm <b>✚</b> ở <b>Cao Bằng – Lạng Sơn</b> để nối dài đường của bạn. Ai có đường liền dài nhất tính theo số toa được cộng 10 điểm.',
        en: 'Tap <b>✚</b> on <b>Cao Bang – Lang Son</b> to extend your line. The longest unbroken run of wagons earns 10 extra points.' },
      { do: '[data-act="xv-claim"]:not([disabled])', when: v => v.stage === 'play' && v.turn === v.me && !!(v.last && v.last.left === 1),
        vi: 'Bấm <b>🚂 Chiếm</b> để đặt 2 toa cuối, lấy thêm 2 điểm rồi tính điểm cả ván.',
        en: 'Tap <b>🚂 Claim</b> to place your last 2 wagons and score 2 more points. Then the game ends and scores are tallied.' }
    ],
    win: {
      vi: 'Bạn thắng với 67 điểm, gồm 42 điểm chặng, 15 điểm từ 2 vé và 10 điểm Đường dài nhất. Vé nào chưa nối xong thì bị trừ điểm vé đó.',
      en: 'You won with 67 points. You scored 42 for legs, 15 for both tickets and 10 for the Longest run. Unfinished tickets cost you their points.'
    },
    lose: {
      vi: 'Bạn thua nếu ít điểm hơn. Bằng điểm thì ai xong nhiều vé hơn thắng. Vẫn bằng nhau thì xét đường liền dài hơn.',
      en: 'A lower total loses. If scores tie, more completed tickets wins. If still tied, the longer unbroken run wins.'
    }
  };
})();
