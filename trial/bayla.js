/* Ván nháp: Bảy Lá. Two staged rounds: Phao Cứu saving a duplicate while an opponent burns, x2, Đóng Băng, Dừng, and a Bảy Lá (+15) finish to pass 100. */
(function () {
  const blankRow = () => ({ nums: [], mods: [], save: null, ice: null, bust: null, st: 'in', held: [], seven: false });
  const meP = v => v.players.find(p => p.name === v.me) || { nums: [], mods: [], save: null };
  function collectPool(S) {
    const g = S.bl, seen = {}, pool = [];
    const add = c => { if (c && !seen[c.id]) { seen[c.id] = 1; pool.push(c); } };
    (g.deck || []).forEach(add); (g.disc || []).forEach(add); (g.used || []).forEach(add);
    if (g.pendingAct && g.pendingAct.card) add(g.pendingAct.card);
    if (g.aim && g.aim.card) add(g.aim.card);
    S.players.forEach(p => {
      const r = g.rows && g.rows[p.name]; if (!r) return;
      r.nums.forEach(add); r.mods.forEach(add); r.held.forEach(add);
      add(r.save); add(r.ice); add(r.bust);
    });
    return pool;
  }
  function take(pool, k, v) {
    const i = pool.findIndex(c => c.k === k && (v == null || c.v === v));
    return i >= 0 ? pool.splice(i, 1)[0] : null;
  }
  function stageSeven(S, me) {
    const g = S.bl, pool = collectPool(S);
    S.players.forEach(p => { g.rows[p.name] = blankRow(); });
    const mr = g.rows[me];
    [12, 11, 10, 9, 8, 7].forEach(v => { const c = take(pool, 'n', v); if (c) mr.nums.push(c); });
    const p10 = take(pool, 'p', 10); if (p10) mr.mods.push(p10);
    [5, 4].forEach(v => { const c = take(pool, 'n', v); if (c) g.rows[S.players[1].name].nums.push(c); });
    [3, 8].forEach(v => { const c = take(pool, 'n', v); if (c) g.rows[S.players[2].name].nums.push(c); });
    const c6 = take(pool, 'n', 6);
    g.deck = pool;
    if (c6) g.deck.push(c6);
    g.disc = []; g.used = []; g.forced = []; g.beat = null; g.aim = null; g.pendingAct = null;
    g.stage = 'turn'; g.cur = me; g.moved = false; g.deadline = null; g.stageAt = Date.now();
  }
  window.Trials.bayla = {
    bots: 2, opts: { goal: 100, turnSec: 0, war: 0, chaos: 0 }, pace: 800, finaleMs: 4400,
    setup: (S, me, bots) => {
      const g = S.bl, pool = collectPool(S);
      g.dealer = 2;
      g.order = [me, bots[0], bots[1]];
      g.rows = {}; S.players.forEach(p => { g.rows[p.name] = blankRow(); g.stats[p.name].flips = 1; });
      g.rows[me].nums.push(take(pool, 'n', 9));
      g.rows[bots[0]].nums.push(take(pool, 'n', 8));
      g.rows[bots[1]].nums.push(take(pool, 'n', 7));
      const top = [
        take(pool, 's'), take(pool, 'n', 10), take(pool, 'n', 7),
        take(pool, 'n', 9), take(pool, 'n', 12), take(pool, 'x'),
        take(pool, 'n', 6), take(pool, 'f')
      ].filter(Boolean);
      g.deck = pool;
      for (let i = top.length - 1; i >= 0; i--) g.deck.push(top[i]);
      g.disc = []; g.used = []; g.forced = []; g.beat = null; g.aim = null; g.pendingAct = null;
      g.stage = 'turn'; g.cur = me; g.moved = false; g.deadline = null; g.stageAt = Date.now();
    },
    bot: (S, name) => {
      const g = S.bl;
      if (!g) return null;
      if (g.round === 1 && g.stage === 'turn' && g.cur === name) return { type: 'hit' };
      if (g.stage === 'round' && g.ready.indexOf(name) < 0) return { type: 'ready' };
      return null;
    },
    tips: [
      { vi: 'Cộng điểm qua từng vòng. Hết vòng, nếu có người đạt <b>100 điểm</b> trở lên thì ai cao nhất thắng. Bằng điểm nhất thì chơi thêm một vòng.',
        en: 'Points add up each round. Once someone has <b>100 or more</b> at the end of a round, the highest total wins. Tied for first? Play another round.' },
      { at: '.bl-big.mine', vi: 'Đầu vòng, mỗi người được chia một lá. Bạn có lá <b>9</b> nên được 9 điểm vòng này. Cộng các số trong hàng để tính điểm. Hết vòng mới cộng vào tổng.',
        en: 'Everyone starts with one card. Your <b>9</b> is worth 9 points this round. Add up the numbers in your row. Your total updates when the round ends.' },
      { at: '.bl-mid', vi: 'Rút trùng số mình có là <b>cháy</b>, mất hết điểm vòng này. Số lớn có nhiều lá hơn nên dễ trùng hơn. <b>🔥 9%</b> là nguy cơ bạn cháy nếu rút tiếp.',
        en: 'Draw a number you already have and you <b>burn</b>, losing this round’s points. Higher numbers have more copies. <b>🔥 9%</b> is your chance of burning next.' },
      { do: '[data-act="bl-hit"]', vi: 'Tới lượt, bạn có thể <b>Rút</b> một lá hoặc <b>Dừng</b> để giữ điểm và nghỉ tới vòng sau. Bấm <b>Rút</b>, rồi tới lượt hai người kia.',
        en: 'On your turn, <b>Draw</b> one card or <b>Bank</b> your points and sit out the rest of the round. Tap <b>Draw</b>. The other two players go next.' },
      { when: v => v.round === 1 && v.stage === 'turn' && v.cur === v.me && !!meP(v).save, after: 1500, at: '.bl-others',
        vi: 'Người có 8 rút thêm 10, được 18 điểm. Người có 7 lại rút trúng 7 nên <b>cháy</b>, được 0 điểm và nghỉ hết vòng. Giờ tới lượt bạn.',
        en: 'The player with 8 drew 10 for 18 points. The player with 7 drew another 7 and <b>burned</b>, scoring 0 and sitting out this round. Your turn again.' },
      { at: '.bl-risk', vi: 'Bạn rút được <b>Phao Cứu</b> nên ô này báo <b>an toàn</b>. Phao cứu được một lần trùng số. Rút thêm phao thì phải cho người còn chơi chưa có phao, nếu có.',
        en: 'Your <b>Life Ring</b> makes you <b>safe</b> from one repeat. If you draw another Life Ring, give it to someone still playing who has none, if possible.' },
      { do: '[data-act="bl-hit"]', vi: 'Bấm <b>Rút</b> để thử Phao Cứu.',
        en: 'Tap <b>Draw</b> to try the Life Ring.' },
      { when: v => v.round === 1 && v.stage === 'turn' && v.cur === v.me && !meP(v).save && !meP(v).mods.length, after: 1500, at: '.bl-big.mine',
        vi: 'Bạn vừa rút trùng 9. <b>Phao Cứu</b> và lá 9 mới rút đều bị bỏ đi. Bạn vẫn còn lá 9 cũ và giữ được 9 điểm.',
        en: 'You drew another 9. The <b>Life Ring</b> and the new 9 were both discarded. You keep your original 9 and its 9 points.' },
      { do: '[data-act="bl-hit"]',
        vi: 'Giờ bạn hết phao rồi. Bấm <b>Rút</b> thêm một lá.',
        en: 'Your Life Ring is gone. Tap <b>Draw</b> for another card.' },
      { when: v => v.round === 1 && v.stage === 'turn' && v.cur === v.me && meP(v).mods.length > 0, after: 1500, at: '.bl-big.mine',
        vi: 'Bạn vừa rút lá <b>×2</b>. Cộng các số rồi nhân đôi, nên 9 thành 18 điểm. Nếu có <b>Xu</b> thì cộng Xu sau cùng, không nhân đôi Xu.',
        en: 'You drew <b>×2</b>. It doubles the sum of your numbers, so 9 becomes 18. Add any <b>Coins</b> after doubling. Coins never double.' },
      { do: '[data-act="bl-hit"]', vi: 'Bấm <b>Rút</b> thêm một lá.',
        en: 'Tap <b>Draw</b> for another card.' },
      { when: v => v.stage === 'aim' && v.aim && v.aim.by === v.me, after: 1500, do: '.bl-crow.can',
        vi: 'Bạn rút được <b>Đóng Băng</b>. Chọn ai còn chơi, kể cả mình, để người đó giữ điểm và nghỉ hết vòng. Chạm hàng đang sáng để chọn đối thủ.',
        en: 'You drew <b>Ice Block</b>. Pick anyone still playing, even yourself. They bank and sit out the round. Tap the highlighted opponent.' },
      { do: '[data-act="bl-aim"]:not(:disabled)',
        vi: 'Bấm <b>Đóng Băng</b> kèm tên người vừa chọn. Nếu rút lá <b>Lật Ba</b>, bạn chọn người phải lật liền 3 lá, trừ khi cháy hoặc đủ 7 số khác nhau.',
        en: 'Tap <b>Ice Block</b> with the name you picked. With <b>Triple Draw</b>, you pick who flips 3 cards in a row. They stop early if they burn or get 7 different numbers.' },
      { when: v => v.round === 1 && v.stage === 'turn' && v.cur === v.me && v.players.some(p => p.st === 'frozen'), after: 1500, do: '[data-act="bl-stay"]',
        vi: 'Đối thủ bị đóng băng, giữ được 36 điểm. Chỉ còn bạn được rút. Bấm <b>Dừng</b> để giữ 18 điểm. Không còn ai rút nữa là hết vòng.',
        en: 'Your iced opponent keeps 36 points. Only you can still draw. Tap <b>Bank</b> to keep your 18. The round ends when nobody is left to draw.' },
      { when: v => v.stage === 'round' && v.round === 1, after: 2000, do: '[data-act="bl-ready"]',
        vi: 'Hết vòng 1, bạn có 18 điểm, người dẫn đầu có 36. Chưa ai tới 100. Bấm <b>Vòng sau</b>.',
        en: 'Round 1 ends with you at 18 and the leader at 36. Nobody has reached 100 yet. Tap <b>Next round</b>.',
        go: S => {
          const g = S.bl, nums = [];
          for (let k = 0; k < 3; k++) { const i = g.deck.findIndex(c => c.k === 'n'); if (i >= 0) nums.push(g.deck.splice(i, 1)[0]); }
          nums.forEach(c => g.deck.push(c));
        } },
      { when: v => v.round === 2 && v.stage === 'turn',
        vi: 'Vòng 2 vừa chia bài. Bấm <b>Tiếp</b>, mình sẽ xếp sẵn 6 số khác nhau cho bạn thử rút số thứ 7.',
        en: 'Round 2 has just started. Tap <b>Next</b> and I’ll set up 6 different numbers so you can try drawing a seventh.',
        go: (S, me) => stageSeven(S, me) },
      { at: '.bl-big.mine',
        vi: 'Bạn có 6 số, cộng Xu +10 là 67 điểm. Thêm một số khác là đủ <b>Bảy Lá</b>. Bạn được thêm <b>15 điểm</b> và cả bàn hết vòng ngay.',
        en: 'Your 6 numbers plus 10 Coins give you 67 points. One new number makes <b>Seven Cards</b>. You get <b>15 extra points</b> and the round ends for everyone.' },
      { do: '[data-act="bl-hit"]',
        vi: 'Bạn đã có 18 điểm từ vòng trước. Bấm <b>Rút</b> để thử lấy số thứ 7 và vượt mốc 100.',
        en: 'You already have 18 points from Round 1. Tap <b>Draw</b> to try for a seventh number and a total over 100.' }
    ],
    win: { vi: 'Lá 6 giúp bạn đủ Bảy Lá, được 67 + 6 + 15 = 88 điểm vòng này. Cộng 18 là <b>106</b>, cao nhất bàn và vượt mốc 100. Chơi thật mặc định là 200 điểm.',
      en: 'The 6 gave you Seven Cards and 67 + 6 + 15 = 88 this round. Add 18 for <b>106</b>, the highest total and over 100. The default goal is 200.' },
    lose: { vi: 'Hết vòng, một người khác đạt ít nhất 100 điểm và đứng nhất một mình. Tổng điểm của bạn thấp hơn nên bạn thua.',
      en: 'Another player ended the round with at least 100 points and the sole lead. You lost because your total was lower.' }
  };
})();
