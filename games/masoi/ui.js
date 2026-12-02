/* Ma Sói: the narrator's phone (the script line by line + the bookkeeping), the players' phones (a secret role card,
   a dark night screen, votes) and the big screen (the village round the square, the morning comic strip, vote lines).
   Vietnamese first, English one tap away (per phone). The shell routes data-act="ms-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const M = () => window.MaSoi;
  const esc = s => K().esc(s);
  const ms = { lang: null, peek: false, pick: null, replay: null, replayAt: 0, roster: false, tools: false, comicSeen: {}, lastStage: '' };
  const lang = () => { if (!ms.lang) { try { ms.lang = localStorage.getItem('ms-lang') || 'vi'; } catch (e) { ms.lang = 'vi'; } } return ms.lang; };
  const L = (vi, en) => (lang() === 'en' ? en : vi);
  const ART = 'art/masoi/', AV = '?v=5';
  const OUT_IMG = ['strip/out-1', 'strip/out-2', 'strip/out-3']; // the village sends someone away (ms21); a tie: strip/out-tie
  const msLeft = (v, x) => x > 0 ? Math.max(0, (v.receivedAt || Date.now()) + x - Date.now()) : 0;
  const narrErr = v => v.stepErr && v.stage !== 'deal' && v.stage !== 'dawn' && !(v.stage === 'verdict' && /reading/.test(v.stepErr)) ? v.stepErr : null;
  const outImg = v => { const vd = v.verdict || {}; return vd.out ? OUT_IMG[(v.day || 0) % OUT_IMG.length] : vd.tie ? 'strip/out-tie' : ''; };

  /* ---------- roles ---------- */
  const ROLE = {
    wolf: { vi: 'Ma Sói', en: 'Werewolf', icon: '🐺', team: 'wolves',
      do: ['Mỗi đêm, khi người dẫn truyện gọi “Ma sói ơi, dậy đi”, mở mắt cùng đồng bọn. Cùng chỉ vào <b>một người</b> để cắn, rồi nhắm mắt khi được bảo đi ngủ.', 'Every night, when the narrator calls “Werewolves, wake up”, open your eyes with your pack. Together, point at <b>one person</b> to eat, then close your eyes when told.'],
      day: ['Ban ngày, giả làm dân làng hiền lành. Bạn thắng khi số Sói bằng số người còn lại.', 'By day, act like an innocent villager. You win when the wolves are as many as everyone else.'] },
    villager: { vi: 'Dân Làng', en: 'Villager', icon: '🧑‍🌾', team: 'village',
      do: ['Bạn không có năng lực ban đêm: nhắm mắt suốt đêm.', 'You have no night power: keep your eyes closed all night.'],
      day: ['Ban ngày, lắng nghe, suy luận và bỏ phiếu loại Ma sói. Dân làng thắng khi hết Sói.', 'By day, listen, reason and vote the wolves out. The village wins when every wolf is dead.'] },
    seer: { vi: 'Tiên Tri', en: 'Seer', icon: '🔮', team: 'village',
      do: ['Mỗi đêm, khi được gọi, mở mắt và chỉ vào một người. Người dẫn truyện <b>GẬT ĐẦU</b> nếu người đó là Ma sói, <b>LẮC ĐẦU</b> nếu không phải.', 'Every night, when called, open your eyes and point at someone. The narrator <b>NODS</b> if they are a werewolf and <b>SHAKES their head</b> if not.'],
      day: ['Dùng điều bạn biết để dẫn dắt dân làng, nhưng cẩn thận: Sói sẽ tìm cách cắn bạn.', 'Use what you know to steer the village, carefully: the wolves will hunt you.'] },
    guard: { vi: 'Bảo Vệ', en: 'Bodyguard', icon: '🛡️', team: 'village',
      do: ['Mỗi đêm, khi được gọi, chỉ vào một người để bảo vệ. Nếu Sói cắn người đó, họ sống. <b>Không được bảo vệ cùng một người hai đêm liền.</b>', 'Every night, when called, point at someone to protect. If the wolves pick them, they live. <b>Never the same person two nights in a row.</b>'],
      day: ['Đừng để lộ bạn là ai.', 'Keep who you are a secret.'] },
    witch: { vi: 'Phù Thủy', en: 'Witch', icon: '🧪', team: 'village',
      do: ['Bạn có <b>một bình cứu</b> và <b>một bình độc</b>, mỗi bình dùng một lần cả ván. Mỗi đêm người dẫn truyện chỉ cho bạn người bị Sói cắn: <b>gật đầu</b> để cứu, lắc đầu để không. Sau đó, muốn đầu độc ai thì chỉ vào người đó (lắc đầu nếu không).', 'You have <b>one heal</b> and <b>one poison</b>, each once per game. Every night the narrator points at the wolves’ victim: <b>nod</b> to save them, shake to let it be. Then point at someone to poison them (shake your head to pass).'],
      day: ['Dùng thuốc đúng lúc là chìa khóa.', 'Timing your potions is everything.'] },
    hunter: { vi: 'Thợ Săn', en: 'Hunter', icon: '🏹', team: 'village',
      do: ['Bạn ngủ suốt đêm.', 'You sleep all night.'],
      day: ['Khi bạn chết (bị cắn, bị độc hay bị loại), bạn được <b>chỉ vào một người để bắn</b> chết cùng mình. Chọn kỹ!', 'When you die (eaten, poisoned or voted out), you <b>point at one person and shoot them</b> too. Choose well!'] }
  };
  const rname = r => (ROLE[r] ? (lang() === 'en' ? ROLE[r].en : ROLE[r].vi) : '?');
  const rart = (r, cls) => '<span class="ms-art ' + (cls || '') + '"><img src="' + ART + 'role-' + r + '.webp' + AV + '" alt="" onerror="this.remove()"><i>' + (ROLE[r] ? ROLE[r].icon : '❔') + '</i></span>';
  const tag = r => r ? '<span class="ms-rtag r-' + r + '">' + (ROLE[r] ? ROLE[r].icon : '') + ' ' + rname(r) + '</span>' : '';

  /* ---------- the narrator's script ---------- */
  const NEXT = {
    deal: ['Bắt đầu đêm 1', 'Start night 1'], sleep: ['Tiếp', 'Next'], guard: ['Bảo vệ đi ngủ', 'Bodyguard sleeps'], wolves: ['Ma sói đi ngủ', 'Wolves sleep'],
    witch: ['Phù thủy đi ngủ', 'Witch sleeps'], seer: ['Tiên tri đi ngủ', 'Seer sleeps'], dawn: ['Sang ban ngày', 'To the day'], hunter: ['Bắn', 'Shoot'],
    day: ['Mở bỏ phiếu', 'Open the vote'], vote: ['Đóng bỏ phiếu', 'Close the vote'], verdict: ['Đêm xuống', 'Night falls']
  };
  const who = n => '<b class="ms-who">' + esc(n) + '</b>';
  const list = ns => ns.map(who).join(L(' và ', ' and '));
  function script(v) {
    const n = v.n || {}, st = v.stage, rl = r => rname(r), first = v.night === 1, dead = v.deaths || [];
    const fake = v.fake ? '<p class="ms-fake">' + L('Vai này đã chết. Vẫn đọc như bình thường, chờ vài giây rồi bấm Tiếp, để không ai đoán ra.', 'This role is dead. Read it as usual, wait a few seconds, then Next, so nobody can tell.') + '</p>' : '';
    const S = {
      deal: [L('Mọi người xem vai của mình trên điện thoại, đừng cho ai thấy. Xem xong bấm <b>Đã xem</b>.', 'Everyone, look at your role on your phone and keep it hidden. Tap <b>Seen it</b> when done.')],
      sleep: [L('Màn đêm buông xuống. Cả làng nhắm mắt lại.', 'Night falls. Everyone, close your eyes.') + (first ? ' ' + L('Đây là đêm đầu tiên.', 'This is the first night.') : '')],
      guard: [L('Bảo vệ ơi, dậy đi.', 'Bodyguard, wake up.'), L('Đêm nay bạn muốn bảo vệ ai?', 'Who do you protect tonight?'), L('Bảo vệ đi ngủ.', 'Bodyguard, go to sleep.')],
      wolves: [L('Ma sói ơi, dậy đi.', 'Werewolves, wake up.') + (first ? ' ' + L('Các bạn nhìn mặt nhau nhé.', 'Look at each other.') : ''), L('Đêm nay các bạn muốn cắn ai? Thống nhất chỉ vào một người.', 'Who do you eat tonight? Agree and point at one person.'), L('Ma sói đi ngủ.', 'Werewolves, go to sleep.')],
      witch: [L('Phù thủy ơi, dậy đi.', 'Witch, wake up.'),
        (v.fake ? L('Đêm nay người này bị cắn (chỉ vào một người bất kỳ).', 'Tonight this person was attacked (point at anyone).') : L('Đêm nay người này bị cắn: ', 'Tonight this person was attacked: ') + (n.wolf ? who(n.wolf) + ' ' + L('(chỉ vào họ)', '(point at them)') : '—')),
        (v.potions && v.potions.heal ? L('Bạn có muốn dùng bình cứu không?', 'Do you use your heal potion?') : L('(Bình cứu đã dùng: vẫn hỏi như thường.)', '(Heal used up: still ask as usual.)')),
        (v.potions && v.potions.poison ? L('Bạn có muốn dùng bình độc không? Nếu có, chỉ vào người đó.', 'Do you use your poison? If so, point at them.') : L('(Bình độc đã dùng: vẫn hỏi như thường.)', '(Poison used up: still ask as usual.)')),
        L('Phù thủy đi ngủ.', 'Witch, go to sleep.')],
      seer: [L('Tiên tri ơi, dậy đi.', 'Seer, wake up.'), L('Bạn muốn xem ai?', 'Whose role do you want to see?'), L('Tiên tri đi ngủ.', 'Seer, go to sleep.')],
      dawn: [L('Trời sáng rồi, cả làng mở mắt ra.', 'Morning! Everyone, open your eyes.'),
        dead.length ? L('Đêm qua, ', 'Last night, ') + list(dead) + L(' đã chết.', (dead.length > 1 ? ' died.' : ' died.')) + (v.opts.reveal ? ' ' + dead.map(d => esc(d) + ': ' + rl((v.players.find(p => p.name === d) || {}).role)).join(' · ') : '')
          : L('Đêm qua là một đêm bình yên: không ai chết.', 'Last night was quiet: nobody died.')],
      hunter: [who(v.hunter || '?') + L(' là Thợ săn. Trước khi chết, Thợ săn được bắn một người.', ' is the Hunter. Before dying, the hunter shoots one person.'), L('Thợ săn, bạn bắn ai?', 'Hunter, who do you shoot?')],
      day: [L('Mặt trời mọc. Cả làng thảo luận: ai là Ma sói?', 'The sun rises. Village, discuss: who are the werewolves?') + (v.talkTotal ? ' ' + L('Khi mặt trời lặn, mọi người bỏ phiếu.', 'When the sun sets, everyone votes.') : '')],
      vote: [v.opts.vote === 'most' ? L('Mọi người bỏ phiếu trên điện thoại. Người nhiều phiếu nhất sẽ bị loại.', 'Everyone, vote on your phone. Whoever gets the most votes is out.')
        : L('Mọi người bỏ phiếu trên điện thoại. Phải <b>quá bán</b> (' + (Math.floor(v.voters / 2) + 1) + '/' + v.voters + ' phiếu) mới bị loại.', 'Everyone, vote on your phone. It takes <b>more than half</b> (' + (Math.floor(v.voters / 2) + 1) + ' of ' + v.voters + ') to be out.')],
      verdict: [verdictLine(v)],
      end: [v.winner === 'wolves' ? L('Ma sói thắng! Cả làng đã bị ăn thịt.', 'The werewolves win! The village is eaten.') : L('Dân làng thắng! Không còn con Sói nào.', 'The village wins! No werewolf is left.')]
    }[st] || [];
    return fake + '<ol class="ms-lines">' + S.map(x => '<li>' + x + '</li>').join('') + '</ol>';
  }
  function verdictLine(v) {
    const vd = v.verdict; if (!vd) return '';
    if (vd.out) return who(vd.out) + L(' bị dân làng loại, ', ' is voted out, ') + (vd.tally[vd.out] || 0) + L(' phiếu.', ' votes.') + (v.opts.reveal ? ' ' + esc(vd.out) + ': ' + rname((v.players.find(p => p.name === vd.out) || {}).role) : '');
    if (vd.short) return who(vd.short) + ', ' + (vd.tally[vd.short] || 0) + L(' phiếu, chưa quá bán. Không ai bị loại.', ' votes, not more than half. Nobody is out.');
    if (vd.tie) return L('Hòa phiếu: ', 'A tie: ') + list(vd.tie) + L('. Không ai bị loại.', '. Nobody is out.');
    return L('Không ai bị loại.', 'Nobody is out.');
  }
  const STAGE = st => ({ deal: L('Chia vai', 'Dealing roles'), sleep: L('Đêm', 'Night'), guard: rname('guard'), wolves: rname('wolf'), witch: rname('witch'), seer: rname('seer'), dawn: L('Bình minh', 'Morning'), hunter: rname('hunter'), day: L('Thảo luận', 'Discussion'), vote: L('Bỏ phiếu', 'Vote'), verdict: L('Kết quả', 'Result'), end: L('Kết thúc', 'The end') })[st] || st;
  const ICON = { guard: 'shield', witch: 'heal', seer: 'seer', hunter: 'crossbow', vote: 'vote', verdict: 'vote' };
  const icon = (k, cls) => ICON[k] ? '<img class="ms-ico ' + (cls || '') + '" src="' + ART + 'icon-' + ICON[k] + '.webp' + AV + '" alt="">' : '';
  const isNight = st => ['sleep', 'guard', 'wolves', 'witch', 'seer'].indexOf(st) >= 0;
  const dark = st => isNight(st) || st === 'dawn' || st === 'hunter' && false;
  const head = v => '<div class="ms-head ' + (dark(v.stage) ? 'night' : 'day') + '"><span class="ms-moon">' + (dark(v.stage) ? '🌙' : v.stage === 'vote' || v.stage === 'verdict' ? '🌇' : '☀️') + '</span><b>' + (isNight(v.stage) || v.stage === 'dawn' ? L('Đêm ', 'Night ') + v.night : v.stage === 'deal' ? '' : L('Ngày ', 'Day ') + v.day) + '</b><span class="ms-stage">' + (isNight(v.stage) && !v.isNarrator ? L('Cả làng đang ngủ', 'The village sleeps') : icon(v.stage) + STAGE(v.stage)) + '</span>' + // players never see which role is awake
    '<button class="ms-lang" data-act="ms-lang">' + (lang() === 'en' ? 'VI' : 'EN') + '</button></div>';

  /* ---------- the narrator's phone ---------- */
  // the role being called right now (its players glow on the narrator's phone, so they know who they are talking to)
  const CALLED = { guard: 'guard', wolves: 'wolf', witch: 'witch', seer: 'seer' };
  const calledNames = v => v.players.filter(p => p.alive && CALLED[v.stage] && p.role === CALLED[v.stage]).map(p => p.name);
  function calledLine(v) {
    const ns = calledNames(v); if (!ns.length) return '';
    return '<p class="ms-called">📣 ' + L('Đang gọi: ', 'Calling: ') + ns.map(n => K().av(n, 'sm') + '<b>' + esc(n) + '</b>').join(' ') + ' ' + tag(CALLED[v.stage]) + '</p>';
  }
  function picker(v, key, filter, allowNone, noneLabel) {
    const cur = (v.n || {})[key], called = calledNames(v);
    return '<div class="ms-pick">' + v.players.filter(p => p.alive).map(p => {
      const bad = filter && filter(p), c = called.indexOf(p.name) >= 0;
      return '<button class="ms-p' + (cur === p.name ? ' on' : '') + (bad ? ' off' : '') + (c ? ' called' : '') + '" data-act="ms-set" data-k="' + key + '" data-v="' + esc(p.name) + '"' + (bad ? ' disabled' : '') + '>' + K().av(p.name, 'sm') + '<b>' + esc(p.name) + '</b>' + tag(p.role) + (c ? '<i class="ms-callme">📣</i>' : '') + '</button>';
    }).join('') + (allowNone ? '<button class="ms-p none' + (cur === null ? ' on' : '') + '" data-act="ms-set" data-k="' + key + '" data-v="">' + (noneLabel || L('Không ai', 'Nobody')) + '</button>' : '') + '</div>';
  }
  function narrator(v, ctx) {
    const n = v.n || {}, st = v.stage;
    let body = '';
    if (st === 'deal') body = '<div class="ms-roster">' + v.players.map((p, i) => '<div class="ms-r">' + K().av(p.name, 'sm') + '<b>' + esc(p.name) + '</b>' + tag(p.role) + '<span class="ms-ok">' + (p.ready ? '✓' : '…') + '</span>' +
      '<button class="mini-btn" data-act="ms-seat" data-n="' + esc(p.name) + '" data-d="-1"' + (i ? '' : ' disabled') + ' aria-label="Move up">▲</button><button class="mini-btn" data-act="ms-seat" data-n="' + esc(p.name) + '" data-d="1"' + (i < v.players.length - 1 ? '' : ' disabled') + ' aria-label="Move down">▼</button></div>').join('') +
      '</div><p class="hint">' + L('Xếp lại cho khớp chỗ ngồi thật (theo chiều kim đồng hồ). ', 'Reorder to match the real seating (clockwise). ') + v.players.filter(p => p.ready).length + '/' + v.players.length + L(' đã xem vai.', ' have seen their role.') + '</p>';
    else if (!v.fake && st === 'guard') body = picker(v, 'guard', p => p.name === v.lastGuard || (!v.opts.guardSelf && p.role === 'guard')) + (v.lastGuard ? '<p class="hint">' + L('Đêm qua đã bảo vệ ', 'Protected last night: ') + esc(v.lastGuard) + '</p>' : '');
    else if (!v.fake && st === 'wolves') body = picker(v, 'wolf', p => p.role === 'wolf');
    else if (!v.fake && st === 'witch') {
      // two questions, two answers: both must be answered (Yes / No, then someone / No) before Next
      const canHeal = v.potions.heal && n.wolf && (v.opts.witchSelf || (v.players.find(p => p.name === n.wolf) || {}).role !== 'witch');
      body = '<div class="ms-wq"><h4><img class="ms-ico" src="' + ART + 'icon-heal.webp' + AV + '" alt="">1 · ' + L('Bình cứu', 'Heal') + ': ' + L('cứu ', 'save ') + who(n.wolf || '?') + '?</h4>' +
        (canHeal ? '<div class="ms-q"><button class="btn sm' + (n.heal === true ? '' : ' ghost') + '" data-act="ms-heal" data-v="1">' + L('Có', 'Yes') + '</button><button class="btn sm' + (n.heal === false ? '' : ' ghost') + '" data-act="ms-heal" data-v="0">' + L('Không', 'No') + '</button></div>'
          : '<p class="hint">' + (v.potions.heal ? L('Không được tự cứu: vẫn hỏi như thường.', 'Cannot heal herself: still ask as usual.') : L('Hết bình cứu: vẫn hỏi như thường.', 'No heal left: still ask as usual.')) + '</p>') + '</div>' +
        '<div class="ms-wq"><h4><img class="ms-ico" src="' + ART + 'icon-poison.webp' + AV + '" alt="">2 · ' + L('Bình độc: đầu độc ai?', 'Poison: who?') + '</h4>' +
        (v.potions.poison ? picker(v, 'poison', p => p.role === 'witch', true, L('Không', 'No')) : '<p class="hint">' + L('Hết bình độc: vẫn hỏi như thường.', 'No poison left: still ask as usual.') + '</p>') + '</div>';
    } else if (!v.fake && st === 'seer') {
      body = picker(v, 'seer', p => p.role === 'seer');
      if (n.seer) { const w = (v.players.find(p => p.name === n.seer) || {}).role === 'wolf'; body = '<div class="ms-sign ' + (w ? 'wolf' : 'not') + '">' + (w ? '🙂‍↕️ ' + L('GẬT ĐẦU: là Ma sói', 'NOD: a werewolf') : '🙂‍↔️ ' + L('LẮC ĐẦU: không phải Sói', 'SHAKE: not a werewolf')) + '</div>' + body; }
    } else if (st === 'hunter') body = picker(v, 'shot', p => p.name === v.hunter, true);
    else if (st === 'dawn' && v.strip) body = comic(v, 'narr'); // the comic plays on every screen; the narrator can skip it forward for everyone
    else if (st === 'day') body = sunBar(v, ctx.receivedAt) + '<div class="ms-q">' + (v.talkMs != null ? '<button class="btn sm ghost" data-act="ms-talkadd">+1 ' + L('phút', 'min') + '</button><button class="btn sm ghost" data-act="ms-talk" data-v="0">' + L('Dừng giờ', 'Stop the clock') + '</button>'
      : [2, 3, 5].map(m => '<button class="btn sm ghost" data-act="ms-talk" data-v="' + m * 60 + '">☀️ ' + m + ' ' + L('phút', 'min') + '</button>').join('')) + '</div>';
    else if (st === 'vote') body = voteBoard(v, true);
    else if (st === 'verdict' || st === 'end') body = voteLines(v);
    if (st === 'end') body += endHTML(v);
    const err = narrErr(v) ? '<p class="ms-err">' + esc(narrErr(v)) + '</p>' : '';
    const hold = st === 'dawn' && msLeft(v, v.stripLeft) > 0; // don't let the narrator say who died before the comic does
    return calledLine(v) + (hold ? '' : '<div class="ms-script">' + script(v) + '</div>') + body + err;
  }
  // the day clock: the sun crossing the sky; at sunset the vote opens by itself
  function sunBar(v, rcv) {
    if (v.talkMs == null || !v.talkTotal) return '';
    return '<div class="ms-sunbar">' + K().tbar(rcv + v.talkMs, v.talkTotal, '🌇 ' + L('Bỏ phiếu khi mặt trời lặn', 'Vote at sunset')) + '</div>';
  }
  function voteBoard(v, narr) {
    const tally = {}; Object.values(v.votes || {}).forEach(x => { if (x && x !== '-') tally[x] = (tally[x] || 0) + 1; });
    return '<div class="ms-votes">' + v.players.filter(p => p.alive).map(p => {
      const mine = (v.votes || {})[p.name];
      return '<div class="ms-vr">' + K().av(p.name, 'sm') + '<b>' + esc(p.name) + '</b>' + (narr ? '<select data-act="ms-vfor" data-n="' + esc(p.name) + '"><option value="">' + L('chưa bầu', 'no vote') + '</option><option value="-"' + (mine === '-' ? ' selected' : '') + '>' + L('bỏ trắng', 'skip') + '</option>' +
        v.players.filter(q => q.alive && q.name !== p.name).map(q => '<option' + (mine === q.name ? ' selected' : '') + '>' + esc(q.name) + '</option>').join('') + '</select>' : '') + '<em>' + (tally[p.name] || '') + '</em></div>';
    }).join('') + '</div><p class="hint">' + v.votedN + '/' + v.voters + L(' đã bầu', ' voted') + '</p>';
  }
  function voteLines(v) {
    const vd = v.verdict; if (!vd) return '';
    const rows = Object.keys(vd.votes || {}).map(a => '<li>' + K().av(a, 'sm') + esc(a) + ' <i>→</i> ' + (vd.votes[a] === '-' ? '<span class="dim">' + L('bỏ trắng', 'skip') + '</span>' : K().av(vd.votes[a], 'sm') + esc(vd.votes[a])) + '</li>').join('');
    return rows ? '<ul class="ms-lines-v">' + rows + '</ul>' : '';
  }

  /* ---------- the players' phones ----------
     Everyone's screen looks the same: no role anywhere (not your own, not your pack, not the dead), so a glance at a
     phone gives nothing away. Your card shows only while you hold the button; let go and it is gone. */
  const meOf = v => v.players.find(p => p.name === v.me);
  const seeRole = (v, p) => !!p.role && (v.isNarrator || v.stage === 'end' || (!p.alive && v.opts.reveal) || (!!meOf(v) && !meOf(v).alive && v.opts.deadSee && p.name !== v.me));
  function cardBack() {
    return '<div class="ms-card back" data-hold="1"><span class="ms-cb"><img src="' + ART + 'back.webp' + AV + '" alt="" onerror="this.remove()"><i>🌕</i></span><b>' + L('Giữ để xem vai', 'Hold to see your role') + '</b><small>' + L('Thả tay là úp lại. Đừng cho ai thấy.', 'Let go and it hides again. Keep it secret.') + '</small></div>';
  }
  function roleCard(v) {
    const r = v.role, R = ROLE[r] || {}, i = lang() === 'en' ? 1 : 0;
    return '<div class="ms-card front t-' + R.team + '">' + rart(r, 'big') + '<h2>' + rname(r) + '<small>' + (i ? R.vi : R.en) + '</small></h2>' +
      '<p class="ms-team">' + (R.team === 'wolves' ? L('Phe Sói', 'Wolf team') : L('Phe Dân làng', 'Village team')) + '</p>' +
      (v.wolves && v.wolves.length ? '<p class="ms-mates">' + L('Đồng bọn: ', 'Your pack: ') + v.wolves.map(n => K().av(n, 'sm') + esc(n)).join(' ') + '</p>' : '') +
      '<div class="ms-how"><h4>' + L('Ban đêm', 'At night') + '</h4><p>' + R.do[i] + '</p><h4>' + L('Ban ngày', 'By day') + '</h4><p>' + R.day[i] + '</p>' +
      (r === 'guard' ? '<p class="dim">' + (v.opts.guardSelf ? L('Bạn được tự bảo vệ mình.', 'You may protect yourself.') : L('Bạn không được tự bảo vệ mình.', 'You may not protect yourself.')) + '</p>' : '') +
      (r === 'witch' ? '<p class="dim">' + (v.opts.witchSelf ? L('Bạn được tự cứu mình.', 'You may heal yourself.') : L('Bạn không được tự cứu mình.', 'You may not heal yourself.')) + '</p>' : '') +
      '</div><small class="ms-hide">' + L('Thả tay để úp lại', 'Let go to hide it') + '</small></div>';
  }
  /* Ghim (pins): one per wolf in the game, stuck where you touch the card. Everyone sees every pin, nobody sees whose
     (your own wear a gold ring on your phone only). A pin on someone who dies stays there, spent. */
  const pinsOn = (v, name) => (v.pins || []).filter(q => q.t === name);
  const pinHTML = q => '<i class="ms-pin' + (q.mine ? ' mine' : '') + (q.dead ? ' spent' : '') + '" style="left:' + q.x + '%;top:' + q.y + '%"></i>';
  // the vote: a red X drawn over the one you pick, like on a wanted poster
  const XMARK = '<svg class="ms-x" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M13 14 C 34 34, 58 60, 87 88"/><path d="M86 12 C 64 36, 38 62, 14 87"/></svg>';
  function village(v, cls) {
    const pins = /pins/.test(cls || ''), marks = /marks/.test(cls || ''), vote = /vote/.test(cls || '');
    if (marks) marksOf(v);
    return '<div class="ms-vil ' + (cls || '') + '">' + v.players.map(p => {
      const on = pinsOn(v, p.name), live = on.filter(q => !q.dead).length, me = p.name === v.me, can = p.alive && !me;
      const act = vote && can ? ' data-act="ms-vote" data-v="' + esc(p.name) + '" role="button"' : pins && can ? ' data-act="ms-pin" data-v="' + esc(p.name) + '" role="button"' : '';
      return '<div class="ms-v' + (p.alive ? '' : ' dead') + (me ? ' me' : '') + (on.some(q => q.mine && !q.dead) ? ' pinned' : '') + (vote && v.myVote === p.name ? ' chosen' : '') + '" data-pl="' + esc(p.name) + '"' + act + '>' +
        (marks ? markBg(p) : '') + K().av(p.name, 'sm') + '<span class="ms-vn"><b>' + esc(p.name) + '</b>' + (p.alive && v.stage === 'vote' ? '<i class="ms-voted' + (p.voted ? '' : ' no') + '">✓</i>' : '') + '</span>' +
        (p.alive ? '' : '<img class="ms-rip" src="' + ART + 'grave.webp' + AV + '" alt="dead">') + (seeRole(v, p) ? tag(p.role) : '') +
        on.map(pinHTML).join('') + (live ? '<span class="ms-pinn"><img src="' + ART + 'point.webp' + AV + '" alt="">' + live + '</span>' : '') +
        (vote && v.myVote === p.name ? XMARK : '') + (marks ? markHandle(p) : '') + '</div>';
    }).join('') + '</div>';
  }
  function nightCard(v) {
    return '<div class="ms-night"><div class="ms-nsky"><i class="ms-nmoon"></i><span class="ms-stars"></span></div><b>' + L('Đêm ', 'Night ') + v.night + '</b><p>' + L('Nhắm mắt lại. Mở mắt khi người dẫn truyện gọi vai của bạn.', 'Close your eyes. Open them only when the narrator calls your role.') + '</p></div>';
  }
  function playerBody(v, ctx) {
    const st = v.stage, me = meOf(v), dead = me && !me.alive;
    if (st === 'deal') return cardBack();
    if (st === 'end') return endHTML(v);
    let h = dead ? '<p class="ms-ghost">👻 <b>' + L('Bạn đã chết', 'You are dead') + '</b> · ' + L('cứ xem tiếp, nhưng đừng nói gì nhé', 'keep watching, but say nothing') + '</p>' : '';
    if (isNight(st)) return h + nightCard(v);
    if (st === 'dawn') return h + comic(v, 'phone');
    h += lastNight(v);
    if (st === 'vote' && !dead) { // the same village as the discussion: tap someone to put your X on them
      h += '<p class="ms-vq">🗳️ ' + L('Chạm vào người bạn muốn loại', 'Tap who you vote out') + '</p>' + village(v, 'vote marks') +
        '<div class="ms-skiprow"><button class="btn sm' + (v.myVote === '-' ? '' : ' ghost') + '" data-act="ms-vote" data-v="-">' + L('Bỏ trắng', 'Skip') + (v.myVote === '-' ? ' ✓' : '') + '</button><span class="hint">' + v.votedN + '/' + v.voters + L(' đã bầu · đổi được đến khi đóng', ' voted · you can change it until it closes') + '</span></div>';
      return h + badgeTray(v);
    }
    if (st === 'vote') h += '<p class="ms-verdict">🗳️ ' + L('Dân làng đang bỏ phiếu', 'The village is voting') + ' · ' + v.votedN + '/' + v.voters + '</p>';
    if (st === 'verdict') h += outCard(v) + voteLines(v);
    if (st === 'hunter') h += '<p class="ms-verdict">🏹 ' + who(v.hunter || '?') + L(' (Thợ săn) đang chọn người để bắn…', ' (the Hunter) is choosing who to shoot…') + '</p>';
    if (st === 'day') h += '<p class="ms-verdict">' + L('Thảo luận: ai là Ma sói?', 'Discuss: who are the werewolves?') + '</p>' + sunBar(v, ctx.receivedAt);
    const canPin = me && me.alive && ['dawn', 'hunter', 'day', 'vote', 'verdict'].indexOf(st) >= 0;
    if (canPin) { const used = (v.pins || []).filter(q => q.mine && !q.dead).length, left = Math.max(0, (v.pinCap || 0) - used);
      h += '<p class="hint ms-pinhint">📍 ' + L('Ghim người bạn nghĩ là Sói', 'Pin who you think is a wolf') + ' · <b>' + (v.pinCap > 0 ? (left ? L('còn ' + left + ' ghim', left + (left > 1 ? ' pins left' : ' pin left')) : L('hết ghim: ghim mới lấy ghim cũ nhất', 'none left: a new one moves your oldest')) : L('hết ghim', 'no pins')) + '</b></p>'; }
    return h + village(v, (canPin ? 'pins ' : '') + 'marks') + badgeTray(v);
  }
  // the village's decision as a picture in the page (no pop-up on top of it), and who it was — never their role
  function outCard(v) {
    const vd = v.verdict || {}, img = outImg(v);
    return (img ? '<figure class="ms-outfig"><img src="' + ART + img + '.webp' + SV + '" alt=""></figure>' : '') +
      '<p class="ms-verdict">' + verdictLine(v) + '</p>';
  }

  /* ---------- role badges: each player's own guesses, dragged onto the village (only on this phone, never sent) ---------- */
  const MK = { marks: null, key: '' };
  function marksOf(v) {
    const key = 'ms-marks:' + v.players.map(p => p.name).join(',');
    if (MK.key !== key) { MK.key = key; MK.marks = {}; try { MK.marks = JSON.parse(sessionStorage.getItem(key) || '{}') || {}; } catch (e) { MK.marks = {}; } }
    if (v.stage === 'deal' && Object.keys(MK.marks).length) { MK.marks = {}; saveMarks(); }
    return MK.marks;
  }
  function saveMarks() { try { sessionStorage.setItem(MK.key, JSON.stringify(MK.marks)); } catch (e) { /* none */ } }
  const badge = (r, attrs, cls) => '<span class="ms-bdg r-' + r + (cls ? ' ' + cls : '') + '" data-badge="' + r + '"' + (attrs || '') + ' title="' + esc(rname(r)) + '"><img src="' + ART + 'role-' + r + '.webp' + AV + '" alt="" draggable="false"></span>';
  const SPECIAL = ['seer', 'guard', 'witch', 'hunter']; // the default guess is villager; a pin says wolf
  const markOf = name => ((MK.marks || {})[name] || [])[0] || null;
  const markBg = p => { const r = markOf(p.name); return r ? '<span class="ms-vbg" style="background-image:url(' + ART + 'role-' + r + '.webp' + AV + ')"></span>' : ''; };
  // the handle: drag it to another card, or tap it to take the guess back (on the dead it stays, spent)
  const markHandle = p => { const r = markOf(p.name); if (!r) return ''; return p.alive ? badge(r, ' data-from="' + esc(p.name) + '" data-i="0"', 'sm hdl') : '<span class="ms-bdg sm hdl spent r-' + r + '"><img src="' + ART + 'role-' + r + '.webp' + AV + '" alt=""></span>'; };
  function badgeTray(v) {
    const m = marksOf(v), deck = M() && M().roleList ? M().roleList({ msOpts: v.opts }, v.players.length) : [];
    const used = r => Object.keys(m).filter(n => m[n][0] === r).length, left = r => deck.filter(x => x === r).length - used(r);
    const roles = SPECIAL.filter(r => deck.indexOf(r) >= 0);
    if (!roles.length) return '';
    return '<div class="ms-tray"><span class="ms-tray-h">🏷️ ' + L('Đoán vai: kéo lên một người (chỉ bạn thấy)', 'Guess a role: drag it onto someone (only you see it)') + '</span><div class="ms-tray-l">' + roles.map(r => '<span class="ms-tr' + (left(r) > 0 ? '' : ' used') + '">' + (left(r) > 0 ? badge(r) : '<span class="ms-bdg r-' + r + '"><img src="' + ART + 'role-' + r + '.webp' + AV + '" alt=""></span>') + '<small>' + rname(r) + '</small></span>').join('') + '</div></div>';
  }
  (function dragBadges() {
    if (typeof document === 'undefined') return;
    let d = null;
    const target = (x, y) => { const e = document.elementFromPoint(x, y); return e && e.closest ? e.closest('.ms-v[data-pl]') : null; };
    document.addEventListener('pointerdown', e => { ms.pt = { x: e.clientX, y: e.clientY }; }, true); // where a pin goes
    document.addEventListener('pointerdown', e => {
      const b = e.target.closest && e.target.closest('[data-badge]'); if (!b || !MK.marks) return;
      e.preventDefault();
      const g = b.cloneNode(true); g.classList.add('ghost'); g.classList.remove('sm', 'hdl', 'spent'); document.body.appendChild(g);
      d = { r: b.dataset.badge, from: b.dataset.from || null, i: +b.dataset.i, g, x0: e.clientX, y0: e.clientY, moved: false };
      g.style.left = e.clientX + 'px'; g.style.top = e.clientY + 'px';
    });
    document.addEventListener('pointermove', e => {
      if (!d) return;
      if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 6) d.moved = true;
      d.g.style.left = e.clientX + 'px'; d.g.style.top = e.clientY + 'px';
      document.querySelectorAll('.ms-v.drop').forEach(x => x.classList.remove('drop'));
      const t = target(e.clientX, e.clientY); if (t) t.classList.add('drop');
    });
    const end = e => {
      if (!d) return;
      const t = e.type === 'pointerup' ? target(e.clientX, e.clientY) : null, m = MK.marks;
      d.g.remove(); ms.noTap = Date.now();
      if (d.from) { const l = m[d.from] || []; l.splice(d.i, 1); if (!l.length) delete m[d.from]; else m[d.from] = l; } // taken off (a tap), or moved
      if (t && d.moved && !t.classList.contains('dead') && !t.classList.contains('me')) { m[t.dataset.pl] = [d.r]; K().sfx('blip', 0.4); } // one guess per person
      d = null; saveMarks(); if (ms.render) ms.render();
    };
    document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
  })();
  // the card: shown only while the button is held
  (function holdCard() {
    if (typeof document === 'undefined') return;
    document.addEventListener('pointerdown', e => {
      const h = e.target.closest && e.target.closest('[data-hold]'); if (!h) return;
      e.preventDefault(); ms.holding = true; K().sfx('flip', 0.6); if (ms.render) ms.render();
    });
    const off = () => { if (!ms.holding) return; ms.holding = false; if (ms.render) ms.render(); };
    document.addEventListener('pointerup', off); document.addEventListener('pointercancel', off);
    window.addEventListener('blur', off); document.addEventListener('visibilitychange', off);
    document.addEventListener('contextmenu', e => { if (ms.holding || (e.target.closest && e.target.closest('[data-hold]'))) e.preventDefault(); });
  })();

  /* ---------- the morning comic ----------
     The engine writes the night's story (engine.js story(): arc, honest or masked, the panels, who is named where); every
     screen draws the same page in sync: the big screen full screen with slanted comic panels, the phones as a strip. */
  const STRIP = ART + 'strip/', SV = '?v=2';
  // pictures still to be painted (round 3) borrow one that is, so the page never has a hole
  const FB = { tw: ['quiet-2', 'quiet-3', 'quiet-4', 'end-nobody', 'quiet-6'], fa: ['quiet-1', 'quiet-5'], set: ['open-1', 'open-3'], gone: ['end-wolf-3', 'end-wolf-6'], many: ['end-two'], after: ['end-wolf-6'], chaos: [] };
  const fallback = img => { const k = img.split('-')[0], l = FB[k], h = img.split('').reduce((a, c) => a + c.charCodeAt(0), 0); return l && l.length ? l[h % l.length] : ''; };
  const TW = { // the twist that seems to foil the wolves: caption + its sound bubble
    'tw-geese': ['Không ai qua được đàn ngỗng nhà ông Tư!', 'Nobody gets past Mr Tư’s geese!', 'QUÁC QUÁC!'], 'tw-banana': ['Ai vứt vỏ chuối giữa đường thế này?!', 'Who leaves banana peels on the path?!', 'OÁI!'],
    'tw-rooster': ['Gà gáy sớm… quá sớm!', 'The rooster crows early… way too early!', 'Ò Ó O!'], 'tw-ghost': ['Dưới gốc đa có bóng trắng…', 'A white shape under the banyan tree…', 'HÙ!'],
    'tw-broom': ['Bà Năm chưa ngủ!', 'Grandma Năm is still awake!', 'ĐI RA!'], 'tw-scarecrow': ['Vồ trúng rồi!… Ơ, bù nhìn?', 'Got one!… wait, a scarecrow?', 'PHẬP!'],
    'tw-wine': ['Ai để quên vò rượu đế ngoài hiên…', 'Someone left the rice wine out…', 'HÍC!'], 'tw-net': ['Lưới phơi bên ao… vướng rồi!', 'The fishing net by the pond… caught!', 'VƯỚNG!'],
    'tw-durian': ['Nhà này vừa bổ sầu riêng…', 'This house just opened durians…', 'UỆ!'], 'tw-karaoke': ['Nhà bên hát karaoke tới sáng.', 'Next door: karaoke till dawn.', '♪ TÌNH ƠI ♪'],
    'tw-buffalo': ['Con trâu không ưa người lạ.', 'The buffalo does not like strangers.', 'BỤP!'], 'tw-dog': ['Con Vàng đã phát hiện!', 'The dog has noticed!', 'GÂU GÂU!']
  };
  const FA = { 'fa-1': ['Hóa ra… ông Bảy ngã võng!', 'It was only Grandpa falling out of his hammock!'], 'fa-2': ['Hóa ra… con mèo và chồng nồi!', 'It was only the cat and the pots!'],
    'fa-3': ['Hóa ra… hai con gà đá nhau!', 'Just two roosters fighting!'], 'fa-4': ['Hóa ra… con trâu đói bụng!', 'Just a hungry buffalo!'] };
  const CAP = {
    set: [['Đêm {n}. Cả làng đã ngủ say…', 'Night {n}. The village is fast asleep…'], ['Trăng lên cao. Làng im phăng phắc.', 'The moon is high. Not a sound.'], ['Nửa đêm, gió lùa qua rặng tre…', 'Midnight. Wind in the bamboo…'], ['Chỉ còn tiếng ếch nhái…', 'Only the frogs are awake…']],
    prowl: [['Có tiếng chân rón rén…', 'Soft footsteps…'], ['Những cặp mắt vàng lấp ló.', 'Yellow eyes in the dark.'], ['Sói đã vào làng!', 'The wolves are in the village!'], ['Cộc… cộc… cộc…', 'Knock… knock… knock…']],
    prowl2: [['Gần hơn… gần hơn nữa…', 'Closer… closer…'], ['Chúng chọn được nhà rồi.', 'They have picked a house.']],
    chaos: [['Rồi bỗng nhiên…', 'Then suddenly…'], ['Trong bóng tối…', 'In the dark…'], ['Cả làng giật mình!', 'The whole village jumps!']],
    quiet: [['Sáng ra… cả làng vẫn đủ người!', 'Morning… everyone is still here!'], ['Một đêm bình yên.', 'A peaceful night.'], ['Gà gáy. Không thiếu một ai.', 'The rooster crows. Nobody is missing.']],
    gone: [['Sáng hôm sau…', 'The next morning…'], ['Khi gà gáy…', 'When the rooster crows…'], ['Trời sáng. Có một chỗ trống…', 'Daybreak. Someone is missing…']],
    goneMasked: [['Tưởng thế là yên… nhưng sáng ra,', 'Phew… or so they thought. At dawn,'], ['Nhưng khi trời sáng…', 'But when the sun came up…']],
    more: [['Và chưa hết…', 'And that is not all…'], ['Cả làng chưa kịp khóc thì…', 'Before the tears had dried…']],
    many: [['Một đêm kinh hoàng.', 'A night of horror.'], ['Sáng ra, cả làng lặng người.', 'At dawn, the village falls silent.']],
    after: [['Cả làng xôn xao…', 'The village is in uproar…'], ['Ai sẽ là người tiếp theo?', 'Who is next?'], ['Làng họp khẩn!', 'An emergency meeting!'], ['Có ai đó đang giấu điều gì…', 'Someone is hiding something…']]
  };
  const BANG = ['RẦM!', 'ÁÁÁ!', 'GRỪỪ!', 'XOẢNG!', 'BỐP!', 'CỨU!', 'HUỴCH!', 'ỐI!', '?!', 'KÉÉÉT…', 'CHOANG!', 'BỤP!', 'AU!', 'SOẠT!'];
  const lcg = x => { let h = x >>> 0; return () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296; }; };
  function panelBody(v, st, p, k, el) {
    const prev = st.panels[k - 1] || {}, i = lang() === 'en' ? 1 : 0, r = lcg(st.seed + k * 977);
    const pickCap = key => { const l = CAP[key]; return l[p.c % l.length][i].replace('{n}', v.night || 1); };
    let cap = '', bubs = [], ban = '';
    if (p.b === 'set') cap = pickCap('set');
    else if (p.b === 'prowl') cap = pickCap(prev.b === 'prowl' ? 'prowl2' : 'prowl');
    else if (p.b === 'twist') { const t = TW[p.img] || ['…', '…', '!?']; cap = t[i]; bubs = [t[2]]; }
    else if (p.b === 'chaos') { cap = pickCap('chaos'); const pool = BANG.slice(); for (let j = 0; j < 6; j++) bubs.push(pool.splice(Math.floor(r() * pool.length), 1)[0]); }
    else if (p.b === 'quiet') { cap = pickCap('quiet'); ban = 'calm'; }
    else if (p.b === 'false') { cap = (FA[p.img] || CAP.quiet[0])[i]; ban = 'calm'; }
    else if (p.b === 'gone') cap = pickCap(prev.b === 'twist' ? 'goneMasked' : 'gone');
    else if (p.b === 'more') cap = pickCap('more');
    else if (p.b === 'many') cap = pickCap('many');
    else if (p.b === 'after') cap = pickCap('after');
    const d = p.at - el, fb = fallback(p.img);
    const img = '<img' + (FOCUS[p.img] ? ' style="object-position:' + FOCUS[p.img] + '"' : '') + ' src="' + STRIP + p.img + '.webp' + SV + '" alt="" onerror="' + (fb ? 'this.onerror=null;this.src=\'' + STRIP + fb + '.webp' + AV + '\'' : 'this.remove()') + '">';
    const bub = bubs.map((w, j) => { const x = p.b === 'chaos' ? 8 + (j % 3) * 30 + r() * 12 : 52 + r() * 16, y = p.b === 'chaos' ? 18 + Math.floor(j / 3) * 40 + r() * 14 : 18 + r() * 20;
      return '<span class="mc-bub' + (j % 2 ? ' alt' : '') + '" style="left:' + x.toFixed(1) + '%;top:' + y.toFixed(1) + '%;--r:' + Math.round(r() * 30 - 15) + 'deg;--d:' + Math.round(d + (p.b === 'chaos' ? BRAWL.t0 + j * BRAWL.gap : 500 + j * 380)) + 'ms">' + esc(w) + '</span>'; }).join('');
    const names = p.names || [];
    const banner = names.length ? '<div class="mc-ban dead" style="--d:' + Math.round(d + 1300) + 'ms"><b>' + names.map(esc).join(' · ') + '</b><small>' + (names.length > 1 ? L('đã ra đi', 'are gone') : L('đã ra đi', 'is gone')) + (v.opts.reveal ? ' · ' + names.map(n => rname((v.players.find(q => q.name === n) || {}).role)).join(' · ') : '') + '</small></div>'
      : ban ? '<div class="mc-ban calm" style="--d:' + Math.round(d + 1300) + 'ms"><b>' + L('Không ai chết', 'Nobody died') + '</b></div>' : '';
    return img + (cap ? '<span class="mc-cap" style="--d:' + Math.round(d + 250) + 'ms">' + esc(cap) + '</span>' : '') + bub + banner;
  }
  /* A comic page: rows of panels with slanted gutters, drawn the same way on the big screen (landscape, two rows) and on
     the phones (portrait, three rows, fitted to the screen). rows: panels per row; wt: each row's height share. */
  function makePage(rows, wt, gx, gy, sl, cs) {
    const tot = wt.reduce((a, b) => a + b, 0), R = rows.length, ys = [0];
    wt.forEach(w => ys.push(ys[ys.length - 1] + w / tot * 100));
    const line = (i, x) => ys[i] + (i > 0 && i < R ? (i % 2 ? sl : -sl) * (x / 50 - 1) : 0);
    const out = [];
    rows.forEach((n, r) => {
      const top = x => line(r, x) + (r > 0 ? gy / 2 : 0), bot = x => line(r + 1, x) - (r < R - 1 ? gy / 2 : 0);
      const split = j => { const b = 100 * j / n, c = (j + r) % 2 ? cs : -cs; return { t: b + c, b: b - c }; };
      for (let c = 0; c < n; c++) {
        const L0 = c ? split(c) : { t: -gx / 2, b: -gx / 2 }, R0 = c < n - 1 ? split(c + 1) : { t: 100 + gx / 2, b: 100 + gx / 2 };
        const xlT = L0.t + gx / 2, xlB = L0.b + gx / 2, xrT = R0.t - gx / 2, xrB = R0.b - gx / 2;
        out.push([[xlT, top(xlT)], [xrT, top(xrT)], [xrB, bot(xrB)], [xlB, bot(xlB)]].map(q => [+q[0].toFixed(2), +q[1].toFixed(2)]));
      }
    });
    return out;
  }
  const PAGES = {};
  function pageFor(n, mode) {
    const k = mode + n; if (PAGES[k]) return PAGES[k];
    let rows, wt;
    if (mode === 'tv') { rows = [Math.floor(n / 2), n - Math.floor(n / 2)]; wt = [1, 1]; return (PAGES[k] = makePage(rows, wt, 1.6, 3, 1.2, 2)); }
    rows = n === 4 ? [2, 2] : n === 5 ? [1, 2, 2] : n === 3 ? [1, 2] : [];
    if (!rows.length) { for (let left = n; left > 0; left -= 2) rows.push(Math.min(2, left)); }
    wt = rows.map((c, i) => (c === 1 ? 1.12 : 1) + (i === rows.length - 1 ? .15 : 0));
    return (PAGES[k] = makePage(rows, wt, 3.4, 2.2, 1.6, 4));
  }
  // where to hold each picture when a panel crops it (object-position): most are fine centred
  const FOCUS = { 'gone-3': '50% 0%', 'set-1': '50% 35%', 'set-2': '55% 40%', 'tw-net': '50% 35%', 'tw-ghost': '60% 45%', 'tw-rooster': '45% 40%', 'chaos-1': '45% 55%', 'after-1': '40% 50%', 'many-2': '50% 60%', 'out-2': '50% 55%' };
  function panelsHTML(v, st, el, page) {
    return st.panels.map((p, k) => {
      const q = page[k], xs = q.map(c => c[0]), ys = q.map(c => c[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = x1 - x0, h = y1 - y0;
      const clip = 'polygon(' + q.map(c => ((c[0] - x0) / w * 100).toFixed(2) + '% ' + ((c[1] - y0) / h * 100).toFixed(2) + '%').join(',') + ')';
      return '<div class="mc-p b-' + p.b + (p.names ? ' reveal' : '') + '" style="left:' + x0 + '%;top:' + y0 + '%;width:' + w + '%;height:' + h + '%;--cl:' + ((q[0][0] - x0) / w * 100).toFixed(1) + '%;--ct:' + ((Math.max(q[0][1], q[1][1]) - y0) / h * 100).toFixed(1) + '%;--d:' + Math.round(p.at - el) + 'ms"><div class="mc-in" style="clip-path:' + clip + '">' + panelBody(v, st, p, k, el) + '</div></div>';
    }).join('') + '<svg class="mc-frames" viewBox="0 0 100 100" preserveAspectRatio="none">' + st.panels.map((p, k) => '<polygon style="--d:' + Math.round(p.at - el) + 'ms" points="' + (page[k] || []).map(c => c.join(',')).join(' ') + '"/>').join('') + '</svg>';
  }
  // a phone may skip ahead (tap the page): its own offset into the strip, never sent
  const stripKey = v => (v.strip ? v.strip.seed : 0) + ':' + v.night;
  function stripEl(v) { const st = v.strip; if (!st) return 0; const start = (v.receivedAt || Date.now()) - (v.stripEl || 0); return Date.now() - start + ((ms.ff || {})[stripKey(v)] || 0); }
  function comic(v, mode) {
    const st = v.strip; if (!st) return '';
    const n = st.panels.length;
    if (mode === 'tv') { const start = (v.receivedAt || Date.now()) - (v.stripEl || 0); return '<div class="mc-page tv"><div class="mc-sheet">' + panelsHTML(v, st, Date.now() - start, pageFor(n, 'tv')) + '</div></div>'; }
    const narr = mode === 'narr', el = narr ? Date.now() - ((v.receivedAt || Date.now()) - (v.stripEl || 0)) : stripEl(v), more = st.panels.some(p => p.at > el + 60);
    if (more && !ms.ffTimer) { const nx = st.panels.find(p => p.at > el + 60); ms.ffTimer = setTimeout(() => { ms.ffTimer = null; if (ms.render) ms.render(); }, Math.max(200, nx.at - el + 80)); } // drops the hint after the last panel
    return '<div class="mc-page ph2' + (narr ? ' narr' : '') + '" data-act="' + (narr ? 'ms-ffall' : 'ms-ff') + '"><div class="mc-sheet">' + panelsHTML(v, st, el, pageFor(n, 'ph')) + '</div>' + (more ? '<span class="mc-more">' + (narr ? L('Chạm để tua cho cả làng ⏩', 'Tap to skip ahead for everyone ⏩') : L('Chạm để xem tiếp ›', 'Tap for the next ›')) + '</span>' : '') + '</div>';
  }
  // the deaths of last night, said plainly once the strip has played (day, vote, verdict)
  function lastNight(v) {
    if (!v.night || ['day', 'vote'].indexOf(v.stage) < 0) return '';
    const d = v.deaths || [];
    return '<p class="ms-lastnight">' + (d.length ? '🪦 ' + L('Đêm qua: ', 'Last night: ') + d.map(n => '<b>' + esc(n) + '</b>').join(' · ') + L(' đã chết', d.length > 1 ? ' died' : ' died') : '🌙 ' + L('Đêm qua bình yên: không ai chết', 'Last night was quiet: nobody died')) + '</p>';
  }

  /* ---------- the end: who won, every role, and the replay ---------- */
  function endHTML(v, tv) {
    const w = v.winner, teamOf = r => (ROLE[r] || {}).team;
    const cards = v.players.map((p, i) => '<div class="ms-rc' + (teamOf(p.role) === w ? ' win' : ' lose') + (p.alive ? '' : ' dead') + '" style="--i:' + i + '"><div class="ms-rc-in"><span class="ms-rc-b"></span><span class="ms-rc-f">' + rart(p.role) + '<b>' + esc(p.name) + '</b><small>' + rname(p.role) + '</small></span></div></div>').join('');
    return '<div class="ms-end ' + w + '"><div class="ms-rays"></div><span class="ms-art big ms-endart"><img src="' + ART + (w === 'wolves' ? 'win-wolves' : 'win-village') + '.webp' + AV + '" alt="" onerror="this.remove()"><i>' + (w === 'wolves' ? '🐺' : '🎉') + '</i></span>' +
      '<h2 class="ms-stamp">' + (w === 'wolves' ? L('Ma Sói thắng!', 'The werewolves win!') : L('Dân Làng thắng!', 'The village wins!')) + '</h2>' +
      '<p class="ms-endsub">' + (w === 'wolves' ? L('Cả làng đã bị ăn thịt.', 'The village has been eaten.') : L('Không còn con Sói nào.', 'Not a single wolf is left.')) + '</p>' +
      '<div class="ms-rcards">' + cards + '</div>' + (tv ? '' : '<div class="ms-endback">' + K().backBtn(v, v.receivedAt || Date.now(), true, L('Về phòng chờ', 'Back to the lobby')) + '</div>') + '</div>';
  }
  // the whole game, step by step, with what really happened at night (the narrator's log)
  function replayItems(v) {
    const out = [], cn = { wolf: L('bị Sói cắn', 'eaten by the wolves'), poison: L('bị đầu độc', 'poisoned'), hunter: L('bị Thợ săn bắn', 'shot by the hunter'), vote: L('bị dân làng loại', 'voted out'), narrator: L('bị người dẫn truyện loại', 'removed by the narrator'), left: L('rời ván', 'left') };
    const r = n => { const p = v.players.find(q => q.name === n); return p ? ' ' + tag(p.role) : ''; };
    v.log.forEach((e, li) => {
      const n0 = out.length;
      if (e.k === 'night') out.push({ big: true, t: '🌙 ' + L('Đêm ', 'Night ') + e.night });
      else if (e.k === 'guard') out.push({ t: '🛡️ ' + L('Bảo vệ canh cho ', 'The bodyguard protected ') + who(e.who) + r(e.who) });
      else if (e.k === 'wolves') out.push({ t: '🐺 ' + list(e.by || []) + L(' chọn cắn ', ' picked ') + who(e.who) + r(e.who) });
      else if (e.k === 'heal') out.push({ t: '💗 ' + L('Phù thủy cứu ', 'The witch healed ') + who(e.who) });
      else if (e.k === 'poison') out.push({ t: '☠️ ' + L('Phù thủy đầu độc ', 'The witch poisoned ') + who(e.who) + r(e.who) });
      else if (e.k === 'noheal') out.push({ t: '🧪 ' + L('Phù thủy không cứu ', 'The witch did not save ') + who(e.who) });
      else if (e.k === 'nopoison') out.push({ t: '🧪 ' + L('Phù thủy không dùng bình độc', 'The witch kept her poison') });
      else if (e.k === 'seer') out.push({ t: '🔮 ' + L('Tiên tri xem ', 'The seer checked ') + who(e.who) + ': ' + (e.wolf ? L('là Sói!', 'a werewolf!') : L('không phải Sói', 'not a werewolf')) });
      else if (e.k === 'saved') out.push({ img: 'strip/end-' + (e.by === 'guard' ? 'guard' : 'witch'), t: '✨ ' + who(e.who) + L(' thoát chết nhờ ', ' survived thanks to the ') + (e.by === 'guard' ? rname('guard') : rname('witch')) });
      else if (e.k === 'dawn') out.push({ big: true, t: '☀️ ' + L('Ngày ', 'Day ') + e.day + (e.dead.length ? '' : ': ' + L('không ai chết đêm qua', 'nobody died last night')) });
      else if (e.k === 'death') out.push({ bad: true, img: { wolf: 'strip/end-wolf-' + (1 + (e.who.length + e.night) % 6), poison: 'strip/end-poison', hunter: 'strip/end-hunter', vote: 'strip/out-' + (1 + e.night % 3) }[e.cause] || 'grave', t: '🪦 ' + who(e.who) + r(e.who) + ' ' + (cn[e.cause] || '') });
      else if (e.k === 'shot') out.push({ t: '🏹 ' + who(e.by) + L(' bắn ', ' shot ') + (e.who ? who(e.who) : L('không ai', 'nobody')) });
      else if (e.k === 'vote') out.push({ t: '🗳️ ' + Object.keys(e.votes).map(a => esc(a) + '→' + (e.votes[a] === '-' ? '∅' : esc(e.votes[a]))).join(', ') + (e.tie ? ' · ' + L('hòa phiếu', 'a tie') : e.short ? ' · ' + L('chưa quá bán', 'not more than half') : '') });
      else if (e.k === 'end') out.push({ big: true, t: e.winner === 'wolves' ? '🐺 ' + L('Ma Sói thắng', 'The werewolves win') : '🎉 ' + L('Dân Làng thắng', 'The village wins') });
      for (let k = n0; k < out.length; k++) out[k].li = li;
    });
    return out;
  }
  /* The replay: when the narrator runs it (step by step, or on its own), every phone and the big screen follow the same step,
     so the narrator can stop and tell what happened at the table. A player can also browse the whole game alone. */
  function replayHTML(v, tv) {
    const items = replayItems(v), r = v.replay && v.replay.open ? v.replay : null;
    const upto = r ? r.i : Infinity, shown = items.filter(x => x.li <= upto), cur = r ? shown.length - 1 : -1;
    if (r) setTimeout(() => { const el = document.querySelector('.ms-replay li.cur'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 60);
    const ctrl = v.isNarrator && r
      ? '<div class="ms-rp-btns four"><button class="btn ghost" data-act="ms-rp" data-op="prev"' + (r.i > 0 ? '' : ' disabled') + '>‹ ' + L('Trước', 'Back') + '</button>' +
        '<button class="btn' + (r.auto ? '' : ' ghost') + '" data-act="ms-rp" data-op="auto">' + (r.auto ? '⏸ ' + L('Dừng', 'Pause') : '▶ ' + L('Tự chạy', 'Auto')) + '</button>' +
        '<button class="btn pk-check" data-act="ms-rp" data-op="next">' + L('Tiếp', 'Next') + ' ›</button><button class="btn ghost" data-act="ms-rp" data-op="close">' + L('Đóng', 'Close') + '</button></div>'
      : '<div class="ms-rp-btns"><span class="hint">' + (r ? '📖 ' + esc(v.narrator) + L(' đang kể lại', ' is telling it') : '') + '</span><button class="btn" data-act="ms-replay-x">' + L('Đóng', 'Close') + '</button></div>';
    return '<div class="modal-bg' + (tv ? ' tv' : '') + '"><div class="modal ms-replay' + (tv ? ' tv' : '') + '"><h3>' + L('Xem lại ván', 'Replay') + (r ? ' <small>' + (cur + 1) + '/' + items.length + '</small>' : '') + '</h3><ol>' +
      shown.map((x, k) => '<li class="' + (x.big ? 'big' : '') + (x.bad ? ' bad' : '') + (k === cur ? ' cur new' : '') + '">' + (x.img ? '<img class="ms-rimg" src="' + ART + x.img + '.webp' + AV + '" alt="">' : '') + '<span>' + x.t + '</span></li>').join('') + '</ol>' + (tv ? '' : ctrl) + '</div></div>';
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    ms.render = ctx.render;
    if (v.stage !== ms.lastStage) { if (v.stage === 'deal') ms.peek = false; ms.lastStage = v.stage; }
    const me = v.players.find(p => p.name === v.me);
    let h = '<section class="pk-ph ms ' + (dark(v.stage) ? 'is-night' : 'is-day') + (v.isNarrator ? ' narr' : '') + '">' + head(v);
    if (v.isNarrator) h += '<p class="ms-you"><img src="' + ART + 'narrator.webp' + AV + '" alt="">' + L('Bạn là người dẫn truyện', 'You are the narrator') + '</p>' + narrator(v, ctx);
    else if (!me) h += '<p class="pk-watch">👀 ' + L('Bạn đang xem ván này', 'You are watching this game') + '</p>' + village(v);
    else h += playerBody(v, ctx);
    h += '<div class="pk-act">' + actions(v, ctx) + '</div>';
    return h + '</section>';
  }
  // action row: the left slot is always the same per role (narrator: Undo, player: My role), the right carries the game on
  function actions(v, ctx) {
    const st = v.stage;
    if (v.isNarrator) {
      const left = '<button class="btn ghost" data-act="ms-undo"' + (v.canUndo ? '' : ' disabled') + '>↶ ' + L('Hoàn tác', 'Undo') + '</button>';
      if (st === 'end') return '<div class="pk-btns cols2">' + left + '<button class="btn" data-act="ms-replay">▶ ' + L('Xem lại', 'Replay') + '</button></div>';
      const wait = st === 'dawn' ? msLeft(v, v.stripLeft) : st === 'verdict' ? msLeft(v, v.verdictLeft) : 0, err = narrErr(v);
      clearTimeout(ms.waitTimer); if (wait > 0) ms.waitTimer = setTimeout(() => { if (ms.render) ms.render(); }, wait + 60);
      const lab = wait > 0 ? (st === 'dawn' ? '📺 ' : '⏳ ') + '<b class="secs" data-end="' + (Date.now() + wait) + '">' + Math.ceil(wait / 1000) + 's</b>' : (NEXT[st] || ['Tiếp', 'Next'])[lang() === 'en' ? 1 : 0];
      const ready = st === 'deal' ? v.players.every(p => p.ready) : !err && wait <= 0;
      return '<div class="pk-btns cols2">' + left + '<button class="btn' + (ready ? ' pk-check' : ' ghost') + '" data-act="ms-next"' + ((err && st !== 'deal') || wait > 0 ? ' disabled' : '') + '>' + lab + '</button></div>';
    }
    const me = v.players.find(p => p.name === v.me); if (!me) return '';
    const left = '<button class="btn ghost ms-holdbtn' + (ms.holding ? ' on' : '') + '" data-hold="1">🂠 ' + L('Giữ để xem vai', 'Hold: my role') + '</button>';
    let right = '';
    if (st === 'deal') { const done = me.ready; right = '<button class="btn' + (done ? ' ghost' : ' pk-check') + '" data-act="ms-ready"' + (done ? ' disabled' : '') + '>' + (done ? L('Đã xem ✓', 'Seen ✓') : L('Đã xem', 'Seen it')) + '</button>'; }
    else if (st === 'end') right = '<button class="btn" data-act="ms-replay">▶ ' + L('Xem lại', 'Replay') + '</button>';
    return '<div class="pk-btns ' + (right ? 'cols2' : 'cols1') + '">' + left + right + '</div>';
  }
  function phoneModal(v) {
    if (v.replay && v.replay.open && ms.rpClosed !== v.replay.openAt) return replayHTML(v); // the narrator's replay: everyone follows
    if (ms.replay) return replayHTML(v);
    if (ms.holding && v.role) return '<div class="modal-bg ms-holdbg"><div class="modal ms-mr">' + roleCard(v) + '</div></div>';
    if (ms.guide) return '<div class="modal-bg" data-act="ms-guide"><div class="modal"><h3>Ma Sói</h3>' + rules() + '<button class="btn ghost" data-act="ms-guide">' + L('Đóng', 'Close') + '</button></div></div>';
    return '';
  }

  /* ---------- the turning day: one clock for the big screen (0 midnight · .25 sunrise · .5 noon · .75 sunset) ----------
     Each stage has a time of day; the clock walks forward to it (never back, unless undo), the four village pictures
     cross-fade with it, and the sun and moon ride an arc and set behind the hills. A requestAnimationFrame loop keeps
     moving it across re-renders. The empty-sky pictures (bg2-*) come with round 3; until then the painted ones fade. */
  const NIGHT_T = { guard: .95, wolves: .99, witch: .02, seer: .05 };
  function skyTarget(v) {
    const st = v.stage;
    if (st === 'deal') return .85;
    if (NIGHT_T[st] != null) return NIGHT_T[st];
    if (isNight(st)) return .0;
    if (st === 'dawn') return .25;
    if (st === 'day') { if (v.talkTotal && v.talkMs != null) { const el = v.talkTotal - v.talkMs + (Date.now() - (v.receivedAt || Date.now())); return .3 + .42 * Math.min(1, Math.max(0, el / v.talkTotal)); } return .5; }
    if (st === 'vote') return .76;
    if (st === 'verdict') return .79;
    if (st === 'hunter') return v.hunterThen === 'day' ? .27 : .79;
    if (st === 'end') return v.winner === 'wolves' ? .02 : .35;
    return .5;
  }
  const SKY = { p: null, v: null, raf: 0, last: 0, bg2: false };
  (function () { if (typeof Image === 'undefined') return; let n = 0; ['night', 'dawn', 'day', 'dusk'].forEach(k => ['bg2-', 'fg-'].forEach(f => { const i = new Image(); i.onload = () => { if (++n === 8) SKY.bg2 = true; }; i.src = ART + f + k + '.webp' + AV; })); })(); // warm the cache: the old painted fallback had another framing, so the sky jumped when these arrived
  const tri = (p, c) => { let d = Math.abs(p - c); d = Math.min(d, 1 - d); const t = Math.max(0, Math.min(1, (.155 - d) / .06)); return t * t * (3 - 2 * t); }; // weight of one picture: whole near its hour, gone a little past the halfway
  /* The sun and moon live between the sky and the village (fg-* are the same pictures with the sky cut out), in the sky
     window between the palms, and only go UP and DOWN: the sun rises from behind the far hills at dawn, stands high at noon
     and sinks back at sunset; then the moon does the same through the night. Painted as light (soft discs and glows), not
     stickers, so they sit in the picture. */
  const ORB_X = 75, HILL = 16; // % of the picture: the sky window's middle, and the hill line under it
  function skyStyles(p) {
    const w = { night: tri(p, 0), dawn: tri(p, .25), day: tri(p, .5), dusk: tri(p, .75) };
    const alt = q => Math.sin(2 * Math.PI * q); // −1 … 1
    const sa = alt(p - .25), ma = alt(p - .75);  // the sun is up from .25 to .75, the moon from .75 to .25
    const y = a => HILL + 3 - a * (HILL + 1);    // altitude 0: the disc's centre just under the hills; 1: the top of the sky
    return { w, sun: { y: y(sa), a: sa }, moon: { y: y(ma), a: ma } };
  }
  function orbStyle(o) { return 'top:' + o.y.toFixed(2) + '%;--a:' + Math.max(0, o.a).toFixed(3) + ';opacity:' + (o.a > -0.25 ? 1 : 0); }
  function skyPaint() {
    const root = document.querySelector('.ms-sky3'); if (!root || SKY.p == null) return;
    const q = skyStyles(SKY.p);
    root.querySelectorAll('[data-sky]').forEach(e => { e.style.opacity = q.w[e.dataset.sky].toFixed(3); });
    ['sun', 'moon'].forEach(k => { const e = root.querySelector('.ms-orb2.' + k); if (e) e.setAttribute('style', orbStyle(q[k])); });
    root.style.setProperty('--glow', (q.w.night * .55).toFixed(3)); // lanterns glow at night
  }
  function skyLoop(t) {
    SKY.raf = 0; if (!SKY.v || !document.querySelector('.ms-sky3')) return;
    const dt = SKY.last ? Math.min(.1, (t - SKY.last) / 1000) : 0; SKY.last = t;
    const goal = SKY.fix != null ? SKY.fix : skyTarget(SKY.v), fwd = ((goal - SKY.p) % 1 + 1) % 1;
    if (fwd > .7) SKY.p = ((SKY.p - Math.min(1 - fwd, dt * .12)) % 1 + 1) % 1; // a small step back (undo): go back
    else SKY.p = (SKY.p + Math.min(fwd, dt * (fwd > .2 ? .16 : .08))) % 1;   // otherwise walk forward, faster over long gaps
    skyPaint();
    SKY.raf = requestAnimationFrame(skyLoop);
  }
  function skyHTML(v) {
    if (SKY.p == null) SKY.p = skyTarget(v);
    SKY.v = v;
    if (typeof requestAnimationFrame !== 'undefined' && !SKY.raf) { SKY.last = 0; SKY.raf = requestAnimationFrame(skyLoop); }
    const q = skyStyles(SKY.p), K4 = ['night', 'dawn', 'day', 'dusk'];
    const layer = (cls, f) => K4.map(k => '<div class="' + cls + '" data-sky="' + k + '" style="opacity:' + q.w[k].toFixed(3) + ';background-image:url(' + ART + f + k + '.webp' + AV + ')"></div>').join('');
    return '<div class="ms-sky3 b2" style="--glow:' + (q.w.night * .55).toFixed(3) + '"><div class="ms-skybox">' + layer('ms-bgl', 'bg2-') +
      '<div class="ms-orb2 sun" style="' + orbStyle(q.sun) + '"><i></i></div><div class="ms-orb2 moon" style="' + orbStyle(q.moon) + '"><i></i></div>' +
      layer('ms-fgl', 'fg-') + '<div class="ms-glow"></div></div></div>';
  }

  /* ---------- big screen ---------- */
  function seatXY(i, n) { const a = (90 + i * 360 / n) * Math.PI / 180; return { x: 50 + 42 * Math.cos(a), y: 50 + 38 * Math.sin(a) }; }
  function tvHTML(v) {
    const n = v.players.length, night = dark(v.stage);
    const vdt = v.verdict && (v.stage === 'verdict' || v.stage === 'hunter') ? v.verdict.tally || {} : {};
    const cnt = {}; if (!night) (v.pins || []).forEach(q => { if (!q.dead) cnt[q.t] = (cnt[q.t] || 0) + 1; }); // pins are a daytime thing
    const seats = v.players.map((p, i) => { const q = seatXY(i, n), pc = p.alive ? cnt[p.name] || 0 : 0; return '<div class="ms-seat' + (p.alive ? '' : ' dead') + (v.verdict && v.verdict.out === p.name && v.stage === 'verdict' ? ' out' : '') + '" style="left:' + q.x + '%;top:' + q.y + '%">' + (vdt[p.name] ? '<em class="ms-vc">' + vdt[p.name] + '</em>' : '') + K().av(p.name, 'lg') + (pc ? '<span class="ms-sus tv"><img src="' + ART + 'point.webp' + AV + '" alt="">' + pc + '</span>' : '') + '<span class="ms-plate"><span class="ms-pn"><b>' + esc(p.name) + '</b>' + (p.alive && v.stage === 'vote' ? '<i class="ms-voted' + (p.voted ? '' : ' no') + '">✓</i>' : '') + '</span>' + (p.role && (v.stage === 'end' || (!p.alive && v.opts.reveal)) ? tag(p.role) : '') + '</span>' + (p.alive ? '' : '<img class="ms-rip" src="' + ART + 'grave.webp' + AV + '" alt="dead">') + '</div>'; }).join('');
    // after the vote closes: a line from every voter to who they voted for
    let lines = '';
    const vd = v.verdict;
    if (vd && (v.stage === 'verdict' || v.stage === 'hunter') && vd.votes) {
      const idx = nm => v.players.findIndex(p => p.name === nm);
      // each vote: a tapered gold ribbon with a dark edge from the voter to their pick, a paper ballot flying along it, then
      // an arrowhead at the pick (drawn in a 190×100 box ≈ the screen's shape, so heads and ballots are not squashed)
      const X = x => x * 1.9, votes = Object.keys(vd.votes).filter(a => vd.votes[a] && vd.votes[a] !== '-' && idx(a) >= 0 && idx(vd.votes[a]) >= 0);
      lines = '<svg class="ms-vlines" viewBox="0 0 190 100" preserveAspectRatio="none">' + votes.map((a, k) => {
        const p = seatXY(idx(a), n), q = seatXY(idx(vd.votes[a]), n), x1 = X(p.x), y1 = p.y, x2 = X(q.x), y2 = q.y;
        const L0 = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / L0, ny = (x2 - x1) / L0; // bend each way a little, so A→B and B→A never sit on top of each other
        const cx = (x1 + x2) / 2 + (95 - (x1 + x2) / 2) * 0.3 + nx * 7, cy = (y1 + y2) / 2 + (50 - (y1 + y2) / 2) * 0.3 + ny * 7;
        // stop short of the avatars at both ends
        const len = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / len, uy = (y2 - y1) / len, sx = x1 + ux * 6, sy = y1 + uy * 6, ex0 = x2, ey0 = y2;
        const tl = Math.hypot(x2 - cx, y2 - cy) || 1, ex = x2 - (x2 - cx) / tl * 11, ey = y2 - (y2 - cy) / tl * 11;
        const d = 'M' + sx.toFixed(1) + ' ' + sy.toFixed(1) + 'Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + ex.toFixed(1) + ' ' + ey.toFixed(1);
        // one shape: a shaft that tapers out from the voter and flares into the head, filled gold with one dark outline
        const pt = u => ({ x: (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * cx + u * u * ex, y: (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * cy + u * u * ey });
        const tan = u => { const dx = 2 * (1 - u) * (cx - sx) + 2 * u * (ex - cx), dy = 2 * (1 - u) * (cy - sy) + 2 * u * (ey - cy), l = Math.hypot(dx, dy) || 1; return { x: dx / l, y: dy / l }; };
        const N = 18, side = [[], []];
        for (let j = 0; j <= N; j++) { const u = j / N, c = pt(u), t = tan(u), hw = 0.28 + 0.42 * u; side[0].push([c.x - t.y * hw, c.y + t.x * hw]); side[1].push([c.x + t.y * hw, c.y - t.x * hw]); }
        const te = tan(1), HW = 2.1, HL = 3.6, nk = { x: ex - te.x * 0.4, y: ey - te.y * 0.4 }; // the head: wings out from the neck, tip ahead
        const f = q => q[0].toFixed(2) + ' ' + q[1].toFixed(2);
        const outline = 'M' + side[0].map(f).join('L') + 'L' + f([nk.x - te.y * HW, nk.y + te.x * HW]) + 'L' + f([ex + te.x * HL, ey + te.y * HL]) + 'L' + f([nk.x + te.y * HW, nk.y - te.x * HW]) + 'L' + side[1].slice().reverse().map(f).join('L') + 'Z';
        const reveal = 'M' + f([sx, sy]) + 'Q' + f([cx, cy]) + ' ' + f([ex + te.x * HL, ey + te.y * HL]);
        const delay = k * 180, mid = 'mv' + k;
        return '<g class="ms-vote" style="--d:' + delay + 'ms"><mask id="' + mid + '" maskUnits="userSpaceOnUse" x="0" y="0" width="190" height="100"><path class="grow" pathLength="100" d="' + reveal + '"/></mask><path class="arrow" d="' + outline + '" mask="url(#' + mid + ')"/></g>';
      }).join('') + '</svg>';
    }
    let mid = '<div class="ms-tvmid">' + (v.stage === 'day' && v.talkTotal || v.stage === 'verdict' ? '' : '<span class="ms-big">' + (night ? '<img class="ms-sky" src="' + ART + 'sky-moon.webp' + AV + '" alt="">' : v.stage === 'end' ? (v.winner === 'wolves' ? '🐺' : '🎉') : v.stage === 'vote' ? '<img class="ms-sky" src="' + ART + 'sky-sunset.webp' + AV + '" alt="">' : '<img class="ms-sky" src="' + ART + 'sky-sun.webp' + AV + '" alt="">') + '</span>') + '<h2>' + (v.stage === 'deal' ? L('Mọi người xem vai…', 'Looking at the roles…') : night ? L('Đêm ', 'Night ') + v.night : v.stage === 'end' ? (v.winner === 'wolves' ? L('Ma Sói thắng!', 'The werewolves win!') : L('Dân Làng thắng!', 'The village wins!')) : L('Ngày ', 'Day ') + v.day) + '</h2>' +
      '<p>' + (night ? L('Cả làng đang ngủ…', 'The village sleeps…') : v.stage === 'vote' ? v.votedN + '/' + v.voters + L(' đã bầu', ' voted') : v.stage === 'verdict' ? (outImg(v) ? '<img class="ms-scene tv wide" src="' + ART + outImg(v) + '.webp' + SV + '" alt="">' : '') + verdictLine(v) : v.stage === 'hunter' ? '🏹 ' + esc(v.hunter || '') + L(' chọn người để bắn…', ' picks who to shoot…') : v.stage === 'day' ? L('Ai là Ma sói?', 'Who are the werewolves?') : v.stage === 'dawn' ? L('Chuyện đêm qua…', 'Last night…') : '') + '</p>' +
'</div>'; // no clock on the big screen: the sun's height tells the time
    if (v.stage === 'dawn' && v.strip) mid = comic(v, 'tv');
    else if (['day', 'vote'].indexOf(v.stage) >= 0) mid = mid.replace('<div class="ms-tvmid">', '<div class="ms-tvmid">' + lastNight(v));
    if (v.stage === 'end') mid = '<div class="ms-tvend">' + endHTML(v, true) + '</div>';
    const dim = ['dawn', 'verdict', 'hunter', 'end'].indexOf(v.stage) >= 0;
    const sky = skyHTML(v);
    return '<main class="ms-tv ' + (night ? 'is-night' : 'is-day') + (dim ? ' dim' : '') + '">' + sky + '<div class="ms-square">' + seats + lines + mid + '</div>' + (v.replay && v.replay.open ? replayHTML(v, true) : '') + '</main>';
  }

  /* ---------- sounds and moments ---------- */
  // the brawl panel: bubbles burst fast, each with its own hit
  const BRAWL = { t0: 220, gap: 150, fx: ['pow', 'growl', 'crash', 'yelp', 'pow', 'honk'] };
  let stopScore = null;
  function shake(level, onMe) {
    level = Math.max(1, Math.min(3, level || 1));
    const el = document.querySelector('.mc-sheet') || document.querySelector('.ms-end') || document.querySelector('.ms-square') || document.querySelector('.ms-vil');
    const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (el && !calm) {
      const a = [0, 4, 8, 14][level], n = [0, 6, 8, 12][level], k = [];
      for (let i = 0; i <= n; i++) { const f = 1 - i / n, x = (i % 2 ? 1 : -1) * a * f, y = ((i * 7) % 3 - 1) * a * 0.5 * f; k.push({ translate: x.toFixed(1) + 'px ' + y.toFixed(1) + 'px', rotate: (x * 0.06).toFixed(2) + 'deg' }); }
      el.animate(k, { duration: [0, 320, 460, 720][level], easing: 'ease-out' });
    }
    if (onMe || level >= 3) {
      const d = document.createElement('div'); d.className = 'ct-hit' + (onMe ? ' me' : '');
      document.body.appendChild(d);
      d.animate([{ opacity: 0 }, { opacity: level >= 2 ? 1 : 0.6, offset: 0.15 }, { opacity: 0 }], { duration: 500 + level * 150, easing: 'ease-out' }).onfinish = () => d.remove();
    }
  }
  function events(evs, v, ctx, first, tvMode) {
    if (first) return;
    const A = K(), CT = C(), quiet = !tvMode && v.tvs && !v.isNarrator;
    evs.forEach(e => {
      if (e.type === 'night') { if (!quiet) A.sfx('howl', 0.7); }
      else if (e.type === 'dawn') {
        const st = v.strip; if (!st || quiet) return;
        const t0 = Date.now() - ((v.stripEl || 0) + (Date.now() - (v.receivedAt || Date.now()))), at = ms => Math.max(0, t0 + ms - Date.now());
        if (stopScore) stopScore(); const left = (st.ms - (v.stripEl || 0)) / 1000; if (A.score && left > 3) stopScore = A.score(left + 0.5, 0.8);
        st.panels.forEach(p => {
          const go = (f, extra) => setTimeout(f, at(p.at + (extra || 0)));
          if (p.b === 'prowl') go(() => A.sfx('peek', 0.5));
          else if (p.b === 'twist') go(() => A.sfx('miss', 0.7), 500);
          else if (p.b === 'chaos') { go(() => A.sfx('boing', 0.5), 60); BRAWL.fx.forEach((f, j) => go(() => { A.sfx(f, 0.55); if (j % 2 === 0) shake(1, false); }, BRAWL.t0 + j * BRAWL.gap)); go(() => A.sfx('explode', 0.35), BRAWL.t0 + 6 * BRAWL.gap); }
          else if (p.b === 'quiet' || p.b === 'false') go(() => A.sfx('rooster', 0.6), 300);
          else if (p.names) go(() => { A.sfx('thump', 0.9); A.sfx('ghost', 0.5); shake(p.names.length > 1 ? 3 : 2, p.names.indexOf(v.me) >= 0); if (p.names.indexOf(v.me) >= 0 && ctx && ctx.buzz) ctx.buzz([300, 100, 300]); }, 1300);
          else if (p.b === 'after') go(() => A.sfx('knock', 0.5));
        });
      }
      else if (e.type === 'day') { if (stopScore) { stopScore(); stopScore = null; } if (!quiet) A.sfx('rooster', 0.7); }
      else if (e.type === 'vote') { if (!quiet) A.sfx('gong', 0.6); if (ctx && ctx.buzz && v.alive) ctx.buzz([60]); }
      else if (e.type === 'voted') { if (tvMode) A.sfx('blip', 0.4); }
      else if (e.type === 'verdict') { if (!quiet || e.out === v.me) A.sfx(e.out ? 'thump' : 'miss', 0.8); if (e.out) { shake(2, e.out === v.me); if (e.out === v.me && ctx && ctx.buzz) ctx.buzz([300, 100, 300]); } }
      else if (e.type === 'shot') { A.sfx('flick', 0.8); setTimeout(() => A.sfx('thump', 0.9), 120); shake(2, e.who === v.me); if (e.who) CT && CT.splash('bust', '🏹 ' + esc(e.who), L('Thợ săn đã bắn', 'The hunter fired'), tvMode, 'mid', 'masoi/strip/end-hunter'); }
      else if (e.type === 'pin' && tvMode && e.on) A.sfx('knock', 0.3);
      else if (e.type === 'end') { // the stamp lands, then every card turns over one by one
        const wolves = e.winner === 'wolves';
        A.sfx(wolves ? 'howl' : 'gong', 0.9); setTimeout(() => { A.sfx(wolves ? 'gong' : 'win', 1); shake(3, false); }, 650);
        (v.players || []).forEach((p, i) => setTimeout(() => A.sfx('flip', 0.35), 1250 + i * 180));
        setTimeout(() => { CT && CT.confetti(wolves ? 70 : 140); if (!wolves) A.sfx('rooster', 0.5); }, 1500 + (v.players || []).length * 180);
        if (ctx && ctx.buzz) ctx.buzz([120, 60, 120, 60, 400]); }
      else if (e.type === 'ready' && v.isNarrator) A.sfx('blip', 0.4);
    });
  }

  /* ---------- clicks ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'ms-lang') { ms.lang = lang() === 'en' ? 'vi' : 'en'; try { localStorage.setItem('ms-lang', ms.lang); } catch (e) { /* none */ } ctx.render(); return; }
    if (a === 'ms-peek') { ms.peek = !ms.peek; K().sfx('flip', 0.7); ctx.render(); return; }
    if (a === 'ms-myrole') { ms.myrole = !ms.myrole; ms.peek = false; ctx.render(); return; }
    if (a === 'ms-guide') { ms.guide = !ms.guide; ctx.render(); return; }
    if (a === 'ms-replay') { if (v.isNarrator) { ctx.send({ type: 'replay', op: 'open' }); return; } ms.replay = true; ctx.render(); return; }
    if (a === 'ms-rp') { ctx.send({ type: 'replay', op: el.dataset.op }); return; }
    if (a === 'ms-replay-all') { ms.replayAt = 0; ctx.render(); return; }
    if (a === 'ms-replay-x') { ms.replay = false; if (v.replay && v.replay.open) ms.rpClosed = v.replay.openAt; ctx.render(); return; }
    if (a === 'ms-ready') { ctx.send({ type: 'ready' }); return; }
    if (a === 'ms-vote') { K().sfx('blip', 0.6); ctx.send({ type: 'vote', target: el.dataset.v }); return; }
    if (a === 'ms-ff') { const st = v.strip; if (!st) return; const el = stripEl(v), nx = st.panels.find(q => q.at > el + 60); if (nx) { ms.ff = ms.ff || {}; ms.ff[stripKey(v)] = (ms.ff[stripKey(v)] || 0) + nx.at - el + 1; K().sfx('flick', 0.4); ctx.render(); } return; }
    if (a === 'ms-ffall') { if (!v.strip) return; K().sfx('flick', 0.4); ctx.send({ type: 'ff' }); return; }
    if (a === 'ms-pin') { // the pin goes exactly where the finger touched the card
      if (Date.now() - (ms.noTap || 0) < 400) return;
      const r = el.getBoundingClientRect(), pt = ms.pt || {}, inside = pt.x >= r.left && pt.x <= r.right && pt.y >= r.top && pt.y <= r.bottom;
      const x = inside ? (pt.x - r.left) / r.width * 100 : 50, y = inside ? (pt.y - r.top) / r.height * 100 : 50;
      K().sfx('knock', 0.4); ctx.send({ type: 'pin', target: el.dataset.v, x: Math.round(x), y: Math.round(y) }); return;
    }
    if (a === 'ms-next') { K().sfx('flick', 0.5); ctx.send({ type: 'next' }); return; }
    if (a === 'ms-undo') { ctx.send({ type: 'back' }); return; }
    if (a === 'ms-seat') { ctx.send({ type: 'reseat', name: el.dataset.n, d: +el.dataset.d }); return; }
    if (a === 'ms-set') { K().sfx('blip', 0.5); ctx.send({ type: 'set', key: el.dataset.k, val: el.dataset.v || null }); return; }
    if (a === 'ms-heal') { ctx.send({ type: 'set', key: 'heal', val: el.dataset.v === '1' }); return; }
    if (a === 'ms-talk') { ctx.send({ type: 'talk', sec: +el.dataset.v }); return; }
    if (a === 'ms-talkadd') { ctx.send({ type: 'talk', add: 60 }); return; }
  }
  // the narrator's per-voter dropdown (votes for someone raising a hand)
  document.addEventListener('change', e => {
    const el = e.target; if (!el.matches || !el.matches('select[data-act="ms-vfor"]') || !ms.send) return;
    if (el.value) ms.send({ type: 'vote', voter: el.dataset.n, target: el.value });
  });

  /* ---------- lobby + rules ---------- */
  function lobbyOptsHTML(v, attr) {
    const o = v.msOpts || {}, CT = C(), names = v.claims || [], nar = names.indexOf(o.narrator) >= 0 ? o.narrator : v.host;
    const players = names.filter(n => n !== nar).length;
    const roles = players >= 4 && M() ? M().roleList({ msOpts: o }, players) : [];
    const cnt = roles.reduce((m, r) => (m[r] = (m[r] || 0) + 1, m), {});
    return '<div class="pk-opts ms-opts">' +
      '<div class="pk-opt"><span>' + L('Người dẫn truyện', 'Narrator') + '</span>' + names.map(n => '<button class="btn sm' + (n === nar ? '' : ' ghost') + '" ' + attr + '="gopts" data-arg="narrator|' + esc(n) + '">📖 ' + esc(n) + '</button>').join('') + '</div>' +
      deckHTML(v, attr, o, players, cnt) +
      CT.optsRow(v, attr, 'talk', L('Ban ngày (thảo luận)', 'Daytime (talk)'), [[0, L('Tắt', 'Off')], [60, '1′'], [120, '2′'], [180, '3′'], [300, '5′']], o) +
      CT.optsRow(v, attr, 'vote', L('Bị loại khi', 'Voted out with'), [['half', L('Quá bán', 'More than half')], ['most', L('Nhiều phiếu nhất', 'Most votes')]], o) +
      CT.optsRow(v, attr, 'reveal', L('Lộ vai khi chết', 'Reveal roles on death'), [[1, L('Có', 'Yes')], [0, L('Không', 'No')]], o) +
      CT.optsRow(v, attr, 'guardSelf', L('Bảo vệ tự bảo vệ', 'Bodyguard self-protect'), [[1, L('Được', 'Yes')], [0, L('Không', 'No')]], o) +
      CT.optsRow(v, attr, 'witchSelf', L('Phù thủy tự cứu', 'Witch self-heal'), [[1, L('Được', 'Yes')], [0, L('Không', 'No')]], o) +
      CT.optsRow(v, attr, 'deadSee', L('Người chết xem vai', 'The dead see roles'), [[0, L('Không', 'No')], [1, L('Có', 'Yes')]], o) +
      '<p class="ms-setup">' + (roles.length ? players + L(' người chơi: ', ' players: ') + Object.keys(cnt).map(r => (cnt[r] > 1 ? cnt[r] + ' ' : '') + ROLE[r].icon + ' ' + rname(r)).join(' · ') : L('Cần người dẫn truyện + ít nhất 4 người chơi.', 'Needs a narrator + at least 4 players.')) + '</p></div>';
  }
  /* The deck: every role as a card. Wolves have a counter (Auto scales with the table), specials switch in and out, villagers
     fill the rest. Roles still to come show greyed with their art, so the deck can grow without a new screen. */
  const SOON = [['cupid', 'Thần Tình Yêu', 'Cupid'], ['mayor', 'Trưởng Làng', 'Mayor'], ['elder', 'Già Làng', 'Elder'], ['cursed', 'Sói Nguyền', 'Cursed Wolf'], ['idiot', 'Thằng Ngốc', 'Village Idiot'], ['girl', 'Cô Bé', 'Little Girl'],
    ['cub', 'Sói Con', 'Wolf Cub'], ['wild', 'Đứa Trẻ Hoang', 'Wild Child'], ['white', 'Sói Trắng', 'White Wolf'], ['piper', 'Kẻ Thổi Sáo', 'Pied Piper'], ['fox', 'Con Cáo', 'Fox'], ['scapegoat', 'Kẻ Thế Mạng', 'Scapegoat']];
  function deckHTML(v, attr, o, players, cnt) {
    const auto = !o.wolves, w = cnt.wolf || (players >= 4 ? M().autoWolves(players) : 1), max = Math.max(1, Math.floor((Math.max(players, 4) - 1) / 2));
    const card = (r, name, sub, body, cls) => '<div class="ms-dc ' + (cls || '') + '"><span class="ms-dc-art"><img src="' + ART + 'role-' + r + '.webp' + AV + '" alt=""></span><b>' + name + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + body + '</div>';
    const wolves = card('wolf', rname('wolf'), auto ? L('tự động theo số người', 'auto by table size') : L('tự chọn', 'set by hand'),
      '<span class="ms-dc-n"><button class="mini-btn" ' + attr + '="gopts" data-arg="wolves|' + Math.max(1, w - 1) + '"' + (w > 1 ? '' : ' disabled') + ' aria-label="Fewer wolves">−</button><em>' + w + '</em>' +
      '<button class="mini-btn" ' + attr + '="gopts" data-arg="wolves|' + Math.min(6, max, w + 1) + '"' + (w < Math.min(6, max) ? '' : ' disabled') + ' aria-label="More wolves">+</button></span>' +
      (auto ? '' : '<button class="btn sm ghost" ' + attr + '="gopts" data-arg="wolves|0">' + L('Tự động', 'Auto') + '</button>'), 'on wolf');
    const specials = ['seer', 'guard', 'witch', 'hunter'].map(r => '<button class="ms-dc-b" ' + attr + '="gopts" data-arg="' + r + '|' + (o[r] ? 0 : 1) + '">' +
      card(r, rname(r), o[r] ? (cnt[r] ? L('trong bộ bài', 'in the deck') : L('bàn nhỏ: bỏ ra', 'table too small: left out')) : L('chạm để thêm', 'tap to add'), '<i class="ms-dc-t">' + (o[r] && cnt[r] ? '✓' : '+') + '</i>', o[r] && cnt[r] ? 'on' : 'off') + '</button>').join('');
    const villagers = card('villager', rname('villager'), L('phần còn lại', 'the rest'), '<span class="ms-dc-n"><em>' + (cnt.villager || 0) + '</em></span>', 'on');
    const soon = SOON.map(x => card(x[0], lang() === 'en' ? x[2] : x[1], L('sắp có', 'coming'), '', 'soon')).join('');
    return '<div class="ms-deck"><h4>' + L('Bộ bài', 'The deck') + '</h4><div class="ms-dgrid">' + wolves + specials + villagers + '</div><details class="ms-soon"><summary>' + L('Vai sắp có', 'Roles coming next') + ' (' + SOON.length + ')</summary><div class="ms-dgrid">' + soon + '</div></details></div>';
  }
  function rules() {
    return '<div class="pk-rules ms-rules"><img class="rules-cover" src="' + ART + 'cover.webp' + AV + '" alt="" onerror="this.remove()">' +
      '<p>' + L('<b>Ma Sói.</b> Một người làm <b>người dẫn truyện</b> (điện thoại đọc kịch bản cho họ và ghi chép hộ), những người còn lại nhận vai bí mật. Sói giả làm dân, dân phải tìm ra Sói.', '<b>Ma Sói (Werewolf).</b> One person is the <b>narrator</b> (their phone reads them the script and keeps the books); everyone else gets a secret role. The wolves pose as villagers; the village must find them.') + '</p>' +
      '<p>' + L('<b>Ban đêm</b> cả làng nhắm mắt. Người dẫn truyện gọi từng vai: Bảo Vệ, Ma Sói, Phù Thủy, Tiên Tri. Ai được gọi thì mở mắt và chỉ tay.', '<b>At night</b> everyone closes their eyes. The narrator calls each role: Bodyguard, Werewolves, Witch, Seer. Whoever is called opens their eyes and points.') + '</p>' +
      '<p>' + L('<b>Ban ngày</b> cả làng biết ai chết đêm qua (truyện tranh trên màn hình lớn), thảo luận rồi bỏ phiếu trên điện thoại. Nhiều phiếu nhất bị loại; hòa thì không ai.', '<b>By day</b> the village learns who died (a comic strip on the big screen), talks, then votes on their phones. Most votes is out; a tie is nobody.') + '</p>' +
      '<p>' + Object.keys(ROLE).map(r => ROLE[r].icon + ' <b>' + rname(r) + '</b>').join(' · ') + '</p>' +
      '<p>' + L('<b>Dân làng thắng</b> khi hết Sói. <b>Sói thắng</b> khi số Sói bằng số người còn lại.', '<b>The village wins</b> when every wolf is dead. <b>The wolves win</b> when they are as many as everyone else.') + '</p></div>';
  }

  window.MaSoiUI = {
    phone: (v, ctx) => { ms.send = ctx.send; return phone(v, ctx); }, phoneModal, onAct, tvHTML: v => { ms.render = ms.render || null; return tvHTML(v); },
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first, rr) => { if (rr) ms.render = rr; const L0 = ms.tvSeen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); ms.tvSeen = evs.length ? evs[evs.length - 1].seq : L0; },
    lobbyOptsHTML, rulesHTML: rules, ROLE,
    _sky: p => { SKY.fix = p; SKY.p = p; skyPaint(); } // tests: pin the clock
  };
})();
