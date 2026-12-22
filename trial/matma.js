/* Ván nháp: Mật Mã. Start as Red guesser (pin, flip 2, Stop), watch Blue hit a Passer-by, then step into the Boss seat for the final 2 cards (seeing the key and the Killer) to win. */
(function () {
  const WORDS = [
    'Bàn', 'Thuyền', 'Cây', 'Đèn', 'Vua',
    'Lá', 'Sóng', 'Mây', 'Mưa', 'Ghế',
    'Sách', 'Cửa', 'Hoa', 'Đá', 'Bút',
    'Gỗ', 'Chợ', 'Nhạc', 'Súng', 'Cỏ',
    'Cầu', 'Đàn', 'Nấm', 'Trà', 'Kiếm'
  ];
  const KEY = [
    'n', 'r', 'b', 'r', 'b',
    'b', 'r', 'r', 'r', 'n',
    'r', 'n', 'b', 'n', 'r',
    'b', 'n', 'r', 'k', 'b',
    'n', 'r', 'b', 'n', 'b'
  ];
  let B = [];
  function stackStart(S) {
    const m = S.mm;
    m.words = WORDS.slice(); m.key = KEY.slice();
    m.open = KEY.map(() => false); m.openBy = KEY.map(() => null); m.openWho = KEY.map(() => null);
    m.first = 'r'; m.turn = 'r'; m.stage = 'clue'; m.clue = null; m.clues = []; m.guesses = 0; m.picks = {}; m.deadline = null;
  }
  function makeBossEndgame(S, me) {
    const m = S.mm;
    m.boss.r = me;
    [3, 10, 14, 17, 21].forEach(i => { m.open[i] = true; m.openBy[i] = 'r'; m.openWho[i] = me; });
    [5, 12, 15, 19, 22].forEach(i => { m.open[i] = true; m.openBy[i] = 'b'; m.openWho[i] = B[2]; });
    m.clues.push(
      { team: 'r', by: B[0], word: 'Trường', n: 5, got: [3, 10, 14, 17, 21], who: Array(5).fill(me), done: 'stop' },
      { team: 'b', by: B[1], word: 'Vườn', n: 5, got: [5, 12, 15, 19, 22], who: Array(5).fill(B[2]), done: 'stop' }
    );
    m.stage = 'clue'; m.turn = 'r'; m.clue = null; m.guesses = 0; m.picks = {}; m.deadline = null;
  }
  window.Trials.matma = {
    bots: 3, pace: 2500,
    opts: { clueSec: 0, guessSec: 0 },
    setup: (S, me, bots) => {
      B = bots.slice();
      const m = S.mm;
      m.teams = { r: [B[0], me], b: [B[1], B[2]] };
      m.boss = { r: B[0], b: B[1] };
      m.deadline = null;
    },
    bot: (S, name) => {
      const m = S.mm; if (!m) return null;
      if (m.stage === 'clue' && m.boss[m.turn] === name) {
        if (m.turn === 'r') return { type: 'clue', word: 'Biển', n: 2 };
        if (m.turn === 'b') return { type: 'clue', word: 'Rừng', n: 2 };
      }
      if (m.stage === 'guess') {
        if (m.turn === 'b' && name === B[2]) {
          if (!m.open[2]) return { type: 'open', i: 2 };
          if (!m.open[0]) return { type: 'open', i: 0 };
        }
        if (m.turn === 'r' && name === B[0]) {
          if (!m.open[7]) return { type: 'open', i: 7 };
          if (!m.open[8]) return { type: 'open', i: 8 };
        }
      }
      return null;
    },
    tips: [
      { vi: 'Điệp viên ẩn sau 25 thẻ từ. Đội <b>Đỏ</b> hay <b>Xanh</b> tìm đủ điệp viên của mình trước thì thắng. Lật trúng <b>Sát thủ</b> là thua ngay!',
        en: 'Agents hide behind 25 word cards. <b>Red</b> and <b>Blue</b> race to find all their own agents first. Flip the <b>Killer</b> and your team loses instantly.' },
      { at: '.mm-teams',
        vi: 'Bạn ở đội <b>Đỏ</b>, lo phần đoán. Mỗi đội có một <b>Trùm</b> đeo vương miện. Chỉ hai Trùm thấy đáp án để gợi ý cho đội mình.',
        en: 'You’re guessing for <b>Red</b>. Each team has a <b>Boss</b> marked with a crown. Only the two Bosses see the answers and give clues to their teams.' },
      { do: '[data-act="mm-go"]', go: S => stackStart(S),
        vi: 'Bấm <b>Bắt đầu</b> để mở bàn 25 từ!',
        en: 'Tap <b>Start</b> to deal the 25-word board!' },
      { at: '.mm-tbar', when: v => v.stage === 'clue' && v.turn === 'r' && !v.iAmBoss,
        vi: 'Đội đi trước (<b>Đỏ</b>) có <b>9</b> điệp viên cần tìm, đội Xanh có <b>8</b>. Giờ chờ Trùm đội bạn gửi gợi ý.',
        en: 'The starting team (<b>Red</b>) has <b>9</b> agents to find, Blue has <b>8</b>. Wait for your Boss’s clue.' },
      { at: '.mm-clue', when: v => v.stage === 'guess' && v.turn === 'r' && v.clues.length === 1,
        vi: 'Trùm cho một từ và một số. <b>“Biển” · 2</b> nghĩa là có 2 thẻ Đỏ liên quan tới biển. Ba chấm cho biết được đoán tối đa <b>2 + 1 = 3</b> lần.',
        en: 'Your Boss gives a word and a number. <b>“Sea” · 2</b> points to 2 Red cards linked to the sea. The dots show your guess limit of <b>2 + 1 = 3</b>.' },
      { do: '.mm-c[data-ix="1"]',
        vi: 'Thuyền đi trên biển. Chạm <b>Thuyền</b> để ghim. Mọi người thấy bạn chọn thẻ này, nhưng thẻ vẫn còn úp.',
        en: 'A boat sails on the sea. Tap <b>Boat</b> to pin it. Everyone can see your pick, but the card stays face down.' },
      { do: '[data-act="mm-flip"]',
        vi: 'Bạn đã ghim <b>Thuyền</b>. Ai trong nhóm đoán cũng có thể lật thẻ mình chọn. Bấm <b>Lật thẻ</b>.',
        en: 'You’ve pinned <b>Boat</b>. Any guesser on your team can flip their own pick. Tap <b>Flip card</b>.' },
      { do: '.mm-c[data-ix="6"]', after: 1500, when: v => v.stage === 'guess' && v.turn === 'r' && v.guesses === 1,
        vi: '<b>Thuyền</b> là Đỏ nên bạn được dừng hoặc đoán tiếp. Lật trúng thẻ Xanh hay Người qua đường là mất lượt. Chạm <b>Sóng</b> để ghim.',
        en: '<b>Boat</b> was Red, so you can stop or keep guessing. Flipping a Blue card or a Passer-by ends your turn. Tap <b>Wave</b> to pin it.' },
      { do: '[data-act="mm-flip"]',
        vi: 'Bạn đã ghim <b>Sóng</b>. Bấm <b>Lật thẻ</b>.',
        en: 'You’ve pinned <b>Wave</b>. Tap <b>Flip card</b>.' },
      { do: '[data-act="mm-stop"]', after: 1500, when: v => v.stage === 'guess' && v.turn === 'r' && v.guesses === 2,
        vi: '<b>Sóng</b> cũng là điệp viên Đỏ. Còn được đoán thêm một lần, nhưng có thể lật trúng Sát thủ. Bấm <b>Dừng</b> để nhường lượt cho Xanh.',
        en: '<b>Wave</b> was Red too. You have one guess left, but you could hit the Killer. Tap <b>Stop</b> to pass the turn to Blue.' },
      { at: '.mm-clue', when: v => v.stage === 'guess' && v.turn === 'b',
        vi: 'Xanh đang đoán theo <b>“Rừng” · 2</b>. Lật trúng điệp viên Đỏ thì Xanh mất lượt, Đỏ được tính thẻ đó. Nếu là thẻ Đỏ cuối cùng, Đỏ thắng ngay.',
        en: 'Blue is guessing from <b>“Forest” · 2</b>. If Blue flips a Red agent, their turn ends and Red gets the card. If it’s Red’s last agent, Red wins.' },
      { at: '.mm-log', after: 1500, when: v => v.stage === 'clue' && v.turn === 'r' && v.clues.length === 2, go: (S, me) => makeBossEndgame(S, me),
        vi: 'Hai ô cạnh “Rừng” cho biết <b>Cây</b> là thẻ Xanh, <b>Bàn</b> là Người qua đường nên Xanh mất lượt. Giờ tua qua hai lượt để bạn làm <b>Trùm</b>.',
        en: 'The squares beside “Forest” show <b>Tree</b> was Blue and <b>Table</b> was a Passer-by. That ended Blue’s turn. Skip ahead two turns to play as <b>Boss</b>.' },
      { at: '.mm-c.key.k-r', when: v => v.iAmBoss && v.stage === 'clue' && v.turn === 'r',
        vi: 'Giờ bạn là <b>Trùm</b>. Màu viền cho biết mỗi thẻ thuộc bên nào. Đội Đỏ còn 2 điệp viên là <b>Mây</b> và <b>Mưa</b>.',
        en: 'You’re the <b>Boss</b> now. The coloured borders reveal the answers. Red has just 2 agents left, <b>Cloud</b> and <b>Rain</b>.' },
      { at: '.mm-c.key.k-k',
        vi: '<b>Súng</b> có viền đen, là <b>Sát thủ</b>. Đội nào lật trúng thì thua ngay. Đừng gợi ý gì dễ làm đồng đội nghĩ tới Súng.',
        en: 'The black border marks <b>Gun</b> as the <b>Killer</b>. Whichever team flips it loses immediately. Avoid clues that might make your teammate pick Gun.' },
      { at: '.mm-step',
        vi: 'Dùng <b>−</b> và <b>+</b> để chọn số thẻ bạn muốn gợi ý. Nếu chọn <b>∞</b>, đội bạn được đoán tiếp tới khi đoán sai hoặc bấm Dừng.',
        en: 'Use <b>−</b> and <b>+</b> to set how many cards your clue points to. With <b>∞</b>, your team can keep guessing until they miss or tap Stop.' },
      { do: '.mm-cin', until: v => v.stage === 'guess',
        auto: () => {
          const inp = document.getElementById('mm-word');
          if (inp) { inp.value = window.I18N && window.I18N.en ? 'Storm' : 'Bão'; inp.dispatchEvent(new Event('input', { bubbles: true })); }
          const nb = document.querySelector('.mm-step b'), plus = document.querySelector('[data-act="mm-n"][data-d="1"]');
          if (nb && nb.textContent.trim() === '1' && plus) plus.click();
          const btn = document.querySelector('[data-act="mm-send"]');
          if (btn) btn.click();
        },
        vi: 'Gõ <b>Bão</b> để gợi ý cho Mây và Mưa. Bấm <b>+</b> để tăng lên <b>2</b> rồi bấm <b>Gửi</b>. Gợi ý không được chứa từ trên thẻ còn úp.',
        en: 'Type <b>Storm</b> for Cloud and Rain. Tap <b>+</b> to reach <b>2</b>, then tap <b>Send</b>. Your clue can’t include a word on a face-down card.' },
      { at: '.mm-clue', when: v => v.iAmBoss && v.stage === 'guess' && v.turn === 'r',
        vi: 'Bạn đã gửi gợi ý. Giờ <b>Trùm phải im lặng</b> để đồng đội tự đoán. Lật đúng 2 thẻ Đỏ còn lại là thắng.',
        en: 'Your clue is in. As <b>Boss</b>, stay quiet while your teammate guesses. Find the last 2 Red agents and your team wins.' }
    ],
    win: {
      vi: 'Đội bạn tìm đủ điệp viên trước! Bạn cũng thắng nếu đội kia lật trúng Sát thủ.',
      en: 'Your team uncovered all its agents first! You also win if the other team flips the Killer.'
    },
    lose: {
      vi: 'Đội kia tìm đủ điệp viên trước, hoặc đội bạn lật trúng Sát thủ.',
      en: 'The other team found all its agents first, or your team flipped the Killer.'
    }
  };
})();
