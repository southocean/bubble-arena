/* Tam Quốc: hidden-role general duels with seat distance, in the Three Kingdoms era. Our own rules text, card names and skills.
   Pure state machine on the room (s.tq).
   Roles (dealt secretly, Chúa Công revealed): Chúa Công (+1 máu, goes first) + Trung Thần win when every Phản Tặc and the
   Nội Gián are dead; Phản Tặc win when Chúa Công dies; Nội Gián wins only by being the last one standing.
   Stages: pick (each player picks 1 of 2 generals, never two of the same at a table) → play (turns round the seats:
   Sấm Sét check, draw 2, play cards, only 1 Sát a turn, discard down to máu) → end.
   Answers (Né / Sát / chịu đòn) go to the target's phone with a short clock.
   Distance: alive seats round the table, the shorter way; Chiến Mã +1 to be reached, Khoái Mã −1 to reach others.
   Browser: window.TamQuoc = make(window.Engine). Node: require(...)(E). */
(function (root) {
  'use strict';

  function make(E) {
    const DEFAULTS = { turnSec: 45 };
    const OPTS_OK = { turnSec: [0, 30, 45, 60] };
    const PICK_MS = 30000, REACT_MS = 10000, DISCARD_MS = 20000, HAND_MS = 3500;
    const DONE_MS = 900; // a step that needs everyone finishes on screen first: the last ✓ / answer shows before the game moves on (NAM-NGU §5b)
    const STRIKE = 6; // Sấm Sét strikes one time in STRIKE at the start of its holder's turn
    const ROLE = { mc: 'Chúa Công', hp: 'Trung Thần', pd: 'Phản Tặc', md: 'Nội Gián' };
    const ROLES = { 4: ['mc', 'pd', 'pd', 'md'], 5: ['mc', 'pd', 'pd', 'md', 'hp'], 6: ['mc', 'pd', 'pd', 'md', 'hp', 'pd'],
      7: ['mc', 'pd', 'pd', 'md', 'hp', 'pd', 'hp'], 8: ['mc', 'pd', 'pd', 'md', 'hp', 'pd', 'hp', 'md'] }; // 8: a second Nội Gián instead of a fourth Phản Tặc (sim balance)
    // the generals: real figures of the era, one skill each (our own skill names and text; tuned in docs/TAMQUOC.md)
    const HEROES = {
      quanvu: { name: 'Quan Vũ', hp: 4, sk: 'Uy Chấn', short: 'Né Sát phải 2 lá', txt: 'Muốn né Sát của Quan Vũ phải ra 2 lá Né.' },
      trieuvan: { name: 'Triệu Vân', hp: 4, sk: 'Long Thương', short: 'Sát và Né thay nhau', txt: 'Khi đáp trả, Sát và Né dùng thay cho nhau.' },
      giacat: { name: 'Gia Cát Lượng', hp: 3, sk: 'Thần Toán', short: 'Rút 3 lá mỗi lượt', txt: 'Đầu lượt rút 3 lá thay vì 2.' },
      taothao: { name: 'Tào Tháo', hp: 4, sk: 'Mưu Bá', short: 'Mất máu thì rút 1', txt: 'Mỗi lần mất máu, rút 1 lá.' },
      truongphi: { name: 'Trương Phi', hp: 4, sk: 'Gầm Thét', short: 'Sát tùy ý', txt: 'Sát bao nhiêu lần tùy ý mỗi lượt.' },
      tonthuong: { name: 'Tôn Thượng Hương', hp: 3, sk: 'Thần Tiễn', short: 'Tầm Sát +2', txt: 'Tầm Sát thêm 2.' },
      luubi: { name: 'Lưu Bị', hp: 4, sk: 'Nhân Tâm', short: 'Cho Đào, rút 1', txt: 'Cho người khác ăn Đào, và rút 1 lá mỗi lần.' },
      huchu: { name: 'Hứa Chử', hp: 4, sk: 'Cuồng Lực', short: 'Sát trúng mất 2', txt: 'Sát của Hứa Chử trúng thì mất 2 máu.' }
    };
    const PLAIN = { name: 'Tướng', hp: 4, sk: '', short: 'không kỹ năng', txt: 'Không có kỹ năng.' };
    const HERO_IDS = Object.keys(HEROES);
    // the deck: 80 cards
    const CARDS = {
      sat: { name: 'Sát', n: 24, aim: 'range', txt: 'Đánh một người trong tầm. Họ phải Né, không thì mất 1 máu.' },
      ne: { name: 'Né', n: 17, txt: 'Tránh một Sát hoặc Mưa Tên. Chỉ dùng khi bị đánh.' },
      dao: { name: 'Đào', n: 12, txt: 'Hồi 1 máu. Hết máu mà còn Đào thì tự ăn để sống.' },
      ruou: { name: 'Rượu', n: 4, txt: 'Sát kế tiếp gây thêm 1 sát thương. Hết máu thì tự uống để sống.' },
      quyetdau: { name: 'Quyết Đấu', n: 3, aim: 'any', txt: 'Hai bên lần lượt ra Sát, ai hết trước mất 1 máu.' },
      muaten: { name: 'Mưa Tên', n: 3, txt: 'Mọi người khác phải Né, không thì mất 1 máu.' },
      samset: { name: 'Sấm Sét', n: 1, txt: 'Đặt trước mặt mình. Đầu lượt: 1 phần 6 bị sét đánh mất 3 máu, không thì sét sang người kế.' },
      trom: { name: 'Trộm', n: 4, aim: 'near', txt: 'Lấy một lá (trên tay hoặc trang bị) của người ngồi cạnh.' },
      pha: { name: 'Phá', n: 4, aim: 'any', txt: 'Bỏ một lá (trên tay hoặc trang bị) của bất kỳ ai.' },
      lienno: { name: 'Liên Nỏ', n: 2, eq: 'w', range: 1, txt: 'Vũ khí tầm 1. Sát bao nhiêu lần tùy ý.' },
      cung: { name: 'Cung', n: 4, eq: 'w', range: 3, txt: 'Vũ khí tầm 3.' },
      giap: { name: 'Giáp', n: 2, eq: 'giap', txt: 'Chặn 1 máu cho bạn một lần, rồi vỡ.' }
    };
    const EQ_SLOTS = ['w', 'giap'];
    const DECK_N = Object.keys(CARDS).reduce((a, t) => a + CARDS[t].n, 0);
    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    const opts = s => Object.assign({}, DEFAULTS, s.tqOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    function log(s, m) { s.log.push(m); if (s.log.length > 80) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 40) s.events.shift(); }
    const P = (s, n) => s.tq.p[n];
    const alive = s => s.tq.order.filter(n => s.tq.p[n].alive);
    const hero = (s, n) => (s.tq.p[n].hero && HEROES[s.tq.p[n].hero]) || PLAIN;
    const has = (s, n, h) => s.tq.p[n].hero === h;
    const skill = (s, n, extra) => ev(s, Object.assign({ type: 'skill', who: n, sk: s.tq.p[n].hero }, extra || {}));

    /* ---------- distance and range ---------- */
    function dist(s, a, b) {
      if (a === b) return 0;
      const l = alive(s), i = l.indexOf(a), j = l.indexOf(b);
      if (i < 0 || j < 0) return 99;
      const d = Math.abs(i - j), ring = Math.min(d, l.length - d);
      return Math.max(1, ring);
    }
    const baseRange = (s, n) => { const w = P(s, n).eq.w; return w ? CARDS[w.t].range : 1; };
    const range = (s, n) => baseRange(s, n) + (has(s, n, 'tonthuong') ? 2 : 0);
    const freeSat = (s, n) => has(s, n, 'truongphi') || !!(P(s, n).eq.w && P(s, n).eq.w.t === 'lienno');
    const canSat = (s, n) => freeSat(s, n) || s.tq.sat < 1;
    const cardsOf = (s, n) => P(s, n).hand.length + EQ_SLOTS.filter(k => P(s, n).eq[k]).length;

    /* ---------- deck ---------- */
    function newDeck() {
      const d = []; let id = 1;
      Object.keys(CARDS).forEach(t => { for (let i = 0; i < CARDS[t].n; i++) d.push({ id: id++, t }); });
      return shuffle(d);
    }
    function draw1(s) {
      const g = s.tq;
      if (!g.deck.length) { if (!g.disc.length) return null; g.deck = shuffle(g.disc); g.disc = []; ev(s, { type: 'reshuffle' }); }
      return g.deck.pop();
    }
    function draw(s, n, k) { const got = []; for (let i = 0; i < k; i++) { const c = draw1(s); if (!c) break; P(s, n).hand.push(c); got.push(c); } return got; }
    // the pile remembers what put its top card there, so the table can say it (the caption and the pile never disagree)
    const toDisc = (s, c, m) => { if (c) { s.tq.disc.push(c); s.tq.pile = Object.assign({ t: c.t, id: c.id, turn: s.tq.turnNo, by: null, how: 'drop', to: null }, m || {}); } };
    function takeCard(s, n, id) { const h = P(s, n).hand, i = h.findIndex(c => c.id === id); return i < 0 ? null : h.splice(i, 1)[0]; }

    /* ---------- start ---------- */
    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 4) return 'Cần ít nhất 4 người';
      if (names.length > 8) return 'Tam Quốc dành cho 4–8 người';
      const now = Date.now();
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(n => ({ name: n, chips: 0, alive: true, place: null, hand: [] }));
      const dealt = E.dealRoles(s, 'tamquoc', names, ROLES[names.length]), roles = names.map(n => dealt[n]);
      const g = s.tq = { stage: 'pick', order: names.slice(), p: {}, deck: [], disc: [], turn: null, turnNo: 0, sat: 0, wine: false, drank: false, pend: null,
        deadline: null, total: 0, heat: {}, kills: [], hits: [], strikes: [], win: null, winners: [], mc: null, last: null, pauseLeft: null };
      // general offers: never the same general twice at a table; 8 generals, so with 5+ players some get one offer instead of two
      const pool = shuffle(HERO_IDS.slice()), two = Math.max(0, HERO_IDS.length - names.length), order = shuffle(names.map((n, i) => i));
      const offers = names.map(() => []); order.forEach(i => offers[i].push(pool.pop())); order.slice(0, two).forEach(i => offers[i].push(pool.pop()));
      names.forEach((n, i) => {
        g.p[n] = { role: roles[i], hero: null, offer: offers[i], hp: 0, max: 0, hand: [], eq: { w: null, giap: null }, judge: null, alive: true,
          dealt: 0, taken: 0, dodges: 0, minHp: 99, low: 0, killedBy: null, diedAt: null, kills: 0, skills: 0, guess: {} };
        g.heat[n] = 0;
        if (roles[i] === 'mc') g.mc = n;
      });
      g.deck = newDeck();
      log(s, '⚔️ Tam Quốc · ' + names.length + ' người · Chúa Công: ' + g.mc);
      ev(s, { type: 'start', mc: g.mc });
      g.deadline = now + PICK_MS; g.total = PICK_MS;
      // one offer is no choice (7–8 at the table): that general is handed over at once; everyone handed: a beat to read it, then the deal
      names.forEach(n => { if (g.p[n].offer.length === 1) g.p[n].hero = g.p[n].offer[0]; });
      if (names.every(n => g.p[n].hero)) { g.pickDone = true; g.deadline = now + HAND_MS; g.total = 0; }
      return null;
    }
    // extra máu by table size and role (tuned with the sim): Chúa Công stands alone against more at 4, 6 and 8
    const BONUS = { 4: { mc: 2 }, 5: {}, 6: { mc: 2, md: 1 }, 7: { mc: 1, md: 3 }, 8: { mc: 1, md: 1 } };
    function bonus(n, role) { return (BONUS[n] && BONUS[n][role]) || 0; }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.tq = null; return E.again(s); }

    function deal(s, now) {
      const g = s.tq;
      g.order.forEach(n => {
        const p = g.p[n];
        if (!p.hero) p.hero = p.offer[0];
        p.max = hero(s, n).hp + bonus(g.order.length, p.role); p.hp = p.max; p.minHp = p.hp;
        draw(s, n, p.max);
      });
      g.stage = 'play';
      ev(s, { type: 'deal' });
      beginTurn(s, g.mc, now);
    }

    /* ---------- turns ---------- */
    function setTurnClock(s, now) { const o = opts(s), g = s.tq; g.deadline = o.turnSec ? now + o.turnSec * 1000 : null; g.total = o.turnSec * 1000; }
    // Sấm Sét in front of n at the start of n's turn: strike (3 máu) or jump to the next living player without one
    function judge(s, n) {
      const g = s.tq, p = P(s, n), c = p.judge;
      if (!c) return;
      p.judge = null;
      if (rnd(STRIKE) === 0) {
        toDisc(s, c, { by: n, how: 'strike' });
        log(s, '⚡ Sấm Sét đánh trúng ' + n);
        ev(s, { type: 'judge', who: n, hit: true, id: c.id });
        g.strikes.push({ who: n, turn: g.turnNo });
        hurt(s, n, 3, null, 'samset');
        return;
      }
      const l = g.order, i = l.indexOf(n);
      let to = null;
      for (let k = 1; k < l.length; k++) { const x = l[(i + k) % l.length]; if (g.p[x].alive && !g.p[x].judge) { to = x; break; } }
      if (!to) to = n;
      g.p[to].judge = c;
      ev(s, { type: 'judge', who: n, hit: false, to, id: c.id });
    }
    function beginTurn(s, n, now) {
      const g = s.tq;
      g.turn = n; g.turnNo++; g.sat = 0; g.wine = false; g.drank = false; g.pend = null; g.pauseLeft = null;
      const p = P(s, n); if (p.hp === 1) p.low++;
      ev(s, { type: 'turn', who: n, no: g.turnNo });
      setTurnClock(s, now);
      if (p.judge) {
        judge(s, n);
        if (s.phase !== 'play') return;
        if (!p.alive) { nextTurn(s, now); return; }
      }
      g.sub = 'play';
      const k = has(s, n, 'giacat') ? 3 : 2, got = draw(s, n, k);
      ev(s, { type: 'draw', who: n, n: got.length });
      if (k === 3) skill(s, n);
    }
    function nextTurn(s, now) {
      const g = s.tq, l = g.order, i = l.indexOf(g.turn);
      for (let k = 1; k <= l.length; k++) { const n = l[(i + k) % l.length]; if (g.p[n].alive) { beginTurn(s, n, now); return; } }
    }
    // the worst cards to let go of (bots and the clock): keep Đào, Né and Rượu
    const VAL = { ne: 9, dao: 10, sat: 6, ruou: 7, muaten: 7, quyetdau: 5, trom: 5, pha: 5, samset: 2 };
    function worst(s, n, k) { return P(s, n).hand.slice().sort((a, b) => (VAL[a.t] || 3) - (VAL[b.t] || 3)).slice(0, k).map(c => c.id); }
    function endTurn(s, n, now, auto) {
      const g = s.tq, p = P(s, n), over = p.hand.length - Math.max(0, p.hp);
      if (over > 0) {
        if (auto) { doDiscard(s, n, worst(s, n, over), now); return; }
        g.sub = 'discard'; g.deadline = now + DISCARD_MS; g.total = DISCARD_MS; return;
      }
      ev(s, { type: 'endturn', who: n });
      nextTurn(s, now);
    }
    function doDiscard(s, n, ids, now) {
      ids.forEach(id => toDisc(s, takeCard(s, n, id), { by: n, how: 'discard' }));
      ev(s, { type: 'discard', who: n, n: ids.length, ids: ids.slice() });
      ev(s, { type: 'endturn', who: n });
      nextTurn(s, now);
    }

    /* ---------- damage, rescue, death, the win ---------- */
    function heal(s, n, k, by) {
      const p = P(s, n), was = p.hp; p.hp = Math.min(p.max, p.hp + k);
      if (p.hp > was) ev(s, { type: 'heal', who: n, n: p.hp - was, by: by || n, hp: p.hp });
      return p.hp - was;
    }
    function hurt(s, n, k, by, why) {
      const g = s.tq, p = P(s, n);
      if (!p.alive || k <= 0) return;
      // Giáp takes 1 máu of the first blow, then breaks in place
      if (p.eq.giap) {
        const a = p.eq.giap; p.eq.giap = null; toDisc(s, a, { by: n, how: 'armor' }); k -= 1;
        p.armor = (p.armor || 0) + 1;
        log(s, '🛡️ Giáp của ' + n + ' vỡ');
        ev(s, { type: 'armor', who: n, id: a.id, left: k });
        if (k <= 0) return;
      }
      p.hp -= k; p.taken += k; if (by && g.p[by]) g.p[by].dealt += k;
      g.hits.push({ by: by || null, to: n, n: k, why, turn: g.turnNo });
      log(s, '🩸 ' + n + ' mất ' + k + ' máu' + (by ? ' (' + by + ')' : why === 'samset' ? ' (Sấm Sét)' : ''));
      ev(s, { type: 'hit', by: by || null, to: n, n: k, why, hp: p.hp });
      // at 0: a Đào (then a Rượu) in the hand is eaten at once
      while (p.hp <= 0) {
        const r = p.hand.find(c => c.t === 'dao') || p.hand.find(c => c.t === 'ruou');
        if (!r) break;
        toDisc(s, takeCard(s, n, r.id), { by: n, how: 'save' }); p.saves = (p.saves || 0) + 1; p.hp += 1;
        log(s, (r.t === 'dao' ? '🍑 ' + n + ' ăn Đào' : '🍶 ' + n + ' uống Rượu') + (p.hp > 0 ? ', thoát chết' : ''));
        ev(s, { type: 'save', who: n, how: r.t, id: r.id, hp: p.hp });
      }
      p.minHp = Math.min(p.minHp, Math.max(0, p.hp));
      if (p.hp <= 0) { die(s, n, by); return; }
      // Tào Tháo: every blow that lands draws him a card
      if (has(s, n, 'taothao')) { const got = draw(s, n, 1); if (got.length) { p.skills++; skill(s, n); ev(s, { type: 'draw', who: n, n: 1 }); } }
    }
    function die(s, n, by) {
      const g = s.tq, p = P(s, n);
      p.alive = false; p.hp = 0; p.killedBy = by || null; p.diedAt = g.turnNo;
      const pl = byName(s, n); if (pl) pl.alive = false;
      p.hand.forEach(c => toDisc(s, c, { by: n, how: 'dead' })); p.hand = [];
      EQ_SLOTS.forEach(k => { toDisc(s, p.eq[k], { by: n, how: 'dead' }); p.eq[k] = null; });
      if (p.judge) { toDisc(s, p.judge, { by: n, how: 'dead' }); p.judge = null; }
      if (by && g.p[by]) g.p[by].kills++;
      // the death banner covers the table for ~2.6 s: the clocks wait for it
      if (g.deadline) g.deadline += 2800; if (g.pauseLeft != null) g.pauseLeft += 2800; if (g.pend && g.pend.deadline) g.pend.deadline += 2800;
      g.kills.push({ who: n, role: p.role, by: by || null, turn: g.turnNo, hero: p.hero });
      log(s, '💀 ' + n + ' tử trận · ' + ROLE[p.role] + (by ? ' (bởi ' + by + ')' : ''));
      ev(s, { type: 'death', who: n, role: p.role, by: by || null });
      if (g.pend) g.pend.wait = (g.pend.wait || []).filter(x => x !== n);
      if (checkWin(s)) return;
      if (by && g.p[by] && g.p[by].alive) {
        if (p.role === 'pd') { const got = draw(s, by, 3); log(s, '🎁 ' + by + ' hạ Phản Tặc, rút ' + got.length + ' lá'); ev(s, { type: 'reward', who: by, n: got.length }); }
        else if (p.role === 'hp' && g.p[by].role === 'mc') {
          const m = g.p[by]; m.hand.forEach(c => toDisc(s, c, { by, how: 'penalty' })); m.hand = []; EQ_SLOTS.forEach(k => { toDisc(s, m.eq[k], { by, how: 'penalty' }); m.eq[k] = null; });
          log(s, '😱 Chúa Công giết nhầm Trung Thần, mất hết bài'); ev(s, { type: 'penalty', who: by });
        }
      }
    }
    function checkWin(s) {
      const g = s.tq, l = alive(s), roles = l.map(n => g.p[n].role);
      let win = null;
      if (roles.indexOf('mc') < 0) win = l.length === 1 && roles[0] === 'md' ? 'md' : 'pd';
      else if (roles.indexOf('pd') < 0 && roles.indexOf('md') < 0) win = 'mc';
      if (!win) return false;
      finish(s, win, null);
      return true;
    }
    const TEAM = { mc: 'Chúa Công và Trung Thần', pd: 'Phản Tặc', md: 'Nội Gián' };
    function finish(s, win, why) {
      const g = s.tq;
      g.stage = 'end'; g.deadline = null; g.pend = null; g.win = win; g.why = why || null; g.endAt = Date.now();
      s.phase = 'over'; s.winner = win;
      // a Nội Gián wins alone (at 8 there are two: only the one left standing)
      const team = q => (win === 'mc' ? q.role === 'mc' || q.role === 'hp' : win === 'md' ? q.role === 'md' && q.alive : q.role === win);
      s.players.forEach(p => { p.place = win && g.p[p.name] && team(g.p[p.name]) ? 1 : 2; });
      g.winners = s.players.filter(p => p.place === 1).map(p => p.name);
      const solo = win === 'mc' && !Object.values(g.p).some(q => q.role === 'hp'); // 4 players: no Trung Thần
      log(s, win ? '🏆 ' + (solo ? ROLE.mc : TEAM[win]) + ' thắng' : '🛑 Ván dừng');
      ev(s, { type: 'gameover', win, winners: g.winners.slice(), why: why || null });
    }

    /* ---------- answers ---------- */
    // what this player may answer with: the card types, and how many
    function respNeed(s, n) {
      const g = s.tq, pd = g.pend; if (!pd) return null;
      const tv = has(s, n, 'trieuvan');
      if (pd.kind === 'sat') return { types: tv ? ['ne', 'sat'] : ['ne'], k: has(s, pd.from, 'quanvu') ? 2 : 1 };
      if (pd.kind === 'muaten') return { types: tv ? ['ne', 'sat'] : ['ne'], k: 1 };
      if (pd.kind === 'duel') return { types: tv ? ['sat', 'ne'] : ['sat'], k: 1 };
      return null;
    }
    const pickResp = (s, n, need) => { const out = []; need.types.forEach(t => P(s, n).hand.forEach(c => { if (c.t === t && out.length < need.k && out.indexOf(c.id) < 0) out.push(c.id); })); return out.length >= need.k ? out : null; };
    function openPend(s, pd, now) {
      const g = s.tq;
      if (g.deadline) g.pauseLeft = Math.max(3000, g.deadline - now);
      pd.deadline = now + REACT_MS; pd.id = (g.pendNo = (g.pendNo || 0) + 1);
      g.pend = pd;
    }
    // everyone has answered (or the duel is decided): the answers stay on screen for a beat, then the turn goes on
    function donePend(s, pd, now) { pd.wait = []; pd.doneAt = now + DONE_MS; }
    function closePend(s, now) {
      const g = s.tq, pd = g.pend; g.pend = null;
      // the cards of the move leave the table together, to the discard pile
      if (pd && pd.cardId) ev(s, { type: 'sweep', pend: { kind: pd.kind, from: pd.from, a: pd.a || null, b: pd.b || null, all: (pd.all || []).slice() },
        cards: [{ id: pd.cardId, t: pd.card, by: pd.from, atk: true }].concat((pd.ans || []).map(x => ({ id: x.id, t: x.t, by: x.by }))) });
      if (s.phase !== 'play') return;
      if (!g.p[g.turn].alive) { nextTurn(s, now); return; }
      if (g.pauseLeft != null) { g.deadline = now + g.pauseLeft; g.pauseLeft = null; }
    }
    // Uy Chấn counts only when it changed the answer: the target held a dodge, and one was not enough
    function uyChan(s, n, pd, need) {
      if (pd.kind !== 'sat' || !(pd.need > 1) || !P(s, n).hand.some(c => need.types.indexOf(c.t) >= 0)) return;
      s.tq.p[pd.from].skills++; skill(s, pd.from, { to: n });
    }
    function respond(s, n, ids, now) {
      const g = s.tq, pd = g.pend, need = respNeed(s, n);
      ids = (ids || []).map(Number);
      if (ids.length) {
        if (ids.length !== need.k || new Set(ids).size !== ids.length) return need.k > 1 ? 'Cần ' + need.k + ' lá Né' : 'Chọn 1 lá';
        const hand = P(s, n).hand;
        if (!ids.every(id => hand.some(c => c.id === id && need.types.indexOf(c.t) >= 0))) return pd.kind === 'duel' ? 'Cần lá Sát' : 'Cần lá Né';
        uyChan(s, n, pd, need);
        const used = ids.map(id => takeCard(s, n, id)), main = pd.kind === 'duel' ? 'sat' : 'ne';
        used.forEach(c => toDisc(s, c, { by: n, how: pd.kind === 'duel' ? 'sat' : 'dodge' }));
        pd.ans = (pd.ans || []).concat(used.map(c => ({ id: c.id, t: c.t, by: n })));
        if (used.some(c => c.t !== main)) { g.p[n].skills++; skill(s, n); } // Triệu Vân answered with the other card
        if (pd.kind === 'duel') {
          pd.rounds++; ev(s, { type: 'duelhit', who: n, cards: used.map(c => c.t), ids: used.map(c => c.id), round: pd.rounds });
          log(s, '⚔️ ' + n + ' ra Sát');
          pd.cur = n === pd.a ? pd.b : pd.a; pd.wait = [pd.cur]; pd.deadline = now + REACT_MS;
          return null;
        }
        P(s, n).dodges++; pd.res = pd.res || {}; pd.res[n] = 'ok';
        log(s, '💨 ' + n + ' né được');
        ev(s, { type: 'dodge', who: n, card: used[0].t, id: used[0].id, ids: used.map(c => c.id), cards: used.map(c => c.t), kind: pd.kind, by: pd.from });
        pd.wait = pd.wait.filter(x => x !== n);
      } else {
        uyChan(s, n, pd, need);
        if (pd.kind === 'duel') {
          const foe = n === pd.a ? pd.b : pd.a;
          log(s, '⚔️ ' + n + ' thua Quyết Đấu');
          ev(s, { type: 'duelend', loser: n, winner: foe }); g.p[foe].duels = (g.p[foe].duels || 0) + 1;
          pd.wait = []; pd.loser = n;
          hurt(s, n, 1, foe, 'quyetdau');
          if (s.phase === 'play' && g.pend === pd) donePend(s, pd, now);
          return null;
        }
        pd.wait = pd.wait.filter(x => x !== n); pd.res = pd.res || {}; pd.res[n] = 'hit';
        const k = pd.kind === 'sat' ? pd.dmg || 1 : 1;
        pd.lost = pd.lost || {}; pd.lost[n] = { n: Math.max(0, k - (g.p[n].eq.giap ? 1 : 0)), armor: !!g.p[n].eq.giap }; // what the blow cost (the result line)
        if (pd.kind === 'sat' && pd.huchu) { g.p[pd.from].skills++; skill(s, pd.from, { to: n }); }
        const saves0 = g.p[n].saves || 0;
        hurt(s, n, k, pd.from, pd.kind === 'sat' ? (pd.wine ? 'ruou' : 'sat') : 'muaten');
        if ((g.p[n].saves || 0) > saves0) pd.lost[n].saved = true; // a Đào or Rượu pulled them back
      }
      if (s.phase === 'play' && g.pend === pd && !pd.wait.length) donePend(s, pd, now);
      return null;
    }

    /* ---------- playing a card ---------- */
    // who looks like whose enemy, from what everyone does in the open (the bots read this)
    function heat(s, by, to) {
      const g = s.tq;
      if (!to || by === to) return;
      if (g.p[to].role === 'mc') g.heat[by] += 3;
      else if (g.heat[to] > 0) g.heat[by] -= 1;
      else if (g.heat[to] < 0) g.heat[by] += 1;
    }
    function canTarget(s, n, t, to) {
      const g = s.tq, c = CARDS[t];
      if (!to || !g.p[to] || !g.p[to].alive) return 'Chọn một người còn sống';
      if (to === n) return 'Không tự đánh mình';
      if (c.aim === 'range' && dist(s, n, to) > range(s, n)) return to + ' ngoài tầm (cách ' + dist(s, n, to) + ', tầm ' + range(s, n) + ')';
      if (c.aim === 'near' && dist(s, n, to) > 1) return 'Trộm chỉ với người cách 1';
      if ((t === 'trom' || t === 'pha') && !cardsOf(s, to)) return to + ' không còn lá nào';
      return null;
    }
    function play(s, n, msg, now) {
      const g = s.tq, p = P(s, n), id = +msg.id, c = p.hand.find(x => x.id === id);
      if (!c) return 'Không có lá đó';
      const t = c.t, def = CARDS[t], to = msg.to || null;
      if (t === 'ne') return 'Né chỉ dùng khi bị đánh';
      if (def.aim) { const bad = canTarget(s, n, t, to); if (bad) return bad; }
      if (t === 'sat' && !canSat(s, n)) return 'Mỗi lượt chỉ Sát 1 lần';
      if (t === 'dao') {
        const who = to && to !== n ? to : n;
        if (who !== n && !has(s, n, 'luubi')) return 'Chỉ Lưu Bị cho người khác ăn Đào';
        if (!g.p[who] || !g.p[who].alive) return 'Chọn một người còn sống';
        if (g.p[who].hp >= g.p[who].max) return who === n ? 'Bạn đang đầy máu' : who + ' đang đầy máu';
      }
      if (t === 'ruou' && g.drank) return 'Mỗi lượt chỉ uống 1 Rượu';
      if (t === 'samset' && p.judge) return 'Trước mặt bạn đã có Sấm Sét';
      if (def.eq && def.eq !== 'w' && p.eq[def.eq]) return 'Đã có ' + def.name;
      let what = null;
      if (t === 'trom' || t === 'pha') {
        what = msg.what || (g.p[to].hand.length ? 'hand' : EQ_SLOTS.find(k => g.p[to].eq[k]));
        if (what === 'hand' ? !g.p[to].hand.length : EQ_SLOTS.indexOf(what) < 0 || !g.p[to].eq[what]) return 'Không có lá đó';
      }
      takeCard(s, n, id);
      g.last = { by: n, t, to: to || null, turn: g.turnNo };
      if (def.eq) {
        const old = p.eq[def.eq]; if (old) toDisc(s, old, { by: n, how: 'replace' });
        p.eq[def.eq] = c;
        log(s, '🎒 ' + n + ' trang bị ' + def.name);
        ev(s, { type: 'equip', who: n, card: t, id: c.id, old: old ? old.t : null, oldId: old ? old.id : null });
        return null;
      }
      if (t === 'samset') {
        p.judge = c;
        log(s, '⚡ ' + n + ' đặt Sấm Sét');
        ev(s, { type: 'judgeset', who: n, id: c.id });
        return null;
      }
      toDisc(s, c, { by: n, how: 'play', to: to || null });
      ev(s, { type: 'play', by: n, card: t, id: c.id, to: to || null });
      if (t === 'sat') {
        g.sat++; heat(s, n, to);
        const wine = g.wine, hc = has(s, n, 'huchu'), dmg = 1 + (wine ? 1 : 0) + (hc ? 1 : 0); g.wine = false;
        log(s, '⚔️ ' + n + ' Sát ' + to);
        if ((has(s, n, 'truongphi') && g.sat > 1) || (has(s, n, 'tonthuong') && dist(s, n, to) > baseRange(s, n))) { p.skills++; skill(s, n, { to }); }
        openPend(s, { kind: 'sat', from: n, wait: [to], all: [to], card: t, cardId: c.id, ans: [], dmg, wine, huchu: hc, need: has(s, n, 'quanvu') ? 2 : 1 }, now);
      } else if (t === 'dao') {
        const who = to && to !== n ? to : n;
        heal(s, who, 1, n); log(s, '🍑 ' + (who === n ? n + ' ăn Đào' : n + ' cho ' + who + ' ăn Đào'));
        if (who !== n) { p.skills++; skill(s, n, { to: who }); draw(s, n, 1); ev(s, { type: 'draw', who: n, n: 1 }); if (g.p[who].role === 'mc') g.heat[n] -= 2; }
      } else if (t === 'ruou') {
        g.wine = true; g.drank = true; log(s, '🍶 ' + n + ' uống Rượu');
      } else if (t === 'muaten') {
        const l = alive(s), i = l.indexOf(n), wait = l.slice(i + 1).concat(l.slice(0, i));
        log(s, '🏹 ' + n + ' bắn Mưa Tên');
        openPend(s, { kind: 'muaten', from: n, wait, all: wait.slice(), card: t, cardId: c.id, ans: [] }, now);
      } else if (t === 'quyetdau') {
        heat(s, n, to); log(s, '🤺 ' + n + ' thách ' + to + ' Quyết Đấu');
        openPend(s, { kind: 'duel', from: n, a: n, b: to, cur: to, wait: [to], all: [to], rounds: 0, card: t, cardId: c.id, ans: [] }, now);
      } else if (t === 'trom' || t === 'pha') {
        heat(s, n, to);
        const v = g.p[to]; let got;
        if (what === 'hand') got = v.hand.splice(rnd(v.hand.length), 1)[0]; else { got = v.eq[what]; v.eq[what] = null; }
        if (t === 'trom') { p.hand.push(got); log(s, '🤏 ' + n + ' trộm ' + (what === 'hand' ? '1 lá' : CARDS[got.t].name) + ' của ' + to); }
        else { toDisc(s, got, { by: n, how: 'break', to }); log(s, '💥 ' + n + ' phá ' + CARDS[got.t].name + ' của ' + to); }
        ev(s, { type: t === 'trom' ? 'steal' : 'break', by: n, from: to, what, card: what === 'hand' && t === 'trom' ? null : got.t, id: t === 'pha' ? got.id : undefined, secret: what === 'hand' && t === 'trom' ? got.t : undefined });
      }
      return null;
    }

    /* ---------- moves ---------- */
    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.tq;
      if (!g || s.phase !== 'play') return 'Không có ván nào';
      if (!g.p[name]) return 'Bạn không ở trong ván';
      const host = name === hostOf(s) || !s.players.some(q => q.name === hostOf(s));
      if (msg.type === 'endgame') { if (!host) return 'Chỉ chủ phòng mới kết thúc được'; finish(s, null, 'host'); return null; }
      const p = g.p[name];
      if (g.stage === 'pick') {
        if (msg.type !== 'pick') return 'Đang chọn tướng';
        if (g.pickDone) return 'Bắt đầu…';
        if (!p.offer || p.offer.indexOf(msg.hero) < 0) return 'Chọn một trong các tướng được chia';
        p.hero = msg.hero; ev(s, { type: 'picked', who: name });
        // everyone has picked: every ✓ shows for a beat, then the deal (tick, at the deadline)
        if (g.order.every(n => g.p[n].hero)) { g.pickDone = true; g.deadline = now + DONE_MS; g.total = 0; }
        return null;
      }
      if (msg.type === 'guess') {
        if (p.alive) return 'Chỉ người đã tử trận mới đoán vai';
        const t = msg.who, r = msg.role;
        if (!g.p[t] || !g.p[t].alive || t === name || t === g.mc) return 'Không đoán người này';
        if (r && ['hp', 'pd', 'md'].indexOf(r) < 0) return 'Vai không hợp lệ';
        if (r) p.guess[t] = r; else delete p.guess[t];
        return null;
      }
      if (!p.alive) return 'Bạn đã tử trận';
      if (msg.type === 'resp') {
        if (!g.pend || g.pend.doneAt || g.pend.wait.indexOf(name) < 0) return 'Không có gì để đáp trả';
        return respond(s, name, msg.ids, now);
      }
      if (g.pend) return g.pend.doneAt ? 'Chờ một chút' : 'Chờ ' + g.pend.wait.join(', ') + ' đáp trả';
      if (g.turn !== name) return 'Chưa tới lượt bạn';
      if (g.sub === 'discard') {
        const over = p.hand.length - Math.max(0, p.hp);
        if (msg.type === 'draw') { doDiscard(s, name, worst(s, name, over), now); return null; }
        if (msg.type !== 'discard') return 'Bỏ bớt bài cho bằng số máu';
        const ids = (msg.ids || []).map(Number);
        if (ids.length !== over || new Set(ids).size !== ids.length || !ids.every(id => p.hand.some(c => c.id === id))) return 'Bỏ đúng ' + over + ' lá';
        doDiscard(s, name, ids, now); return null;
      }
      if (msg.type === 'play') return play(s, name, msg, now);
      if (msg.type === 'end' || msg.type === 'draw') { endTurn(s, name, now, msg.type === 'draw'); return null; }
      return 'Not a move';
    }

    /* ---------- clocks ---------- */
    function tick(s, now) {
      const g = s.tq;
      if (s.phase !== 'play' || !g) return false;
      if (g.pend && g.pend.doneAt) { if (now < g.pend.doneAt) return false; closePend(s, now); return true; }
      if (g.pend) {
        if (now < g.pend.deadline) return false;
        log(s, '⏰ Hết giờ đáp trả');
        g.pend.wait.slice().forEach(n => { if (s.phase === 'play' && g.pend && g.pend.wait.indexOf(n) >= 0) respond(s, n, [], now); });
        return true;
      }
      if (!g.deadline || now < g.deadline) return false;
      if (g.stage === 'pick') { deal(s, now); return true; }
      if (g.stage !== 'play') return false;
      const n = g.turn;
      log(s, '⏰ ' + n + ' hết giờ');
      endTurn(s, n, now, true);
      return true;
    }
    const due = s => { const g = s.tq; if (s.phase !== 'play' || !g) return []; if (g.pend) return [g.pend.doneAt || g.pend.deadline]; return g.deadline ? [g.deadline] : []; };
    function needed(s) {
      const g = s.tq; if (!g || s.phase !== 'play') return [];
      if (g.stage === 'pick') return g.pickDone ? [] : g.order.filter(n => !g.p[n].hero);
      if (g.pend) return g.pend.wait.slice();
      return g.turn ? [g.turn] : [];
    }

    /* ---------- bots ---------- */
    // how much this bot wants to hurt x (> 0: an enemy), from its role and what everyone has done in the open
    function foe(s, me, x) {
      const g = s.tq, r = g.p[me].role, h = g.heat[x] || 0, xr = g.p[x].role;
      if (x === me || !g.p[x].alive) return -99;
      if (r === 'mc') return h > 0 ? h : h < 0 ? -1 : 0.4;
      if (r === 'hp') return xr === 'mc' ? -99 : h > 0 ? h : h < 0 ? -1 : 0.3;
      if (r === 'pd') return xr === 'mc' ? 9 : h < 0 ? 1 - h : h > 2 ? -1 : 0.3;
      // Nội Gián, from what is public (the role counts, the fallen, the heat): never at Chúa Công while a Phản Tặc lives
      // or anyone else stands; otherwise side with the weaker team, so neither wins before it is alone
      const others = alive(s).filter(n => n !== me && g.p[n].role !== 'mc');
      const pdLeft = g.order.filter(n => g.p[n].role === 'pd').length - g.kills.filter(k => k.role === 'pd').length;
      if (xr === 'mc') return others.length || pdLeft > 0 ? -2 : 9;
      const reb = others.filter(n => (g.heat[n] || 0) > 0), loy = [g.mc].concat(others.filter(n => (g.heat[n] || 0) < 0));
      const hpOf = l => l.reduce((a, n) => a + g.p[n].hp, 0);
      if (hpOf(loy) <= hpOf(reb)) return h > 0 ? 1.5 + h * 0.5 : h < 0 ? -0.5 : 0.5; // Chúa Công is losing: hit the rebels
      return h < 0 ? 1.5 - h * 0.5 : h > 0 ? 0.25 : 0.5; // the rebels are losing: hit the loyal
    }
    const best = (s, me, list) => list.map(x => ({ x, f: foe(s, me, x) + Math.random() * 0.2 })).filter(o => o.f > 0.2).sort((a, b) => b.f - a.f).map(o => o.x)[0] || null;
    const PREF = ['huchu', 'quanvu', 'truongphi', 'trieuvan', 'taothao', 'giacat', 'luubi', 'tonthuong'];
    function botMove(s, name) {
      const g = s.tq; if (!g || s.phase !== 'play' || !g.p[name]) return null;
      const p = g.p[name];
      if (g.stage === 'pick') { if (p.hero || !p.offer) return null; return { type: 'pick', hero: p.offer.slice().sort((a, b) => PREF.indexOf(a) - PREF.indexOf(b))[0] }; }
      if (!p.alive) return null;
      if (g.pend) {
        if (g.pend.wait.indexOf(name) < 0) return null;
        const need = respNeed(s, name), ids = pickResp(s, name, need);
        // a duel with a friend is not worth the cards; otherwise answer whenever possible
        if (g.pend.kind === 'duel' && ids && foe(s, name, name === g.pend.a ? g.pend.b : g.pend.a) < 0 && p.hp > 2) return { type: 'resp', ids: [] };
        return { type: 'resp', ids: ids || [] };
      }
      if (g.turn !== name || g.stage !== 'play') return null;
      if (g.sub === 'discard') return { type: 'discard', ids: worst(s, name, p.hand.length - Math.max(0, p.hp)) };
      const h = p.hand, find = t => h.find(c => c.t === t), others = alive(s).filter(x => x !== name), mcHp = g.p[g.mc].hp;
      // heal
      const r = find('dao');
      if (r && p.hp < p.max) return { type: 'play', id: r.id };
      if (r && has(s, name, 'luubi') && (p.role === 'hp' || p.role === 'mc')) { const w = others.find(x => (g.p[x].role === 'mc' || (p.role === 'mc' && g.heat[x] < 0)) && g.p[x].hp < g.p[x].max); if (w) return { type: 'play', id: r.id, to: w }; }
      // gear up
      for (const c of h) {
        const d = CARDS[c.t]; if (!d.eq) continue;
        if (d.eq === 'w') { const cur = p.eq.w ? CARDS[p.eq.w.t].range : 0; if (d.range > cur || (c.t === 'lienno' && !freeSat(s, name) && h.filter(x => x.t === 'sat').length >= 2)) return { type: 'play', id: c.id }; }
        else if (!p.eq[d.eq]) return { type: 'play', id: c.id };
      }
      const ss = find('samset'); if (ss && !p.judge) return { type: 'play', id: ss.id };
      // the area attack: not while Chúa Công is on 1 máu, unless Chúa Công is the one to fall
      const safe = p.role === 'pd' || (p.role === 'md' && others.length === 1) || mcHp > 1;
      const mt = find('muaten'); if (mt && safe && others.some(x => foe(s, name, x) > 0.2)) return { type: 'play', id: mt.id };
      const sats = h.filter(c => c.t === 'sat').length;
      const qd = find('quyetdau'); if (qd) { const x = best(s, name, others); if (x && sats >= 1) return { type: 'play', id: qd.id, to: x }; }
      for (const t of ['pha', 'trom']) {
        const c = find(t); if (!c) continue;
        const x = best(s, name, others.filter(o => !canTarget(s, name, t, o))); if (!x) continue;
        const v = g.p[x], what = v.eq.giap ? 'giap' : v.eq.w ? 'w' : v.hand.length ? 'hand' : EQ_SLOTS.find(k => v.eq[k]);
        return { type: 'play', id: c.id, to: x, what };
      }
      const ch = find('sat');
      if (ch && canSat(s, name)) {
        const x = best(s, name, others.filter(o => dist(s, name, o) <= range(s, name)));
        if (x) { const ru = find('ruou'); if (ru && !g.drank && !g.wine) return { type: 'play', id: ru.id }; return { type: 'play', id: ch.id, to: x }; }
      }
      return { type: 'end' };
    }
    function kick(s, name) {
      const g = s.tq, pl = byName(s, name);
      if (s.phase !== 'play' || !pl || !g || !g.p[name]) return 'Cannot remove';
      const p = g.p[name], now = Date.now();
      if (g.stage === 'pick') {
        s.players = s.players.filter(q => q !== pl); g.order = g.order.filter(n => n !== name); delete g.p[name];
        if (name === g.mc || g.order.length < 2) { finish(s, null, 'empty'); return null; }
        if (checkWin(s)) return null; // the last enemy left before the first turn
        if (!g.pickDone && g.order.every(n => g.p[n].hero)) { g.pickDone = true; g.deadline = now + DONE_MS; g.total = 0; }
        return null;
      }
      if (!p.alive) return null;
      log(s, '🚪 ' + name + ' rời ván');
      const turnWas = g.turn === name, pd = g.pend;
      die(s, name, null);
      if (s.phase !== 'play') return null;
      if (pd && g.pend === pd) {
        if (pd.doneAt) { /* the beat runs out by itself */ }
        else if (pd.kind === 'duel' && (pd.a === name || pd.b === name)) closePend(s, now);
        else if (!pd.wait.length) closePend(s, now);
      } else if (turnWas && !g.pend) nextTurn(s, now);
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.tq, me = name && g && g.p[name] ? name : null, over = s.phase === 'over', o = opts(s);
      const base = { gameId: 'tamquoc', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map(p => ({ name: p.name, alive: p.alive, place: p.place, chips: 0 })), log: s.log.slice(-30), events: s.events.map(e => (e.secret === undefined ? e : Object.assign({}, e, { secret: undefined }, name && (name === e.by || name === e.from) ? { card: e.secret } : {}))), winner: s.winner, awards: s.awards || null, notices: [] };
      if (!g) return base;
      const mp = me ? g.p[me] : null, myAlive = !!(mp && mp.alive && g.stage === 'play');
      const pd = g.pend;
      const seatsV = g.order.map(n => {
        const p = g.p[n], seeRole = over || n === me || p.role === 'mc' || !p.alive;
        const d = myAlive && p.alive && n !== me ? dist(s, me, n) : null;
        return { name: n, alive: p.alive, hero: p.hero, hp: p.hp, max: p.max, cards: p.hand.length,
          eq: { w: p.eq.w ? p.eq.w.t : null, giap: p.eq.giap ? p.eq.giap.t : null },
          judge: p.judge ? p.judge.id : null, wine: !!(g.wine && g.turn === n && p.alive),
          role: seeRole ? p.role : null, picked: !!p.hero, dist: d, inRange: d != null && d <= range(s, me), near: d != null && d <= 1,
          range: p.alive && g.stage === 'play' ? range(s, n) : null, killedBy: p.killedBy, diedAt: p.diedAt };
      });
      const g2 = mp ? mp.guess : {};
      let myResp = null;
      if (pd && me && pd.wait.indexOf(me) >= 0) { const need = respNeed(s, me), ids = pickResp(s, me, need); myResp = { k: need.k, types: need.types, ids: ids || null }; }
      // the beats (every pick ✓, every answer in) run no clock: the turn clock stays paused
      const beat = !!((pd && pd.doneAt) || (g.stage === 'pick' && g.pickDone));
      const ms = beat ? null : pd ? Math.max(0, pd.deadline - now) : g.deadline ? Math.max(0, g.deadline - now) : null;
      return Object.assign(base, {
        stage: g.stage, pickDone: !!g.pickDone, endAgo: g.endAt ? Math.max(0, now - g.endAt) : null, order: g.order.slice(), seatsV, mc: g.mc, turn: g.turn, turnNo: g.turnNo, sub: g.sub, satUsed: g.sat,
        myRole: mp ? mp.role : null, myHero: mp ? mp.hero : null, offer: mp && g.stage === 'pick' ? mp.offer : null, myPicked: !!(mp && mp.hero),
        hand: mp ? mp.hand.map(c => ({ id: c.id, t: c.t })) : [], myAlive, canSat: !!(myAlive && g.turn === me && canSat(s, me)), myRange: myAlive ? range(s, me) : null,
        myTurn: !!(myAlive && g.turn === me && !pd && g.stage === 'play'), wine: !!g.wine, drank: !!g.drank,
        mustDrop: mp && g.sub === 'discard' && g.turn === me ? Math.max(0, mp.hand.length - Math.max(0, mp.hp)) : 0,
        pend: pd ? { id: pd.id, kind: pd.kind, from: pd.from, wait: pd.wait.slice(), all: (pd.all || []).slice(), a: pd.a || null, b: pd.b || null, cur: pd.cur || null, rounds: pd.rounds || 0, card: pd.card, res: Object.assign({}, pd.res || {}), lost: Object.assign({}, pd.lost || {}), done: !!pd.doneAt, loser: pd.loser || null, cardId: pd.cardId || null, ans: (pd.ans || []).map(x => Object.assign({}, x)),
          need: pd.need || 1, dmg: pd.dmg || 1, wine: !!pd.wine, huchu: !!pd.huchu } : null, myGuess: Object.assign({}, g2 || {}),
        myResp, ms, msTotal: pd ? REACT_MS : g.total, deck: g.deck.length, discTop: g.disc.length ? g.disc[g.disc.length - 1].t : null, discTail: g.disc.slice(-16).map(c => ({ id: c.id, t: c.t })), pile: g.disc.length && g.pile && g.pile.id === g.disc[g.disc.length - 1].id ? Object.assign({}, g.pile) : null, last: g.last,
        win: g.win, why: g.why || null, winners: g.winners.slice(), kills: g.kills.slice(), hits: over ? g.hits.slice() : [], strikes: g.strikes.slice(),
        stats: over ? g.order.map(n => ({ name: n, saves: g.p[n].saves || 0, duels: g.p[n].duels || 0, armor: g.p[n].armor || 0, skills: g.p[n].skills || 0, dealt: g.p[n].dealt, taken: g.p[n].taken, dodges: g.p[n].dodges, minHp: g.p[n].minHp, low: g.p[n].low, kills: g.p[n].kills, alive: g.p[n].alive, guessN: Object.keys(g.p[n].guess).length, guessOk: Object.keys(g.p[n].guess).filter(x => g.p[x] && g.p[x].role === g.p[n].guess[x]).length, hp: g.p[n].hp, max: g.p[n].max, role: g.p[n].role, hero: g.p[n].hero })) : null,
        inGame: !!me, canEnd: !!(me && (me === hostOf(s) || !s.players.some(q => q.name === hostOf(s))))
      });
    }

    return { BONUS, bonus, DEFAULTS, OPTS_OK, ROLE, ROLES, HEROES, PLAIN, CARDS, TEAM, EQ_SLOTS, DECK_N, STRIKE, REACT_MS, PICK_MS, DONE_MS, start, again, act, tick, due, needed, botMove, kick, view, dist, range };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.TamQuoc = make(root.Engine);
})(this);
