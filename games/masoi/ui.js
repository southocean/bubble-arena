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
  const ART = 'art/masoi/', AV = '?v=1';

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
      vote: [L('Mọi người bỏ phiếu trên điện thoại. Người nhiều phiếu nhất sẽ bị loại.', 'Everyone, vote on your phone. Whoever gets the most votes is out.')],
      verdict: [verdictLine(v)],
      end: [v.winner === 'wolves' ? L('Ma sói thắng! Cả làng đã bị ăn thịt.', 'The werewolves win! The village is eaten.') : L('Dân làng thắng! Không còn con Sói nào.', 'The village wins! No werewolf is left.')]
    }[st] || [];
    return fake + '<ol class="ms-lines">' + S.map(x => '<li>' + x + '</li>').join('') + '</ol>';
  }
  function verdictLine(v) {
    const vd = v.verdict; if (!vd) return '';
    if (vd.out) return who(vd.out) + L(' bị dân làng loại với ', ' is voted out with ') + (vd.tally[vd.out] || 0) + L(' phiếu.', ' votes.') + (v.opts.reveal ? ' ' + esc(vd.out) + ': ' + rname((v.players.find(p => p.name === vd.out) || {}).role) : '');
    if (vd.tie) return L('Hòa phiếu giữa ', 'A tie between ') + list(vd.tie) + L(': không ai bị loại.', ': nobody is out.');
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
  function picker(v, key, filter, allowNone) {
    const cur = (v.n || {})[key];
    return '<div class="ms-pick">' + v.players.filter(p => p.alive).map(p => {
      const bad = filter && filter(p);
      return '<button class="ms-p' + (cur === p.name ? ' on' : '') + (bad ? ' off' : '') + '" data-act="ms-set" data-k="' + key + '" data-v="' + esc(p.name) + '"' + (bad ? ' disabled' : '') + '>' + K().av(p.name, 'sm') + '<b>' + esc(p.name) + '</b>' + tag(p.role) + '</button>';
    }).join('') + (allowNone ? '<button class="ms-p none' + (cur === null ? ' on' : '') + '" data-act="ms-set" data-k="' + key + '" data-v="">' + L('Không ai', 'Nobody') + '</button>' : '') + '</div>';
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
      const canHeal = v.potions.heal && n.wolf && (v.opts.witchSelf || (v.players.find(p => p.name === n.wolf) || {}).role !== 'witch');
      body = '<div class="ms-q"><span>' + L('Cứu ', 'Save ') + who(n.wolf || '?') + '?</span>' + (canHeal ? '<button class="btn sm' + (n.heal ? '' : ' ghost') + '" data-act="ms-heal" data-v="1">' + L('Có', 'Yes') + '</button><button class="btn sm' + (n.heal === false || n.heal === undefined ? '' : ' ghost') + '" data-act="ms-heal" data-v="0">' + L('Không', 'No') + '</button>' : '<small>' + (v.potions.heal ? L('không được tự cứu', 'cannot heal herself') : L('hết bình cứu', 'no heal left')) + '</small>') + '</div>' +
        (v.potions.poison ? '<div class="ms-q"><span>' + L('Bình độc:', 'Poison:') + '</span></div>' + picker(v, 'poison', p => p.role === 'witch', true) : '<p class="hint">' + L('Hết bình độc.', 'No poison left.') + '</p>');
    } else if (!v.fake && st === 'seer') {
      body = picker(v, 'seer', p => p.role === 'seer');
      if (n.seer) { const w = (v.players.find(p => p.name === n.seer) || {}).role === 'wolf'; body = '<div class="ms-sign ' + (w ? 'wolf' : 'not') + '">' + (w ? '🙂‍↕️ ' + L('GẬT ĐẦU: là Ma sói', 'NOD: a werewolf') : '🙂‍↔️ ' + L('LẮC ĐẦU: không phải Sói', 'SHAKE: not a werewolf')) + '</div>' + body; }
    } else if (st === 'hunter') body = picker(v, 'shot', p => p.name === v.hunter, true);
    else if (st === 'day') body = sunBar(v, ctx.receivedAt) + '<div class="ms-q">' + (v.talkMs != null ? '<button class="btn sm ghost" data-act="ms-talkadd">+1 ' + L('phút', 'min') + '</button><button class="btn sm ghost" data-act="ms-talk" data-v="0">' + L('Dừng giờ', 'Stop the clock') + '</button>'
      : [2, 3, 5].map(m => '<button class="btn sm ghost" data-act="ms-talk" data-v="' + m * 60 + '">☀️ ' + m + ' ' + L('phút', 'min') + '</button>').join('')) + '</div>';
    else if (st === 'vote') body = voteBoard(v, true);
    else if (st === 'verdict' || st === 'end') body = voteLines(v);
    if (st === 'end') body += endHTML(v);
    const err = v.stepErr && st !== 'deal' ? '<p class="ms-err">' + esc(v.stepErr) + '</p>' : '';
    return '<div class="ms-script">' + script(v) + '</div>' + body + err;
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

  /* ---------- the players' phones ---------- */
  function roleCard(v) {
    const r = v.role, R = ROLE[r] || {}, i = lang() === 'en' ? 1 : 0;
    if (!ms.peek) return '<button class="ms-card back" data-act="ms-peek"><span class="ms-cb"><img src="' + ART + 'back.webp' + AV + '" alt="" onerror="this.remove()"><i>🌕</i></span><b>' + L('Chạm để xem vai', 'Tap to see your role') + '</b><small>' + L('Đừng cho ai thấy', 'Keep it hidden') + '</small></button>';
    return '<div class="ms-card front t-' + R.team + '" data-act="ms-peek">' + rart(r, 'big') + '<h2>' + rname(r) + '<small>' + (i ? R.vi : R.en) + '</small></h2>' +
      '<p class="ms-team">' + (R.team === 'wolves' ? L('Phe Sói', 'Wolf team') : L('Phe Dân làng', 'Village team')) + '</p>' +
      (v.wolves && v.wolves.length ? '<p class="ms-mates">' + L('Đồng bọn: ', 'Your pack: ') + v.wolves.map(n => K().av(n, 'sm') + esc(n)).join(' ') + '</p>' : '') +
      '<div class="ms-how"><h4>' + L('Ban đêm', 'At night') + '</h4><p>' + R.do[i] + '</p><h4>' + L('Ban ngày', 'By day') + '</h4><p>' + R.day[i] + '</p>' +
      (r === 'guard' ? '<p class="dim">' + (v.opts.guardSelf ? L('Bạn được tự bảo vệ mình.', 'You may protect yourself.') : L('Bạn không được tự bảo vệ mình.', 'You may not protect yourself.')) + '</p>' : '') +
      (r === 'witch' ? '<p class="dim">' + (v.opts.witchSelf ? L('Bạn được tự cứu mình.', 'You may heal yourself.') : L('Bạn không được tự cứu mình.', 'You may not heal yourself.')) + '</p>' : '') +
      '</div><small class="ms-hide">' + L('Chạm để úp lại', 'Tap to hide') + '</small></div>';
  }
  function village(v, cls) {
    return '<div class="ms-vil ' + (cls || '') + '">' + v.players.map(p => '<div class="ms-v' + (p.alive ? '' : ' dead') + (p.name === v.me ? ' me' : '') + '">' + K().av(p.name, 'sm') + '<b>' + esc(p.name) + '</b>' + (p.alive ? (v.stage === 'vote' && p.voted ? '<i class="ms-voted">✓</i>' : '') : '<img class="ms-rip" src="' + ART + 'grave.webp' + AV + '" alt="dead">') + (p.role ? tag(p.role) : '') + '</div>').join('') + '</div>';
  }
  function playerBody(v, ctx) {
    const st = v.stage, me = v.players.find(p => p.name === v.me);
    if (st === 'deal') return roleCard(v);
    if (st === 'end') return endHTML(v) + village(v);
    if (me && !me.alive) return '<div class="ms-ghost">👻 <b>' + L('Bạn đã chết', 'You are dead') + '</b><small>' + L('Giữ im lặng nhé: người chết không được nói.', 'Stay quiet: the dead do not talk.') + '</small></div>' + village(v);
    if (isNight(st)) return '<div class="ms-night"><span>🌙</span><b>' + L('Đêm ', 'Night ') + v.night + '</b><p>' + L('Nhắm mắt lại. Mở mắt khi người dẫn truyện gọi vai của bạn.', 'Close your eyes. Open them only when the narrator calls your role.') + '</p></div>';
    let h = '';
    if (st === 'dawn') h += comic(v, false);
    if (st === 'vote') {
      h += '<p class="ms-vq">' + L('Bạn bầu loại ai?', 'Who do you vote out?') + '</p><div class="ms-pick">' + v.players.filter(p => p.alive && p.name !== v.me).map(p => '<button class="ms-p' + (v.myVote === p.name ? ' on' : '') + '" data-act="ms-vote" data-v="' + esc(p.name) + '">' + K().av(p.name, 'sm') + '<b>' + esc(p.name) + '</b>' + tag(p.role) + '</button>').join('') +
        '<button class="ms-p none' + (v.myVote === '-' ? ' on' : '') + '" data-act="ms-vote" data-v="-">' + L('Bỏ trắng', 'Skip') + '</button></div><p class="hint">' + v.votedN + '/' + v.voters + L(' đã bầu · đổi được đến khi đóng', ' voted · you can change it until it closes') + '</p>';
      return h;
    }
    if (st === 'verdict') h += (v.verdict && v.verdict.out ? '<img class="ms-scene" src="' + ART + 'voted-out.webp' + AV + '" alt="">' : '') + '<p class="ms-verdict">' + verdictLine(v) + '</p>' + voteLines(v);
    if (st === 'hunter') h += '<p class="ms-verdict">🏹 ' + who(v.hunter || '?') + L(' (Thợ săn) đang chọn người để bắn…', ' (the Hunter) is choosing who to shoot…') + '</p>';
    if (st === 'day') h += '<p class="ms-verdict">' + L('Thảo luận: ai là Ma sói?', 'Discuss: who are the werewolves?') + '</p>' + sunBar(v, ctx.receivedAt);
    return h + village(v);
  }

  /* ---------- the morning comic strip (same panels on every screen: picked from the game + day) ---------- */
  function seedOf(v) { let h = (v.game || 1) * 131 + (v.day || 1) * 7919; h = (h ^ (h >>> 7)) * 2654435761 >>> 0; return h; }
  function comic(v, tv) {
    const d = v.deaths || [], s = seedOf(v), o1 = 1 + s % 6, o2 = 1 + (o1 + 1 + (s >>> 5) % 5) % 6, end = d.length > 1 ? 'two' : d.length ? 'wolf-' + (1 + (s >>> 9) % 6) : ((s >>> 9) % 7 ? 'quiet-' + ((s >>> 9) % 7) : 'nobody'); // two at once: the two-doorsteps panel
    const key = v.game + ':' + v.day; if (!ms.comicSeen[key]) ms.comicSeen[key] = Date.now();
    const el = Date.now() - ms.comicSeen[key], STEP = 1800;
    const panel = (img, i, fallback, extra) => '<div class="ms-panel" style="animation-delay:' + (i * STEP - el) + 'ms"><img src="' + ART + 'strip/' + img + '.webp' + AV + '" alt="" onerror="this.remove()"><i>' + fallback + '</i>' + (extra || '') + '</div>';
    const names = d.length ? '<div class="ms-banner" style="animation-delay:' + (3 * STEP - el) + 'ms">' + d.map(esc).join(' · ') + (v.opts.reveal ? '<small>' + d.map(n => rname((v.players.find(p => p.name === n) || {}).role)).join(' · ') + '</small>' : '') + '</div>'
      : '<div class="ms-banner calm" style="animation-delay:' + (3 * STEP - el) + 'ms">' + L('Không ai chết', 'Nobody died') + '</div>';
    return '<div class="ms-comic' + (tv ? ' tv' : '') + '">' + panel('open-' + o1, 0, '🌕🏘️') + panel('open-' + o2, 1, '🐺👀') + panel(end.indexOf('quiet') === 0 ? end : 'end-' + end, 2, d.length ? '👻' : '🐓', names) + '</div>';
  }

  /* ---------- the end: who won, every role, and the replay ---------- */
  function endHTML(v) {
    const w = v.winner, teamOf = r => (ROLE[r] || {}).team;
    return '<div class="ms-end ' + w + '"><span class="ms-art big"><img src="' + ART + (w === 'wolves' ? 'win-wolves' : 'win-village') + '.webp' + AV + '" alt="" onerror="this.remove()"><i>' + (w === 'wolves' ? '🐺' : '🎉') + '</i></span><h2>' + (w === 'wolves' ? L('Ma Sói thắng!', 'The werewolves win!') : L('Dân Làng thắng!', 'The village wins!')) + '</h2>' +
      '<div class="ms-winners">' + v.players.filter(p => teamOf(p.role) === w).map(p => '<span class="ms-wn">' + K().av(p.name, 'sm') + esc(p.name) + ' ' + tag(p.role) + '</span>').join('') + '</div>' +
      '<button class="btn" data-act="ms-replay">▶ ' + L('Xem lại ván này', 'Replay the game') + '</button></div>';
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
      else if (e.k === 'seer') out.push({ t: '🔮 ' + L('Tiên tri xem ', 'The seer checked ') + who(e.who) + ': ' + (e.wolf ? L('là Sói!', 'a werewolf!') : L('không phải Sói', 'not a werewolf')) });
      else if (e.k === 'saved') out.push({ img: 'strip/end-' + (e.by === 'guard' ? 'guard' : 'witch'), t: '✨ ' + who(e.who) + L(' thoát chết nhờ ', ' survived thanks to the ') + (e.by === 'guard' ? rname('guard') : rname('witch')) });
      else if (e.k === 'dawn') out.push({ big: true, t: '☀️ ' + L('Ngày ', 'Day ') + e.day + (e.dead.length ? '' : ': ' + L('không ai chết đêm qua', 'nobody died last night')) });
      else if (e.k === 'death') out.push({ bad: true, img: { wolf: 'strip/end-wolf-' + (1 + (e.who.length + e.night) % 6), poison: 'strip/end-poison', hunter: 'strip/end-hunter', vote: 'voted-out' }[e.cause] || 'grave', t: '🪦 ' + who(e.who) + r(e.who) + ' ' + (cn[e.cause] || '') });
      else if (e.k === 'shot') out.push({ t: '🏹 ' + who(e.by) + L(' bắn ', ' shot ') + (e.who ? who(e.who) : L('không ai', 'nobody')) });
      else if (e.k === 'vote') out.push({ t: '🗳️ ' + Object.keys(e.votes).map(a => esc(a) + '→' + (e.votes[a] === '-' ? '∅' : esc(e.votes[a]))).join(', ') + (e.tie ? ' · ' + L('hòa phiếu', 'a tie') : '') });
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
      const lab = (NEXT[st] || ['Tiếp', 'Next'])[lang() === 'en' ? 1 : 0], ready = v.stage === 'deal' ? v.players.every(p => p.ready) : !v.stepErr;
      return '<div class="pk-btns cols2">' + left + '<button class="btn' + (ready ? ' pk-check' : ' ghost') + '" data-act="ms-next"' + (v.stepErr && st !== 'deal' ? ' disabled' : '') + '>' + lab + '</button></div>';
    }
    const me = v.players.find(p => p.name === v.me); if (!me) return '';
    const left = '<button class="btn ghost" data-act="ms-myrole">' + L('Vai của tôi', 'My role') + '</button>';
    let right = '<div class="pk-wait-row">' + (isNight(st) ? '🌙 ' + L('Đêm', 'Night') : '📖 ' + esc(v.narrator)) + '</div>';
    if (st === 'deal') { const done = me.ready; right = '<button class="btn' + (done ? ' ghost' : ' pk-check') + '" data-act="ms-ready"' + (done ? ' disabled' : '') + '>' + (done ? L('Đã xem ✓', 'Seen ✓') : L('Đã xem', 'Seen it')) + '</button>'; }
    else if (st === 'end') right = '<button class="btn" data-act="ms-replay">▶ ' + L('Xem lại', 'Replay') + '</button>';
    return '<div class="pk-btns cols2">' + left + right + '</div>';
  }
  function phoneModal(v) {
    if (v.replay && v.replay.open && ms.rpClosed !== v.replay.openAt) return replayHTML(v); // the narrator's replay: everyone follows
    if (ms.replay) return replayHTML(v);
    if (ms.myrole && v.role) return '<div class="modal-bg" data-act="ms-myrole"><div class="modal ms-mr">' + (ms.peek = true, roleCard(v)) + '</div></div>';
    if (ms.guide) return '<div class="modal-bg" data-act="ms-guide"><div class="modal"><h3>Ma Sói</h3>' + rules() + '<button class="btn ghost" data-act="ms-guide">' + L('Đóng', 'Close') + '</button></div></div>';
    return '';
  }

  /* ---------- big screen ---------- */
  function seatXY(i, n) { const a = (90 + i * 360 / n) * Math.PI / 180; return { x: 50 + 42 * Math.cos(a), y: 50 + 38 * Math.sin(a) }; }
  function tvHTML(v) {
    const n = v.players.length, night = dark(v.stage);
    const vdt = v.verdict && (v.stage === 'verdict' || v.stage === 'hunter') ? v.verdict.tally || {} : {};
    const seats = v.players.map((p, i) => { const q = seatXY(i, n); return '<div class="ms-seat' + (p.alive ? '' : ' dead') + (v.verdict && v.verdict.out === p.name && v.stage === 'verdict' ? ' out' : '') + '" style="left:' + q.x + '%;top:' + q.y + '%">' + (vdt[p.name] ? '<em class="ms-vc">' + vdt[p.name] + '</em>' : '') + K().av(p.name, 'lg') + '<span class="ms-plate"><b>' + esc(p.name) + '</b>' + (p.role ? tag(p.role) : '') + '</span>' + (p.alive ? (v.stage === 'vote' && p.voted ? '<i class="ms-voted">✓</i>' : '') : '<img class="ms-rip" src="' + ART + 'grave.webp' + AV + '" alt="dead">') + '</div>'; }).join('');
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
        const ang = Math.atan2(ey - cy, ex - cx), hx = ex + Math.cos(ang) * 2.4, hy = ey + Math.sin(ang) * 2.4, w = 1.7;
        const head = 'M' + hx.toFixed(2) + ' ' + hy.toFixed(2) + 'L' + (ex - Math.cos(ang) * 1.2 + Math.cos(ang + Math.PI / 2) * w).toFixed(2) + ' ' + (ey - Math.sin(ang) * 1.2 + Math.sin(ang + Math.PI / 2) * w).toFixed(2) + 'L' + (ex - Math.cos(ang) * 1.2 - Math.cos(ang + Math.PI / 2) * w).toFixed(2) + ' ' + (ey - Math.sin(ang) * 1.2 - Math.sin(ang + Math.PI / 2) * w).toFixed(2) + 'Z';
        const delay = k * 180;
        return '<g class="ms-vote" style="--d:' + delay + 'ms"><path class="edge" d="' + d + '"/><path class="rib" d="' + d + '"/><path class="head" d="' + head + '"/>' +
          '<g class="ballot"><animateMotion dur="0.9s" begin="' + (delay / 1000) + 's" fill="freeze" path="' + d + '"/><image href="' + ART + 'ballot.webp' + AV + '" x="-3.2" y="-3.2" width="6.4" height="6.4" preserveAspectRatio="none"/></g></g>';
      }).join('') + '</svg>';
    }
    let mid = '<div class="ms-tvmid">' + (v.stage === 'day' && v.talkTotal || v.stage === 'verdict' ? '' : '<span class="ms-big">' + (night ? '<img class="ms-sky" src="' + ART + 'sky-moon.webp' + AV + '" alt="">' : v.stage === 'end' ? (v.winner === 'wolves' ? '🐺' : '🎉') : v.stage === 'vote' ? '<img class="ms-sky" src="' + ART + 'sky-sunset.webp' + AV + '" alt="">' : '<img class="ms-sky" src="' + ART + 'sky-sun.webp' + AV + '" alt="">') + '</span>') + '<h2>' + (v.stage === 'deal' ? L('Mọi người xem vai…', 'Looking at the roles…') : night ? L('Đêm ', 'Night ') + v.night : v.stage === 'end' ? (v.winner === 'wolves' ? L('Ma Sói thắng!', 'The werewolves win!') : L('Dân Làng thắng!', 'The village wins!')) : L('Ngày ', 'Day ') + v.day) + '</h2>' +
      '<p>' + (night ? L('Cả làng đang ngủ…', 'The village sleeps…') : v.stage === 'vote' ? v.votedN + '/' + v.voters + L(' đã bầu', ' voted') : v.stage === 'verdict' ? (v.verdict && v.verdict.out ? '<img class="ms-scene tv" src="' + ART + 'voted-out.webp' + AV + '" alt="">' : '') + verdictLine(v) : v.stage === 'hunter' ? '🏹 ' + esc(v.hunter || '') + L(' chọn người để bắn…', ' picks who to shoot…') : v.stage === 'day' ? L('Ai là Ma sói?', 'Who are the werewolves?') : v.stage === 'dawn' ? L('Chuyện đêm qua…', 'Last night…') : '') + '</p>' +
      (v.talkMs != null && v.stage === 'day' ? '<p class="ms-talk">🌇 ' + L('Bỏ phiếu sau ', 'Vote in ') + '<b class="secs" data-end="' + (v.receivedAt + v.talkMs) + '">' + Math.ceil(v.talkMs / 1000) + 's</b></p>' : '') + '</div>';
    if (v.stage === 'dawn') mid = comic(v, true);
    if (v.stage === 'end') mid = '<div class="ms-tvend">' + endHTML(v) + '</div>';
    const dim = ['dawn', 'verdict', 'hunter', 'end'].indexOf(v.stage) >= 0;
    // the sun crosses the sky over the talk time; the village turns golden, then dusky (continues across re-renders)
    let sky = '';
    if (v.stage === 'day' && v.talkMs != null && v.talkTotal) {
      const el = v.talkTotal - v.talkMs + (Date.now() - (v.receivedAt || Date.now())), anim = 'animation-duration:' + v.talkTotal + 'ms;animation-delay:-' + Math.max(0, Math.round(el)) + 'ms';
      sky = '<div class="ms-dusk" style="' + anim + '"></div><div class="ms-sunx" style="' + anim + '"><div class="ms-suny" style="' + anim + '"><img src="' + ART + 'sky-sun.webp' + AV + '" alt=""></div></div>';
    } else if (v.stage === 'vote' || v.stage === 'verdict') sky = '<div class="ms-dusk set"></div>';
    return '<main class="ms-tv ' + (night ? 'is-night' : 'is-day') + (dim ? ' dim' : '') + '">' + sky + '<div class="ms-square">' + seats + lines + mid + '</div>' + (v.replay && v.replay.open ? replayHTML(v, true) : '') + '</main>';
  }

  /* ---------- sounds and moments ---------- */
  function events(evs, v, ctx, first, tvMode) {
    if (first) return;
    const A = K(), CT = C(), quiet = !tvMode && v.tvs && !v.isNarrator;
    evs.forEach(e => {
      if (e.type === 'night') { if (!quiet) A.sfx('howl', 0.7); }
      else if (e.type === 'dawn') {
        if (!quiet) A.sfx('peek', 0.6);
        // the names appear on the last panel of the strip: that is the hit
        if (e.dead.length) setTimeout(() => { if (!quiet) A.sfx('explode', 0.35); CT && CT.shake(e.dead.length > 1 ? 3 : 2, e.dead.indexOf(v.me) >= 0); if (e.dead.indexOf(v.me) >= 0 && ctx && ctx.buzz) ctx.buzz([300, 100, 300]); }, 3 * 1800 + 200);
      }
      else if (e.type === 'day') { if (!quiet) A.sfx('rooster', 0.7); }
      else if (e.type === 'vote') { if (!quiet) A.sfx('gong', 0.6); if (ctx && ctx.buzz && v.alive) ctx.buzz([60]); }
      else if (e.type === 'voted') { if (tvMode) A.sfx('blip', 0.4); }
      else if (e.type === 'verdict') { if (!quiet || e.out === v.me) A.sfx(e.out ? 'thump' : 'miss', 0.8); if (e.out) { CT && CT.shake(2, e.out === v.me); CT && CT.splash('bust', esc(e.out) + L(' bị loại', ' is out'), e.role ? rname(e.role) : '', tvMode, 'big'); } }
      else if (e.type === 'shot') { A.sfx('flick', 0.8); setTimeout(() => A.sfx('thump', 0.9), 120); CT && CT.shake(2, e.who === v.me); if (e.who) CT && CT.splash('bust', '🏹 ' + esc(e.who), e.role ? rname(e.role) : '', tvMode, 'mid'); }
      else if (e.type === 'end') { A.sfx('win', 1); CT && CT.confetti(e.winner === 'wolves' ? 40 : 110); CT && CT.shake(2, false); }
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
    lobbyOptsHTML, rulesHTML: rules, ROLE
  };
})();
