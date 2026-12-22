/* Ván nháp: Tam Quốc. Four players (me = Chúa Công): pick Tào Tháo, Sát + distance, equip Giáp, Né & Rượu-boosted Chịu đòn (Giáp + Mưu Bá), Mưa Tên + takedown reward, Rượu + Sát winning blow. */
(function () {
  function stackDeck(g, types) {
    const picked = [];
    for (let i = 0; i < types.length; i++) {
      const idx = g.deck.findIndex(c => c.t === types[i]);
      if (idx >= 0) picked.push(g.deck.splice(idx, 1)[0]);
    }
    for (let i = picked.length - 1; i >= 0; i--) g.deck.push(picked[i]);
  }
  function setHand(g, who, want) {
    const h = g.p[who].hand, kept = [], need = [];
    for (let i = 0; i < want.length; i++) {
      const idx = h.findIndex(c => c.t === want[i]);
      if (idx >= 0) kept.push(h.splice(idx, 1)[0]);
      else need.push(want[i]);
    }
    while (h.length) g.deck.unshift(h.pop());
    for (let i = 0; i < need.length; i++) {
      let c = null, di = g.deck.findIndex(x => x.t === need[i]);
      if (di >= 0) c = g.deck.splice(di, 1)[0];
      else if (g.disc.length > 1) {
        const si = g.disc.slice(0, -1).findIndex(x => x.t === need[i]);
        if (si >= 0) c = g.disc.splice(si, 1)[0];
      }
      if (c) kept.push(c);
    }
    g.p[who].hand = kept;
  }
  function stageFinale(S, me) {
    const g = S.tq, b0 = g.order[1], b1 = g.order[2], b2 = g.order[3];
    g.p[b0].hp = 1; g.p[b0].minHp = Math.min(g.p[b0].minHp, 1);
    g.p[b1].hp = 2; g.p[b1].minHp = Math.min(g.p[b1].minHp, 2);
    g.p[b2].hp = 1; g.p[b2].minHp = Math.min(g.p[b2].minHp, 1);
    setHand(g, b0, ['trom', 'pha']);
    setHand(g, b1, ['ne']);
    setHand(g, b2, ['trom']);
    setHand(g, me, ['muaten', 'ruou', 'sat']);
  }

  window.Trials.tamquoc = {
    bots: 3, opts: { turnSec: 0 }, pace: 700,
    setup: (S, me, bots) => {
      const g = S.tq, b0 = bots[0], b1 = bots[1], b2 = bots[2];
      g.p[me].role = 'mc'; g.p[b0].role = 'pd'; g.p[b1].role = 'pd'; g.p[b2].role = 'md';
      g.mc = me; g.pickDone = false;
      g.p[me].offer = ['taothao', 'giacat']; g.p[me].hero = null;
      g.p[b0].offer = ['luubi', 'quanvu']; g.p[b0].hero = 'luubi';
      g.p[b1].offer = ['tonthuong', 'huchu']; g.p[b1].hero = 'tonthuong';
      g.p[b2].offer = ['truongphi', 'trieuvan']; g.p[b2].hero = 'truongphi';
      if (S.events.length && S.events[0].type === 'start') S.events[0].mc = me;
      S.log = ['⚔️ Tam Quốc · 4 người · Chúa Công: ' + me];
      stackDeck(g, [
        'sat', 'giap', 'ne', 'muaten', 'ruou', 'sat',
        'sat', 'sat', 'trom', 'pha',
        'ruou', 'sat', 'ne',
        'sat', 'trom', 'pha', 'cung',
        'dao', 'cung',
        'sat', 'cung',
        'trom', 'pha',
        'cung',
        'sat', 'quyetdau',
        'dao', 'quyetdau'
      ]);
    },
    bot: (S, name, me) => {
      const g = S.tq;
      if (!g || g.stage !== 'play') return null;
      const p = g.p[name];
      if (!p || !p.alive) return null;
      if (g.pend) {
        if (g.pend.wait.indexOf(name) < 0 || g.turnNo > 5) return null;
        if (g.pend.kind === 'muaten' && name === g.order[2]) {
          const d = p.hand.find(c => c.t === 'ne');
          if (d) return { type: 'resp', ids: [d.id] };
        }
        return { type: 'resp', ids: [] };
      }
      if (g.turn !== name || g.sub === 'discard') return null;
      if (g.turnNo === 2 && name === g.order[1]) {
        if (g.sat < 1) { const c = p.hand.find(x => x.t === 'sat'); if (c) return { type: 'play', id: c.id, to: me }; }
        return { type: 'end' };
      }
      if (g.turnNo === 3 && name === g.order[2]) {
        if (!g.drank && !g.wine) { const r = p.hand.find(x => x.t === 'ruou'); if (r) return { type: 'play', id: r.id }; }
        if (g.sat < 1) { const c = p.hand.find(x => x.t === 'sat'); if (c) return { type: 'play', id: c.id, to: me }; }
        return { type: 'end' };
      }
      if (g.turnNo === 4 && name === g.order[3]) return { type: 'end' };
      return null;
    },
    tips: [
      { at: '.tq-myrole',
        vi: 'Bạn là <b>Chúa Công</b>, đi trước và được thêm 2 máu ở bàn 4 người. Ba người kia giấu vai. Bạn phải sống và hạ cả 2 <b>Phản Tặc</b> lẫn <b>Nội Gián</b>.',
        en: 'You’re the <b>Sovereign</b>. With 4 players, you go first and get 2 extra HP. Survive and defeat the 2 hidden <b>Usurpers</b> and the <b>Infiltrator</b>.' },
      { do: '.tq-hero[data-hero="taothao"]',
        vi: 'Mỗi người chọn một vị tướng với kỹ năng riêng. Chạm <b>Tào Tháo</b> (mất máu thì rút 1 lá) để bắt đầu.',
        en: 'Everyone picks a general with a skill of their own. Tap <b>Cao Cao</b> (draw 1 on losing HP) to begin.' },
      { when: v => v.stage === 'play' && v.myTurn, do: '.tq-hand .tq-card.ok.t-sat:not(.t-sat ~ .t-sat)', after: 1500,
        vi: 'Tới lượt bạn. Đầu lượt rút 2 lá, rồi đánh bao nhiêu lá cũng được. Thường chỉ được đánh 1 lá <b>Sát</b> mỗi lượt. Chạm <b>Sát</b>.',
        en: 'Your turn. Draw 2 cards, then play as many as you like. You can normally play only 1 <b>Slay</b> per turn. Tap <b>Slay</b>.' },
      { do: '.tq-seat.me + .tq-seat.aim',
        vi: 'Đếm ghế còn sống theo đường ngắn hơn. Số vàng là trong tầm. Tay không đánh tới 1 ghế, có <b>Cung</b> thì tới 3. Chạm ghế bên phải.',
        en: 'Count living seats the shorter way around. Gold means in range. You can reach 1 seat away, or 3 with a <b>Bow</b>. Tap the seat on the right.' },
      { do: '[data-act="tq-go"]',
        vi: 'Bạn đã nhắm người bên phải. Bấm <b>Sát</b>. Nếu không ra lá <b>Né</b> để tránh đòn, người đó mất 1 máu.',
        en: 'You’ve targeted the player on your right. Tap <b>Slay</b>. Unless they play <b>Evade</b> to dodge, they lose 1 HP.' },
      { when: v => v.myTurn && v.satUsed >= 1, do: '.tq-hand .tq-card.ok.t-giap',
        vi: 'Đánh trúng rồi, người bên phải còn 3 máu. Chạm <b>Giáp</b>. Lần tới bạn trúng đòn, Giáp đỡ 1 máu rồi vỡ.',
        en: 'Your hit landed. The player on your right has 3 HP left. Tap <b>Armor</b>. It blocks 1 damage the next time you’re hit, then breaks.' },
      { do: '[data-act="tq-use"]',
        vi: 'Bấm <b>Trang bị</b>. Bạn giữ được 1 vũ khí và 1 bộ Giáp. Từ 5 người, Chúa Công hạ nhầm đồng đội <b>Trung Thần</b> thì mất hết bài và trang bị.',
        en: 'Tap <b>Equip</b>. You can wear 1 Armor and carry 1 weapon. With 5+ players, a Sovereign who kills an allied <b>Retainer</b> loses all cards and gear.' },
      { when: v => v.myTurn && v.seatsV[0].eq.giap === 'giap', do: '[data-act="tq-end"]',
        vi: 'Đã mặc Giáp. Bấm <b>Hết lượt</b>. Nếu số lá trên tay nhiều hơn số máu, bỏ bớt cho bằng. Bạn có 6 lá, 6 máu nên khỏi bỏ.',
        en: 'Armor equipped. Tap <b>End turn</b>. If you have more cards than HP, discard down to your HP. You have 6 cards and 6 HP, so you keep them all.' },
      { when: v => !!(v.myResp && v.pend && !v.pend.done && v.myResp.ids), do: '[data-act="tq-resp"]:not([data-no])',
        vi: 'Tới lượt người bên phải đánh bạn. Khi chơi thật, bạn có 10 giây đáp trả. Hết giờ là chịu đòn. Bấm <b>Né</b> để tránh.',
        en: 'The player on your right is attacking you. In a real game you have 10 seconds to respond or you take the hit. Tap <b>Evade</b> to dodge.' },
      { when: v => !!(v.myResp && v.pend && !v.pend.done && !v.myResp.ids), do: '[data-act="tq-resp"][data-no="1"]',
        vi: 'Bạn né được đòn trước. Nhờ <b>Thần Tiễn</b>, người đối diện đánh tới bạn. Có <b>Rượu</b> nên đòn này gây 2 sát thương. Hết Né rồi, bấm <b>Chịu đòn</b>.',
        en: 'You dodged the first hit. <b>Sharpshot</b> lets the player across from you reach you. <b>Brew</b> boosts the hit to 2 damage. No Evade left. Tap <b>Take it</b>.' },
      { when: v => v.myTurn && v.turnNo >= 5, do: '.tq-hand .tq-card.ok.t-muaten', go: stageFinale,
        vi: 'Giáp đỡ 1 máu rồi vỡ. Bạn còn 5 máu và rút thêm 1 lá nhờ <b>Mưu Bá</b>. Chạm <b>Mưa Tên</b>. Ván nháp sẽ nhảy tới cuối trận, đổi bài và số máu.',
        en: 'Armor blocked 1 damage and broke. You have 5 HP left. <b>Cunning Gain</b> drew you 1 card. Tap <b>Volley</b> to skip ahead to new hands and HP totals.' },
      { do: '[data-act="tq-use"]',
        vi: 'Bấm <b>Bắn</b>! Mọi người khác phải <b>Né</b>, không thì mất 1 máu.',
        en: 'Tap <b>Fire</b>! Every other player must <b>Evade</b> or lose 1 HP.' },
      { when: v => v.myTurn && v.kills && v.kills.length >= 2, after: 6500, at: '.tq-seat.me + .tq-seat.dead .tq-rc.r-pd',
        also: '.tq-seat.dead .tq-rc', vi: 'Người đối diện né được. Hai người bên cạnh tử trận nên lộ vai. Bạn được rút 3 lá vì hạ <b>Phản Tặc</b> bên phải.',
        en: 'The player across from you evaded. Both neighbors fell, revealing their roles. You drew 3 cards for defeating the <b>Usurper</b> on your right.' },
      { do: '.tq-hand .tq-card.ok.t-ruou:not(.t-ruou ~ .t-ruou)',
        vi: 'Phản Tặc cuối còn 2 máu. Chạm <b>Rượu</b> để đòn Sát kế tiếp trong lượt này làm đối thủ mất thêm 1 máu.',
        en: 'The last Usurper has 2 HP left. Tap <b>Brew</b> to make your next Slay this turn deal 1 extra damage.' },
      { do: '[data-act="tq-use"]',
        vi: 'Bấm <b>Uống</b>. Mỗi lượt chỉ được uống 1 lần. Nếu hết máu, bạn tự dùng <b>Đào</b> trước rồi mới tới <b>Rượu</b>, mỗi lá hồi 1 máu.',
        en: 'Tap <b>Drink</b>. You can drink once per turn. At 0 HP or below, you automatically use <b>Elixir</b> first, then <b>Brew</b>, restoring 1 HP per card.' },
      { when: v => v.myTurn && v.wine, do: '.tq-hand .tq-card.ok.t-sat:not(.t-sat ~ .t-sat)',
        vi: 'Uống Rượu rồi, đòn này trúng là đối thủ mất 2 máu. Chạm <b>Sát</b>.',
        en: 'You drank Brew. Your next hit will cost your opponent 2 HP. Tap <b>Slay</b>.' },
      { do: '.tq-seat.me + .tq-seat + .tq-seat.aim',
        vi: 'Chỉ còn hai người sống nên giờ cách nhau 1 ghế. Phản Tặc cuối đã dùng hết bài để Né. Chạm ghế đó để nhắm.',
        en: 'Only two players are alive, so you’re now 1 seat apart. The last Usurper used their last card to Evade. Tap their seat to aim.' },
      { do: '[data-act="tq-go"]',
        vi: 'Bấm <b>Sát</b> để tung đòn −2 máu và thắng ván!',
        en: 'Tap <b>Slay</b> to land the 2-HP blow and win!' }
    ],
    win: {
      vi: 'Bạn hạ hết Phản Tặc và Nội Gián nên thắng. Nếu Chúa Công gục, Phản Tặc thắng, trừ khi chỉ còn một mình Nội Gián sống. Khi đó Nội Gián thắng.',
      en: 'You defeated both Usurpers and the Infiltrator. If the Sovereign falls, the Usurpers win unless an Infiltrator is the sole survivor and wins alone.'
    },
    lose: {
      vi: 'Chúa Công đã tử trận nên Phản Tặc (hoặc Nội Gián nếu đứng cuối) thắng.',
      en: 'The Sovereign fell, so the Usurpers win (or the Infiltrator, if standing alone).'
    }
  };
})();
