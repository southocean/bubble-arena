/* Bảy Lá: a push-your-luck card race for 2–12 players (the Flip 7 family, our own names). Pure state machine on the room (s.bl).
   The deck (94): number cards 0–12, where number N comes N times and 0 once (79); Xu +2 +4 +6 +8 +10 and Nhân Đôi ×2 (6);
   three each of Đóng Băng, Lật Ba and Phao Cứu (9).
   A round: every player gets one card face up (the deal, from the seat after the dealer), then round the table each player still
   in either RÚT (flip one card) or DỪNG (bank the round). A number you already hold is CHÁY: 0 this round. Seven different
   numbers end the round at once, +15. Score = numbers, ×2 with Nhân Đôi, + Xu, + 15 for Bảy Lá. First to the goal (200) after
   a round wins; a tie at the top plays one more round.
   Actions (the one who flips it picks the target; with nobody else in, it is yours):
     Đóng Băng  the target banks now and is out of the round;
     Lật Ba     the target must flip three cards (stops at a bust or Bảy Lá; actions flipped meanwhile wait until the three are done);
     Phao Cứu   kept; it eats one duplicate (both go). Only one at a time: a second must go to someone in without one.
   Two packs on top (23 Dec 2026). Every pick is among the players still in: whoever has banked is safe.
     `war` (on by default, 10 cards, after the original's attack edition): Trộm ×2 (take a card from someone's row; never a number
       you hold; it can make your Bảy Lá), Đập ×2 (destroy a card of someone else, or a Xu Âm / Chia Đôi on your own row), Xu Âm −2 −4 −6 −8 −10
       and Chia Đôi ½ (go to someone else). With nobody to use one on, it is discarded: a card you drew never forces you to hurt yourself.
     `chaos` (off by default, 8 cards, our own): Đổi Hàng ×2 (swap your whole row with someone, or keep yours), Động Đất ×2 (everyone in loses their
       highest number), Thu Thuế ×2 (everyone else in pays you 3 of this round's points), Chung Thuyền ×2 (tied to someone for the round:
       one busts, both bust; one makes Bảy Lá, both get +15).
     Score with them: numbers, ×2, ½ (rounded down), + Xu, − Xu Âm, ± tax, never under 0, then the +15.
   Stages:
     beat   a card is flying / landing / a bank / an action lands: no moves; due() is its end (NAM-NGU §5b engine beats)
     turn   the turn player: Rút or Dừng (optional clock: at zero, Dừng; with no cards yet, Rút)
     aim    the one who flipped an action picks a target (clock: the bot's pick)
     round  the round's scores on the table; Vòng sau (ready, ring) or the clock starts the next round
     end    phase 'over'
   Browser: window.BayLa = make(window.Engine). Node / server: require(...)(E). */
(function (root) {
  'use strict';

  function make(E) {
    const DEFAULTS = { goal: 200, turnSec: 15, war: 1, chaos: 0 };
    const OPTS_OK = { goal: [100, 150, 200], turnSec: [0, 10, 15, 20], war: [1, 0], chaos: [0, 1] };
    const DEAL_MS = 700;    // a card dealt face up
    const FLIP_MS = 1100;   // a card rises from the deck, turns, lands in the row
    const BUST_MS = 2100;   // … and cracks with smoke
    const SAVE_MS = 1900;   // … and the Phao Cứu swallows it
    const SEVEN_MS = 3200;  // Bảy Lá!
    const ACT_MS = 1500;    // an action card flies to its target
    const STAY_MS = 1200;   // the pouch closes
    const ROUND_MS = 12000; // the round's scores; Vòng sau
    const AIM_MS = 15000;   // picking a target when the turn clock is off
    const BONUS = 15, SEVEN = 7;
    const ACTS = { f: 'Đóng Băng', t: 'Lật Ba', s: 'Phao Cứu', r: 'Trộm', b: 'Đập', m: 'Xu Âm', h: 'Chia Đôi', w: 'Đổi Hàng', q: 'Động Đất', a: 'Thu Thuế', o: 'Chung Thuyền' };
    const TAX = 3;
    const nameOf = c => c.k === 'n' ? String(c.v) : c.k === 'p' ? '+' + c.v : c.k === 'x' ? '×2' : c.k === 'm' ? '−' + c.v : c.k === 'h' ? '½' : ACTS[c.k];
    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 40) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.blOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const live = s => s.players.filter(p => !p.gone);

    function newDeck(o) {
      o = o || {};
      const d = []; let id = 0;
      d.push({ id: id++, k: 'n', v: 0 });
      for (let n = 1; n <= 12; n++) for (let c = 0; c < n; c++) d.push({ id: id++, k: 'n', v: n });
      [2, 4, 6, 8, 10].forEach(v => d.push({ id: id++, k: 'p', v }));
      d.push({ id: id++, k: 'x', v: 2 });
      ['f', 't', 's'].forEach(k => { for (let c = 0; c < 3; c++) d.push({ id: id++, k, v: 0 }); });
      if (+o.war) { ['r', 'b'].forEach(k => { for (let c = 0; c < 2; c++) d.push({ id: id++, k, v: 0 }); }); [2, 4, 6, 8, 10].forEach(v => d.push({ id: id++, k: 'm', v })); d.push({ id: id++, k: 'h', v: 2 }); }
      if (+o.chaos) ['w', 'q', 'a', 'o'].forEach(k => { for (let c = 0; c < 2; c++) d.push({ id: id++, k, v: 0 }); });
      return shuffle(d);
    }
    // tax: points taken from / paid by the others; boat: who you are tied to; sunk: whose bust took you down
    const blankRow = () => ({ nums: [], mods: [], save: null, ice: null, bust: null, st: 'in', held: [], seven: false, tax: 0, boat: null, sunk: null });
    const row = (g, n) => g.rows[n];
    const has = (r, v) => r.nums.some(c => c.v === v);
    // what a row is worth right now (what it banks)
    function ptsOf(r) {
      if (!r || r.st === 'bust') return 0;
      let x = r.nums.reduce((a, c) => a + c.v, 0);
      if (r.mods.some(c => c.k === 'x')) x *= 2;
      if (r.mods.some(c => c.k === 'h')) x = Math.floor(x / 2);
      x += r.mods.reduce((a, c) => a + (c.k === 'p' ? c.v : c.k === 'm' ? -c.v : 0), 0) + (r.tax || 0);
      if (x < 0) x = 0;
      if (r.seven) x += BONUS;
      return x;
    }
    const inRound = (g, n) => !!g.rows[n] && g.rows[n].st === 'in';
    const active = s => s.bl.order.filter(n => inRound(s.bl, n));
    // the chance the next card busts this row (number cards it already holds, over what is left to draw)
    function riskOf(g, n) {
      const r = g.rows[n]; if (!r || r.st !== 'in') return null;
      const pile = g.deck.length ? g.deck : g.disc;
      if (!pile.length) return { dup: 0, size: 0, pct: 0, save: !!r.save };
      const dup = pile.filter(c => c.k === 'n' && has(r, c.v)).length;
      return { dup, size: pile.length, pct: Math.round(100 * dup / pile.length), save: !!r.save };
    }
    function draw(s) {
      const g = s.bl;
      if (!g.deck.length) {
        if (!g.disc.length) return null;
        g.deck = shuffle(g.disc); g.disc = []; g.reshuffles++;
        ev(s, { type: 'reshuffle', n: g.deck.length });
      }
      return g.deck.pop();
    }

    /* ---------- the game ---------- */
    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 2) return 'Cần ít nhất 2 người';
      if (names.length > 12) return 'Bảy Lá dành cho 2–12 người';
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(nm => ({ name: nm, chips: 0, alive: true, place: null, hand: [] }));
      const total = {}, st = {}; names.forEach(n => { total[n] = 0; st[n] = { sevens: 0, busts: 0, best: 0, saves: 0, froze: 0, flips: 0 }; });
      s.bl = { stage: 'beat', round: 0, dealer: rnd(names.length), deck: newDeck(opts(s)), disc: [], reshuffles: 0, rows: {}, order: [], total, stats: st, hist: [],
        forced: [], cur: null, moved: false, aim: null, beat: null, ready: [], used: [], deadline: null, stageAt: Date.now(), sevenBy: null, winner: null, goal: opts(s).goal, pendingAct: null };
      log(s, '🃏 Bảy Lá · ' + names.length + ' người · về đích ' + s.bl.goal);
      newRound(s, Date.now());
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.bl = null; return E.again(s); }

    function newRound(s, now) {
      const g = s.bl, n = s.players.length;
      g.round++;
      // the dealer moves one seat each round (players who left are skipped); the deal starts from the seat after
      for (let k = 0; k < n; k++) { g.dealer = (g.dealer + 1) % n; if (!s.players[g.dealer].gone) break; }
      g.order = []; for (let k = 1; k <= n; k++) { const p = s.players[(g.dealer + k) % n]; if (!p.gone) g.order.push(p.name); }
      g.rows = {}; s.players.forEach(p => { g.rows[p.name] = blankRow(); if (p.gone) g.rows[p.name].st = 'stay'; });
      g.forced = g.order.map(nm => ({ who: nm, left: 1, deal: true }));
      g.cur = g.order[0]; g.moved = false; g.aim = null; g.ready = []; g.used = []; g.sevenBy = null; g.pendingAct = null; g.doneAt = null;
      ev(s, { type: 'round', round: g.round, dealer: s.players[g.dealer].name, order: g.order.slice() });
      step(s, now);
    }
    function setBeat(s, kind, ms, now, extra) {
      const g = s.bl; g.stage = 'beat'; g.beat = Object.assign({ kind, ms, at: now }, extra || {}); g.deadline = now + ms; g.stageAt = now;
    }
    const holds = r => r.nums.length > 0 || r.mods.some(c => c.k === 'p' || c.k === 'x'); // something of your own (a card somebody pinned on you does not count)
    const dealt = (g, n) => { const r = row(g, n); return holds(r) || !!r.save; };
    // what happens next once a beat has played out
    function step(s, now) {
      const g = s.bl; g.beat = null;
      if (g.sevenBy || !active(s).length) { endRound(s, now); return; }
      // forced flips first (the deal, Lật Ba); then actions held during a Lật Ba; then the next turn
      while (g.forced.length) {
        const f = g.forced[0];
        if (!inRound(g, f.who) || f.left <= 0 || (f.deal && dealt(g, f.who))) {
          g.forced.shift();
          const r = row(g, f.who);
          if (f.three && r && r.held.length) {
            if (inRound(g, f.who)) { resolveAction(s, f.who, r.held.shift(), now, true); return; }
            g.used.push(...r.held); r.held = [];
          }
          continue;
        }
        f.left--;
        flipFor(s, f.who, now, f);
        return;
      }
      // safety: held actions left over
      for (const nm of g.order) { const r = row(g, nm); if (r && r.held.length) { if (r.st === 'in') { resolveAction(s, nm, r.held.shift(), now, true); return; } g.used.push(...r.held); r.held = []; } }
      // the next turn: the seat after the one who just moved (or the first seat after the deal)
      let i = g.order.indexOf(g.cur); if (i < 0) i = 0;
      if (g.moved) i++;
      for (let k = 0; k < g.order.length; k++) {
        const nm = g.order[(i + k) % g.order.length];
        if (inRound(g, nm)) { g.cur = nm; g.moved = false; g.stage = 'turn'; g.stageAt = now; const t = opts(s).turnSec; g.deadline = t ? now + t * 1000 : null; ev(s, { type: 'turn', who: nm }); return; }
      }
      endRound(s, now);
    }

    // one card for `who` (a turn's Rút, a deal card, or one of a Lật Ba's three)
    function flipFor(s, who, now, f) {
      const g = s.bl, r = row(g, who), c = draw(s);
      const base = { type: 'flip', who, deal: !!(f && f.deal), three: f && f.three ? 3 - f.left : 0 };
      if (!c) { r.st = 'stay'; ev(s, Object.assign(base, { card: null, res: 'empty' })); setBeat(s, 'stay', STAY_MS, now, { who }); return; }
      g.stats[who].flips++;
      const plain = f && f.deal ? DEAL_MS : FLIP_MS;
      if (c.k === 'n') {
        if (has(r, c.v)) {
          if (r.save) { g.used.push(c, r.save); r.save = null; g.stats[who].saves++; ev(s, Object.assign(base, { card: c, res: 'saved' })); log(s, '🛟 ' + who + ' thoát cháy'); setBeat(s, 'saved', SAVE_MS, now, { who, card: c }); return; }
          const lost = ptsOf(r);
          r.st = 'bust'; r.bust = c; g.stats[who].busts++; g.used.push(...r.held); r.held = [];
          ev(s, Object.assign(base, { card: c, res: 'bust', lost })); log(s, '🔥 ' + who + ' cháy (' + c.v + ')');
          sink(s, who);
          setBeat(s, 'bust', BUST_MS, now, { who, card: c }); return;
        }
        r.nums.push(c);
        if (r.nums.length >= SEVEN) {
          seven(s, who);
          ev(s, Object.assign(base, { card: c, res: 'seven', pts: ptsOf(r) }));
          setBeat(s, 'seven', SEVEN_MS, now, { who, card: c }); return;
        }
        ev(s, Object.assign(base, { card: c, res: 'num' }));
        setBeat(s, 'flip', plain, now, { who, card: c }); return;
      }
      if (c.k === 'p' || c.k === 'x') { r.mods.push(c); ev(s, Object.assign(base, { card: c, res: 'mod' })); setBeat(s, 'flip', plain, now, { who, card: c }); return; }
      if (c.k === 's' && !r.save) { r.save = c; ev(s, Object.assign(base, { card: c, res: 'save' })); setBeat(s, 'flip', FLIP_MS, now, { who, card: c }); return; }
      // an action (or a second Phao Cứu): during a Lật Ba it waits until the three are done
      ev(s, Object.assign(base, { card: c, res: f && f.three ? 'held' : 'action' }));
      if (f && f.three) { r.held.push(c); setBeat(s, 'flip', FLIP_MS, now, { who, card: c, held: true }); return; }
      setBeat(s, 'flip', FLIP_MS, now, { who, card: c, then: c.id });
      g.pendingAct = { who, card: c };
    }
    function seven(s, who) {
      const g = s.bl, r = row(g, who), m = r.boat && row(g, r.boat);
      r.seven = true; r.st = 'seven'; g.sevenBy = who; g.stats[who].sevens++; log(s, '🌟 ' + who + ' Bảy Lá!');
      if (m && m.st === 'in') m.seven = true; // the boat shares the +15
    }
    // whoever shares the boat goes down too (unless they have banked)
    function sink(s, who) {
      const g = s.bl, n = row(g, who).boat, m = n && row(g, n); if (!m || m.st !== 'in') return;
      m.st = 'bust'; m.sunk = who; g.stats[n].busts++; g.used.push(...m.held); m.held = [];
      log(s, '🔥 ' + n + ' cháy theo ' + who); ev(s, { type: 'sink', who: n, by: who });
    }
    // Trộm / Đập: the cards of `who` that this card may take
    const PICKS = { r: 1, b: 1 };
    function cardsFor(s, by, c, who) {
      const g = s.bl, q = row(g, who), me = row(g, by); if (!q || q.st !== 'in') return [];
      if (c.k === 'b' && who === by) return q.mods.filter(x => x.k === 'm' || x.k === 'h');
      if (c.k === 'b') return q.nums.concat(q.mods, q.save ? [q.save] : []);
      if (c.k !== 'r' || who === by) return [];
      return q.nums.filter(x => !has(me, x.v)).concat(q.mods.filter(x => x.k === 'p' || x.k === 'x'), q.save && !me.save ? [q.save] : []);
    }
    // who may be targeted by this card
    function targetsFor(s, by, c) {
      const g = s.bl, a = active(s);
      if (c.k === 's') return a.filter(n => n !== by && !row(g, n).save);
      if (PICKS[c.k]) return a.filter(n => cardsFor(s, by, c, n).length);
      if (c.k === 'm' || c.k === 'h') return a.filter(n => n !== by);
      if (c.k === 'w') return a.length > 1 ? a : []; // yourself = keep your row
      if (c.k === 'o') return row(g, by).boat ? [] : a.filter(n => n !== by && !row(g, n).boat);
      return a;
    }
    function resolveAction(s, by, c, now, wasHeld) {
      const g = s.bl;
      if (c.k === 'q' || c.k === 'a') { everyone(s, by, c, now); return; }
      const t = targetsFor(s, by, c);
      if (!t.length) { g.used.push(c); ev(s, { type: 'void', by, card: c }); setBeat(s, 'void', 800, now, { who: by, card: c }); return; }
      if (t.length === 1 && (!PICKS[c.k] || cardsFor(s, by, c, t[0]).length === 1)) { apply(s, by, c, t[0], now); return; }
      g.stage = 'aim'; g.aim = { by, card: c, targets: t, held: !!wasHeld }; g.stageAt = now; g.beat = null;
      const sec = opts(s).turnSec; g.deadline = now + (sec ? sec * 1000 : AIM_MS);
      ev(s, { type: 'aim', by, card: c });
    }
    const VOID_MS = 800;
    // the rows as they were, so the screens can hold them until the card lands
    const snap = (g, l) => l.reduce((o, n) => { const r = row(g, n); o[n] = { nums: r.nums.slice(), mods: r.mods.slice(), save: r.save, tax: r.tax || 0 }; return o; }, {});
    // Động Đất and Thu Thuế hit everyone still in: nobody to pick
    function everyone(s, by, c, now) {
      const g = s.bl, hit = {}, was = snap(g, active(s)); g.used.push(c);
      if (c.k === 'q') active(s).length > 1 && active(s).forEach(n => { const r = row(g, n); if (!r.nums.length) return; const x = r.nums.reduce((a, b) => b.v > a.v ? b : a); r.nums.splice(r.nums.indexOf(x), 1); g.used.push(x); hit[n] = x.v; });
      else active(s).forEach(n => { if (n === by) return; const r = row(g, n), x = Math.min(TAX, ptsOf(r)); if (!x) return; r.tax -= x; row(g, by).tax += x; hit[n] = x; });
      if (!Object.keys(hit).length) { ev(s, { type: 'void', by, card: c }); setBeat(s, 'void', VOID_MS, now, { who: by, card: c }); return; }
      log(s, (c.k === 'q' ? '💥 ' : '🪙 ') + by + ' · ' + ACTS[c.k]);
      ev(s, { type: c.k === 'q' ? 'quake' : 'tax', by, card: c, hit });
      setBeat(s, c.k === 'q' ? 'quake' : 'tax', ACT_MS + 400, now, { who: by, by, card: c, was });
    }
    function apply(s, by, c, who, now, cid) {
      const g = s.bl, r = row(g, who), me = row(g, by); g.aim = null;
      if (PICKS[c.k]) {
        const l = cardsFor(s, by, c, who), x = l.find(y => y.id === cid) || pickCard(s, by, c, who);
        g.used.push(c);
        if (r.save === x) r.save = null; else { const a = x.k === 'n' ? r.nums : r.mods; a.splice(a.indexOf(x), 1); }
        if (c.k === 'b') { g.used.push(x); log(s, '🔨 ' + by + ' đập lá ' + nameOf(x) + ' của ' + who); ev(s, { type: 'smash', by, who, card: c, got: x }); setBeat(s, 'smash', ACT_MS, now, { who, by, card: x }); return; }
        if (x.k === 's') me.save = x; else (x.k === 'n' ? me.nums : me.mods).push(x);
        const win = me.nums.length >= SEVEN; if (win) seven(s, by);
        log(s, '🦝 ' + by + ' trộm lá ' + nameOf(x) + ' của ' + who);
        ev(s, { type: 'steal', by, who, card: c, got: x, seven: win });
        setBeat(s, win ? 'seven' : 'steal', win ? SEVEN_MS : ACT_MS, now, { who: by, by: who, card: x }); return;
      }
      if (c.k === 'm' || c.k === 'h') { r.mods.push(c); log(s, '➖ ' + by + ' tặng ' + who + ' ' + nameOf(c)); ev(s, { type: 'curse', by, who, card: c }); setBeat(s, 'curse', ACT_MS, now, { who, by, card: c }); return; }
      if (c.k === 'w' && who === by) { g.used.push(c); ev(s, { type: 'void', by, card: c }); setBeat(s, 'void', VOID_MS, now, { who: by, card: c }); return; }
      if (c.k === 'w') { const was = snap(g, [by, who]); ['nums', 'mods', 'save'].forEach(k => { const x = r[k]; r[k] = me[k]; me[k] = x; }); g.used.push(c); log(s, '🔄 ' + by + ' đổi hàng với ' + who); ev(s, { type: 'swap', by, who, card: c, cards: { [by]: was[by].nums[0] || null, [who]: was[who].nums[0] || null } }); setBeat(s, 'swap', ACT_MS, now, { who, by, card: c, was }); return; }
      if (c.k === 'o') { r.boat = by; me.boat = who; g.used.push(c); log(s, '🛶 ' + by + ' chung thuyền với ' + who); ev(s, { type: 'boat', by, who, card: c }); setBeat(s, 'boat', ACT_MS, now, { who, by, card: c }); return; }
      if (c.k === 'f') { r.st = 'frozen'; r.ice = c; if (who !== by) g.stats[by].froze++; log(s, '❄️ ' + by + ' đóng băng ' + who); ev(s, { type: 'freeze', by, who, card: c, pts: ptsOf(r) }); setBeat(s, 'freeze', ACT_MS, now, { who, by, card: c }); return; }
      if (c.k === 't') { g.used.push(c); g.forced.unshift({ who, left: 3, three: true }); log(s, '🌀 ' + by + ' bắt ' + who + ' lật ba'); ev(s, { type: 'three', by, who, card: c }); setBeat(s, 'three', ACT_MS, now, { who, by, card: c }); return; }
      r.save = c; log(s, '🛟 ' + by + ' tặng ' + who + ' Phao Cứu'); ev(s, { type: 'give', by, who, card: c }); setBeat(s, 'give', ACT_MS, now, { who, by, card: c });
    }

    function endRound(s, now) {
      const g = s.bl, pts = {};
      g.forced = []; g.cur = null; g.aim = null; g.pendingAct = null; g.beat = null;
      s.players.forEach(p => { const r = row(g, p.name); pts[p.name] = r && !p.gone ? ptsOf(r) : 0; });
      const before = Object.assign({}, g.total);
      s.players.forEach(p => { g.total[p.name] += pts[p.name]; g.stats[p.name].best = Math.max(g.stats[p.name].best, pts[p.name]); });
      const busts = s.players.filter(p => row(g, p.name) && row(g, p.name).st === 'bust').map(p => p.name);
      g.hist.push({ round: g.round, pts, before, seven: g.sevenBy, busts, frozen: s.players.filter(p => row(g, p.name) && row(g, p.name).st === 'frozen').map(p => p.name) });
      // the round's cards go to the discard pile (they come back when the deck runs out); the rows stay on screen until the next deal
      s.players.forEach(p => { const r = row(g, p.name); if (!r) return; g.disc.push(...r.nums, ...r.mods, ...r.held); if (r.save) g.disc.push(r.save); if (r.ice) g.disc.push(r.ice); if (r.bust) g.disc.push(r.bust); });
      g.disc.push(...g.used); g.used = [];
      log(s, '💰 Vòng ' + g.round + ': ' + s.players.map(p => p.name + ' +' + pts[p.name]).join(', '));
      ev(s, { type: 'roundEnd', round: g.round, pts, totals: Object.assign({}, g.total), seven: g.sevenBy, busts });
      const top = Math.max.apply(null, live(s).map(p => g.total[p.name]));
      const leaders = live(s).filter(p => g.total[p.name] === top);
      if (top >= g.goal && leaders.length === 1) { finish(s, leaders[0].name, 'goal'); return; }
      g.stage = 'round'; g.stageAt = now; g.deadline = now + ROUND_MS; g.ready = [];
    }
    function finish(s, win, why) {
      const g = s.bl; g.stage = 'end'; g.deadline = null; g.stageAt = Date.now(); g.winner = win; g.why = why; g.beat = null; g.cur = null; g.aim = null;
      s.phase = 'over'; s.winner = win;
      s.players.forEach(p => { p.place = 1 + s.players.filter(q => g.total[q.name] > g.total[p.name]).length; p.chips = g.total[p.name]; });
      log(s, win ? '🏆 ' + win + ' thắng · ' + g.total[win] + ' điểm' : '🛑 Ván dừng');
      ev(s, { type: 'gameover', winner: win, why });
    }

    /* ---------- moves ---------- */
    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.bl, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'Không có ván nào';
      if (!p || p.gone) return 'Bạn không ở trong ván';
      msg = msg || {};
      if (msg.type === 'endgame') {
        if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Chỉ chủ phòng (' + hostOf(s) + ') mới kết thúc được';
        const top = s.players.slice().sort((a, b) => g.total[b.name] - g.total[a.name])[0];
        finish(s, top && g.total[top.name] > 0 ? top.name : null, 'host'); return null;
      }
      if (msg.type === 'ready') {
        if (g.stage !== 'round') return 'Chưa hết vòng';
        if (g.ready.indexOf(name) < 0) { g.ready.push(name); ev(s, { type: 'ready', who: name }); }
        if (live(s).every(q => g.ready.indexOf(q.name) >= 0)) allReady(s, now);
        return null;
      }
      if (msg.type === 'hit' || msg.type === 'stay') {
        if (g.stage !== 'turn') return 'Chờ chút';
        if (g.cur !== name) return 'Chưa tới lượt bạn';
        const r = row(g, name);
        if (msg.type === 'stay') {
          if (!holds(r)) return 'Chưa có lá nào: phải rút';
          r.st = 'stay'; g.moved = true; log(s, '💰 ' + name + ' dừng · ' + ptsOf(r));
          ev(s, { type: 'stay', who: name, pts: ptsOf(r) }); setBeat(s, 'stay', STAY_MS, now, { who: name }); return null;
        }
        g.moved = true; flipFor(s, name, now, null); return null;
      }
      if (msg.type === 'aim') {
        if (g.stage !== 'aim' || !g.aim) return 'Không có gì để chọn';
        if (g.aim.by !== name) return 'Không phải lá của bạn';
        if (g.aim.targets.indexOf(msg.who) < 0) return 'Không chọn được người này';
        if (PICKS[g.aim.card.k] && !cardsFor(s, name, g.aim.card, msg.who).some(x => x.id === msg.cid)) return 'Chọn một lá';
        apply(s, name, g.aim.card, msg.who, now, msg.cid); return null;
      }
      return 'Not a move';
    }

    /* ---------- clocks ---------- */
    // NAM-NGU §5b: the last ✓ shows on every screen for a moment before the next round deals
    const DONE_MS = 900;
    function allReady(s, now) { const g = s.bl; if (g.doneAt) return; g.doneAt = now; g.deadline = now + DONE_MS; }
    function tick(s, now) {
      const g = s.bl;
      if (s.phase !== 'play' || !g || !g.deadline || now < g.deadline) return false;
      if (g.stage === 'beat') {
        const pa = g.pendingAct; g.pendingAct = null;
        if (pa && g.beat && g.beat.then === pa.card.id && inRound(g, pa.who)) { g.beat = null; resolveAction(s, pa.who, pa.card, now, false); return true; }
        if (pa) g.used.push(pa.card);
        step(s, now); return true;
      }
      if (g.stage === 'turn') {
        const r = row(g, g.cur), stay = holds(r);
        log(s, '⏰ ' + g.cur + ' hết giờ');
        act(s, g.cur, { type: stay ? 'stay' : 'hit' }, now); return true;
      }
      if (g.stage === 'aim') { apply(s, g.aim.by, g.aim.card, pickTarget(s, g.aim.by, g.aim.card, g.aim.targets), now); return true; }
      if (g.stage === 'round') { newRound(s, now); return true; }
      return false;
    }
    const due = s => (s.phase === 'play' && s.bl && s.bl.deadline ? [s.bl.deadline] : []);
    function needed(s) {
      const g = s.bl; if (!g || s.phase !== 'play') return [];
      if (g.stage === 'turn') return [g.cur];
      if (g.stage === 'aim' && g.aim) return [g.aim.by];
      if (g.stage === 'round') return live(s).map(p => p.name).filter(n => g.ready.indexOf(n) < 0);
      return [];
    }

    /* ---------- bots: reasonable risk ---------- */
    // a steady personality per name: some bank early, some push
    const nerve = n => { let h = 7; for (const ch of String(n)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return 0.8 + (h % 45) / 100; };
    function wantHit(s, name) {
      const g = s.bl, r = row(g, name);
      if (!holds(r)) return true;
      const rk = riskOf(g, name), p = rk.save ? 0.02 : rk.pct / 100, cur = ptsOf(r), me = g.total[name];
      const others = live(s).filter(q => q.name !== name).map(q => { const qr = row(g, q.name); return g.total[q.name] + (qr && (qr.st === 'stay' || qr.st === 'frozen') ? ptsOf(qr) : 0); });
      const best = others.length ? Math.max.apply(null, others) : 0;
      if (me + cur >= g.goal && me + cur > best) return false; // banking wins the game
      const x2 = r.mods.some(c => c.k === 'x') ? 2 : 1;
      const gain = 6.5 * x2 + (r.nums.length === SEVEN - 1 ? BONUS : 0);
      let k = nerve(name);
      if (best - me > 60) k *= 1.25; // far behind: push
      if (best >= g.goal * 0.85 && best > me + cur) k *= 1.3; // someone is about to win
      return (1 - p) * gain * k > p * cur;
    }
    // what taking this card is worth to `by` (Trộm: gained and denied; Đập: denied, or a burden off their own row)
    function cardWorth(s, by, c, who, x) {
      const g = s.bl, q = row(g, who), me = row(g, by), sum = r => r.nums.reduce((a, b) => a + b.v, 0);
      const own = who === by, v = r => x.k === 'n' || x.k === 'p' ? x.v : x.k === 'x' ? sum(r) : x.k === 's' ? 12 : x.k === 'm' ? -x.v : -Math.ceil(sum(r) / 2);
      if (c.k === 'r') return v(me) + v(q) / 2 + (x.k === 'n' && me.nums.length === SEVEN - 1 ? 40 : 0);
      return own ? -v(me) : v(q) + g.total[who] / 25 + (q.nums.length >= 5 && x.k === 'n' ? 8 : 0);
    }
    const pickCard = (s, by, c, who) => cardsFor(s, by, c, who).sort((a, b) => cardWorth(s, by, c, who, b) - cardWorth(s, by, c, who, a))[0];
    function pickTarget(s, by, c, list) {
      const g = s.bl;
      const val = n => {
        const r = row(g, n), rk = riskOf(g, n) || { pct: 0 }, pts = ptsOf(r), tot = g.total[n], self = n === by;
        if (c.k === 's') return -tot; // a spare lifebuoy goes to whoever is furthest behind
        if (c.k === 'f') { // freeze yourself when it is risky and worth it; else freeze a threat while their round is still small
          if (self) return pts >= 18 && rk.pct >= 22 ? 100 + pts : -50;
          return (26 - pts) + tot / 8 + Math.random() * 3;
        }
        // Lật Ba: at whoever has most to lose (yourself only when you have little to lose and the deck is kind)
        if (self) return -100 + (rk.pct < 8 && pts < 10 ? 60 : 0);
        return pts * (rk.pct / 100 + 0.25) + tot / 25 + Math.random() * 2;
      };
      const pick = PICKS[c.k] || c.k === 'm' || c.k === 'h' || c.k === 'w' || c.k === 'o';
      const val2 = n => {
        const r = row(g, n), pts = ptsOf(r), tot = g.total[n];
        if (PICKS[c.k]) return cardWorth(s, by, c, n, pickCard(s, by, c, n));
        if (c.k === 'm') return Math.min(pts, c.v) * 2 + tot / 10 + Math.random() * 3;
        if (c.k === 'h') return pts + tot / 10;
        if (c.k === 'w') return n === by ? pts + 2 : pts;
        return -(riskOf(g, n) || { pct: 0 }).pct; // a boat with whoever is least likely to burn
      };
      const score = {}; list.forEach(n => { score[n] = (pick ? val2 : val)(n); });
      return list.slice().sort((a, b) => score[b] - score[a])[0];
    }
    function botMove(s, name) {
      const g = s.bl; if (!g || s.phase !== 'play') return null;
      if (g.stage === 'turn' && g.cur === name) return { type: wantHit(s, name) ? 'hit' : 'stay' };
      if (g.stage === 'aim' && g.aim && g.aim.by === name) { const t = pickTarget(s, name, g.aim.card, g.aim.targets), m = { type: 'aim', who: t }; if (PICKS[g.aim.card.k]) m.cid = pickCard(s, name, g.aim.card, t).id; return m; }
      if (g.stage === 'round' && g.ready.indexOf(name) < 0) return { type: 'ready' };
      return null;
    }
    // a player who leaves banks what they have and sits out; the turn or the pick moves on
    function kick(s, name) {
      const g = s.bl, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g || p.gone) return 'Cannot remove';
      p.gone = true; log(s, '🚪 ' + name + ' rời ván');
      const now = Date.now(), r = row(g, name);
      if (r && r.st === 'in') r.st = 'stay';
      g.forced = g.forced.filter(f => f.who !== name);
      if (live(s).length < 2) { finish(s, live(s)[0] ? live(s)[0].name : null, 'empty'); return null; }
      if (g.stage === 'turn' && g.cur === name) { g.moved = true; step(s, now); }
      else if (g.stage === 'aim' && g.aim && g.aim.by === name) { const t = g.aim.targets.filter(n => n !== name); if (t.length) apply(s, name, g.aim.card, pickTarget(s, name, g.aim.card, t), now); else { g.used.push(g.aim.card); g.aim = null; step(s, now); } }
      else if (g.stage === 'aim' && g.aim) { g.aim.targets = g.aim.targets.filter(n => n !== name); if (!g.aim.targets.length) { g.used.push(g.aim.card); g.aim = null; step(s, now); } }
      else if (g.stage === 'round' && live(s).every(q => g.ready.indexOf(q.name) >= 0)) allReady(s, now);
      return null;
    }

    /* ---------- view ---------- */
    const cardV = c => c ? { id: c.id, k: c.k, v: c.v } : null;
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.bl || { rows: {}, total: {}, stats: {}, hist: [], order: [], deck: [], disc: [], ready: [], forced: [] };
      const me = name ? byName(s, name) : null, o = opts(s), st = g.stage;
      const dl = g.deadline ? Math.max(0, g.deadline - now) : null;
      const done = st === 'round' && g.doneAt;
      const msTotal = done ? DONE_MS : st === 'turn' ? o.turnSec * 1000 : st === 'aim' ? (o.turnSec ? o.turnSec * 1000 : AIM_MS) : st === 'round' ? ROUND_MS : g.beat ? g.beat.ms : 0;
      return {
        gameId: 'bayla', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => {
          const r = g.rows[p.name] || blankRow();
          return { name: p.name, alive: !p.gone, gone: !!p.gone, place: p.place, chips: g.total[p.name] || 0, seat: i,
            total: g.total[p.name] || 0, st: r.st, nums: r.nums.map(cardV), mods: r.mods.map(cardV), save: cardV(r.save), ice: cardV(r.ice), bust: cardV(r.bust),
            seven: !!r.seven, held: r.held.length, tax: r.tax || 0, boat: r.boat || null, sunk: r.sunk || null, canStay: holds(r), pts: ptsOf(r), would: r.st === 'bust' ? ptsOf(Object.assign({}, r, { st: 'in' })) : null,
            ready: (g.ready || []).indexOf(p.name) >= 0, risk: riskOf(g, p.name) };
        }),
        stage: st || null, round: g.round || 0, goal: g.goal || o.goal, dealer: s.bl ? s.players[g.dealer].name : null, order: g.order.slice(),
        cur: st === 'turn' ? g.cur : null, aim: st === 'aim' && g.aim ? { by: g.aim.by, card: cardV(g.aim.card), targets: g.aim.targets.slice(), picks: PICKS[g.aim.card.k] ? g.aim.targets.reduce((o, n) => { o[n] = cardsFor(s, g.aim.by, g.aim.card, n).map(cardV); return o; }, {}) : null } : null,
        beat: g.beat ? { kind: g.beat.kind, who: g.beat.who || null, by: g.beat.by || null, card: cardV(g.beat.card), ago: now - g.beat.at, ms: g.beat.ms, then: !!g.beat.then,
          was: g.beat.was ? Object.keys(g.beat.was).reduce((o, n) => { const r = g.beat.was[n]; o[n] = { nums: r.nums.map(cardV), mods: r.mods.map(cardV), save: cardV(r.save), tax: r.tax }; return o; }, {}) : null } : null,
        forced: (g.forced || []).filter(f => f.three).map(f => ({ who: f.who, left: f.left })),
        deckN: g.deck.length, discN: g.disc.length,
        hist: g.hist.map(h => ({ round: h.round, pts: Object.assign({}, h.pts), before: Object.assign({}, h.before), seven: h.seven, busts: h.busts.slice(), frozen: h.frozen.slice() })),
        stats: g.stats ? JSON.parse(JSON.stringify(g.stats)) : {},
        ms: dl, msTotal, allReady: !!done, stageAgo: g.stageAt ? now - g.stageAt : 0,
        winner: g.winner || s.winner || null, why: g.why || null,
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, ACTS, BONUS, TAX, DEAL_MS, FLIP_MS, BUST_MS, SAVE_MS, SEVEN_MS, ACT_MS, STAY_MS, ROUND_MS, AIM_MS, newDeck, ptsOf, riskOf,
      DONE_MS, start, again, act, tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.BayLa = make(root.Engine);
})(this);
