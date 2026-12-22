/* Ván nháp: Giang Hồ. Four players (me = Minh Chủ): pick hero, Chém + distance, equip Kiếm, Đỡ & Chịu đòn, Rượu Thuốc, Ám Khí + takedown reward, winning Chém. */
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
    const g = S.gh, b0 = g.order[1], b1 = g.order[2], b2 = g.order[3];
    [b0, b1, b2].forEach(n => { g.p[n].hp = 1; g.p[n].minHp = Math.min(g.p[n].minHp, 1); });
    setHand(g, b0, ['trom', 'pha']);
    setHand(g, b1, ['do']);
    setHand(g, b2, ['trom']);
    setHand(g, me, ['amkhi', 'chem']);
  }

  window.Trials.giangho = {
    bots: 3, opts: { turnSec: 0, heroes: 1 }, pace: 700,
    setup: (S, me, bots) => {
      const g = S.gh, b0 = bots[0], b1 = bots[1], b2 = bots[2];
      g.p[me].role = 'mc'; g.p[b0].role = 'pd'; g.p[b1].role = 'pd'; g.p[b2].role = 'md';
      g.mc = me; g.pickDone = false;
      g.p[me].offer = ['tuuquy', 'nuhiep']; g.p[me].hero = null;
      g.p[b0].offer = ['vosu', 'hoathuong']; g.p[b0].hero = 'vosu';
      g.p[b1].offer = ['cungthu', 'thany']; g.p[b1].hero = 'cungthu';
      g.p[b2].offer = ['kiemkhach', 'daotac']; g.p[b2].hero = 'kiemkhach';
      if (S.events.length && S.events[0].type === 'start') S.events[0].mc = me;
      S.log = ['⚔️ Giang Hồ · 4 người · Minh Chủ: ' + me];
      stackDeck(g, [
        'chem', 'kiem', 'do', 'ruou', 'amkhi',
        'chem', 'chem', 'trom', 'pha',
        'chem', 'do', 'trom', 'pha',
        'chem', 'trom', 'pha',
        'chem', 'tinhbao',
        'chem', 'quyetdau',
        'chem', 'quyetdau',
        'chem', 'quyetdau',
        'chem', 'tinhbao'
      ]);
    },
    bot: (S, name, me) => {
      const g = S.gh;
      if (!g || g.stage !== 'play') return null;
      const p = g.p[name];
      if (!p || !p.alive) return null;
      if (g.pend) {
        if (g.pend.wait.indexOf(name) < 0 || g.turnNo > 5) return null;
        if (g.pend.kind === 'amkhi' && name === g.order[2]) {
          const d = p.hand.find(c => c.t === 'do');
          if (d) return { type: 'resp', ids: [d.id] };
        }
        return { type: 'resp', ids: [] };
      }
      if (g.turn !== name || g.sub === 'discard') return null;
      if (g.turnNo === 2 && name === g.order[1]) {
        if (g.chem < 1) { const c = p.hand.find(x => x.t === 'chem'); if (c) return { type: 'play', id: c.id, to: me }; }
        return { type: 'end' };
      }
      if (g.turnNo === 3 && name === g.order[2]) {
        if (g.chem < 1) { const c = p.hand.find(x => x.t === 'chem'); if (c) return { type: 'play', id: c.id, to: me }; }
        return { type: 'end' };
      }
      if (g.turnNo === 4 && name === g.order[3]) return { type: 'end' };
      return null;
    },
    tips: [
      { at: '.gh-myrole',
        vi: 'Bạn là <b>Minh Chủ</b>, được thêm 1 máu và đi trước. Chỉ bạn lộ vai. Bạn phải sống và hạ cả 2 <b>Phản Đồ</b> lẫn <b>Ma Đầu</b> để thắng.',
        en: 'You’re the <b>Chief</b>. Only your role is public. You get 1 extra HP and go first. Survive and defeat both <b>Traitors</b> and the <b>Demon</b> to win.' },
      { do: '.gh-hero[data-hero="tuuquy"]',
        vi: 'Mỗi người chọn một nhân vật có tuyệt kỹ riêng. Chạm <b>Tửu Quỷ</b> để bắt đầu trận đấu.',
        en: 'Each player picks a hero with a unique skill. Tap <b>Drunkard</b> to start the round.' },
      { when: v => v.stage === 'play' && v.myTurn, after: 1500, do: '.gh-hand .gh-card.ok.t-chem:first-child',
        vi: 'Đầu lượt bạn rút 2 lá, rồi đánh bao nhiêu lá cũng được. Thường mỗi lượt chỉ được Chém 1 lần. Chạm <b>Chém</b> để xem đánh được ai.',
        en: 'Draw 2 cards at the start of your turn, then play as many as you like. You normally get 1 Strike per turn. Tap <b>Strike</b> to see who’s in range.' },
      { do: '.gh-seat.me + .gh-seat.aim',
        vi: 'Số trong vòng tròn là khoảng cách. Đếm ghế theo đường ngắn hơn. Tay không chỉ đánh tới <b>cách 1</b>. Chạm người bên phải.',
        en: 'The number in the circle shows distance. Count seats the shorter way around the table. Your range is <b>1</b> without a weapon. Tap the player on your right.' },
      { do: '[data-act="gh-go"]',
        vi: 'Bấm <b>Chém</b> kèm tên người bạn vừa chọn. Nếu không <b>Đỡ</b>, người đó mất 1 máu.',
        en: 'Tap <b>Strike</b> with your target’s name. If they don’t <b>Block</b>, they lose 1 HP.' },
      { when: v => v.myTurn && v.chemUsed >= 1, do: '.gh-hand .gh-card.ok.t-kiem',
        vi: 'Người bên phải vừa mất 1 máu. Người đối diện cách 2, tay không đánh chưa tới. Chạm <b>Kiếm</b> để chọn vũ khí tầm 2.',
        en: 'The player on your right lost 1 HP. The player across from you is 2 seats away. Tap <b>Sword</b> to select a weapon with range 2.' },
      { do: '[data-act="gh-use"]',
        vi: 'Bấm <b>Trang bị</b> để cầm Kiếm. Bạn chỉ cầm được 1 vũ khí. Đổi vũ khí thì bỏ lá cũ.',
        en: 'Tap <b>Equip</b> to use the Sword. You can have only 1 weapon at a time. A new weapon replaces the old one.' },
      { when: v => v.myTurn && v.seatsV[0].eq.w === 'kiem', do: '[data-act="gh-end"]',
        vi: 'Giờ bạn đánh tới 2, nhưng lượt này đã Chém rồi. Bấm <b>Hết lượt</b>. Nếu số lá trên tay nhiều hơn số máu, bỏ bớt cho bằng.',
        en: 'Your range is now 2, but you’ve already used your Strike. Tap <b>End turn</b>. If you have more cards than HP, discard until the numbers match.' },
      { when: v => !!(v.myResp && v.pend && !v.pend.done && v.myResp.ids), do: '[data-act="gh-resp"]:not([data-no])',
        vi: 'Tới lượt người bên phải, bạn bị Chém. Bấm <b>Đỡ</b> để khỏi mất máu. Trong ván thật, hết 10 giây mà chưa bấm thì bạn chịu đòn.',
        en: 'The player on your right strikes you on their turn. Tap <b>Block</b> to stop it. In a real game, you take the hit if you don’t respond within 10 seconds.' },
      { when: v => !!(v.myResp && v.pend && !v.pend.done && !v.myResp.ids), do: '[data-act="gh-resp"][data-no="1"]',
        vi: 'Người đối diện là <b>Cung Thủ</b>, tầm +1 nên Chém tới bạn. Bạn hết lá Đỡ rồi. Bấm <b>Chịu đòn</b> để mất 1 máu.',
        en: 'The player across is an <b>Archer</b>, range +1, so this Strike reaches you. You’re out of Blocks. Tap <b>Take it</b> to lose 1 HP.' },
      { when: v => v.myTurn && v.turnNo >= 5, after: 1500, do: '.gh-hand .gh-card.ok.t-ruou',
        vi: 'Tới lượt bạn rồi. Bạn còn 4 trên 5 máu. Chạm <b>Rượu Thuốc</b>. <b>Tửu Quỷ</b> hồi được tới 2 máu, nhưng bạn chỉ thiếu 1.',
        en: 'It’s your turn again. You have 4 of 5 HP. Tap <b>Tonic</b>. The <b>Drunkard</b> can heal up to 2 HP, but you’re only missing 1.' },
      { do: '[data-act="gh-use"]', go: stageFinale,
        vi: 'Bấm <b>Dùng</b> để uống cho đầy máu. Nếu còn Rượu Thuốc trên tay lúc hết máu, bạn sẽ tự uống để sống.',
        en: 'Tap <b>Use</b> to get back to full HP. If you reach 0 HP with a Tonic in hand, you drink it automatically to survive.' },
      { when: v => v.myTurn && v.seatsV[0].hp === 5, do: '.gh-hand .gh-card.ok.t-amkhi',
        vi: 'Bạn đầy máu rồi. Ván nháp chuyển sang thế bài mới, cả 3 đối thủ còn 1 máu. Chạm <b>Ám Khí</b>. Ai khác không <b>Đỡ</b> thì mất 1 máu.',
        en: 'You’re back at full HP. Practice now jumps to a new setup with all 3 opponents at 1 HP. Tap <b>Darts</b>. Everyone else must <b>Block</b> or lose 1 HP.' },
      { do: '[data-act="gh-use"]',
        vi: 'Bấm <b>Dùng</b> để đánh cả 3 người. Bàn từ 5 người có <b>Hộ Pháp</b> bảo vệ bạn. Minh Chủ hạ nhầm Hộ Pháp thì mất hết bài và trang bị.',
        en: 'Tap <b>Use</b> to hit all 3 opponents. With 5 or more players, <b>Guardians</b> protect the Chief. A Chief who kills one loses all cards and gear.' },
      { when: v => v.myTurn && v.kills && v.kills.length >= 2, after: 5600, at: '.gh-seat.dead .gh-rc.r-pd',
        also: '.gh-seat.dead .gh-rc', vi: 'Hai người gục, lộ vai <b>Phản Đồ</b> và <b>Ma Đầu</b>. Ván chưa hết nên bạn được rút 3 lá vì đã hạ Phản Đồ.',
        en: 'Two players fell, revealing a <b>Traitor</b> and the <b>Demon</b>. Since the game is still going, you drew 3 cards for defeating the Traitor.' },
      { do: '.gh-hand .gh-card.ok.t-chem:first-child',
        vi: 'Vậy người còn lại là <b>Phản Đồ</b> thứ hai. Người đó vừa Đỡ Ám Khí, giờ hết bài và chỉ còn 1 máu. Chạm <b>Chém</b>.',
        en: 'That leaves the second <b>Traitor</b>. They blocked your Darts and now have no cards and just 1 HP. Tap <b>Strike</b>.' },
      { do: '.gh-seat.me + .gh-seat + .gh-seat.aim',
        vi: 'Khi đếm khoảng cách, bỏ qua ghế người đã gục. Người đối diện giờ chỉ còn <b>cách 1</b>. Chạm người đó để nhắm.',
        en: 'Skip fallen players when counting seats. The player across from you is now at <b>distance 1</b>. Tap them to aim.' },
      { do: '[data-act="gh-go"]',
        vi: 'Bấm <b>Chém</b> kèm tên người vừa chọn để hạ Phản Đồ cuối cùng và thắng.',
        en: 'Tap <b>Strike</b> with your target’s name to defeat the last Traitor and win.' }
    ],
    win: {
      vi: 'Bạn thắng vì đã hạ cả 2 Phản Đồ và Ma Đầu. Nếu Minh Chủ gục, Phản Đồ thắng, trừ khi chỉ còn Ma Đầu sống thì Ma Đầu thắng.',
      en: 'You defeated both Traitors and the Demon. If the Chief falls, the Traitors win unless the Demon is the sole survivor and wins instead.'
    },
    lose: {
      vi: 'Bạn là Minh Chủ. Bạn gục là thua. Nếu chỉ còn Ma Đầu sống thì Ma Đầu thắng, còn không thì Phản Đồ thắng.',
      en: 'You lost because you fell as Chief. If the Demon is the only survivor, the Demon wins. Otherwise, the Traitors win.'
    }
  };
})();
