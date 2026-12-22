/* Tỷ Phú: the Vietnamese property-trading board game (genre: Monopoly / Cờ Tỷ Phú), our own short party version.
   Pure state machine on the room (s.tp). docs/TYPHU.md has the why.
   Board: 32 spaces round a square, a trip up Việt Nam from Cà Mau to Sài Gòn. 0 Xuất phát (pass: +200), 8 Đồn công an
   (just visiting, or held there), 16 Cà phê vỉa hè (takes the hũ: every tax and fine of the game), 24 Vào đồn.
   22 streets in 8 colour groups, 2 Cơ hội, 2 Lì xì, 2 Thuế.
   Rules as built:
     - roll two dice, move; doubles roll again; the third double in a turn goes to the đồn.
     - an unowned street: Mua (buy at its price) or Bỏ qua. No auctions.
     - your own street: Xây (one level a landing: 1, 2, 3 nhà, then khách sạn).
     - someone else's street: pay rent (doubled when they own the whole colour group). Then, unless it has a khách sạn,
       you may Mua lại (take it over) at 2× its value (street + buildings), paid to the owner, who can't refuse.
     - short of cash: the bank sells your buildings, then your streets, at half value, until the debt is paid; still short
       = the first time, Cứu trợ: the bank takes every street and building back and restarts you with 300 (marked);
       the second time phá sản (out): what is left goes to whoever you owed, your streets go back to the bank.
     - Đồn: roll a double to walk out (or pay 50 first); the third failed try pays 50 and walks.
     - the game ends at the round limit (lobby option Số vòng; by default 15 at 2–4 players, 10 at 5–6) or when one player is left; the richest (cash + streets +
       buildings) is the Tỷ Phú.
   Turn: roll → (beat: the token hops) → the space resolves (a decision, or a beat: rent, card, tax, đồn, hũ) → next.
   Browser: window.TyPhu = make(window.Engine). Node / server: require(...)(E). */
(function (root) {
  'use strict';

  function make(E) {
    // rounds 0 = by table size (autoRounds); the lobby shows the number it gives
    const DEFAULTS = { rounds: 0, turnSec: 20 };
    const OPTS_OK = { rounds: [0, 10, 15, 20], turnSec: [0, 15, 20, 30] };
    const autoRounds = n => (n >= 5 ? 10 : 15);
    const BOT_KEEP = 300, LATE = 100, START = 1500, SALARY = 200, FINE = 50, TAKE_X = 2, SAVE = 300, JAIL = 8, PARK = 16, GOJAIL = 24, N = 32;
    const ROLL_MS = 1000, STEP_MS = 170, LAND_MS = 360, CARD_MS = 2700, RENT_MS = 1700, PAY_MS = 1100, BUY_MS = 1000, BUILD_MS = 1100,
      TAKE_MS = 1800, JAIL_MS = 1700, STAY_MS = 1300, POT_MS = 1600, BK_MS = 2800, NOCASH_MS = 1300, TALLY_MS = 3400;
    const TOKENS = ['xichlo', 'vespa', 'nonla', 'pho', 'trau', 'thuyenrong'];
    const TCOL = ['#d8352c', '#1aa39a', '#f0b323', '#2f9e5a', '#3d55c4', '#f07a1e'];
    // colour groups: [key, name, house cost]
    const GROUPS = [['nau', 'Mũi Cà Mau', 50], ['xn', 'Miền Tây', 50], ['hong', 'Biển & đồi', 100], ['cam', 'Nam Trung Bộ', 100],
      ['do', 'Miền Trung', 150], ['vang', 'Miền Bắc', 150], ['luc', 'Phố cổ Hà Nội', 200], ['lam', 'Sài Gòn', 200]];
    // rent by level: đất, 1, 2, 3 nhà, khách sạn
    const S_ = (name, g, price, rent) => ({ k: 'street', name, g, price, rent });
    const BOARD = [
      { k: 'go', name: 'Xuất phát' },
      S_('Cà Mau', 0, 60, [4, 20, 60, 180, 320]), { k: 'lixi', name: 'Lì xì' }, S_('Bạc Liêu', 0, 60, [6, 30, 90, 270, 450]),
      { k: 'tax', name: 'Thuế', amt: 100 }, S_('Cần Thơ', 1, 100, [8, 40, 100, 300, 500]), S_('Mỹ Tho', 1, 100, [8, 40, 100, 300, 500]), S_('Châu Đốc', 1, 120, [10, 50, 150, 400, 600]),
      { k: 'jail', name: 'Đồn công an' },
      S_('Vũng Tàu', 2, 140, [12, 60, 180, 500, 750]), S_('Phan Thiết', 2, 140, [12, 60, 180, 500, 750]), { k: 'chance', name: 'Cơ hội' }, S_('Đà Lạt', 2, 160, [14, 70, 200, 550, 900]),
      S_('Nha Trang', 3, 180, [16, 80, 220, 600, 950]), S_('Quy Nhơn', 3, 180, [16, 80, 220, 600, 950]), S_('Tuy Hòa', 3, 200, [18, 90, 250, 700, 1000]),
      { k: 'park', name: 'Cà phê' },
      S_('Hội An', 4, 220, [20, 100, 300, 750, 1050]), S_('Huế', 4, 220, [20, 100, 300, 750, 1050]), S_('Đà Nẵng', 4, 240, [22, 110, 330, 800, 1100]),
      { k: 'lixi', name: 'Lì xì' }, S_('Ninh Bình', 5, 260, [24, 120, 360, 850, 1150]), S_('Sa Pa', 5, 260, [24, 120, 360, 850, 1150]), S_('Hạ Long', 5, 280, [26, 130, 390, 900, 1200]),
      { k: 'gojail', name: 'Vào đồn' },
      S_('Hàng Đào', 6, 300, [28, 150, 450, 1000, 1300]), S_('Hàng Bạc', 6, 300, [28, 150, 450, 1000, 1300]), { k: 'chance', name: 'Cơ hội' }, S_('Tràng Tiền', 6, 320, [30, 160, 480, 1100, 1400]),
      { k: 'tax', name: 'Thuế', amt: 150 }, S_('Nguyễn Huệ', 7, 350, [40, 180, 520, 1150, 1500]), S_('Đồng Khởi', 7, 400, [50, 200, 600, 1400, 2000])
    ];
    const STREETS = BOARD.map((b, i) => (b.k === 'street' ? i : -1)).filter(i => i >= 0);
    const groupOf = g => STREETS.filter(i => BOARD[i].g === g);
    const houseCost = i => GROUPS[BOARD[i].g][2];
    // the two decks. fx: money (+/−; − goes to the hũ), each (+ from each / − to each), goto, back, jail, repair, house
    const CHANCE = [
      { id: 'c1', fx: 'goto', to: 0, text: 'Xe khách chạy một mạch về Xuất phát.' },
      { id: 'c2', fx: 'goto', to: 28, text: 'Ra Hà Nội ăn kem Tràng Tiền.' },
      { id: 'c3', fx: 'goto', to: 12, text: 'Lên Đà Lạt săn mây.' },
      { id: 'c4', fx: 'goto', to: 19, text: 'Bay ra Đà Nẵng xem cầu Rồng phun lửa.' },
      { id: 'c5', fx: 'goto', to: 31, text: 'Vào Sài Gòn dạo phố Đồng Khởi.' },
      { id: 'c6', fx: 'back', n: 3, text: 'Xe ôm chở nhầm đường: lùi 3 ô.' },
      { id: 'c7', fx: 'jail', text: 'Vượt đèn đỏ, chú CSGT thổi còi: vào đồn.' },
      { id: 'c8', fx: 'repair', per: 25, ks: 100, text: 'Bão về, sửa nhà: 25 mỗi nhà, 100 mỗi khách sạn.' },
      { id: 'c9', fx: 'house', text: 'Thợ quen xây giúp: thêm 1 nhà miễn phí.' },
      { id: 'c10', fx: 'each', amt: -30, text: 'Khao cả bàn đi ăn phở: trả mỗi người 30.', tx: '{who} khao cả bàn đi ăn phở: trả mỗi người 30.' },
      { id: 'c11', fx: 'money', amt: 150, text: 'Trúng vé số cào: nhận 150.' },
      { id: 'c12', fx: 'money', amt: -50, text: 'Quên đội mũ bảo hiểm: phạt 50.' }
    ];
    const LIXI = [
      { id: 'l1', fx: 'money', amt: 100, text: 'Lì xì đầu năm: nhận 100.' },
      { id: 'l2', fx: 'money', amt: 50, text: 'Ông bà mừng tuổi: nhận 50.' },
      { id: 'l3', fx: 'each', amt: 20, text: 'Sinh nhật: mỗi người mừng 20.', tx: 'sinh nhật {who}: mỗi người mừng 20.' },
      { id: 'l4', fx: 'money', amt: -60, text: 'Đám cưới bạn thân: phong bì 60.' },
      { id: 'l5', fx: 'money', amt: -100, text: 'Đóng học phí: 100.' },
      { id: 'l6', fx: 'money', amt: 120, text: 'Bán được vườn sầu riêng: nhận 120.' },
      { id: 'l7', fx: 'money', amt: -40, text: 'Đi nhổ răng khôn: 40.' },
      { id: 'l8', fx: 'goto', to: 0, text: 'Về quê ăn Tết: tới Xuất phát.' },
      { id: 'l9', fx: 'money', amt: 25, text: 'Bán ve chai: nhận 25.' },
      { id: 'l10', fx: 'money', amt: -50, text: 'Làm rơi ví ở chợ: mất 50.' },
      { id: 'l11', fx: 'money', amt: 80, text: 'Giải nhất karaoke phường: nhận 80.' },
      { id: 'l12', fx: 'each', amt: 10, text: 'Nhà mới tân gia: mỗi người mừng 10.', tx: '{who} tân gia nhà mới: mỗi người mừng 10.' }
    ];
    const CARD = {}; CHANCE.concat(LIXI).forEach(c => { CARD[c.id] = c; });

    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const r10 = x => Math.round(x / 10) * 10;
    const byName = (s, n) => s.players.find(p => p.name === n);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.tpOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const live = s => s.players.filter(p => !p.out);
    const cur = s => s.players[s.tp.turn];

    /* ---------- money and value ---------- */
    const value = (t, i) => BOARD[i].price + (t.lvl[i] || 0) * houseCost(i);
    const fullSet = (t, i) => { const o = t.own[i]; return !!o && groupOf(BOARD[i].g).every(j => t.own[j] === o); };
    const rentOf = (t, i) => { const l = t.lvl[i] || 0, r = BOARD[i].rent[l]; return fullSet(t, i) ? r * 2 : r; };
    const takeCost = (t, i) => r10(value(t, i) * TAKE_X);
    const worth = (t, p) => p.cash + STREETS.reduce((a, i) => a + (t.own[i] === p.name ? value(t, i) : 0), 0);
    const owned = (t, n) => STREETS.filter(i => t.own[i] === n);

    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 2) return 'Cần ít nhất 2 người';
      if (names.length > 6) return 'Tỷ Phú dành cho 2–6 người';
      const o = opts(s);
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map((n, i) => ({ name: n, chips: 0, alive: true, place: null, hand: [], cash: START, pos: 0, jail: 0, out: false, outRound: null, tok: i }));
      const st = {}; names.forEach(n => { st[n] = { paid: 0, got: 0, buys: 0, builds: 0, takes: 0, taken: 0, pot: 0, jails: 0, cards: 0, saved: 0 }; });
      s.tp = { turn: rnd(names.length), first: 0, round: 1, rounds: o.rounds || autoRounds(names.length), unlimited: false, stage: 'roll', dice: null, prev: null, rollAt: null, dbl: 0, jailRoll: false,
        own: {}, lvl: {}, pot: 0, decks: { chance: shuffle(CHANCE.map(c => c.id)), lixi: shuffle(LIXI.map(c => c.id)) }, card: null, beat: null, deadline: null, hint: null,
        dec: null, last: null, st, earn: {}, big: null, hist: [], turnNo: 0, why: null, win: null, t0: Date.now(), t1: null, bkOrder: [], pots: [] };
      s.tp.first = s.tp.turn;
      // whoever moves later starts a little richer (the first movers get the first pick of the streets)
      s.players.forEach((p, i) => { p.cash += ((i - s.tp.first + names.length) % names.length) * LATE; });
      snap(s);
      log(s, '🎩 Tỷ Phú · ' + names.length + ' người · ' + s.tp.rounds + ' vòng');
      ev(s, { type: 'start' });
      startTurn(s, Date.now(), false);
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.tp = null; return E.again(s); }
    function snap(s) { const t = s.tp, w = {}; s.players.forEach(p => { w[p.name] = p.out ? 0 : worth(t, p); }); t.hist.push({ r: t.round - 1, w }); }

    /* ---------- turn flow ---------- */
    function clockFor(s, now) { const o = opts(s); return o.turnSec ? now + o.turnSec * 1000 : null; }
    function startTurn(s, now, more) {
      const t = s.tp, p = cur(s);
      t.prev = more && t.dice ? t.dice.slice() : null;
      t.dice = null; t.rollAt = null; t.beat = null; t.dec = null; t.card = null; t.note = null; t.jailRoll = false;
      if (!more) { t.dbl = 0; t.turnNo++; }
      t.stage = p.jail ? 'jail' : 'roll';
      t.hint = t.stage === 'jail' ? jailPick(s, p) : 'roll';
      t.deadline = clockFor(s, now);
      ev(s, { type: 'turn', who: p.name, more: !!more, jail: !!p.jail });
    }
    function nextPlayer(s, now) {
      const t = s.tp;
      if (live(s).length < 2) { finish(s, 'last', now); return; }
      for (let k = 0; k < s.players.length; k++) {
        t.turn = (t.turn + 1) % s.players.length;
        if (t.turn === t.first) { // a round is complete
          t.round++; t.roundAt = now; snap(s);
          if (t.round > t.rounds) { t.round = t.rounds; finish(s, 'rounds', now); return; }
          ev(s, { type: 'round', round: t.round, last: t.round === t.rounds });
        }
        if (!s.players[t.turn].out) break;
      }
      startTurn(s, now, false);
    }
    // the turn is over unless the dice were a double (and the player is still free and in the game)
    function finishTurn(s, now) {
      const t = s.tp, p = cur(s);
      if (!p.out && !p.jail && t.dice && t.dice[0] === t.dice[1] && t.dbl > 0 && !t.jailRoll) { startTurn(s, now, true); return; }
      nextPlayer(s, now);
    }
    // what just happened, for the centre of the board (cleared when the next turn starts)
    function note(s, k, at, extra) { s.tp.note = Object.assign({ k, at }, extra || {}); }
    function beat(s, k, at, extra) { const t = s.tp; t.stage = 'beat'; t.deadline = null; t.hint = null; t.beat = Object.assign({ k, at }, extra || {}); }

    function roll(s, now) {
      const t = s.tp, p = cur(s), d = [1 + rnd(6), 1 + rnd(6)], dbl = d[0] === d[1];
      t.dice = d; t.prev = null; t.rollAt = now; t.jailRoll = false;
      if (dbl) t.dbl++;
      ev(s, { type: 'roll', who: p.name, dice: d.slice(), dbl, n: t.dbl });
      if (dbl && t.dbl >= 3) { log(s, '🚔 ' + p.name + ' đổ đôi 3 lần: vào đồn'); toJail(s, now + ROLL_MS, 'dbl'); return; }
      moveBy(s, now + ROLL_MS, d[0] + d[1], 'roll');
    }
    // the token hops n spaces forward (passing Xuất phát pays the salary on the way)
    function moveBy(s, now, n, how) {
      const t = s.tp, p = cur(s), from = p.pos, to = (from + n) % N, pass = from + n >= N;
      p.pos = to;
      if (pass) p.cash += SALARY;
      t.last = { who: p.name, from, to, steps: n, how, pass, at: now };
      ev(s, { type: 'move', who: p.name, from, to, steps: n, how, pass, salary: pass ? SALARY : 0 });
      if (pass) log(s, '💵 ' + p.name + ' qua Xuất phát +' + SALARY);
      beat(s, 'move', now + LAND_MS + n * STEP_MS);
    }
    function moveTo(s, now, to, how) { const p = cur(s); moveBy(s, now, (to - p.pos + N) % N || N, how); }
    function moveBack(s, now, n) {
      const t = s.tp, p = cur(s), from = p.pos, to = (from - n + N) % N; p.pos = to;
      t.last = { who: p.name, from, to, steps: -n, how: 'back', pass: false, at: now };
      ev(s, { type: 'move', who: p.name, from, to, steps: -n, how: 'back', pass: false, salary: 0 });
      beat(s, 'move', now + LAND_MS + n * STEP_MS);
    }
    function toJail(s, now, why) {
      const t = s.tp, p = cur(s), from = p.pos;
      p.pos = JAIL; p.jail = 1; t.st[p.name].jails++; t.dbl = 0;
      t.last = { who: p.name, from, to: JAIL, steps: 0, how: 'jail', pass: false, at: now };
      ev(s, { type: 'jail', who: p.name, from, why }); note(s, 'jail', now, { who: p.name, why });
      log(s, '🚔 ' + p.name + ' vào đồn');
      beat(s, 'jail', now + JAIL_MS);
    }

    // the token has landed: what the space does
    function land(s, now) {
      const t = s.tp, p = cur(s), i = p.pos, b = BOARD[i];
      if (b.k === 'street') {
        const o = t.own[i];
        if (!o) {
          if (p.cash < b.price) { ev(s, { type: 'nocash', who: p.name, pos: i }); note(s, 'nocash', now, { who: p.name, pos: i }); beat(s, 'after', now + NOCASH_MS); return; }
          decide(s, now, 'buy', i);
          return;
        }
        if (o === p.name) {
          const l = t.lvl[i] || 0;
          if (l >= 4) { finishTurn(s, now); return; }
          if (p.cash < houseCost(i)) { ev(s, { type: 'nocash', who: p.name, pos: i, build: true }); note(s, 'nocash', now, { who: p.name, pos: i, build: true }); beat(s, 'after', now + NOCASH_MS); return; }
          decide(s, now, 'build', i);
          return;
        }
        const amt = rentOf(t, i), set = fullSet(t, i), lvl = t.lvl[i] || 0;
        const ok = pay(s, p, amt, o, now);
        t.st[p.name].paid += ok.paid; t.st[o].got += ok.paid; t.earn[i] = (t.earn[i] || 0) + ok.paid;
        if (!t.big || ok.paid > t.big.amt) t.big = { from: p.name, to: o, pos: i, amt: ok.paid, lvl, set, round: t.round };
        ev(s, { type: 'rent', who: p.name, to: o, pos: i, amt: ok.paid, set, lvl, sold: ok.sold, bk: !ok.ok });
        note(s, 'rent', now, { who: p.name, to: o, pos: i, amt: ok.paid, due: amt, set, lvl, sold: !!ok.sold });
        log(s, '💸 ' + p.name + ' trả ' + o + ' ' + ok.paid + ' (' + b.name + ')');
        if (!ok.ok) { bankrupt(s, p, o, now + RENT_MS, { due: amt, paid: ok.paid }); return; }
        beat(s, 'rent', now + RENT_MS + (ok.sold ? 900 : 0), { pos: i });
        return;
      }
      if (b.k === 'tax') {
        const ok = pay(s, p, b.amt, 'pot', now);
        ev(s, { type: 'tax', who: p.name, pos: i, amt: ok.paid, pot: t.pot, sold: ok.sold, bk: !ok.ok }); note(s, 'tax', now, { who: p.name, pos: i, amt: ok.paid });
        if (!ok.ok) { bankrupt(s, p, null, now + PAY_MS, { due: b.amt, paid: ok.paid }); return; }
        beat(s, 'after', now + PAY_MS + (ok.sold ? 900 : 0)); return;
      }
      if (b.k === 'chance' || b.k === 'lixi') {
        const deck = t.decks[b.k], id = deck.shift(); deck.push(id);
        t.card = { id, deck: b.k, at: now, who: p.name }; t.st[p.name].cards++;
        ev(s, { type: 'card', who: p.name, deck: b.k, id });
        beat(s, 'card', now + CARD_MS); return;
      }
      if (b.k === 'park') {
        const amt = t.pot; t.pot = 0;
        if (amt > 0) { p.cash += amt; t.st[p.name].pot = Math.max(t.st[p.name].pot, amt); t.pots.push({ who: p.name, amt, round: t.round }); log(s, '☕ ' + p.name + ' ôm hũ ' + amt); }
        ev(s, { type: 'pot', who: p.name, amt }); note(s, 'pot', now, { who: p.name, amt });
        beat(s, 'after', now + (amt ? POT_MS : 700)); return;
      }
      if (b.k === 'gojail') { toJail(s, now, 'corner'); return; }
      finishTurn(s, now); // Xuất phát, Đồn (just visiting)
    }
    // a decision on a street. Mua and Xây pick a level on the street card: Mua đất (0) up to 3 nhà at once; Xây from the
    // next level up to 3 nhà, or the khách sạn once it has 3 nhà
    function decide(s, now, k, i) {
      const t = s.tp, p = cur(s), l0 = t.lvl[i] || 0, hc = houseCost(i);
      const d = { k, pos: i, at: now, hc, from: k === 'buy' ? -1 : l0 };
      if (k === 'take') { d.cost = takeCost(t, i); d.min = d.max = l0; }
      else if (k === 'buy') { d.base = BOARD[i].price; d.min = 0; d.max = 3; d.cost = d.base; }
      else { d.base = 0; d.min = l0 + 1; d.max = l0 < 3 ? 3 : 4; d.cost = hc; }
      t.stage = k; t.dec = d;
      const l = botPick(s, p, k, i);
      t.hint = l < 0 ? 'pass' : k; t.hintL = l < 0 ? d.min : l;
      // the clock is careful: it buys only the land (never houses), never builds, never takes a street over
      t.auto = k === 'buy' ? (t.hint === 'pass' ? 'pass' : 'buy') : 'pass'; t.autoL = k === 'buy' ? 0 : d.min;
      t.deadline = clockFor(s, now);
    }
    const costAt = (d, l) => (d.k === 'take' ? d.cost : d.k === 'buy' ? d.base + l * d.hc : (l - d.from) * d.hc);
    function cardFx(s, now) {
      const t = s.tp, p = cur(s), c = CARD[t.card.id];
      const paid = (amt) => { // a payment to the hũ, then the beat
        const ok = pay(s, p, amt, 'pot', now);
        ev(s, { type: 'cash', who: p.name, amt: -ok.paid, pot: t.pot, sold: ok.sold, bk: !ok.ok });
        if (!ok.ok) { bankrupt(s, p, null, now + PAY_MS, { due: amt, paid: ok.paid }); return; }
        beat(s, 'after', now + PAY_MS + (ok.sold ? 900 : 0));
      };
      if (c.fx === 'goto') { moveTo(s, now, c.to, 'card'); return; }
      if (c.fx === 'back') { moveBack(s, now, c.n); return; }
      if (c.fx === 'jail') { toJail(s, now, 'card'); return; }
      if (c.fx === 'money') {
        if (c.amt > 0) { p.cash += c.amt; ev(s, { type: 'cash', who: p.name, amt: c.amt }); beat(s, 'after', now + PAY_MS); return; }
        paid(-c.amt); return;
      }
      if (c.fx === 'repair') {
        let amt = 0; owned(t, p.name).forEach(i => { const l = t.lvl[i] || 0; amt += l >= 4 ? c.ks : l * c.per; });
        if (!amt) { ev(s, { type: 'cash', who: p.name, amt: 0 }); beat(s, 'after', now + 700); return; }
        paid(amt); return;
      }
      if (c.fx === 'house') {
        // the best street to build on: whole groups first, then the lowest level, then the dearest
        const can = owned(t, p.name).filter(i => (t.lvl[i] || 0) < 4).sort((a, b) => (fullSet(t, b) - fullSet(t, a)) || ((t.lvl[a] || 0) - (t.lvl[b] || 0)) || BOARD[b].price - BOARD[a].price);
        if (!can.length) { ev(s, { type: 'cash', who: p.name, amt: 0, nohouse: true }); beat(s, 'after', now + 700); return; }
        const i = can[0]; t.lvl[i] = (t.lvl[i] || 0) + 1; t.st[p.name].builds++;
        ev(s, { type: 'build', who: p.name, pos: i, lvl: t.lvl[i], cost: 0, free: true }); note(s, 'build', now, { who: p.name, pos: i, cost: 0, lvl: t.lvl[i], from: t.lvl[i] - 1, free: true });
        beat(s, 'after', now + BUILD_MS); return;
      }
      if (c.fx === 'each') {
        const others = live(s).filter(q => q !== p);
        if (c.amt > 0) {
          const list = [];
          others.forEach(q => { const ok = pay(s, q, c.amt, p.name, now); list.push({ who: q.name, amt: ok.paid, bk: !ok.ok }); });
          ev(s, { type: 'each', who: p.name, amt: c.amt, list });
          const bks = list.filter(g => g.bk);
          bks.forEach(g => { const q = byName(s, g.who), owe = { due: c.amt, paid: g.amt }; if (q.saved) markOut(s, q, p.name, now + PAY_MS, owe); else rescue(s, q, p.name, now + PAY_MS, owe); });
          beat(s, bks.length ? 'bkside' : 'after', now + PAY_MS + 300 + (bks.length ? BK_MS : 0)); return;
        }
        const list = []; let ok = { ok: true };
        for (const q of others) { ok = pay(s, p, -c.amt, q.name, now); list.push({ who: q.name, amt: ok.paid }); if (!ok.ok) break; }
        ev(s, { type: 'each', who: p.name, amt: c.amt, list, bk: !ok.ok });
        if (!ok.ok) { bankrupt(s, p, null, now + PAY_MS, { due: -c.amt * others.length, paid: list.reduce((a, x) => a + x.amt, 0) }); return; }
        beat(s, 'after', now + PAY_MS + 300); return;
      }
      finishTurn(s, now);
    }

    // pay amt to `to` (a name, 'pot' or 'bank'), selling buildings then streets when short.
    // {ok: false} = bankrupt: whatever cash was left went to `to` (the caller marks the player out)
    function pay(s, p, amt, to) {
      const t = s.tp; let sold = null;
      if (p.cash < amt) sold = raise(s, p, amt - p.cash);
      const paid = Math.min(p.cash, amt);
      p.cash -= paid;
      if (to === 'pot') t.pot += paid; else if (to && to !== 'bank') { const q = byName(s, to); if (q) q.cash += paid; }
      return { ok: paid >= amt, paid, sold };
    }
    // the bank buys back at half value: buildings first (the least rent lost first), then streets (not whole groups first,
    // the cheapest first)
    function raise(s, p, need) {
      const t = s.tp, got = { houses: 0, streets: [], amt: 0 };
      while (got.amt < need) {
        const hs = owned(t, p.name).filter(i => (t.lvl[i] || 0) > 0).sort((a, b) => rentOf(t, a) - rentOf(t, b));
        if (hs.length) { const i = hs[0]; t.lvl[i]--; const v = houseCost(i) / 2; p.cash += v; got.amt += v; got.houses++; continue; }
        const ss = owned(t, p.name).sort((a, b) => (fullSet(t, a) - fullSet(t, b)) || BOARD[a].price - BOARD[b].price);
        if (!ss.length) break;
        const i = ss[0]; delete t.own[i]; delete t.lvl[i]; const v = BOARD[i].price / 2; p.cash += v; got.amt += v; got.streets.push(i);
      }
      if (!got.amt) return null;
      if (got.streets.length) { const prev = t.sold && t.sold.who === p.name && t.sold.turn === t.turnNo ? t.sold.streets : []; t.sold = { who: p.name, turn: t.turnNo, streets: prev.concat(got.streets) }; }
      ev(s, { type: 'sell', who: p.name, houses: got.houses, streets: got.streets.slice(), amt: got.amt });
      log(s, '🏚 ' + p.name + ' bán bớt tài sản +' + got.amt);
      return got;
    }
    // the streets sold to the bank this turn on the way down: they flash as freed with the rest
    const soldNow = (t, p) => (t.sold && t.sold.who === p.name && t.sold.turn === t.turnNo ? t.sold.streets.filter(i => !t.own[i]) : []);
    function markOut(s, p, to, at, owe) {
      const t = s.tp;
      p.out = true; p.alive = false; p.outRound = t.round; p.jail = 0;
      const lost = owned(t, p.name).concat(soldNow(t, p));
      lost.forEach(i => { delete t.own[i]; delete t.lvl[i]; });
      p.cash = 0; t.bkOrder.push(p.name);
      ev(s, Object.assign({ type: 'bankrupt', who: p.name, to: to || null, round: t.round, lost }, owe || {})); note(s, 'bk', at || Date.now(), Object.assign({ who: p.name, to: to || null, lost }, owe || {}));
      log(s, '💀 ' + p.name + ' phá sản' + (to ? ' (nợ ' + to + ')' : ''));
    }
    // the first time a player can't pay: the bank bails them out once. Every street and building goes back on sale, they
    // restart with 300 and are marked; the next time is phá sản
    function rescue(s, p, to, at, owe) {
      const t = s.tp, lost = owned(t, p.name).concat(soldNow(t, p));
      lost.forEach(i => { delete t.own[i]; delete t.lvl[i]; });
      p.saved = true; p.cash = SAVE; t.st[p.name].saved++;
      ev(s, Object.assign({ type: 'rescue', who: p.name, to: to || null, lost, round: t.round }, owe || {})); note(s, 'save', at || Date.now(), Object.assign({ who: p.name, to: to || null, lost }, owe || {}));
      log(s, '🛟 ' + p.name + ' được ngân hàng cứu trợ (mất ' + lost.length + ' đất, nhận ' + SAVE + ')');
    }
    function bankrupt(s, p, to, at, owe) { if (p.saved) markOut(s, p, to, at, owe); else rescue(s, p, to, at, owe); beat(s, 'bk', at + BK_MS); }

    // the game is decided: a short tally on the board (every street flashes, the worth counts up), then the end screen
    function finish(s, why, now) {
      const t = s.tp; now = now || Date.now();
      t.stage = 'tally'; t.deadline = null; t.hint = null; t.dec = null; t.card = null; t.note = null; t.why = why;
      t.tally = { why, at: now }; t.beat = { k: 'tally', at: now + TALLY_MS };
      ev(s, { type: 'tally', why });
    }
    function over(s, why, now) {
      const t = s.tp;
      t.stage = 'end'; t.deadline = null; t.beat = null; t.hint = null; t.dec = null; t.card = null; t.why = why; t.t1 = now;
      const w = {}; s.players.forEach(p => { w[p.name] = p.out ? 0 : worth(t, p); });
      const lastH = t.hist[t.hist.length - 1];
      if (lastH && lastH.r === t.round) lastH.w = w; else t.hist.push({ r: t.round, w });
      s.phase = 'over';
      const ranked = s.players.slice().sort((a, b) => (a.out - b.out) || (a.out ? t.bkOrder.indexOf(b.name) - t.bkOrder.indexOf(a.name) : worth(t, b) - worth(t, a)));
      ranked.forEach((p, i) => { p.place = i + 1; });
      t.win = ranked[0] ? ranked[0].name : null; s.winner = t.win;
      log(s, '🎩 ' + (t.win || '?') + ' là Tỷ Phú!');
      ev(s, { type: 'gameover', winner: t.win, why });
    }

    /* ---------- moves ---------- */
    function act(s, name, msg, now) {
      now = now || Date.now();
      const t = s.tp, p = byName(s, name);
      if (!t || s.phase !== 'play') return 'Không có ván nào';
      if (!p || p.out) return 'Bạn không ở trong ván';
      msg = msg || {};
      if (msg.type === 'endgame') { if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Chỉ chủ phòng (' + hostOf(s) + ') mới kết thúc được'; finish(s, 'host', now); return null; }
      if (t.beat) return 'Chờ chút';
      if (cur(s).name !== name) return 'Chưa tới lượt bạn';
      const k = msg.type;
      if (t.stage === 'roll') { if (k !== 'roll') return 'Gieo xúc xắc trước'; roll(s, now); return null; }
      if (t.stage === 'jail') {
        if (k === 'bail') {
          if (p.cash < FINE) return 'Không đủ tiền';
          p.cash -= FINE; t.pot += FINE; p.jail = 0;
          ev(s, { type: 'bail', who: p.name, amt: FINE, pot: t.pot });
          t.stage = 'roll'; t.hint = 'roll'; t.deadline = clockFor(s, now); return null;
        }
        if (k !== 'roll') return 'Nộp phạt hoặc gieo';
        const d = [1 + rnd(6), 1 + rnd(6)], dbl = d[0] === d[1];
        t.dice = d; t.rollAt = now; t.jailRoll = true;
        ev(s, { type: 'roll', who: p.name, dice: d.slice(), dbl, jail: true, n: 0 });
        if (dbl) { p.jail = 0; ev(s, { type: 'free', who: p.name, how: 'dbl' }); note(s, 'free', now + ROLL_MS, { who: p.name, how: 'dbl' }); moveBy(s, now + ROLL_MS, d[0] + d[1], 'roll'); return null; }
        if (p.jail >= 3) {
          const ok = pay(s, p, FINE, 'pot'); p.jail = 0;
          ev(s, { type: 'free', who: p.name, how: 'fine', amt: ok.paid, pot: t.pot, bk: !ok.ok }); note(s, 'free', now + ROLL_MS, { who: p.name, how: 'fine', amt: ok.paid });
          if (!ok.ok) { bankrupt(s, p, null, now + ROLL_MS, { due: FINE, paid: ok.paid }); return null; }
          moveBy(s, now + ROLL_MS + 500, d[0] + d[1], 'roll'); return null;
        }
        p.jail++;
        ev(s, { type: 'stay', who: p.name, tries: p.jail - 1 }); note(s, 'stay', now + ROLL_MS, { who: p.name, tries: p.jail - 1 });
        beat(s, 'stay', now + ROLL_MS + STAY_MS); return null;
      }
      if (t.stage === 'buy' || t.stage === 'build' || t.stage === 'take') {
        if (k === 'pass') { ev(s, { type: 'pass', who: p.name, k: t.stage, pos: t.dec.pos }); t.dec = null; finishTurn(s, now); return null; }
        if (k !== t.stage) return 'Not a move';
        const d = t.dec, i = d.pos, l = msg.l == null ? d.min : +msg.l;
        if (!(Number.isInteger(l) && l >= d.min && l <= d.max)) return 'Không xây được mức đó';
        const c = costAt(d, l);
        if (p.cash < c) return 'Không đủ tiền';
        p.cash -= c;
        if (k === 'buy') {
          t.own[i] = p.name; t.lvl[i] = l; t.st[p.name].buys++; if (l) t.st[p.name].builds += l;
          const set = fullSet(t, i);
          ev(s, { type: 'buy', who: p.name, pos: i, cost: c, lvl: l, set }); note(s, 'buy', now, { who: p.name, pos: i, cost: c, lvl: l, set });
          log(s, '🏷 ' + p.name + ' mua ' + BOARD[i].name + (l ? ' + ' + l + ' nhà' : '') + ' ' + c);
          t.dec = null; beat(s, 'after', now + BUY_MS + (l ? 500 : 0) + (set ? 900 : 0)); return null;
        }
        if (k === 'build') {
          const from = t.lvl[i] || 0; t.lvl[i] = l; t.st[p.name].builds += l - from;
          ev(s, { type: 'build', who: p.name, pos: i, lvl: l, from, cost: c }); note(s, 'build', now, { who: p.name, pos: i, cost: c, lvl: l, from });
          log(s, (l >= 4 ? '🏨 ' : '🏠 ') + p.name + ' xây ' + BOARD[i].name);
          t.dec = null; beat(s, 'after', now + BUILD_MS + (l - from - 1) * 300 + (l >= 4 ? 700 : 0)); return null;
        }
        const from = t.own[i], q = byName(s, from);
        q.cash += c; t.own[i] = p.name; t.st[p.name].takes++; t.st[from].taken++;
        const set = fullSet(t, i);
        ev(s, { type: 'take', who: p.name, from, pos: i, cost: c, set, lvl: t.lvl[i] || 0 }); note(s, 'take', now, { who: p.name, from, pos: i, cost: c, set });
        log(s, '⚡ ' + p.name + ' mua lại ' + BOARD[i].name + ' của ' + from + ' ' + c);
        t.dec = null; beat(s, 'after', now + TAKE_MS + (set ? 600 : 0)); return null;
      }
      return 'Not a move';
    }
    // may the player on turn buy out the street they just paid rent on?
    const canTake = (s, i) => { const t = s.tp, p = cur(s); return !p.out && !!t.own[i] && t.own[i] !== p.name && (t.lvl[i] || 0) < 4 && p.cash >= takeCost(t, i); };
    function endBeat(s, now) {
      const t = s.tp, b = t.beat; t.beat = null;
      if (b.k === 'tally') { over(s, t.tally.why, now); return; }
      if (b.k === 'move') { land(s, now); return; }
      if (b.k === 'card') { cardFx(s, now); return; }
      if (b.k === 'rent') {
        if (canTake(s, b.pos)) { decide(s, now, 'take', b.pos); return; }
        finishTurn(s, now); return;
      }
      if (b.k === 'jail' || b.k === 'stay') { nextPlayer(s, now); return; }
      if (b.k === 'bk') { if (live(s).length < 2) { finish(s, 'last', now); return; } if (cur(s).out) { nextPlayer(s, now); return; } finishTurn(s, now); return; }
      if (b.k === 'bkside') { if (live(s).length < 2) { finish(s, 'last', now); return; } finishTurn(s, now); return; }
      finishTurn(s, now); // 'after'
    }

    /* ---------- clocks + bots ---------- */
    function tick(s, now) {
      const t = s.tp; if (s.phase !== 'play' || !t) return false;
      let changed = false;
      for (let g = 0; g < 12 && s.phase === 'play'; g++) {
        if (t.beat) { if (now < t.beat.at) break; endBeat(s, t.beat.at); changed = true; continue; }
        if (t.deadline && now >= t.deadline) {
          const p = cur(s), at = t.deadline;
          if (t.stage === 'roll') act(s, p.name, { type: 'roll' }, at);
          else if (t.stage === 'jail') act(s, p.name, { type: t.hint === 'bail' && p.cash >= FINE ? 'bail' : 'roll' }, at);
          else act(s, p.name, { type: t.auto || 'pass', l: t.autoL }, at);
          changed = true; continue;
        }
        break;
      }
      return changed;
    }
    const due = s => { const t = s.tp; if (s.phase !== 'play' || !t) return []; return t.beat ? [t.beat.at] : t.deadline ? [t.deadline] : []; };
    function needed(s) { const t = s.tp; if (!t || s.phase !== 'play' || t.beat) return []; return ['roll', 'jail', 'buy', 'build', 'take'].indexOf(t.stage) >= 0 ? [cur(s).name] : []; }
    // what a sensible player does: buy while a cushion is left (less cushion for a street that completes or blocks a
    // group), build when rich enough, take over to complete a group or grab a built street, sit in the đồn late on
    // returns the level to buy or build to, or -1 to pass
    function botPick(s, p, k, i) {
      const t = s.tp, cash = p.cash, early = t.round <= Math.max(4, t.rounds * 0.35), d = t.dec, hc = houseCost(i);
      const grp = groupOf(BOARD[i].g), mine = grp.filter(j => t.own[j] === p.name).length;
      if (k === 'buy') {
        const completes = mine === grp.length - 1, blocks = grp.some(j => t.own[j] && t.own[j] !== p.name && grp.filter(x => t.own[x] === t.own[j]).length === grp.length - 1);
        const cushion = completes || blocks ? 40 : early ? 90 : 220;
        if (cash - BOARD[i].price < cushion) return -1;
        let l = 0; while (l < 3 && cash - BOARD[i].price - (l + 1) * hc >= BOT_KEEP + (l + 1) * 60) l++;
        return l;
      }
      if (k === 'build') {
        const keep = fullSet(t, i) ? BOT_KEEP - 60 : BOT_KEEP;
        let l = -1; for (let x = d.min; x <= d.max; x++) if (cash - (x - d.from) * hc >= keep + (x - d.from - 1) * 60) l = x;
        return l;
      }
      if (k === 'take') {
        const c = takeCost(t, i), completes = mine === grp.length - 1;
        if (completes) return cash - c >= 150 ? d.min : -1;
        return cash - c >= 700 && (t.lvl[i] || 0) >= 1 ? d.min : -1;
      }
      return -1;
    }
    function jailPick(s, p) { const t = s.tp; return t.round <= Math.max(5, t.rounds * 0.45) && p.cash >= 300 ? 'bail' : 'roll'; }
    function botMove(s, name) {
      const t = s.tp; if (!t || s.phase !== 'play' || t.beat || cur(s).name !== name) return null;
      if (t.stage === 'roll') return { type: 'roll' };
      if (t.stage === 'jail') return { type: t.hint === 'bail' && cur(s).cash >= FINE ? 'bail' : 'roll' };
      if (t.stage === 'buy' || t.stage === 'build' || t.stage === 'take') return { type: t.hint || 'pass', l: t.hintL };
      return null;
    }
    // a player who leaves: out like a bankruptcy to the bank (streets back on sale); the turn moves on
    function kick(s, name) {
      const t = s.tp, p = byName(s, name);
      if (s.phase !== 'play' || !p || !t || p.out) return 'Cannot remove';
      if (t.stage === 'tally') return null; // the game is already decided
      const wasCur = cur(s).name === name, now = Date.now();
      markOut(s, p, null, now); log(s, '🚪 ' + name + ' rời ván');
      if (live(s).length < 2) { finish(s, 'last', now); return null; }
      if (wasCur) { t.beat = null; t.dec = null; nextPlayer(s, now); }
      else if (t.dec && t.dec.k === 'take' && !t.own[t.dec.pos]) { t.dec = null; finishTurn(s, now); } // the street up for grabs went with its owner
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const t = s.tp || { own: {}, lvl: {}, st: {}, hist: [], earn: {}, bkOrder: [], pots: [] }, me = name ? byName(s, name) : null, o = opts(s), over = s.phase === 'over';
      const c = s.tp && s.players.length ? cur(s) : null, mine = !!(me && c && c.name === me.name && !over);
      const streets = {}; STREETS.forEach(i => { if (t.own[i]) streets[i] = { o: t.own[i], l: t.lvl[i] || 0, set: fullSet(t, i), rent: rentOf(t, i) }; });
      const dec = t.dec ? Object.assign({}, t.dec, { rent: t.own[t.dec.pos] ? rentOf(t, t.dec.pos) : null, lvl: t.lvl[t.dec.pos] || 0, owner: t.own[t.dec.pos] || null, set: t.own[t.dec.pos] ? fullSet(t, t.dec.pos) : false, ago: now - (t.dec.at || now) }) : null;
      const card = t.card ? Object.assign({ text: CARD[t.card.id].text, tx: CARD[t.card.id].tx || null, fx: CARD[t.card.id].fx, amt: CARD[t.card.id].amt || 0, ago: now - t.card.at }, t.card) : null;
      const earnTop = Object.keys(t.earn || {}).map(Number).sort((a, b) => t.earn[b] - t.earn[a])[0];
      return {
        gameId: 'typhu', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, alive: !p.out, out: !!p.out, outRound: p.outRound, place: p.place, chips: 0, seat: i, tok: p.tok, token: TOKENS[p.tok], color: TCOL[p.tok],
          cash: p.cash, pos: p.pos, jail: p.jail, saved: !!p.saved, worth: p.out ? 0 : (s.tp ? worth(t, p) : START), streets: s.tp ? owned(t, p.name).length : 0, st: Object.assign({}, t.st[p.name] || {}) })),
        cur: c ? c.name : null, myTurn: mine, stage: t.stage || null, dice: t.dice ? t.dice.slice() : null, prev: t.prev ? t.prev.slice() : null, dbl: t.dbl || 0,
        rollAgo: t.rollAt ? now - t.rollAt : null, jailRoll: !!t.jailRoll,
        streets, pot: t.pot || 0, round: t.round || 1, rounds: t.rounds || o.rounds || autoRounds((s.players.length || Object.keys(s.claims || {}).length) || 2), unlimited: !!t.unlimited, turnNo: t.turnNo || 0,
        dec, hint: mine ? t.hint : null, hintL: mine ? t.hintL : null, card, note: t.note ? Object.assign({}, t.note, { ago: now - t.note.at }) : null,
        last: t.last ? Object.assign({}, t.last, { ago: now - t.last.at }) : null, roundAgo: t.roundAt ? now - t.roundAt : null,
        tally: t.tally ? { why: t.tally.why, ago: now - t.tally.at, ms: TALLY_MS } : null,
        takeNext: !!(t.beat && t.beat.k === 'rent' && canTake(s, t.beat.pos)), beat: t.beat ? t.beat.k : null, beatMs: t.beat ? Math.max(0, t.beat.at - now) : null,
        ms: t.deadline ? Math.max(0, t.deadline - now) : null, msTotal: (o.turnSec || 0) * 1000,
        canBail: !!(mine && t.stage === 'jail' && me.cash >= FINE),
        auto: mine ? t.auto || null : null, autoL: mine ? t.autoL : null,
        hist: over ? t.hist.slice() : [], big: t.big || null, bkOrder: (t.bkOrder || []).slice(), pots: over ? (t.pots || []).slice() : [],
        earnTop: earnTop != null && t.earn[earnTop] ? { pos: earnTop, amt: t.earn[earnTop], o: t.own[earnTop] || null } : null,
        win: t.win || null, why: t.why || null, mins: t.t0 ? Math.max(1, Math.round(((t.t1 || now) - t.t0) / 60000)) : 0,
        inGame: !!(me && !me.out), canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, autoRounds, SAVE, LATE, BOARD, GROUPS, STREETS, TOKENS, TCOL, CHANCE, LIXI, CARD, START, SALARY, FINE, TAKE_X, JAIL, PARK, GOJAIL, N,
      ROLL_MS, STEP_MS, LAND_MS, CARD_MS, RENT_MS, PAY_MS, BUY_MS, BUILD_MS, TAKE_MS, JAIL_MS, STAY_MS, POT_MS, BK_MS,
      start, again, act, tick, due, needed, botMove, kick, view, _t: { rentOf, takeCost, worth, fullSet, value, groupOf, houseCost, pay, land, botPick } };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.TyPhu = make(root.Engine);
})(this);
