/* Ván nháp: Đào Vàng (Incan Gold). Cave 1: treasure split, first hazard, solo relic haul, rival collapse. Cave 2: shared return leaves a relic behind. Cave 5: safe final bank. */
(function () {
  function stack(S, specs) {
    const d = S.dv.deck, top = [];
    specs.forEach(sp => {
      const i = d.findIndex(c => c.k === sp.k && (sp.v == null || c.v === sp.v) && (sp.hz == null || c.hz === sp.hz));
      if (i >= 0) top.push(d.splice(i, 1)[0]);
    });
    S.dv.deck = top.concat(d);
  }
  window.Trials.daovang = {
    bots: 3, finaleMs: 5800, opts: { chooseSec: 0 }, pace: 850,
    setup: S => stack(S, [{ k: 't', v: 11 }, { k: 'h', hz: 'ran' }, { k: 'r' }, { k: 'h', hz: 'ran' }]),
    bot: (S, name) => {
      const g = S.dv; if (!g || g.stage !== 'choose') return null;
      if (g.cave === 1) return { type: 'pick', c: 'stay' };
      if (g.cave === 2) {
        if (g.turn === 2 && name === S.players[1].name) return { type: 'pick', c: 'go' };
        return { type: 'pick', c: 'stay' };
      }
      if (g.cave === 5 && g.turn === 1) return { type: 'pick', c: 'go' };
      return null;
    },
    tips: [
      { vi: 'Hết <b>5 hang</b>, ai có tổng ngọc trong lều cao nhất thì thắng. <b>Cổ vật</b> cũng tính ra ngọc.',
        en: 'After <b>5 caves</b>, the highest gem total in the tents wins. <b>Relics</b> count toward that total too.' },
      { at: '.dv-slot[data-i="0"]', when: v => v.cave === 1 && v.turn === 1 && v.stage === 'choose', after: 1500,
        vi: 'Ngọc chia đều cho ai còn trong hang. Lá <b>11 ngọc</b> chia cho 4 người, mỗi người được <b>2</b>, dư <b>3</b> trên lá.',
        en: 'Everyone still in the cave splits the gems. This <b>11-gem</b> card gives all 4 players <b>2 each</b>, leaving <b>3</b> on the card.' },
      { at: '.dv-pl.me', also: '.dv-mytent', vi: 'Bạn đang mang <b>2 ngọc</b>. Sập hang là mất số này. Ngọc cất trong <b>lều</b> ở góc trên thì an toàn.',
        en: 'You’re carrying <b>2 gems</b>. You’ll lose them if the cave collapses. Gems in your <b>tent</b> up top are safe.' },
      { do: '[data-act="dv-pick"][data-c="stay"]', vi: 'Mỗi lượt lật 1 lá. Ai còn trong hang đều chọn kín rồi cùng lật lựa chọn. Bấm <b>Ở lại</b> để đào tiếp.',
        en: 'A card flips each turn. Everyone still inside chooses in secret, then all choices are revealed together. Tap <b>Stay</b> to keep digging.' },
      { at: '.dv-slot[data-i="1"]', when: v => v.cave === 1 && v.turn === 2 && v.stage === 'choose', after: 1500,
        vi: 'Cả 4 ở lại, lật trúng <b>Rắn hổ mang</b>. Lần đầu chỉ cảnh báo. Trong cùng hang, gặp lại <b>đúng loại hiểm họa đó</b> là sập hang.',
        en: 'All 4 stayed and flipped a <b>Cobra</b>. The first is a warning. A <b>second hazard of the same kind</b> in this cave makes it collapse.' },
      { do: '[data-act="dv-pick"][data-c="stay"]', vi: 'Giờ chỉ có thêm một lá Rắn hổ mang mới làm sập hang. Bấm <b>Ở lại</b> để lật lá kế.',
        en: 'Only another Cobra can collapse the cave right now. Tap <b>Stay</b> to see the next card.' },
      { at: '.dv-slot[data-i="2"]', when: v => v.cave === 1 && v.turn === 3 && v.stage === 'choose', after: 1500,
        vi: 'Lật trúng <b>Cổ vật</b>! Ai <b>về trại một mình</b> lấy hết cổ vật trên đường. Ba món đầu mang về mỗi món đáng 5 ngọc, sau đó là 10.',
        en: 'You flipped a <b>Relic</b>! <b>Go home alone</b> to take every relic on the path. The first 3 collected are worth 5 gems each, then 10 each.' },
      { do: '[data-act="dv-pick"][data-c="go"]', vi: 'Bấm <b>Về trại</b> để cất ngọc vào lều. Nếu chỉ mình bạn về lượt này, bạn lấy luôn 3 ngọc dư và cổ vật.',
        en: 'Tap <b>Go home</b> to bank your gems. If you’re the only one leaving this turn, you also get all 3 leftover gems and the relic.' },
      { at: '.dv-mytent', when: v => v.cave === 1 && v.stage === 'leave', after: 1500,
        vi: 'Bạn về một mình. Lều có <b>5 ngọc</b> gồm 2 đang mang và 3 ngọc dư, thêm <b>cổ vật +5</b>. Giờ bạn chờ tới hang sau.',
        en: 'You left alone. Your tent holds <b>5 gems</b> from the 2 you carried and 3 left over, plus the <b>+5 relic</b>. You sit out until the next cave.' },
      { at: '.dv-camp', when: v => v.cave === 1 && v.stage === 'camp', after: 1500,
        vi: 'Gặp <b>Rắn hổ mang lần hai</b>, hang sập. Ba người ở lại mỗi người mất 2 ngọc đang mang. Ngọc trong lều bạn vẫn còn nguyên.',
        en: 'A <b>second Cobra</b> collapsed the cave. The 3 who stayed each lost the 2 gems they were carrying. Everything in your tent is safe.' },
      { at: '.dv-danger .dv-dz:first-child, .dv-danger .dv-dz:first-child .dv-cp', when: v => v.cave === 2 && v.stage === 'enter',
        vi: 'Chấm rỗng là lá Rắn hổ mang bị loại vì làm sập hang. Từ <b>Hang 2</b>, bộ bài chỉ còn 2 lá Rắn hổ mang.',
        en: 'The hollow dot marks the Cobra removed after the collapse. Starting in <b>Cave 2</b>, only 2 Cobra cards remain in the deck.',
        go: S => stack(S, [{ k: 't', v: 14 }, { k: 'r' }, { k: 'h', hz: 'nhen' }, { k: 'h', hz: 'nhen' }]) },
      { do: '[data-act="dv-pick"][data-c="stay"]', when: v => v.cave === 2 && v.turn === 1 && v.stage === 'choose', after: 1500,
        vi: 'Cả 4 cùng vào hang mới. Lá <b>14 ngọc</b> chia mỗi người 3, dư 2. Bấm <b>Ở lại</b> để đào tiếp.',
        en: 'All 4 are back in the cave. The <b>14 gems</b> give you 3 each, with 2 left over. Tap <b>Stay</b> to keep digging.' },
      { do: '[data-act="dv-pick"][data-c="go"]', when: v => v.cave === 2 && v.turn === 2 && v.stage === 'choose', after: 1500,
        vi: 'Lại có cổ vật. Bấm <b>Về trại</b>. Nếu có người về chung, bạn sẽ chia ngọc dư với họ.',
        en: 'Another relic turned up. Tap <b>Go home</b>. If anyone leaves with you, you’ll split the leftover gems.' },
      { at: '.dv-slot[data-i="1"]', when: v => v.cave === 2 && v.stage === 'leave', after: 1500,
        vi: 'Bạn và Mít chia 2 ngọc dư, mỗi người cất <b>3 + 1 = 4</b>. <b>Cổ vật</b> vẫn còn cho ai về một mình sau đó. Hết hang mà chưa ai lấy thì mất.',
        en: 'You and Mít split the 2 leftovers and banked <b>3 + 1 = 4</b> each. A later solo leaver can take the <b>relic</b>. It’s lost when the cave ends.' },
      { at: '.dv-caves', when: v => v.cave === 2 && v.stage === 'camp',
        vi: 'Hang 2 sập vì Nhện độc. Thanh này ghi kết quả từng hang. Tua nhanh qua hang 3 và 4, bạn cất thêm 11 ngọc trước <b>Hang 5</b>.',
        en: 'Spiders collapsed Cave 2. This bar tracks each cave’s result. We’ll skip caves 3 and 4, where you bank another 11 gems, and go to <b>Cave 5</b>.',
        go: S => {
          const g = S.dv, ps = S.players;
          g.cave = 4; g.removed.sapham = (g.removed.sapham || 0) + 1; g.relicPool = 0;
          [11, 10, 5, 4].forEach((add, i) => { ps[i].tent += add; ps[i].best = Math.max(ps[i].best, [6, 5, 5, 4][i]); });
          ps[2].lost += 4; ps[3].lost += 4; ps[2].booms++; ps[3].booms++;
          g.caves.push(
            { cave: 3, hz: null, outs: ps.map((p, i) => ({ name: p.name, banked: [6, 5, 5, 4][i], relics: [], turn: [1, 4, 4, 2][i] })), lost: [], cards: 4, relicsLost: 1 },
            { cave: 4, hz: 'sapham', outs: [{ name: ps[0].name, banked: 5, relics: [], turn: 3 }, { name: ps[1].name, banked: 5, relics: [], turn: 3 }],
              lost: [{ name: ps[2].name, lost: 4 }, { name: ps[3].name, lost: 4 }], cards: 5, relicsLost: 1 }
          );
          g.deadline = Date.now() + 400;
        } },
      { at: '.dv-mytent', when: v => v.cave === 5 && v.stage === 'enter',
        vi: 'Chỉ bạn thấy lều mình. <b>20 ngọc + cổ vật 5 = 25</b>. Hết hang cuối, mở lều so tổng. Bằng điểm thì ai nhiều cổ vật hơn thắng, vẫn bằng thì cùng thắng.',
        en: 'Only you see your tent. <b>20 gems + 5 for the relic = 25</b>. After this cave, tents open. More relics break a tie. Still tied? You share the win.',
        go: S => stack(S, [{ k: 't', v: 17 }, { k: 'h', hz: 'matroi' }, { k: 'h', hz: 'matroi' }]) },
      { do: '[data-act="dv-pick"][data-c="go"]', when: v => v.cave === 5 && v.turn === 1 && v.stage === 'choose', after: 1500,
        vi: 'Lá 17 ngọc chia mỗi người 4, dư 1. Bấm <b>Về trại</b> để cất 4 ngọc. Ai cũng về thì hết hang cuối, kết thúc ván.',
        en: 'The 17 gems give you 4 each, with 1 left over. Tap <b>Go home</b> to bank your 4. If everyone leaves, the last cave and the game end.' },
      { at: '.dv-camp', when: v => v.cave === 5 && v.stage === 'camp', after: 1500,
        vi: 'Cả 4 cùng về, mỗi người cất <b>4 ngọc</b>. Ngọc dư chia riêng từng lá. Lá này còn 1, không đủ chia cho 4 nên để lại.',
        en: 'All 4 went home and banked <b>4 gems each</b>. Leftovers split separately on each card. The 1 gem left on this card can’t be split 4 ways, so it stays.' }
    ],
    win: { vi: 'Bạn thắng với 24 ngọc trong lều cộng 5 từ cổ vật, tổng cộng 29. Mít về nhì với 18.',
      en: 'You won with 24 gems in your tent plus 5 from your relic, for a total of 29. Mít came second with 18.' },
    lose: { vi: 'Hết 5 hang, bạn thua nếu tổng thấp hơn hoặc bằng điểm mà ít cổ vật hơn. Sập hang chỉ làm mất ngọc đang mang.',
      en: 'You lose if your total is lower after 5 caves, or if you tie but have fewer relics. A collapse costs you only the gems you’re carrying.' }
  };
})();
