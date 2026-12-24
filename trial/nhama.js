/* Ván nháp: Nhà Ma. 3 players, story 1 (the mummy), dice stacked: open the Library (event), a teammate finds an omen and the haunt starts,
   learn its name in the Library, stun it when it attacks, read the spell, destroy it. */
(function () {
  const my = v => v.stage === 'turn' && v.turn === v.me;
  window.Trials.nhama = {
    bots: 2, opts: { turnSec: 0 }, pace: 1100,
    setup(S, me, bots) {
      const g = S.nh, D = window.NhaMaData, hero = (n, id) => { const t = {}; ['toc', 'suc', 'tam', 'tri'].forEach(k => { t[k] = D.HEROES[id][k][1]; }); Object.assign(g.heroes[n], { id, t, items: [] }); };
      const [a, b] = bots, used = Object.keys(D.HEROES); hero(me, used[0]); hero(a, used[1]); hero(b, used[2]);
      g.order = [me, a, b]; g.turn = 0; g.cur = 'h:' + me; g.stage = 'turn'; g.q = []; g.mo = null; g.roll = null; g.deadline = null; g.did = { act: [], use: [] }; g.force = 1;
      g.heroes[me].items = ['book']; g.omens = ['book']; g.heroes[me].t.tri = 6; g.heroes[me].t.suc = 5; g.heroes[me].t.tam = 5;
      const top = (L, x) => { const i = L.indexOf(x); if (i >= 0) L.splice(i, 1); L.unshift(x); };
      g.deck = g.deck.filter(r => ['library', 'dining'].indexOf(r) < 0); g.deck.unshift('library', 'dining'); g.omenDeck = g.omenDeck.filter(o => o !== 'book'); top(g.omenDeck, 'board'); top(g.events, 'hidden');
      g.steps = 3; let k = 0, id = null; // the dice: high for you, low for the haunt roll and the mummy
      g.rig = r => { if (r.id !== id) { id = r.id; k = 0; } k++; if (r.listen) return k === 2 ? 1 : 0; if (r.who === me) return k % 2 ? 2 : 1; return k % 3 === 0 ? 1 : 0; };
    },
    bot(S, name, me) {
      const g = S.nh, N = window.NhaMa; if (g.stage !== 'turn') return null; const c = N.can(S, name);
      if (!g.haunt) return name === g.order[1] && !g.tiles[38] ? { type: 'go', to: 38 } : { type: 'end' };
      if (g.cur && g.cur[0] === 'm') { const f = c.acts.find(a => a.id === 'fight' && a.u === 'h:' + me); if (f) return { type: 'fight', u: f.u, how: f.how }; const p = g.heroes[me].pos; return c.go.some(x => x.c === p) ? { type: 'go', to: p } : { type: 'end' }; }
      return { type: 'end' };
    },
    tips: [
      { vi: 'Ván nào cũng có <b>hai nửa</b>. Đầu ván cả nhóm cùng mở nhà. Rồi ma ám: mỗi phe nhận một nhiệm vụ.', en: 'Every game has <b>two halves</b>. First you all explore together. Then the haunt starts, and each side gets a mission.' },
      { at: '.nh-me', vi: 'Đây là bạn: 👟 <b>Tốc độ</b> là số bước, 💪 <b>Sức mạnh</b> để đánh, 🙏 <b>Tinh thần</b>, 📖 <b>Trí tuệ</b>. Bên phải là đồ của bạn. Chạm để xem kỹ.', en: 'This is you: 👟 <b>Speed</b> is your steps, 💪 <b>Might</b> is for fighting, then 🙏 <b>Sanity</b> and 📖 <b>Knowledge</b>. Your items are on the right. Tap for details.' },
      { do: '.nh-c.dark[data-c="36"]', vi: 'Tới lượt bạn. Chạm ô <b>?</b> này để chọn phòng chưa ai mở.', en: 'Your turn. Tap this <b>?</b> to pick a room nobody has opened.' },
      { do: '[data-act="nh-go"]', vi: 'Bấm <b>Mở phòng</b>.', en: 'Tap <b>Open it</b>.' },
      { when: v => v.stage === 'beat' && v.mo && v.mo.type === 'room' && v.mo.who === v.me, during: true, after: 900, at: '.nh-mo .nh-mp', vi: 'Bạn mở <b>Thư viện</b>. Phòng nào cũng có việc riêng, và nhiều phòng cho một thẻ: 🎒 đồ vật, 🌕 điềm gở hoặc 🌀 biến cố.', en: 'You found the <b>Library</b>. Rooms do different things, and many give a card: 🎒 item, 🌕 omen or 🌀 event.' },
      { when: v => v.stage === 'roll' && v.roll.who === v.me, do: '[data-act="nh-throw"]', vi: 'Biến cố bắt gieo. Chỉ số bao nhiêu thì bấy nhiêu viên, mỗi viên ra 0, 1 hoặc 2. Gieo thử <b>1 viên</b>.', en: 'This event needs a roll. You throw as many dice as the trait shows, each worth 0, 1 or 2. Try <b>One die</b>.' },
      { when: v => v.stage === 'roll' && v.roll.dice.length > 0, do: '[data-act="nh-throwall"]', vi: 'Hồi hộp thì gieo từng viên. Còn không thì <b>Gieo hết</b>.', en: 'Roll one by one for the suspense, or <b>Roll all</b>.' },
      { when: v => v.stage === 'rolled' && v.roll.listen, during: true, after: 900, at: '.nh-mo .nh-mp', vi: 'Rút thẻ là hết lượt, tới người khác. Đồng đội thấy <b>điềm gở</b> thứ hai nên gieo 6 viên. Tổng nhỏ hơn số điềm gở là <b>MA ÁM</b>.', en: 'A card ends your turn. A teammate found the second <b>omen</b>, so they roll 6 dice. Under the number of omens, the <b>HAUNT</b> starts.' },
      { when: v => v.stage === 'read', at: '.nh-role', vi: 'Truyện của đêm nay, 1 trong 50. Một người đã <b>phản bội</b>. Bạn ở phe khám phá.', en: 'Tonight’s story, one of 50. Someone has <b>turned traitor</b>. You are an explorer.' },
      { at: '.nh-steps', vi: 'Nhiệm vụ của phe bạn, làm theo thứ tự. Phe kia có nhiệm vụ riêng mà bạn không thấy.', en: 'Your side’s mission, in order. The other side has its own, and you cannot see it.' },
      { do: '[data-act="nh-read"]', vi: 'Bấm <b>Đã đọc</b>.', en: 'Tap <b>I’ve read it</b>.' },
      { when: v => v.haunt && my(v), at: '.nh-goal', vi: 'Bước đang làm nằm ở đây, chạm để đọc lại. Dấu <b>★</b> trên bản đồ là phòng làm được bước này. Bạn đang đứng ở đó.', en: 'Your current step is here; tap to read it again. A <b>★</b> on the map marks rooms where you can do it. You are in one.' },
      { do: '.nh-row [data-act="nh-do"]', vi: 'Nút vàng là việc nhiệm vụ. Số nhỏ cho biết gieo mấy viên, cần bao nhiêu.', en: 'The gold button is the mission. The small print says how many dice, and what you need.' },
      { when: v => v.stage === 'roll' && v.roll.who === v.me, do: '[data-act="nh-throwall"]', vi: 'Gieo đi!', en: 'Roll!' },
      { when: v => v.haunt && my(v), do: '.nh-endb', vi: 'Xong bước 1. Mỗi lượt chỉ làm nhiệm vụ một lần, nên <b>Hết lượt</b>.', en: 'Step 1 done. You get one mission try a turn, so <b>End turn</b>.' },
      { when: v => v.stage === 'roll' && v.roll.who === v.me && v.roll.fight === 2, do: '[data-act="nh-throwall"]', vi: 'Xác ướp tới đánh bạn! Ai gieo cao hơn thì thắng. Gieo để đỡ.', en: 'The mummy attacks! The higher roll wins. Roll to defend.' },
      { when: v => v.stage === 'beat' && v.mo && v.mo.type === 'fight' && v.mons.some(m => m.stun), during: true, after: 1200, at: '.nh-mo .nh-mp', vi: 'Bạn thắng, nó <b>💫 CHOÁNG</b>: xám đi và mất lượt tới.', en: 'You win, so it is <b>💫 STUNNED</b>: it turns grey and loses its next turn.' },
      { when: v => v.haunt && my(v), do: '.nh-row [data-act="nh-do"]', vi: 'Lại tới bạn. Bước 2 cần <b>Quyển sách</b>, bạn đang cầm. Đọc thần chú!', en: 'Your turn again. Step 2 needs the <b>Book</b>, and you hold it. Read the spell!' },
      { when: v => v.stage === 'roll' && v.roll.who === v.me, do: '[data-act="nh-throwall"]', vi: 'Gieo!', en: 'Roll!' },
      { when: v => v.haunt && my(v) && v.goal && v.goal.i === 2, do: '.nh-row [data-act="nh-do"]', vi: 'Giờ mới diệt được nó. Nút ghi <b>hạ được</b> hay <b>chỉ choáng</b>. Việc chưa làm được thì có 🔒 và lý do.', en: 'Now it can be destroyed. The button says <b>can kill</b> or <b>stuns only</b>. Anything locked shows a 🔒 and why.' },
      { when: v => v.stage === 'roll' && v.roll.who === v.me && v.roll.fight === 1, do: '[data-act="nh-throwall"]', vi: 'Cú cuối!', en: 'The last blow!' }
    ],
    win: { vi: 'Phe nào xong nhiệm vụ trước thì thắng. Mỗi truyện một kiểu: trốn ra, trừ tà, diệt quái, có khi mạnh ai nấy lo.', en: 'The side that finishes its mission first wins. Every story differs: escape, exorcise, slay, or everyone for themselves.' },
    lose: { vi: 'Phe kia xong nhiệm vụ trước. Lần sau canh số vòng còn lại ở góc trên nhé.', en: 'The other side finished first. Watch the rounds left, in the top corner.' }
  };
})();
