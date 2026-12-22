/* Nhà Ma: the phone and the big screen. Vietnamese only (NAM-NGU §1b).
   An old villa at night. Everyone starts in the Sảnh; rooms open where you step; an omen may wake the ghost.
   Phone (one screen, no scrolling):
     top    before the haunt: the three omens (lit once found); at the haunt: the race, nhang sticks vs hồn wisps (and
            the rooster when dawn is near); Luật;
     seats  the others: their hero, name, Sức / Tâm, what they carry (the possessed one shows the mask);
     house  the 4×3 plan: open rooms with their name, the dark (lit where you can step), every hero's token, the ghost;
            the altar burns the nhang; the moment plays over the house (the room and its card, the haunt dice, the haunt,
            the duels, the prayer);
     mine   your hero, Sức and Tâm on their tracks (skull to lotus), your hero's knack and what you carry (the ghost's
            player sees the ghost instead);
     row    ✋ Xong in the fixed left slot; on the right the status, or 🙏 Cúng / ⚔️ Đánh / 👻 Vồ.
   Big screen: the house big in the middle, the heroes down both sides with their stat tracks, the race on top; the same
   moments, staged bigger. End: the race fills in, the story of the night rolls in. The shell routes data-act="nh-…". */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const N = () => window.NhaMa || {};
  const ART = 'art/nhama/', AV = '?v=1';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const nh = { guide: false, render: null, rerender: null, seen: 0, born: {}, ctx: null };
  const since = (v, ago) => Date.now() - ((v.receivedAt || Date.now()) - (ago || 0));
  const born = (key, v, ago) => { const b = nh.born; if (!(key in b)) { b[key] = Math.max(0, since(v, ago)); const ks = Object.keys(b); if (ks.length > 80) delete b[ks[0]]; } return b[key]; };
  const dl = ms => 'animation-delay:' + Math.round(ms) + 'ms';
  const img = (f, cls) => '<img class="' + (cls || '') + '" src="' + ART + f + '.webp' + AV + '" alt="" draggable="false">';
  const meOf = v => v.players.find(p => p.name === v.me);
  const pOf = (v, n) => v.players.find(p => p.name === n);
  const who = (v, n) => n === v.me ? 'Bạn' : esc(n);
  const HERO = { doctor: 'Bác sĩ', grandma: 'Bà nội', kid: 'Nhóc', monk: 'Sư thầy', photographer: 'Thợ ảnh', student: 'Học sinh' };
  const KNACK = { doctor: 'Đầu lượt: +1&nbsp;💪 cả&nbsp;phòng', grandma: 'Cúng: +1 xúc&nbsp;xắc', kid: 'Đi được 3&nbsp;phòng', monk: 'Đấu ma bằng&nbsp;🙏', photographer: 'Đấu ma: +1 xúc&nbsp;xắc', student: 'Thua đấu: mất tối&nbsp;đa 1&nbsp;💪' };
  const ROOM = { hall: 'Sảnh', altar: 'Bàn thờ', bedroom: 'Phòng ngủ', bathroom: 'Phòng tắm', kitchen: 'Bếp', library: 'Thư phòng', attic: 'Gác xép', garden: 'Sân vườn', well: 'Giếng', stairs: 'Cầu thang' };
  const CARD = { flashlight: ['Đèn pin', 'Đấu ma +1 xúc xắc'], talisman: ['Lá bùa', 'Cúng +1 xúc xắc'], key: ['Chìa khoá', 'Đi thêm 1 phòng'],
    bell: ['Chuông đồng', 'Cúng +1 xúc xắc'], doll: ['Búp bê', 'Bị bắt: búp bê chịu thay, 1 lần'], mirror: ['Gương vỡ', 'Ma vồ: gương phản lại, 1 lần'] };
  const ARTOF = { flashlight: 'item-flashlight', talisman: 'item-talisman', key: 'item-key', bell: 'omen-bell', doll: 'omen-doll', mirror: 'omen-mirror' };
  const EVT = { steps: ['Tiếng bước chân', 'Có ai đi sau lưng…'], hand: ['Bàn tay lạnh', 'Một bàn tay đặt lên vai.'], door: ['Cửa đóng sập', 'Gồng sức đẩy cửa ra!'],
    floor: ['Sàn mục', 'Ván sàn kêu răng rắc…'], cry: ['Tiếng khóc', 'Tiếng ai khóc dưới giếng.'], candle: ['Nến tự thắp', 'Ấm lòng hẳn.'], che: ['Chén chè cúng', 'Ăn vụng một chén.'], wind: ['Gió lạnh', 'Cả nhóm rùng mình.'] };
  const ST = { str: '💪', tam: '🙏' };
  const heroImg = (p, cls) => p && p.traitor ? img('mask', cls) : img('hero-' + (p && p.hero || 'student'), cls);

  /* ---------- dice ---------- */
  // a die: the dark-wood face with 0, 1 or 2 dots; it tumbles in, then shows its dots
  const die = (d, i, t0, cls) => '<i class="nh-die d' + d + ' ' + (cls || '') + '" style="--dd:' + Math.round(t0 + i * 90) + 'ms">' + img('die-blank', 'nh-dimg') + '<b></b><b></b></i>';
  const dice = (list, t0, cls) => '<span class="nh-dice n' + Math.min(list.length, 10) + ' ' + (cls || '') + '">' + list.map((d, i) => die(d, i, t0)).join('') + '</span>';
  const sum = a => a.reduce((x, y) => x + y, 0);

  /* ---------- stat tracks: skull (0) to lotus (8) ---------- */
  function track(val, k, vert, hot) {
    const nums = Array.from({ length: 8 }, (_, i) => '<i style="--nhp:' + (i + 1) + '"' + (i + 1 === val ? ' class="on"' : '') + '>' + (i + 1) + '</i>').join('');
    return '<span class="nh-trk ' + k + (vert ? ' v' : '') + (val <= 0 ? ' dead' : '') + (hot ? ' hot' : '') + '" aria-label="' + (k === 'str' ? 'Sức ' : 'Tâm ') + val + '"><span class="nh-trkin">' + img('stat-track', 'nh-trkimg') + nums + '</span></span>';
  }

  /* ---------- top: omens, or the race ---------- */
  const sticks = (n, of, cls) => '<span class="nh-stks ' + (cls || '') + '">' + Array.from({ length: of }, (_, i) => '<i class="nh-stk' + (i < n ? ' on' : '') + '" data-key="sk' + i + (i < n ? 'on' : '') + '"></i>').join('') + '</span>';
  const wisps = (n, of, cls) => '<span class="nh-wsps ' + (cls || '') + '">' + Array.from({ length: of }, (_, i) => '<i class="nh-wsp' + (i < n ? ' on' : '') + '" data-key="ws' + i + (i < n ? 'on' : '') + '"></i>').join('') + '</span>';
  function top(v, tv) {
    let h = '<div class="nh-top' + (tv ? ' tv' : '') + '">';
    if (!v.haunt) {
      // the dread meter: the omens found so far glow, the rest are empty slots; then what the next omen's dice must beat
      const n = v.omens.length, next = n >= 2 ? 'chắc chắn' : '≤' + (2 + 2 * (n + 1));
      const woke = v.mo && v.mo.type === 'roll' && v.mo.hit && v.mo.found === n; // this roll woke it: no "next omen" any more
      h += '<span class="nh-chip nh-om' + (n ? ' d' + n : '') + '"><small>Điềm</small>' + [0, 1, 2].map(i => i < n
        ? '<i class="nh-omi on" data-key="om-' + v.omens[i] + '">' + img(ARTOF[v.omens[i]]) + '</i>' : '<i class="nh-omi slot" data-key="om-s' + i + '"></i>').join('') +
        (woke ? '' : '<em class="nh-omn" title="Điềm tới: ' + next + ' là ma ám">🎲' + next + '</em>') + '</span>' +
        '<span class="nh-chip nh-rooms"><small>' + (tv ? 'Phòng tối' : 'Tối') + '</small><b>' + v.left + '</b></span>';
    } else {
      // the race: the heroes' incense (gold) against the ghost's souls (red); the rooster counts the rounds to dawn
      const left = Math.max(0, v.dawn - v.hauntRound);
      h += '<span class="nh-chip nh-inc" title="Nhang: ' + v.incense + '/' + v.needI + '"><small>🕯️' + (tv ? ' Nhang' : '') + '</small>' + sticks(v.incense, v.needI) + (tv ? '<b>' + v.incense + '<em>/' + v.needI + '</em></b>' : '') + '</span>' +
        '<span class="nh-chip nh-soul" title="Hồn: ' + v.souls + '/' + v.needS + '"><small>👻' + (tv ? ' Hồn' : '') + '</small>' + wisps(v.souls, v.needS) + (tv ? '<b>' + v.souls + '<em>/' + v.needS + '</em></b>' : '') + '</span>' +
        '<span class="nh-chip nh-dawn' + (left <= 3 ? ' near' : '') + '" title="Gà gáy: còn ' + left + ' vòng"><small>🐓' + (tv ? ' Gà gáy: còn' : '') + '</small><b>' + left + '</b><small>vòng</small></span>';
    }
    return h + (tv ? '' : '<button class="pk-guide-btn nh-guide" data-act="nh-guide" aria-label="Luật">Luật</button>') + '</div>';
  }

  /* ---------- seats ---------- */
  function items(list, cls) { return list.length ? '<span class="nh-its n' + Math.min(list.length, 3) + ' ' + (cls || '') + '">' + list.map(c => '<i data-key="it-' + c + '">' + img(ARTOF[c]) + '</i>').join('') + '</span>' : '<span class="nh-its none ' + (cls || '') + '"></span>'; }
  function seat(v, p, tv) {
    const turn = v.turn === p.name && v.phase === 'play', ghost = p.traitor;
    const mo = v.mo, hit = mo && (mo.type === 'attack' || mo.type === 'duel') && mo.duels.some(d => d.who === p.name);
    const nums = '<span class="nh-sst"><b class="s' + (p.str <= 1 ? ' low' : '') + '">💪' + p.str + '</b><b class="t">🙏' + p.tam + '</b></span>';
    const stats = ghost ? '<span class="nh-sst g">Ma</span>' : nums;
    // the possessed one: the hero's face cracks into the mask while the haunt plays
    const hm = ghost && v.mo && v.mo.type === 'haunt' && v.mo.who === p.name, hel = hm ? born('hs' + v.game + '-' + v.mo.id + (tv ? 't' : ''), v, v.moAgo) : 0;
    const face = hm ? '<span class="nh-sb nh-unmask" style="--hel:' + Math.round(-hel) + 'ms">' + img('hero-' + p.hero, 'nh-sbi nh-uh') + img('mask', 'nh-sbi nh-um') + '</span>' : '<span class="nh-sb">' + heroImg(p, 'nh-sbi') + '</span>';
    if (ghost) {
      const g = v.ghost || {}, room = tv && g.pos != null && v.tiles[g.pos] ? ROOM[v.tiles[g.pos]] : '';
      const pic = hm ? '<span class="nh-sb nh-unmask" style="--hel:' + Math.round(-hel) + 'ms">' + img('hero-' + p.hero, 'nh-sbi nh-uh') + img('ghost-lurk', 'nh-sbi nh-um') + '</span>'
        : '<span class="nh-sb">' + img('ghost-lurk', 'nh-sbi') + (g.stun ? '<em class="nh-gstun">💫</em>' : '') + '</span>';
      return '<div class="nh-seat ghost gs' + (turn ? ' turn' : '') + (g.stun ? ' stun' : '') + (tv ? ' tvg' : '') + '" data-zone="' + esc(p.name) + '" data-key="st-' + esc(p.name) + '-g">' + pic +
        '<span class="nh-sn"><b>' + esc(p.name) + (tv ? ' <small>bị nhập</small>' : '') + '</b>' + (!tv && g.stun ? '<i class="nh-groom">💫 choáng</i>' : '') + (room ? '<i class="nh-groom">📍' + room + '</i>' : '') + '</span>' +
        (tv ? '<span class="nh-gdice">🎲 ' + (N().GHOST_DICE || 4) + ' xúc xắc · bay 2 phòng</span>' : '') + '</div>';
    }
    return '<div class="nh-seat' + (turn ? ' turn' : '') + (ghost ? ' ghost' : '') + (hit ? ' hit' : '') + (p.name === v.me ? ' me' : '') + '" data-zone="' + esc(p.name) + '" data-key="st-' + esc(p.name) + (ghost ? '-g' : '') + '">' +
      face + '<span class="nh-sn"><b>' + esc(p.name) + '</b>' + (tv ? '<small>' + (ghost ? 'bị nhập' : HERO[p.hero]) + '</small>' : '') + '</span>' +
      stats + (ghost ? '' : items(p.items)) + '</div>';
  }

  /* ---------- the table until the dice land ----------
     The engine applies a moment when it starts; mo.before holds the table as it was. Until each result shows (the card,
     the prayer total, each duel's verdict) the screens draw the old numbers, then switch: the top chips, the altar sticks,
     the tracks, the seats and the tokens all change on the beat. A timer re-renders at each switch. */
  function revealAt(v) {
    const mo = v.mo; if (!mo || !mo.before) return null;
    if (mo.type === 'room') { if (mo.card !== 'event') return { all: 900 }; return { all: mo.dice ? 700 + mo.dice.length * 90 + 650 : 700 }; }
    if (mo.type === 'pray') return { all: 600 + mo.dice.length * 90 + 700 };
    if (mo.type === 'attack' || mo.type === 'duel') return { duels: mo.duels.map((d, i) => (mo.type === 'attack' ? ATK0 : 500) + i * (N().ATTACK_PER || 1400) + 1000) };
    return null;
  }
  const wakes = {};
  function wake(at, tv) { // one re-render per switch time
    const k = (tv ? 't' : 'p') + Math.round(at / 50); if (wakes[k]) return;
    wakes[k] = setTimeout(() => { delete wakes[k]; const f = tv ? nh.rerender : nh.render; if (f) f(); }, Math.max(0, at - Date.now()) + 30);
  }
  function shown(v, tv) {
    if (v.phase === 'play' && v.mo && !v.haunt) { // an omen: the dread meter lights only when its haunt roll lands
      const mo = v.mo, el = since(v, v.moAgo);
      if (mo.type === 'room' && mo.card === 'omen' && mo.before) { v = Object.assign({}, v, { omens: mo.before.omens.slice() }); }
      else if (mo.type === 'roll') { const at = 600 + mo.dice.length * 90 + 700; if (el < at) { wake(Date.now() - el + at, tv); v = Object.assign({}, v, { omens: v.omens.slice(0, -1) }); } }
    }
    const ra = revealAt(v); if (!ra || v.phase !== 'play') return v;
    const mo = v.mo, B = mo.before, el = since(v, v.moAgo), t0 = Date.now() - el, out = Object.assign({}, v);
    const back = (n, keepPos) => { const b = B.heroes[n]; if (!b) return; out.players = out.players.map(p => p.name === n ? Object.assign({}, p, { str: b.str, tam: b.tam, items: b.items.slice() }, keepPos ? {} : { pos: b.pos }) : p); };
    if (ra.all != null) {
      if (el >= ra.all) return v;
      wake(t0 + ra.all, tv);
      Object.keys(B.heroes).forEach(n => back(n, true));
      out.incense = B.incense; if (!(mo.card === 'omen' && !v.haunt)) out.omens = B.omens.slice();
      return out;
    }
    let caught = 0, stunned = false, pend = false;
    mo.duels.forEach((d, i) => {
      if (el >= ra.duels[i]) { if (d.caught) caught++; if (d.heroWin) stunned = true; return; }
      pend = true; wake(t0 + ra.duels[i], tv); back(d.who, false);
    });
    if (!pend) return v;
    out.souls = Math.min(v.souls, B.souls + caught);
    if (B.ghost && v.ghost && !stunned) out.ghost = Object.assign({}, v.ghost, { stun: B.ghost.stun });
    return out;
  }

  /* ---------- the house ---------- */
  // the ghost pulses on its tile right after the haunt plate (the delay is fixed at first sight, so re-renders keep it)
  function wokeDelay(v, tv) {
    const HM = N().HAUNT_MS || 6000, k = 'wk' + v.game + (tv ? 't' : 'p');
    if (v.mo && v.mo.type === 'haunt') { const b = born(k, v, v.moAgo); if (!nh[k]) nh[k] = Date.now() - since(v, v.moAgo); return Math.round(HM - b) || 1; }
    if (nh[k] && Date.now() - nh[k] < HM + 2600 && k in nh.born) return Math.round(HM - nh.born[k]) || 1;
    return 0;
  }
  function cellHas(v, c, r) { return v.cells.some(x => x[0] === c && x[1] === r); }
  function house(v, tv) {
    const tg = {}; (v.can ? v.can.go : []).forEach(t => { tg[t.c] = t; });
    const ghostTurn = v.haunt && v.turn === v.traitor;
    const near = i => (N().ADJ || [])[i] ? N().ADJ[i].some(j => v.tiles[j]) : false;
    const toks = {};
    v.players.forEach(p => { if (p.traitor || p.pos == null) return; (toks[p.pos] = toks[p.pos] || []).push(p); });
    const altar = v.tiles.indexOf('altar'), woke = wokeDelay(v, tv);
    let h = '<div class="nh-house' + (tv ? ' tv' : '') + (v.can && v.can.go.length ? ' picking' : '') + (ghostTurn ? ' gturn' : '') + (v.haunt ? ' hnt' : '') + '" data-src="house">';
    v.cells.forEach(([c, r], i) => {
      const t = v.tiles[i], T = tg[i], cur = v.turn && pOf(v, v.turn), here = toks[i] || [];
      const prey = ghostTurn && T && here.length && v.turn === v.me;
      const cls = 'nh-cell' + (t ? ' open' : near(i) ? ' dark' : ' far') + (T ? ' tgt' + (T.dark ? ' tdark' : '') : '') + (prey ? ' prey' : '') + (v.ghost && v.ghost.pos === i ? ' haunted' : '');
      const walls = t ? [[0, -1, 'n'], [1, 0, 'e'], [0, 1, 's'], [-1, 0, 'w']].filter(([dc, dr]) => !cellHas(v, c + dc, r + dr)).map(x => '<i class="nh-wall ' + x[2] + '"></i>').join('') : '';
      const nb = t ? born('tile' + v.game + '-' + i + (tv ? 't' : ''), v, v.mo && v.mo.type === 'room' && v.mo.c === i ? v.moAgo : 99999) : 0;
      h += '<div class="' + cls + '" style="grid-column:' + (c + 1) + ';grid-row:' + (r + 1) + '"' + (T ? ' data-act="nh-go" data-c="' + i + '"' : '') + ' data-key="cell' + i + (t ? '-' + t : '-d') + '">' +
        (t ? '<span class="nh-tile" style="' + dl(-nb) + '">' + img('room-' + t, 'nh-timg') + walls + '<b class="nh-rn">' + ROOM[t] + '</b></span>' : '<span class="nh-fog">' + (T ? '<b>?</b>' : '') + '</span>') +
        (prey ? '<i class="nh-claw" aria-hidden="true"></i>' : '') + (v.haunt && i === altar ? sticks(v.incense, v.needI, 'alt') : '') +
        '<span class="nh-toks n' + here.length + '">' + here.map(p => '<i class="nh-tok' + (v.turn === p.name && v.phase === 'play' ? ' cur' : '') + (p.name === v.me ? ' me' : '') + '" data-k="tk-' + esc(p.name) + '" title="' + esc(p.name) + '">' + img('hero-' + p.hero, 'nh-toki') +
          (v.haunt ? '<b class="nh-tb' + (p.str <= 1 ? ' low' : '') + '">' + p.str + '</b>' + (p.items.indexOf('mirror') >= 0 ? '<em class="nh-ti">' + img('omen-mirror') + '</em>' : p.items.indexOf('doll') >= 0 ? '<em class="nh-ti">' + img('omen-doll') + '</em>' : '') : '') + '</i>').join('') + '</span>' +
        (v.ghost && v.ghost.pos === i ? '<i class="nh-gtok' + (v.ghost.stun ? ' stun' : '') + (ghostTurn ? ' cur' : '') + (woke ? ' woke' : '') + '"' + (woke ? ' style="--wd:' + woke + 'ms"' : '') + ' data-k="tk-ghost">' + img('ghost-lurk', 'nh-gtoki') + (v.ghost.stun ? '<em>💫</em>' : '<b class="nh-gd">🎲' + (N().GHOST_DICE || 4) + '</b>') + '</i>' : '') +
        '</div>';
    });
    return h + (tv ? '' : '<i class="fab-spot nh-fab" aria-hidden="true"></i>') + '</div>';
  }

  /* ---------- the moment over the house ---------- */
  const ATK0 = 1300; // the attack plate waits ~600 ms so the ghost's swoop shows first
  function cardFace(kind, inner, cls) { return '<div class="nh-card k-' + kind + ' ' + (cls || '') + '">' + inner + '</div>'; }
  const kindName = { item: 'Đồ vật', omen: 'Điềm gở', event: 'Biến cố' };
  function moment(v, tv) {
    const mo = v.mo; if (!mo) return '';
    const T2 = tv ? 't' : '', el = born('mo' + v.game + '-' + mo.id + T2, v, v.moAgo), base = 'nh-mo nh-plate m-' + mo.type;
    const open = '<div class="' + base + '" data-key="mo' + mo.id + T2 + '" style="--el:' + Math.round(-el) + 'ms">';
    const head = n => '<p class="nh-mwho">' + heroImg(pOf(v, n), 'nh-mwi') + '<span><b>' + who(v, n) + '</b></span></p>';
    if (mo.type === 'room') {
      let face = '';
      if (mo.card === 'item' || mo.card === 'omen') face = cardFace(mo.card, '<small>' + kindName[mo.card] + '</small>' + img(ARTOF[mo.got], 'nh-cart') + '<b>' + CARD[mo.got][0] + '</b><em>' + CARD[mo.got][1] + '</em>' +
        (mo.card === 'omen' && !v.haunt ? '<span class="nh-cdread">🎲 Gieo xúc xắc ma ám…</span>' : ''));
      else if (mo.card === 'event') {
        const E = EVT[mo.got], ev = (N().EVENTS || []).find(x => x.id === mo.got) || {};
        let res = '';
        if (ev.stat) res = dice(mo.dice || [], 700) + '<em class="nh-res ' + (mo.ok ? 'ok' : 'bad') + '" style="' + dl(700 + (mo.dice || []).length * 90 + 650 - el) + '">' + (mo.ok ? '✓ ' : '✗ ') + sum(mo.dice || []) + '/' + mo.need + ' · ' + (mo.delta ? (mo.delta > 0 ? '+' : '−') + Math.abs(mo.delta) + ST[ev.stat] : mo.ok ? 'Bình tĩnh' : 'Không sao') + '</em>';
        else if (ev.gift) res = '<em class="nh-res ok">+1' + ST[ev.gift] + '</em>';
        else if (ev.all) res = '<em class="nh-res bad">Cả nhóm −1🙏</em>';
        face = cardFace('event', '<small>' + kindName.event + '</small><b>' + E[0] + '</b><i class="nh-etxt">' + E[1] + '</i>' + (ev.stat ? '<i class="nh-etest">' + ST[ev.stat] + ' cần ' + ev.need + '</i>' : '') + res, ev.stat ? 'test' : '');
      }
      return open + '<div class="nh-mroom"><span class="nh-mtile">' + img('room-' + mo.room, '') + '<b class="nh-rn">' + ROOM[mo.room] + '</b></span>' + head(mo.who) + '</div>' + face + '</div>';
    }
    if (mo.type === 'roll') {
      const t = sum(mo.dice), at = 600 + 6 * 90 + 700;
      return open + head(mo.who) + '<p class="nh-mt">Xúc xắc ma ám</p><p class="nh-msub">' + (mo.max == null ? 'Điềm thứ 3: ma ám chắc chắn' : 'Từ ' + mo.max + ' trở xuống là ma ám') + '</p>' + dice(mo.dice, 600) +
        '<p class="nh-rollres ' + (mo.hit ? 'hit' : 'calm') + '" style="' + dl(at - el) + '"><b>' + t + '</b>' + (mo.hit ? 'Ma ám!' : 'Yên… lúc này') + '</p></div>';
    }
    if (mo.type === 'haunt') {
      // the possessed one's own moment: their face cracks into the mask, then their goal in the first person
      const p = pOf(v, mo.who) || {}, me = mo.who === v.me && !tv;
      const face = '<span class="nh-hface">' + img('hero-' + (p.hero || 'student'), 'nh-hh') + '<i class="nh-crack"></i>' + img('mask', 'nh-hm') + '</span>';
      const line = me ? '<p class="nh-hwho">Con ma nhập vào <b>bạn</b></p><p class="nh-hgoal me">Bắt <b>' + v.needS + ' hồn</b> trước khi họ thắp đủ ' + v.needI + ' nhang</p>'
        : '<p class="nh-hwho"><b>' + esc(mo.who) + '</b> bị nhập</p><p class="nh-hgoal">Thắp <b>' + v.needI + ' nhang</b> ở Bàn thờ trước khi ma bắt ' + v.needS + ' hồn</p>';
      return open + '<span class="nh-burst">' + img('fx-haunt') + '</span><p class="nh-htitle">MA ÁM!</p>' + face + line + '</div>';
    }
    if (mo.type === 'attack' || mo.type === 'duel') {
      const rows = mo.duels.map((d, i) => {
        const t0 = (mo.type === 'attack' ? ATK0 : 500) + i * (N().ATTACK_PER || 1400), p = pOf(v, d.who), res = d.mirror ? ['win', 'Gương phản!'] : d.caught ? ['dead', 'Bị bắt!'] : d.doll ? ['save', 'Búp bê thế mạng'] : d.heroWin ? ['win', 'Ma choáng!'] : d.tie ? ['tie', 'Hoà'] : ['hurt', '−' + d.loss + '💪'];
        return '<li class="nh-du r-' + res[0] + '" style="' + dl(t0 - el) + '">' + heroImg(p, 'nh-dui') + '<span class="nh-dun">' + who(v, d.who) + '</span>' +
          (d.mirror ? '<span class="nh-mir">' + img('omen-mirror') + '</span>' : dice(d.heroDice, t0 + 100, 'h') + '<b class="nh-dut">' + d.hero + (p && p.hero === 'monk' ? '<small class="nh-dmk" title="Đấu bằng Tâm">🙏</small>' : '') + '</b>') + '<i class="nh-vs">vs</i><b class="nh-dut g">' + d.ghost + '</b>' + (d.mirror ? '' : dice(d.ghostDice, t0 + 100, 'g')) +
          '<em class="nh-dur" style="' + dl(t0 + 1000 - el) + '">' + res[1] + '</em></li>';
      }).join('');
      return open + '<p class="nh-mt">' + img('ghost-attack', 'nh-mtg') + (mo.type === 'attack' ? 'Ma vồ!' : 'Đánh ma!') + '</p><ul class="nh-duels n' + mo.duels.length + '">' + rows + '</ul></div>';
    }
    if (mo.type === 'pray') {
      const t = sum(mo.dice), at = 600 + mo.dice.length * 90 + 700, lit = mo.lit || 0;
      return open + head(mo.who) + '<p class="nh-mt">Thắp nhang</p><p class="nh-msub">Từ 4 được 1 nén · từ 8 được 2 nén</p>' + dice(mo.dice, 600) +
        '<p class="nh-prres ' + (lit ? 'ok' : 'no') + '" style="' + dl(at - el) + '"><b>' + t + '</b>' + (lit === 2 ? '+2 nhang!' : lit ? '+1 nhang' : 'Chưa linh…') + (lit ? sticks(lit, lit, 'pr') : '') + '</p></div>';
    }
    if (mo.type === 'stun') return open + img('ghost-lurk', 'nh-sghost') + '<p class="nh-mt">Ma choáng</p><p class="nh-msub">mất lượt này</p></div>';
    if (mo.type === 'dawn') return open + '<p class="nh-dawnart">🐓</p><p class="nh-mt">Gà gáy!</p><p class="nh-msub">Trời sáng, ma phải đi</p></div>';
    return '';
  }

  /* ---------- mine ---------- */
  function mine(v) {
    const me = meOf(v); if (!me) return '';
    if (me.traitor) {
      const g = v.ghost || {};
      return '<div class="nh-me ghost" data-key="me-g"><span class="nh-mb">' + img('ghost-lurk', 'nh-mbi') + '</span><div class="nh-mi"><b class="nh-role">Bắt ' + v.needS + ' hồn</b>' +
        (g.stun ? '<em class="nh-stunl">💫 Choáng: mất lượt tới</em>' : '<small>Đứng ở Bàn thờ: chặn cúng</small>') + '<small>Vồ người ít 💪 · né ai cầm gương</small></div></div>';
    }
    return '<div class="nh-me" data-key="me-h"><span class="nh-mb">' + img('hero-' + me.hero, 'nh-mbi') + '</span>' +
      '<div class="nh-mt2"><span class="nh-trow"><i>💪</i>' + track(me.str, 'str', false, me.str <= 1) + '</span><span class="nh-trow"><i>🙏</i>' + track(me.tam, 'tam', false) + '</span></div>' +
      '<div class="nh-mi"><b class="nh-role">' + HERO[me.hero] + '</b><small>' + KNACK[me.hero] + '</small>' + items(me.items, 'mine') + '</div></div>';
  }

  /* ---------- the row ---------- */
  function actions(v) {
    const A = K(), me = meOf(v); if (!me) return '';
    const rcv = v.receivedAt || Date.now(), k = v.can || {}, mineT = v.turn === v.me && (v.stage === 'turn' || v.stage === 'act');
    const wait = t => '<p class="pk-status pk-wait-row nh-wait"><span>' + t + '</span></p>';
    // after walking, the clock presses a button (what the bot would do): it wears the ring instead of the corner badge
    const fk = (me.hero === 'monk' ? me.tam : me.str) + (me.items.indexOf('flashlight') >= 0 ? 1 : 0) + (me.hero === 'photographer' ? 1 : 0);
    const either = k.pray && k.fight && fk >= (N().GHOST_DICE || 4) + 2; // the clock tosses a coin here: no button wears it
    const auto = mineT && v.stage === 'act' && !me.traitor && !either ? (k.pray ? 'pray' : k.fight && fk >= (N().GHOST_DICE || 4) + 1 ? 'fight' : 'stay') : null;
    const ring = a => auto === a && v.ms != null && v.msTotal ? A.ring(rcv + v.ms, v.msTotal) : '', tm = a => auto === a && v.ms != null && v.msTotal ? ' timed' : '';
    const xong = '<button class="btn ghost nh-stay' + tm('stay') + '" data-act="nh-stay"' + (mineT ? '' : ' disabled') + '>' + ring('stay') + '<i class="nh-bic">✋</i>Xong</button>';
    const btns = [];
    if (mineT && k.pray) btns.push('<button class="btn nh-pray' + tm('pray') + '" data-act="nh-pray">' + ring('pray') + '<i class="nh-bic">🙏</i>Cúng</button>');
    if (mineT && k.fight) btns.push('<button class="btn nh-red nh-fight' + tm('fight') + '" data-act="nh-fight">' + ring('fight') + '<i class="nh-bic">⚔️</i>Đánh</button>');
    if (mineT && k.pounce) btns.push('<button class="btn nh-red nh-pounce" data-act="nh-pounce">' + img('ghost-attack', 'nh-bimg') + 'Vồ</button>');
    let right;
    if (btns.length) right = btns.join('');
    else if (mineT) right = wait(me.traitor ? 'Chạm phòng để bay' : v.stage === 'act' ? 'Đi xong rồi' : 'Chạm phòng sáng');
    else if (v.stage === 'beat') right = wait('Xem nào…');
    else right = wait(v.haunt && v.turn === v.traitor ? 'Ma đang rình…' : 'Lượt của ' + esc(v.turn || ''));
    const clock = !auto && (v.stage === 'turn' || v.stage === 'act') && v.ms != null && v.msTotal ? A.tbar(rcv + v.ms, v.msTotal, 'Hết giờ: tự đi') : '';
    return '<div class="pk-turn">' + clock + '<div class="pk-btns ' + (btns.length > 1 ? 'cols3' : 'cols2') + ' nh-row">' + xong + right + '</div></div>';
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    nh.render = ctx.render; nh.ctx = ctx; v = shown(v, false);
    if (v.phase === 'over') return '<section class="pk-ph nh over">' + endHTML(v, false) + '</section>';
    const others = v.players.filter(p => p.name !== v.me), me = meOf(v);
    const html = '<section class="pk-ph nh st-' + v.stage + (v.haunt ? ' hnt' : '') + (me && me.traitor ? ' me-ghost' : '') + (v.inGame ? '' : ' watch') + '">' + top(v, false) +
      '<div class="nh-seats n' + others.length + '">' + others.map(p => seat(v, p, false)).join('') + '</div>' +
      '<div class="nh-stage">' + house(v, false) + moment(v, false) + '</div>' +
      (v.inGame ? mine(v) : '<p class="pk-watch">👀 Bạn đang xem ván này</p>') +
      '<div class="pk-act">' + actions(v) + '</div></section>';
    return C() ? C().withMotion(html) : html;
  }

  /* ---------- big screen ---------- */
  function tvHTML(v) {
    v = shown(v, true);
    if (v.phase === 'over') return '<main class="nh-tv over"><div class="nh-tvbg"></div>' + endHTML(v, true) + '</main>';
    const ps = v.players, half = Math.ceil(ps.length / 2), L = ps.slice(0, half), R = ps.slice(half);
    const clock = (v.stage === 'turn' || v.stage === 'act') && v.ms != null && v.msTotal ? K().tbar((v.receivedAt || Date.now()) + v.ms, v.msTotal, 'Hết giờ: tự đi') : '';
    const tw = v.turn ? (v.haunt && v.turn === v.traitor ? 'Ma đang rình…' : 'Lượt của <b>' + esc(v.turn) + '</b>') : '';
    const html = '<main class="nh-tv st-' + v.stage + (v.haunt ? ' hnt' : '') + ' n' + ps.length + '"><div class="nh-tvbg"></div>' + top(v, true) +
      '<aside class="nh-col l">' + L.map(p => seat(v, p, true)).join('') + '</aside>' +
      '<div class="nh-stage tv">' + house(v, true) + moment(v, true) + '</div>' +
      '<aside class="nh-col r">' + R.map(p => seat(v, p, true)).join('') + '</aside>' +
      '<div class="nh-tturn">' + (v.stage === 'beat' ? '' : '<span>' + tw + '</span>') + clock + '</div></main>';
    return C() ? C().withMotion(html) : html;
  }

  /* ---------- the end ---------- */
  function endHTML(v, tv) {
    const el = born('end' + v.game + (tv ? 't' : ''), v, 0), win = v.win, host = v.why === 'host' || !win;
    const st = v.story || [], t = v.traitor;
    const meP = !tv && meOf(v), iWon = !!(meP && (v.winners || []).indexOf(meP.name) >= 0), iLost = !!(meP && win && !iWon);
    const title = win === 'ghost' && iWon ? 'Bạn&nbsp;thắng!' : win === 'heroes' ? (v.why === 'dawn' ? 'Gà gáy, ma&nbsp;tan!' : 'Trấn yểm&nbsp;xong!') : win === 'ghost' ? 'Ma&nbsp;thắng!' : 'Ván&nbsp;dừng';
    let sub = '';
    if (win === 'heroes' && v.why === 'incense') { const last = st.filter(x => x.k === 'pray').slice(-1)[0]; sub = last ? '<b>' + who(v, last.who) + '</b> thắp nén nhang cuối' : 'Đủ ' + v.needI + ' nén nhang'; }
    else if (win === 'heroes' && v.why === 'dawn') sub = 'Cả nhóm cầm cự tới sáng';
    else if (win === 'heroes' && v.why === 'left') sub = 'Con ma bỏ đi mất';
    else if (win === 'ghost') { const last = st.filter(x => x.k === 'caught').slice(-1)[0]; sub = '<b>' + who(v, t) + '</b> bắt được ' + v.souls + ' hồn' + (last ? ', cuối cùng là <b>' + who(v, last.who) + '</b>' : ''); }
    else sub = v.why === 'host' ? 'Chủ phòng kết thúc sớm' : 'Không đủ người';
    const art = win === 'ghost' ? img('ghost-attack', 'nh-eart') : win === 'heroes' ? '<span class="nh-egroup">' + v.players.filter(p => !p.traitor).slice(0, 5).map((p, i) => img('hero-' + p.hero, 'nh-egi i' + i)).join('') + '</span>' : img('ghost-lurk', 'nh-eart');
    const head = '<div class="nh-ehead"><span class="nh-eartw"><i class="nh-rays" aria-hidden="true"></i>' + art + '</span><div class="nh-et"><h2>' + title + '</h2><p>' + sub + '</p></div>' +
      (tv ? '' : '<i class="fab-spot end-ok nh-efab" aria-hidden="true"></i>') + '</div>';
    // the race fills in, stick by stick, then the story rolls in
    // the race fills in the order the night went: each nhang and each soul lands at its turn
    const T0 = 500, STEP = 200, flow = [];
    st.forEach(x => { if (x.k === 'pray') for (let j = 0; j < (x.lit || 0); j++) flow.push('i'); else if (x.k === 'caught') flow.push('s'); });
    const order = k => { const out = []; flow.forEach((f, i) => { if (f === k) out.push(i); }); return out; };
    const oi = order('i'), os = order('s'), at = (list, i) => T0 + (list[i] != null ? list[i] : i) * STEP;
    const race = v.haunt ? '<div class="nh-erace"><p><small>Nhang</small><span class="nh-stks big">' + Array.from({ length: v.needI }, (_, i) => '<i class="nh-stk' + (i < v.incense ? ' on' : '') + '" style="' + dl((i < v.incense ? at(oi, i) : 200) - el) + '"></i>').join('') + '</span><b>' + v.incense + '/' + v.needI + '</b></p>' +
      '<p><small>Hồn</small><span class="nh-wsps big">' + Array.from({ length: v.needS }, (_, i) => '<i class="nh-wsp' + (i < v.souls ? ' on' : '') + '" style="' + dl((i < v.souls ? at(os, i) : 200) - el) + '"></i>').join('') + '</span><b>' + v.souls + '/' + v.needS + '</b></p></div>' : '';
    const hlAt = T0 + Math.max(flow.length, v.incense, v.souls) * STEP + 300, hl = [];
    const H = st.find(x => x.k === 'haunt');
    if (H) hl.push(['Đánh thức con ma', heroImg(pOf(v, H.who) || { traitor: true }, 'nh-hli'), '<b>' + who(v, H.who) + '</b> mở ' + (ROOM[H.room] || 'phòng') + ' rồi bị nhập', '']);
    const heroes = v.players.filter(p => !p.traitor), by = k => heroes.slice().sort((a, b) => (b.stats[k] || 0) - (a.stats[k] || 0))[0];
    const lit = by('lit'); if (lit && lit.stats.lit) hl.push(['Thắp nhiều nhang nhất', img('hero-' + lit.hero, 'nh-hli'), '<b>' + who(v, lit.name) + '</b> · ' + HERO[lit.hero], lit.stats.lit + ' nén']);
    const won = by('won'); if (won && won.stats.won) hl.push(['Đánh ma giỏi nhất', img('hero-' + won.hero, 'nh-hli'), '<b>' + who(v, won.name) + '</b> làm ma choáng', won.stats.won + ' lần']);
    const cau = by('caught'); if (cau && cau.stats.caught) hl.push(['Bị bắt nhiều nhất', img('hero-' + cau.hero, 'nh-hli'), '<b>' + who(v, cau.name) + '</b> · ' + HERO[cau.hero], cau.stats.caught + ' lần']);
    const rooms = v.players.slice().sort((a, b) => (b.stats.rooms || 0) - (a.stats.rooms || 0))[0];
    if (rooms && rooms.stats.rooms && hl.length < 4) hl.push(['Mở nhiều phòng nhất', heroImg(rooms, 'nh-hli'), '<b>' + who(v, rooms.name) + '</b>', rooms.stats.rooms + ' phòng']);
    const body = race + '<ul class="nh-ehl">' + hl.map((x, i) => '<li style="' + dl(hlAt + i * 260 - el) + '"><span class="nh-hk">' + x[0] + '</span>' + x[1] + '<span class="nh-hx">' + x[2] + '</span>' + (x[3] ? '<em>' + x[3] + '</em>' : '') + '</li>').join('') + '</ul>';
    const wrap = '<div class="nh-end' + (tv ? ' tv' : '') + (win === 'ghost' ? ' ghostwin' : win === 'heroes' ? ' herowin' : ' stop') + (iWon ? ' iwon' : iLost ? ' ilost' : '') + '">';
    if (tv) return wrap + '<div class="nh-endl">' + head + '</div><div class="nh-endr">' + body + '</div></div>';
    return wrap + head + body + '<div class="nh-endback">' + K().backBtn(v, v.receivedAt || Date.now(), true, 'Về phòng chờ') + '</div></div>';
  }

  /* ---------- rules + lobby ---------- */
  function rules() {
    const R = (N().ROOMS) ? '' : '';
    return '<div class="pk-rules nh-rules">' + R + '<img class="rules-cover" src="' + ART + 'cover.webp' + AV + '" alt="" onerror="this.remove()">' +
      '<p><b>Nhà Ma</b>. 3–6 người lạc vào căn biệt thự hoang. Ai cũng bắt đầu ở <b>Sảnh</b>, mỗi người một nhân vật với 2 chỉ số: <b>💪 Sức</b> (đấu ma) và <b>🙏 Tâm</b> (biến cố, cúng).</p>' +
      '<div class="nh-rex">' + ['doctor', 'grandma', 'kid', 'monk', 'photographer', 'student'].map(h => '<span>' + img('hero-' + h) + '<b>' + HERO[h] + '</b><small>' + KNACK[h] + '</small></span>').join('') + '</div>' +
      '<p><b>Đến lượt:</b> chạm một phòng sáng để đi (tối đa 2 phòng). Bước vào chỗ tối là mở phòng mới, rút thẻ của phòng đó, và hết lượt.</p>' +
      '<div class="nh-rex cards">' + ['flashlight', 'talisman', 'key', 'bell', 'doll', 'mirror'].map(c => '<span>' + img(ARTOF[c]) + '<b>' + CARD[c][0] + '</b><small>' + CARD[c][1] + '</small></span>').join('') + '</div>' +
      '<p><b>Điềm gở</b> (chuông, búp bê, gương): mỗi lần rút trước khi ma ám là gieo 6 xúc xắc ma ám (mỗi viên 0, 1 hoặc 2). Điềm 1: từ 4 trở xuống là ma ám; điềm 2: từ 6; điềm 3: chắc chắn.</p>' +
      '<p><b>Ma ám:</b> người rút điềm đó <b>bị nhập</b>, thành con ma, một mình chống cả nhóm. Đồ của người đó mất theo.</p>' +
      '<p><b>Cả nhóm:</b> đứng ở <b>Bàn thờ</b> bấm <b>Cúng</b>: gieo xúc xắc bằng Tâm, từ 4 được 1 nén nhang, từ 8 được 2. Ma đứng canh Bàn thờ thì không cúng được, trừ khi nó đang choáng. Đủ nhang là thắng. Trụ tới gà gáy cũng thắng.</p>' +
      '<p><b>Con ma:</b> đi sau mỗi người, bay tối đa 2 phòng. Bay vào phòng có người (hoặc <b>Vồ</b> tại chỗ) là đấu với từng người: ma gieo 4 xúc xắc, người gieo bằng Sức. Thua thì mất Sức (tối đa 2). Hết Sức là <b>bị bắt</b>: ma được 1 hồn, người đó tỉnh lại ở Sảnh. Đủ hồn là ma thắng.</p>' +
      '<p><b>Đánh:</b> đứng chung phòng với ma thì có thể đánh nó. Ma thua đấu là bị choáng, mất lượt kế.</p>' +
      '<p>Trước khi ma ám, không gì làm chỉ số tụt dưới 1. Hết giờ lượt thì máy tự đi giúp bạn.</p></div>';
  }
  function phoneModal() {
    if (nh.guide) return '<div class="modal-bg" data-act="nh-guide"><div class="modal nh-modal"><div class="nh-mscroll"><h3>🏚️ Nhà Ma</h3>' + rules() + '</div><button class="btn ghost nh-close" data-act="nh-guide">Đóng</button></div></div>';
    return '';
  }
  function lobbyOptsHTML(v, attr) {
    const o = v.nhOpts || {}, R = (k, l, list) => C().optsRow(v, attr, k, l, list, o);
    const n = (v.claims || []).length;
    return '<div class="pk-opts">' + R('turnSec', 'Giờ đi', [[30, '30s'], [60, '60s'], [0, 'Tắt']]) +
      '<p class="nh-lobline">' + (n < 3 ? 'Cần ít nhất 3 người' : 'Bàn ' + n + ' người: 1 ma, ' + (n - 1) + ' người chạy') + '</p></div>';
  }

  /* ---------- moments: sound and juice ---------- */
  const at = (ms, f) => setTimeout(f, Math.max(0, ms));
  const zone = (base, n) => document.querySelector(base + ' [data-zone="' + (window.CSS && CSS.escape ? CSS.escape(n) : n) + '"]');
  function pop(el, html, cls) {
    if (!el) return; const r = el.getBoundingClientRect(); if (!r.width) return;
    const d = document.createElement('div'); d.className = 'nh-pop ' + (cls || ''); d.innerHTML = html;
    d.style.left = Math.max(60, Math.min(innerWidth - 60, r.left + r.width / 2)) + 'px'; d.style.top = Math.max(60, r.top + r.height * 0.35) + 'px';
    document.body.appendChild(d); setTimeout(() => d.remove(), 1500);
  }
  function flash(cls) { const d = document.createElement('div'); d.className = 'nh-flash ' + (cls || ''); document.body.appendChild(d); setTimeout(() => d.remove(), 1200); }
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), quiet = !tv && v.tvs, loud = tv || !quiet, base = tv ? '.nh-tv' : '.pk-ph.nh', buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const mine = n => !tv && n === v.me;
    evs.forEach(e => {
      if (e.type === 'turn') { if (mine(e.who)) { A.sfx('yourturn', 0.6); buzz([60]); } else if (tv) A.sfx('blip', 0.4); }
      else if (e.type === 'walk') { if (loud || mine(e.who)) { A.sfx('knock', 0.35); at(180, () => A.sfx('knock', 0.3)); } }
      else if (e.type === 'fly') { if (loud || mine(e.who)) A.sfx('ghost', 0.5); }
      else if (e.type === 'stay') { if (loud || mine(e.who)) A.sfx('chip', 0.4); }
      else if (e.type === 'heal') { if (loud) A.sfx('blip', 0.6); (e.list || []).forEach((n, i) => at(i * 120, () => { const t = tv ? zone(base, n) : (n === v.me ? document.querySelector('.nh-me') : zone(base, n)); pop(t, '<b>+1💪</b>', 'ok'); })); }
      else if (e.type === 'room') {
        if (loud || mine(e.who)) { A.sfx('draw', 0.6); at(380, () => A.sfx('flip', 0.7)); }
        if (e.card === 'omen') at(650, () => { A.sfx('gong', loud || mine(e.who) ? 0.7 : 0.4); flash('omen'); if (CT) CT.shake(1, false); buzz([80, 40, 80]); });
        else if (e.card === 'item') at(700, () => { if (loud || mine(e.who)) A.sfx('coin', 0.7); });
        else if (e.card === 'event') {
          if (e.got === 'wind') at(650, () => { A.sfx('howl', 0.5); if (CT) CT.shake(1, !tv); buzz([60]); });
          else if (e.ok === false || (e.delta || 0) < 0) at(1900, () => { if (loud || mine(e.who)) A.sfx('nope', 0.6); if (mine(e.who) && CT) CT.shake(1, true); buzz([60]); });
          else at(e.ok === true ? 1900 : 700, () => { if (loud || mine(e.who)) A.sfx('ding', 0.6); });
        }
      }
      else if (e.type === 'roll') { if (loud || mine(e.who)) { A.sfx('rattle', 0.7); } at(1800, () => { if (e.hit) A.sfx('thump', 0.9); else if (loud || mine(e.who)) A.sfx('chip', 0.5); }); }
      else if (e.type === 'haunt') {
        const me = mine(e.who);
        A.sfx('megaBoom', me ? 0.9 : 0.7); at(250, () => A.sfx('ghost', 0.8)); at(900, () => A.sfx('howl', 0.6));
        flash('haunt'); if (CT) CT.shake(3, me); buzz(me ? [300, 100, 300, 100, 500] : [200, 80, 200]);
      }
      else if (e.type === 'attack' || e.type === 'duel') {
        const t0 = e.type === 'attack' ? ATK0 : 500, per = N().ATTACK_PER || 1400;
        if (loud || (e.duels || []).some(d => mine(d.who)) || mine(e.who)) A.sfx(e.type === 'attack' ? 'growl' : 'pow', 0.6);
        (e.duels || []).forEach((d, i) => {
          const t = t0 + i * per; at(t + 100, () => { if (loud || mine(d.who)) A.sfx('rattle', 0.5); });
          at(t + 1000, () => {
            const me = mine(d.who), el = tv ? zone(base, d.who) : null;
            if (d.caught) { A.sfx('megaBoom', me ? 0.9 : 0.6); at(120, () => A.sfx('claw', 0.8)); if (CT) CT.shake(3, me); buzz(me ? [300, 100, 300] : [80]); if (el) el.animate && el.animate([{ filter: 'brightness(2) saturate(2)' }, { filter: 'none' }], { duration: 700 }); }
            else if (d.mirror) { A.sfx('crash', 0.8); flash('mirror'); if (CT) CT.shake(2, false); }
            else if (d.doll) { A.sfx('crash', 0.6); if (CT) CT.shake(2, me); buzz([120]); }
            else if (d.heroWin) { A.sfx('pow', 0.8); at(160, () => A.sfx('boing', 0.6)); if (CT) CT.shake(1, false); }
            else if (d.tie) { if (loud || me) A.sfx('knock', 0.5); }
            else { A.sfx('claw', me ? 0.85 : 0.55); if (CT) CT.shake(2, me); buzz(me ? [160, 60, 160] : [40]); }
          });
        });
      }
      else if (e.type === 'pray') {
        if (loud || mine(e.who)) A.sfx('rattle', 0.6);
        at(1900, () => { if (e.lit) { A.sfx('templeBell', 0.85); at(200, () => A.sfx(e.lit > 1 ? 'chipsWin' : 'coin', 0.7)); if (e.lit > 1 && CT) { CT.confetti(40); A.sfx('crackers', 0.4); } buzz([40, 30, 80]); } else if (loud || mine(e.who)) A.sfx('blocked', 0.5); });
      }
      else if (e.type === 'stun') { if (loud) A.sfx('boing', 0.6); }
      else if (e.type === 'dawn') { A.sfx('rooster', 0.9); }
      else if (e.type === 'gameover') {
        if (e.win === 'heroes') at(500, () => { A.sfx('win', 0.85); A.sfx('crackers', 0.5); if (CT) CT.confetti(120); buzz([80, 40, 80, 40, 200]); });
        else if (e.win === 'ghost') { A.sfx('howl', 0.7); at(400, () => A.sfx('megaBoom', 0.6)); if (!tv && v.me && v.traitor === v.me && CT) at(600, () => CT.confetti(80)); }
      }
    });
  }

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'nh-guide') { nh.guide = !nh.guide; ctx.render(); return; }
    if (!v || v.phase !== 'play') return;
    if (a === 'nh-go') { el.classList.add('picked'); ctx.send({ type: 'go', to: +el.dataset.c }); return; }
    if (a === 'nh-stay') { ctx.send({ type: 'stay' }); return; }
    if (a === 'nh-pray') { ctx.send({ type: 'pray' }); return; }
    if (a === 'nh-fight') { ctx.send({ type: 'fight' }); return; }
    if (a === 'nh-pounce') { ctx.send({ type: 'pounce' }); }
  }

  window.NhaMaUI = {
    phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML: rules,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first, rerender) => { nh.rerender = rerender; const L0 = nh.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); nh.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    _forget: () => { nh.born = {}; },
    // the recording (record.mjs GEN_AUTO): every seat plays its bot move; Nam's moves are real taps
    recGap: 900, recGapFor: () => 900,
    recTap: m => {
      const q = s => document.querySelector('.pk-ph.nh ' + s);
      const el = m.type === 'go' ? q('[data-act=nh-go][data-c="' + m.to + '"]') : m.type === 'stay' ? q('[data-act=nh-stay]') : m.type === 'pray' ? q('[data-act=nh-pray]') : m.type === 'fight' ? q('[data-act=nh-fight]') : m.type === 'pounce' ? q('[data-act=nh-pounce]') : null;
      if (!el) return false; el.click(); return true;
    }
  };
})();
