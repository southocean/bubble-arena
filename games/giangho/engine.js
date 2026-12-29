/* Giang Hồ (võ lâm loạn chiến) — a hidden-role card shootout with seat distance, in a wuxia world of old Việt Nam.
   Pure state machine on the room (s.gh). Original names only.
   Roles (dealt secretly, Minh Chủ revealed): Minh Chủ (+1 máu, goes first) + Hộ Pháp keep the đại hội; Phản Đồ win when
   Minh Chủ dies; Ma Đầu wins only by being the last one standing (Minh Chủ killed last).
   Stages: pick (each player picks 1 of 2 heroes; off → plain Hiệp Khách) → play (turns round the seats: rút 2, play cards,
   only 1 Chém a turn, discard down to máu) → end. Reactions (Đỡ / Chém / chịu đòn) go to the target's phone with a short clock.
   Distance: alive seats round the table, the shorter way; Ngựa Ô +1 to be reached, Khinh Công −1 to reach others.
   Browser: window.GiangHo = make(window.Engine). Node: require(...)(E). */
(function (root) {
  'use strict';

  function make(E) {
    const DEFAULTS = { turnSec: 45, heroes: 1 };
    const OPTS_OK = { turnSec: [0, 30, 45, 60], heroes: [0, 1] };
    const PICK_MS = 30000, REACT_MS = 10000, DISCARD_MS = 20000;
    const DONE_MS = 900; // a step that needs everyone finishes on screen first: the last ✓ / answer shows before the game moves on (NAM-NGU §5b)
    const ROLE = { mc: 'Minh Chủ', hp: 'Hộ Pháp', pd: 'Phản Đồ', md: 'Ma Đầu' };
    const ROLES = { 4: ['mc', 'pd', 'pd', 'md'], 5: ['mc', 'pd', 'pd', 'md', 'hp'], 6: ['mc', 'pd', 'pd', 'md', 'hp', 'pd'], 7: ['mc', 'pd', 'pd', 'md', 'hp', 'pd', 'hp'] };
    // heroes: máu and one ability each (tuned so every hero is worth picking; see docs/GIANGHO.md)
    const HEROES = {
      kiemkhach: { name: 'Kiếm Khách', hp: 3, txt: 'Chém bao nhiêu lần tùy ý mỗi lượt.' },
      nuhiep: { name: 'Nữ Hiệp', hp: 4, txt: 'Khi đáp trả, Chém và Đỡ dùng thay cho nhau.' },
      hoathuong: { name: 'Hòa Thượng', hp: 4, txt: 'Bỏ 2 lá bất kỳ để hồi 1 máu, cả khi hấp hối.' },
      thany: { name: 'Thần Y', hp: 4, txt: 'Cho người khác uống Rượu Thuốc, và rút 1 lá mỗi lần.' },
      cungthu: { name: 'Cung Thủ', hp: 4, txt: 'Tầm đánh +1.' },
      daotac: { name: 'Đạo Tặc', hp: 3, txt: 'Đầu lượt, lá đầu tiên rút từ tay một người khác.' },
      tuuquy: { name: 'Tửu Quỷ', hp: 4, txt: 'Rượu Thuốc hồi 2 máu.' },
      vosu: { name: 'Võ Sư', hp: 4, txt: 'Quyết Đấu với Võ Sư: đối thủ phải ra 2 Chém mỗi lần.' }
    };
    const PLAIN = { name: 'Hiệp Khách', hp: 4, txt: 'Không có tuyệt kỹ.' };
    const HERO_IDS = Object.keys(HEROES);
    // the deck: 80 cards
    const CARDS = {
      chem: { name: 'Chém', n: 25, aim: 'range', txt: 'Chém một người trong tầm. Họ phải Đỡ, không thì mất 1 máu.' },
      do: { name: 'Đỡ', n: 13, txt: 'Chặn một nhát Chém hoặc Ám Khí. Chỉ dùng khi bị đánh.' },
      ruou: { name: 'Rượu Thuốc', n: 7, txt: 'Hồi 1 máu. Hết máu mà còn Rượu Thuốc thì tự uống để sống.' },
      amkhi: { name: 'Ám Khí', n: 2, txt: 'Mọi người khác phải Đỡ, không thì mất 1 máu.' },
      loanchien: { name: 'Loạn Chiến', n: 2, txt: 'Mọi người khác phải ra Chém, không thì mất 1 máu.' },
      trom: { name: 'Trộm', n: 4, aim: 'near', txt: 'Lấy một lá (trên tay hoặc trang bị) của người cách 1.' },
      pha: { name: 'Phá', n: 4, aim: 'any', txt: 'Bỏ một lá (trên tay hoặc trang bị) của bất kỳ ai.' },
      quyetdau: { name: 'Quyết Đấu', n: 3, aim: 'any', txt: 'Hai bên lần lượt ra Chém, ai hết trước mất 1 máu.' },
      tiecruou: { name: 'Tiệc Rượu', n: 2, txt: 'Mọi người còn sống hồi 1 máu.' },
      tinhbao: { name: 'Tình Báo', n: 3, txt: 'Rút 2 lá.' },
      doandao: { name: 'Đoản Đao', n: 2, eq: 'w', range: 1, txt: 'Vũ khí tầm 1. Chém không giới hạn.' },
      kiem: { name: 'Kiếm', n: 3, eq: 'w', range: 2, txt: 'Vũ khí tầm 2.' },
      thuong: { name: 'Thương', n: 2, eq: 'w', range: 3, txt: 'Vũ khí tầm 3.' },
      cung: { name: 'Cung', n: 2, eq: 'w', range: 4, txt: 'Vũ khí tầm 4.' },
      no: { name: 'Nỏ Liên Châu', n: 1, eq: 'w', range: 5, txt: 'Vũ khí tầm 5.' },
      nguao: { name: 'Ngựa Ô', n: 3, eq: 'nguao', txt: 'Người khác thấy bạn xa thêm 1.' },
      khinhcong: { name: 'Khinh Công', n: 2, eq: 'khinhcong', txt: 'Bạn thấy người khác gần thêm 1.' }
    };
    const EQ_SLOTS = ['w', 'nguao', 'khinhcong'];
    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    const opts = s => Object.assign({}, DEFAULTS, s.ghOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    function log(s, m) { s.log.push(m); if (s.log.length > 80) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 40) s.events.shift(); }
    const P = (s, n) => s.gh.p[n];
    const alive = s => s.gh.order.filter(n => s.gh.p[n].alive);
    const hero = (s, n) => (s.gh.p[n].hero && HEROES[s.gh.p[n].hero]) || PLAIN;
    const has = (s, n, h) => s.gh.p[n].hero === h;

    /* ---------- distance and range ---------- */
    function dist(s, a, b) {
      if (a === b) return 0;
      const l = alive(s), i = l.indexOf(a), j = l.indexOf(b);
      if (i < 0 || j < 0) return 99;
      const d = Math.abs(i - j), ring = Math.min(d, l.length - d);
      return Math.max(1, ring + (P(s, b).eq.nguao ? 1 : 0) - (P(s, a).eq.khinhcong ? 1 : 0));
    }
    const range = (s, n) => { const w = P(s, n).eq.w; return (w ? CARDS[w.t].range : 1) + (has(s, n, 'cungthu') ? 1 : 0); };
    const freeChem = (s, n) => has(s, n, 'kiemkhach') || !!(P(s, n).eq.w && P(s, n).eq.w.t === 'doandao');
    const canChem = (s, n) => freeChem(s, n) || s.gh.chem < 1;
    const cardsOf = (s, n) => P(s, n).hand.length + EQ_SLOTS.filter(k => P(s, n).eq[k]).length;

    /* ---------- deck ---------- */
    function newDeck() {
      const d = []; let id = 1;
      Object.keys(CARDS).forEach(t => { for (let i = 0; i < CARDS[t].n; i++) d.push({ id: id++, t }); });
      return shuffle(d);
    }
    function draw1(s) {
      const g = s.gh;
      if (!g.deck.length) { if (!g.disc.length) return null; g.deck = shuffle(g.disc); g.disc = []; ev(s, { type: 'reshuffle' }); }
      return g.deck.pop();
    }
    function draw(s, n, k) { const got = []; for (let i = 0; i < k; i++) { const c = draw1(s); if (!c) break; P(s, n).hand.push(c); got.push(c); } return got; }
    // the pile remembers what put its top card there, so the table can say it (the caption and the pile never disagree)
    const toDisc = (s, c, m) => { if (c) { s.gh.disc.push(c); s.gh.pile = Object.assign({ t: c.t, id: c.id, turn: s.gh.turnNo, by: null, how: 'drop', to: null }, m || {}); } };
    function takeCard(s, n, id) { const h = P(s, n).hand, i = h.findIndex(c => c.id === id); return i < 0 ? null : h.splice(i, 1)[0]; }

    /* ---------- start ---------- */
    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 4) return 'Cần ít nhất 4 người';
      if (names.length > 7) return 'Giang Hồ dành cho 4–7 người';
      const o = opts(s), now = Date.now();
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(n => ({ name: n, chips: 0, alive: true, place: null, hand: [] }));
      const dealt = E.dealRoles(s, 'giangho', names, ROLES[names.length]), roles = names.map(n => dealt[n]);
      const g = s.gh = { stage: 'pick', order: names.slice(), p: {}, deck: [], disc: [], turn: null, turnNo: 0, sub: null, chem: 0, pend: null,
        deadline: null, total: 0, heat: {}, kills: [], hits: [], win: null, winners: [], mc: null, last: null, pauseLeft: null };
      // hero offers: never the same hero twice at a table; 8 heroes, so with 5+ players some get one offer instead of two
      const pool = shuffle(HERO_IDS.slice()), two = Math.max(0, HERO_IDS.length - names.length), order = shuffle(names.map((n, i) => i));
      const offers = names.map(() => []); order.forEach(i => offers[i].push(pool.pop())); order.slice(0, two).forEach(i => offers[i].push(pool.pop()));
      names.forEach((n, i) => {
        g.p[n] = { role: roles[i], hero: null, offer: o.heroes ? offers[i] : null, hp: 0, max: 0, hand: [], eq: { w: null, nguao: null, khinhcong: null }, alive: true,
          dealt: 0, taken: 0, dodges: 0, minHp: 99, low: 0, killedBy: null, diedAt: null, kills: 0, guess: {} };
        g.heat[n] = 0;
        if (roles[i] === 'mc') g.mc = n;
      });
      g.deck = newDeck();
      log(s, '⚔️ Giang Hồ · ' + names.length + ' người · Minh Chủ: ' + g.mc);
      ev(s, { type: 'start', mc: g.mc });
      if (o.heroes) { g.deadline = now + PICK_MS; g.total = PICK_MS; } else deal(s, now);
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.gh = null; return E.again(s); }

    function deal(s, now) {
      const g = s.gh;
      g.order.forEach(n => {
        const p = g.p[n];
        if (opts(s).heroes && !p.hero) p.hero = p.offer[0];
        p.max = hero(s, n).hp + (p.role === 'mc' ? 1 : 0); p.hp = p.max; p.minHp = p.hp;
        draw(s, n, p.max);
      });
      g.stage = 'play';
      ev(s, { type: 'deal' });
      beginTurn(s, g.mc, now);
    }

    /* ---------- turns ---------- */
    function setTurnClock(s, now) { const o = opts(s), g = s.gh; g.deadline = o.turnSec ? now + o.turnSec * 1000 : null; g.total = o.turnSec * 1000; }
    function beginTurn(s, n, now) {
      const g = s.gh;
      g.turn = n; g.turnNo++; g.chem = 0; g.pend = null; g.pauseLeft = null;
      const p = P(s, n); if (p.hp === 1) p.low++;
      ev(s, { type: 'turn', who: n, no: g.turnNo });
      setTurnClock(s, now);
      const victims = g.order.filter(x => x !== n && g.p[x].alive && g.p[x].hand.length);
      if (has(s, n, 'daotac') && victims.length) { g.sub = 'draw'; return; }
      g.sub = 'play';
      const got = draw(s, n, 2);
      ev(s, { type: 'draw', who: n, n: got.length });
    }
    function stealDraw(s, n, from) {
      const g = s.gh;
      if (from) {
        const v = P(s, from), c = v.hand.splice(rnd(v.hand.length), 1)[0];
        P(s, n).hand.push(c);
        log(s, '🥷 ' + n + ' móc 1 lá của ' + from);
        ev(s, { type: 'steal', by: n, from, what: 'hand', card: null, draw: true, secret: c.t });
        draw(s, n, 1);
        ev(s, { type: 'draw', who: n, n: 1 });
      } else { const got = draw(s, n, 2); ev(s, { type: 'draw', who: n, n: got.length }); }
      g.sub = 'play';
    }
    function nextTurn(s, now) {
      const g = s.gh, l = g.order, i = l.indexOf(g.turn);
      for (let k = 1; k <= l.length; k++) { const n = l[(i + k) % l.length]; if (g.p[n].alive) { beginTurn(s, n, now); return; } }
    }
    // the worst cards to let go of (bots and the clock): keep Rượu, Đỡ and Tình Báo
    const VAL = { do: 9, ruou: 10, chem: 6, amkhi: 7, loanchien: 6, quyetdau: 5, tinhbao: 8, tiecruou: 4, trom: 5, pha: 5 };
    function worst(s, n, k) { return P(s, n).hand.slice().sort((a, b) => (VAL[a.t] || 3) - (VAL[b.t] || 3)).slice(0, k).map(c => c.id); }
    function endTurn(s, n, now, auto) {
      const g = s.gh, p = P(s, n), over = p.hand.length - Math.max(0, p.hp);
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
      const g = s.gh, p = P(s, n);
      if (!p.alive) return;
      p.hp -= k; p.taken += k; if (by && g.p[by]) g.p[by].dealt += k;
      g.hits.push({ by: by || null, to: n, n: k, why, turn: g.turnNo });
      log(s, '🩸 ' + n + ' mất ' + k + ' máu' + (by ? ' (' + by + ')' : ''));
      ev(s, { type: 'hit', by: by || null, to: n, n: k, why, hp: p.hp });
      // at 0: a Rượu Thuốc in the hand is drunk at once; a Hòa Thượng can give up 2 cards
      while (p.hp <= 0) {
        const r = p.hand.find(c => c.t === 'ruou');
        if (r) { toDisc(s, takeCard(s, n, r.id), { by: n, how: 'save' }); p.saves = (p.saves || 0) + 1; p.hp += has(s, n, 'tuuquy') ? 2 : 1; log(s, '🍶 ' + n + ' uống Rượu Thuốc, thoát chết'); ev(s, { type: 'save', who: n, how: 'ruou', hp: p.hp }); continue; }
        if (has(s, n, 'hoathuong') && p.hand.length >= 2) { worst(s, n, 2).forEach(id => toDisc(s, takeCard(s, n, id), { by: n, how: 'save' })); p.saves = (p.saves || 0) + 1; p.hp += 1; log(s, '📿 ' + n + ' bỏ 2 lá, thoát chết'); ev(s, { type: 'save', who: n, how: 'monk', hp: p.hp }); continue; }
        break;
      }
      p.minHp = Math.min(p.minHp, Math.max(0, p.hp));
      if (p.hp <= 0) die(s, n, by);
    }
    function die(s, n, by) {
      const g = s.gh, p = P(s, n);
      p.alive = false; p.hp = 0; p.killedBy = by || null; p.diedAt = g.turnNo;
      const pl = byName(s, n); if (pl) pl.alive = false;
      p.hand.forEach(c => toDisc(s, c, { by: n, how: 'dead' })); p.hand = [];
      EQ_SLOTS.forEach(k => { toDisc(s, p.eq[k], { by: n, how: 'dead' }); p.eq[k] = null; });
      if (by && g.p[by]) g.p[by].kills++;
      // the death banner covers the table for ~2.6 s: the clocks wait for it
      if (g.deadline) g.deadline += 2800; if (g.pauseLeft != null) g.pauseLeft += 2800; if (g.pend && g.pend.deadline) g.pend.deadline += 2800;
      g.kills.push({ who: n, role: p.role, by: by || null, turn: g.turnNo });
      log(s, '💀 ' + n + ' gục ngã · ' + ROLE[p.role] + (by ? ' (bởi ' + by + ')' : ''));
      ev(s, { type: 'death', who: n, role: p.role, by: by || null });
      if (g.pend) g.pend.wait = (g.pend.wait || []).filter(x => x !== n);
      if (checkWin(s)) return;
      if (by && g.p[by] && g.p[by].alive) {
        if (p.role === 'pd') { const got = draw(s, by, 3); log(s, '🎁 ' + by + ' hạ Phản Đồ, rút ' + got.length + ' lá'); ev(s, { type: 'reward', who: by, n: got.length }); }
        else if (p.role === 'hp' && g.p[by].role === 'mc') {
          const m = g.p[by]; m.hand.forEach(c => toDisc(s, c, { by, how: 'penalty' })); m.hand = []; EQ_SLOTS.forEach(k => { toDisc(s, m.eq[k], { by, how: 'penalty' }); m.eq[k] = null; });
          log(s, '😱 Minh Chủ hạ nhầm Hộ Pháp, mất hết bài'); ev(s, { type: 'penalty', who: by });
        }
      }
    }
    function checkWin(s) {
      const g = s.gh, l = alive(s), roles = l.map(n => g.p[n].role);
      let win = null;
      if (roles.indexOf('mc') < 0) win = l.length === 1 && roles[0] === 'md' ? 'md' : 'pd';
      else if (roles.indexOf('pd') < 0 && roles.indexOf('md') < 0) win = 'mc';
      if (!win) return false;
      finish(s, win, null);
      return true;
    }
    const TEAM = { mc: 'Minh Chủ và Hộ Pháp', pd: 'Phản Đồ', md: 'Ma Đầu' };
    function finish(s, win, why) {
      const g = s.gh;
      g.stage = 'end'; g.deadline = null; g.pend = null; g.win = win; g.why = why || null; g.endAt = Date.now();
      s.phase = 'over'; s.winner = win;
      const team = r => (win === 'mc' ? r === 'mc' || r === 'hp' : r === win);
      s.players.forEach(p => { p.place = win && g.p[p.name] && team(g.p[p.name].role) ? 1 : 2; });
      g.winners = s.players.filter(p => p.place === 1).map(p => p.name);
      log(s, win ? '🏆 ' + (win === 'mc' && !g.order.some(n => g.p[n].role === 'hp') ? ROLE.mc : TEAM[win]) + ' thắng' : '🛑 Ván dừng'); // a table of 4 has no Hộ Pháp
      ev(s, { type: 'gameover', win, winners: g.winners.slice(), why: why || null });
    }

    /* ---------- reactions ---------- */
    // what this player may answer with: the card types, and how many
    function respNeed(s, n) {
      const g = s.gh, pd = g.pend; if (!pd) return null;
      const nh = has(s, n, 'nuhiep');
      if (pd.kind === 'chem' || pd.kind === 'amkhi') return { types: nh ? ['do', 'chem'] : ['do'], k: 1 };
      if (pd.kind === 'loan') return { types: nh ? ['chem', 'do'] : ['chem'], k: 1 };
      if (pd.kind === 'duel') { const foe = n === pd.a ? pd.b : pd.a; return { types: nh ? ['chem', 'do'] : ['chem'], k: has(s, foe, 'vosu') ? 2 : 1 }; }
      return null;
    }
    const pickResp = (s, n, need) => { const out = []; need.types.forEach(t => P(s, n).hand.forEach(c => { if (c.t === t && out.length < need.k && out.indexOf(c.id) < 0) out.push(c.id); })); return out.length >= need.k ? out : null; };
    function openPend(s, pd, now) {
      const g = s.gh;
      if (g.deadline) g.pauseLeft = Math.max(3000, g.deadline - now);
      pd.deadline = now + REACT_MS; pd.id = (g.pendNo = (g.pendNo || 0) + 1);
      g.pend = pd;
    }
    // everyone has answered an area attack (or the duel is decided): the answers stay on screen for a beat, then the turn goes on
    function donePend(s, pd, now) {
      pd.wait = []; pd.doneAt = now + DONE_MS;
    }
    function closePend(s, now) {
      const g = s.gh, pd = g.pend; g.pend = null;
      // the cards of the move leave the table together, to the discard pile
      if (pd && pd.cardId) ev(s, { type: 'sweep', pend: { kind: pd.kind, from: pd.from, a: pd.a || null, b: pd.b || null, all: (pd.all || []).slice() },
        cards: [{ id: pd.cardId, t: pd.card, by: pd.from, atk: true }].concat((pd.ans || []).map(x => ({ id: x.id, t: x.t, by: x.by }))) });
      if (s.phase !== 'play') return;
      if (!g.p[g.turn].alive) { nextTurn(s, now); return; }
      if (g.pauseLeft != null) { g.deadline = now + g.pauseLeft; g.pauseLeft = null; }
    }
    function respond(s, n, ids, now) {
      const g = s.gh, pd = g.pend, need = respNeed(s, n);
      ids = (ids || []).map(Number);
      if (ids.length) {
        if (ids.length !== need.k || new Set(ids).size !== ids.length) return need.k > 1 ? 'Cần ' + need.k + ' lá Chém' : 'Chọn 1 lá';
        const hand = P(s, n).hand;
        if (!ids.every(id => hand.some(c => c.id === id && need.types.indexOf(c.t) >= 0))) return pd.kind === 'chem' || pd.kind === 'amkhi' ? 'Cần lá Đỡ' : 'Cần lá Chém';
        const used = ids.map(id => takeCard(s, n, id)); used.forEach(c => toDisc(s, c, { by: n, how: pd.kind === 'chem' || pd.kind === 'amkhi' ? 'dodge' : 'chem' }));
        pd.ans = (pd.ans || []).concat(used.map(c => ({ id: c.id, t: c.t, by: n })));
        if (pd.kind === 'duel') {
          pd.rounds++; ev(s, { type: 'duelhit', who: n, cards: used.map(c => c.t), ids: used.map(c => c.id), round: pd.rounds });
          log(s, '⚔️ ' + n + ' ra Chém');
          pd.cur = n === pd.a ? pd.b : pd.a; pd.wait = [pd.cur]; pd.deadline = now + REACT_MS;
          return null;
        }
        P(s, n).dodges++; pd.res = pd.res || {}; pd.res[n] = 'ok';
        log(s, '🛡️ ' + n + ' ' + (pd.kind === 'loan' ? 'ra Chém' : 'đỡ được'));
        ev(s, { type: 'dodge', who: n, card: used[0].t, id: used[0].id, kind: pd.kind, by: pd.from });
        pd.wait = pd.wait.filter(x => x !== n);
      } else {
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
        hurt(s, n, 1, pd.from, pd.kind === 'chem' ? 'chem' : pd.kind === 'amkhi' ? 'amkhi' : 'loanchien');
      }
      if (s.phase === 'play' && g.pend === pd && !pd.wait.length) donePend(s, pd, now);
      return null;
    }

    /* ---------- playing a card ---------- */
    // who looks like whose enemy, from what everyone does in the open (the bots read this)
    function heat(s, by, to) {
      const g = s.gh;
      if (!to || by === to) return;
      if (g.p[to].role === 'mc') g.heat[by] += 3;
      else if (g.heat[to] > 0) g.heat[by] -= 1;
      else if (g.heat[to] < 0) g.heat[by] += 1;
    }
    function canTarget(s, n, t, to) {
      const g = s.gh, c = CARDS[t];
      if (!to || !g.p[to] || !g.p[to].alive) return 'Chọn một người còn sống';
      if (to === n) return 'Không tự đánh mình';
      if (c.aim === 'range' && dist(s, n, to) > range(s, n)) return to + ' ngoài tầm (cách ' + dist(s, n, to) + ', tầm ' + range(s, n) + ')';
      if (c.aim === 'near' && dist(s, n, to) > 1) return 'Trộm chỉ với người cách 1';
      if ((t === 'trom' || t === 'pha') && !cardsOf(s, to)) return to + ' không còn lá nào';
      return null;
    }
    function play(s, n, msg, now) {
      const g = s.gh, p = P(s, n), id = +msg.id, c = p.hand.find(x => x.id === id);
      if (!c) return 'Không có lá đó';
      const t = c.t, def = CARDS[t], to = msg.to || null;
      if (t === 'do') return 'Đỡ chỉ dùng khi bị đánh';
      if (def.aim) { const bad = canTarget(s, n, t, to); if (bad) return bad; }
      if (t === 'chem' && !canChem(s, n)) return 'Mỗi lượt chỉ Chém 1 lần';
      if (t === 'ruou') {
        const who = to && to !== n ? to : n;
        if (who !== n && !has(s, n, 'thany')) return 'Chỉ Thần Y cho người khác uống';
        if (!g.p[who] || !g.p[who].alive) return 'Chọn một người còn sống';
        if (g.p[who].hp >= g.p[who].max) return who === n ? 'Bạn đang đầy máu' : who + ' đang đầy máu';
      }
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
      toDisc(s, c, { by: n, how: 'play', to: to || null });
      ev(s, { type: 'play', by: n, card: t, id: c.id, to: to || null });
      if (t === 'chem') {
        g.chem++; heat(s, n, to);
        log(s, '⚔️ ' + n + ' chém ' + to);
        openPend(s, { kind: 'chem', from: n, wait: [to], all: [to], card: t, cardId: c.id, ans: [] }, now);
      } else if (t === 'ruou') {
        const who = to && to !== n ? to : n, k = has(s, who, 'tuuquy') ? 2 : 1;
        heal(s, who, k, n); log(s, '🍶 ' + (who === n ? n + ' uống Rượu Thuốc' : n + ' cho ' + who + ' uống Rượu Thuốc'));
        if (who !== n) { draw(s, n, 1); ev(s, { type: 'draw', who: n, n: 1 }); if (g.p[who].role === 'mc') g.heat[n] -= 2; }
      } else if (t === 'tiecruou') {
        log(s, '🍻 ' + n + ' mở Tiệc Rượu'); alive(s).forEach(x => heal(s, x, 1, n));
      } else if (t === 'tinhbao') {
        const got = draw(s, n, 2); log(s, '📜 ' + n + ' dùng Tình Báo'); ev(s, { type: 'draw', who: n, n: got.length });
      } else if (t === 'amkhi' || t === 'loanchien') {
        const l = alive(s), i = l.indexOf(n), wait = l.slice(i + 1).concat(l.slice(0, i));
        log(s, (t === 'amkhi' ? '✴️ ' + n + ' phóng Ám Khí' : '🔥 ' + n + ' gây Loạn Chiến'));
        openPend(s, { kind: t === 'amkhi' ? 'amkhi' : 'loan', from: n, wait, all: wait.slice(), card: t, cardId: c.id, ans: [] }, now);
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
      const g = s.gh;
      if (!g || s.phase !== 'play') return 'Không có ván nào';
      if (!g.p[name]) return 'Bạn không ở trong ván';
      const host = name === hostOf(s) || !s.players.some(q => q.name === hostOf(s));
      if (msg.type === 'endgame') { if (!host) return 'Chỉ chủ phòng mới kết thúc được'; finish(s, null, 'host'); return null; }
      const p = g.p[name];
      if (g.stage === 'pick') {
        if (msg.type !== 'pick') return 'Đang chọn nhân vật';
        if (g.pickDone) return 'Bắt đầu…';
        if (!p.offer || p.offer.indexOf(msg.hero) < 0) return 'Chọn một trong hai nhân vật';
        p.hero = msg.hero; ev(s, { type: 'picked', who: name });
        // everyone has picked: every ✓ shows for a beat, then the deal (tick, at the deadline)
        if (g.order.every(n => g.p[n].hero)) { g.pickDone = true; g.deadline = now + DONE_MS; g.total = 0; }
        return null;
      }
      if (msg.type === 'guess') {
        if (p.alive) return 'Chỉ người đã gục mới đoán vai';
        const t = msg.who, r = msg.role;
        if (!g.p[t] || !g.p[t].alive || t === name || t === g.mc) return 'Không đoán người này';
        if (r && ['hp', 'pd', 'md'].indexOf(r) < 0) return 'Vai không hợp lệ';
        if (r) p.guess[t] = r; else delete p.guess[t];
        return null;
      }
      if (!p.alive) return 'Bạn đã gục ngã';
      if (msg.type === 'resp') {
        if (!g.pend || g.pend.doneAt || g.pend.wait.indexOf(name) < 0) return 'Không có gì để đáp trả';
        return respond(s, name, msg.ids, now);
      }
      if (g.pend) return g.pend.doneAt ? 'Chờ một chút' : 'Chờ ' + g.pend.wait.join(', ') + ' đáp trả';
      if (g.turn !== name) return 'Chưa tới lượt bạn';
      if (g.sub === 'draw') {
        if (msg.type === 'draw') { stealDraw(s, name, null); return null; }
        if (msg.type !== 'drawfrom') return 'Rút bài trước đã';
        if (msg.from && (msg.from === name || !g.p[msg.from] || !g.p[msg.from].alive || !g.p[msg.from].hand.length)) return 'Người này không có lá nào';
        stealDraw(s, name, msg.from || null); return null;
      }
      if (g.sub === 'discard') {
        const over = p.hand.length - Math.max(0, p.hp);
        if (msg.type === 'draw') { doDiscard(s, name, worst(s, name, over), now); return null; }
        if (msg.type !== 'discard') return 'Bỏ bớt bài cho bằng số máu';
        const ids = (msg.ids || []).map(Number);
        if (ids.length !== over || new Set(ids).size !== ids.length || !ids.every(id => p.hand.some(c => c.id === id))) return 'Bỏ đúng ' + over + ' lá';
        doDiscard(s, name, ids, now); return null;
      }
      if (msg.type === 'play') return play(s, name, msg, now);
      if (msg.type === 'monk') {
        if (!has(s, name, 'hoathuong')) return 'Chỉ Hòa Thượng';
        const ids = (msg.ids || []).map(Number);
        if (ids.length !== 2 || ids[0] === ids[1] || !ids.every(id => p.hand.some(c => c.id === id))) return 'Chọn 2 lá';
        if (p.hp >= p.max) return 'Bạn đang đầy máu';
        ids.forEach(id => toDisc(s, takeCard(s, name, id), { by: name, how: 'monk' }));
        heal(s, name, 1, name); log(s, '📿 ' + name + ' thiền, hồi 1 máu'); ev(s, { type: 'monk', who: name, ids: ids.slice() });
        return null;
      }
      if (msg.type === 'end' || msg.type === 'draw') { endTurn(s, name, now, msg.type === 'draw'); return null; }
      return 'Not a move';
    }

    /* ---------- clocks ---------- */
    function tick(s, now) {
      const g = s.gh;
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
      if (g.sub === 'draw') stealDraw(s, n, null);
      log(s, '⏰ ' + n + ' hết giờ');
      endTurn(s, n, now, true);
      return true;
    }
    const due = s => { const g = s.gh; if (s.phase !== 'play' || !g) return []; if (g.pend) return [g.pend.doneAt || g.pend.deadline]; return g.deadline ? [g.deadline] : []; };
    function needed(s) {
      const g = s.gh; if (!g || s.phase !== 'play') return [];
      if (g.stage === 'pick') return g.pickDone ? [] : g.order.filter(n => !g.p[n].hero);
      if (g.pend) return g.pend.wait.slice();
      return g.turn ? [g.turn] : [];
    }

    /* ---------- bots ---------- */
    // how much this bot wants to hurt x (> 0: an enemy), from its role and what everyone has done in the open
    function foe(s, me, x) {
      const g = s.gh, r = g.p[me].role, h = g.heat[x] || 0, xr = g.p[x].role;
      if (x === me || !g.p[x].alive) return -99;
      if (r === 'mc') return h > 0 ? h : h < 0 ? -1 : 0.4;
      if (r === 'hp') return xr === 'mc' ? -99 : h > 0 ? h : h < 0 ? -1 : 0.3;
      if (r === 'pd') return xr === 'mc' ? 9 : h < 0 ? 1 - h : h > 2 ? -1 : 0.3;
      // Ma Đầu: thin the table, keep Minh Chủ for last
      const others = alive(s).filter(n => n !== me && g.p[n].role !== 'mc');
      if (xr === 'mc') return others.length ? -2 : 9;
      return 1 + Math.abs(h) * 0.5;
    }
    const best = (s, me, list) => list.map(x => ({ x, f: foe(s, me, x) + Math.random() * 0.2 })).filter(o => o.f > 0.2).sort((a, b) => b.f - a.f).map(o => o.x)[0] || null;
    function botMove(s, name) {
      const g = s.gh; if (!g || s.phase !== 'play' || !g.p[name]) return null;
      const p = g.p[name];
      if (g.stage === 'pick') { if (p.hero || !p.offer) return null; const pref = ['cungthu', 'tuuquy', 'nuhiep', 'vosu', 'hoathuong', 'thany', 'kiemkhach', 'daotac']; return { type: 'pick', hero: p.offer.slice().sort((a, b) => pref.indexOf(a) - pref.indexOf(b))[0] }; }
      if (!p.alive) return null;
      if (g.pend) {
        if (g.pend.wait.indexOf(name) < 0) return null;
        const need = respNeed(s, name), ids = pickResp(s, name, need);
        // a duel with a friend is not worth the cards; otherwise answer whenever possible
        if (g.pend.kind === 'duel' && ids && foe(s, name, name === g.pend.a ? g.pend.b : g.pend.a) < 0 && p.hp > 2) return { type: 'resp', ids: [] };
        return { type: 'resp', ids: ids || [] };
      }
      if (g.turn !== name || g.stage !== 'play') return null;
      if (g.sub === 'draw') { const v = g.order.filter(x => x !== name && g.p[x].alive && g.p[x].hand.length).sort((a, b) => foe(s, name, b) - foe(s, name, a) || g.p[b].hand.length - g.p[a].hand.length)[0]; return { type: 'drawfrom', from: v && foe(s, name, v) > 0 ? v : null }; }
      if (g.sub === 'discard') return { type: 'discard', ids: worst(s, name, p.hand.length - Math.max(0, p.hp)) };
      const h = p.hand, find = t => h.find(c => c.t === t), others = alive(s).filter(x => x !== name), mcHp = g.p[g.mc].hp;
      // heal
      const r = find('ruou');
      if (r && p.hp < p.max) return { type: 'play', id: r.id };
      if (r && has(s, name, 'thany') && (p.role === 'hp' || p.role === 'mc')) { const w = others.find(x => g.p[x].role === 'mc' && g.p[x].hp < g.p[x].max); if (w) return { type: 'play', id: r.id, to: w }; }
      if (has(s, name, 'hoathuong') && p.hp < p.max && h.length > p.hp + 1) return { type: 'monk', ids: worst(s, name, 2) };
      // gear up
      for (const c of h) {
        const d = CARDS[c.t]; if (!d.eq) continue;
        if (d.eq === 'w') { const cur = p.eq.w ? CARDS[p.eq.w.t].range : 0; if (d.range > cur) return { type: 'play', id: c.id }; }
        else if (!p.eq[d.eq]) return { type: 'play', id: c.id };
      }
      const tb = find('tinhbao'); if (tb) return { type: 'play', id: tb.id };
      const tr = find('tiecruou'); if (tr && p.hp < p.max) return { type: 'play', id: tr.id };
      // area attacks: not while Minh Chủ is on 1 máu, unless Minh Chủ is the one to fall
      const safe = p.role === 'pd' || (p.role === 'md' && others.length === 1) || mcHp > 1;
      for (const t of ['amkhi', 'loanchien']) { const c = find(t); if (c && safe && others.some(x => foe(s, name, x) > 0.2)) return { type: 'play', id: c.id }; }
      const chems = h.filter(c => c.t === 'chem').length;
      const qd = find('quyetdau'); if (qd) { const x = best(s, name, others); if (x && chems >= 1) return { type: 'play', id: qd.id, to: x }; }
      for (const t of ['pha', 'trom']) {
        const c = find(t); if (!c) continue;
        const x = best(s, name, others.filter(o => !canTarget(s, name, t, o))); if (!x) continue;
        const v = g.p[x], what = v.eq.w ? 'w' : v.hand.length ? 'hand' : EQ_SLOTS.find(k => v.eq[k]);
        return { type: 'play', id: c.id, to: x, what };
      }
      const ch = find('chem');
      if (ch && canChem(s, name)) { const x = best(s, name, others.filter(o => dist(s, name, o) <= range(s, name))); if (x) return { type: 'play', id: ch.id, to: x }; }
      return { type: 'end' };
    }
    function kick(s, name) {
      const g = s.gh, pl = byName(s, name);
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
      const g = s.gh, me = name && g && g.p[name] ? name : null, over = s.phase === 'over', o = opts(s);
      const base = { gameId: 'giangho', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map(p => ({ name: p.name, alive: p.alive, place: p.place, chips: 0 })), log: s.log.slice(-30), events: s.events.map(e => (e.secret === undefined ? e : Object.assign({}, e, { secret: undefined }, name && (name === e.by || name === e.from) ? { card: e.secret } : {}))), winner: s.winner, awards: s.awards || null, notices: [] };
      if (!g) return base;
      const mp = me ? g.p[me] : null, myAlive = !!(mp && mp.alive && g.stage === 'play');
      const pd = g.pend;
      const seatsV = g.order.map(n => {
        const p = g.p[n], seeRole = over || n === me || p.role === 'mc' || !p.alive;
        const d = myAlive && p.alive && n !== me ? dist(s, me, n) : null;
        return { name: n, alive: p.alive, hero: p.hero, hp: p.hp, max: p.max, cards: p.hand.length,
          eq: { w: p.eq.w ? p.eq.w.t : null, nguao: p.eq.nguao ? p.eq.nguao.t : null, khinhcong: p.eq.khinhcong ? p.eq.khinhcong.t : null },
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
        stage: g.stage, pickDone: !!g.pickDone, endAgo: g.endAt ? Math.max(0, now - g.endAt) : null, order: g.order.slice(), seatsV, mc: g.mc, turn: g.turn, turnNo: g.turnNo, sub: g.sub, chemUsed: g.chem, heroesOn: !!o.heroes,
        myRole: mp ? mp.role : null, myHero: mp ? mp.hero : null, offer: mp && g.stage === 'pick' ? mp.offer : null, myPicked: !!(mp && mp.hero),
        hand: mp ? mp.hand.map(c => ({ id: c.id, t: c.t })) : [], myAlive, canChem: !!(myAlive && g.turn === me && canChem(s, me)), myRange: myAlive ? range(s, me) : null,
        myTurn: !!(myAlive && g.turn === me && !pd && g.stage === 'play'),
        mustDrop: mp && g.sub === 'discard' && g.turn === me ? Math.max(0, mp.hand.length - Math.max(0, mp.hp)) : 0,
        pend: pd ? { id: pd.id, kind: pd.kind, from: pd.from, wait: pd.wait.slice(), all: (pd.all || []).slice(), a: pd.a || null, b: pd.b || null, cur: pd.cur || null, rounds: pd.rounds || 0, card: pd.card, res: Object.assign({}, pd.res || {}), done: !!pd.doneAt, loser: pd.loser || null, cardId: pd.cardId || null, ans: (pd.ans || []).map(x => Object.assign({}, x)),
          need: pd.kind === 'duel' && pd.cur && !pd.doneAt ? respNeed(s, pd.cur).k : 1 } : null, myGuess: Object.assign({}, g2 || {}),
        myResp, ms, msTotal: pd ? REACT_MS : g.total, deck: g.deck.length, discTop: g.disc.length ? g.disc[g.disc.length - 1].t : null, discTail: g.disc.slice(-16).map(c => ({ id: c.id, t: c.t })), pile: g.disc.length && g.pile && g.pile.id === g.disc[g.disc.length - 1].id ? Object.assign({}, g.pile) : null, last: g.last,
        win: g.win, why: g.why || null, winners: g.winners.slice(), kills: g.kills.slice(), hits: over ? g.hits.slice() : [],
        stats: over ? g.order.map(n => ({ name: n, saves: g.p[n].saves || 0, duels: g.p[n].duels || 0, dealt: g.p[n].dealt, taken: g.p[n].taken, dodges: g.p[n].dodges, minHp: g.p[n].minHp, low: g.p[n].low, kills: g.p[n].kills, alive: g.p[n].alive, guessN: Object.keys(g.p[n].guess).length, guessOk: Object.keys(g.p[n].guess).filter(x => g.p[x] && g.p[x].role === g.p[n].guess[x]).length, hp: g.p[n].hp, max: g.p[n].max, role: g.p[n].role, hero: g.p[n].hero })) : null,
        inGame: !!me, canEnd: !!(me && (me === hostOf(s) || !s.players.some(q => q.name === hostOf(s))))
      });
    }

    return { DEFAULTS, OPTS_OK, ROLE, ROLES, HEROES, PLAIN, CARDS, TEAM, REACT_MS, PICK_MS, DONE_MS, start, again, act, tick, due, needed, botMove, kick, view, dist, range };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.GiangHo = make(root.Engine);
})(this);
