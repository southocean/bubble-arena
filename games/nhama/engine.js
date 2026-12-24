/* Nhà Ma: Betrayal at House on the Hill (2nd edition rules), 3–6 players. Pure state machine on the room (s.nh).
   Half one, together: walk as many rooms as your Speed, open doors into the dark, do what the room says and draw its card. Every omen:
   roll 6 dice; less than the number of omens found and the HAUNT starts. That omen in that room picks one of 50 stories (stories.js):
   who turns, what each side must do, which monsters come. Each side only sees its own mission.
   The house: 3 floors of 5×4 cells (cell = floor*20 + row*5 + col; 0 basement, 1 ground, 2 upstairs); two rooms are joined where both
   have a door. Everything runs through a queue of plain objects (g.q), so a room can be saved at any time: run() takes the next op until
   one has to wait: a roll (stage 'roll', thrown by the player, one die or all), its result ('rolled'), or a moment ('beat'). */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const D = node ? require('./data.js') : root.NhaMaData, ST = node ? require('./stories.js') : root.NhaMaStories, STORIES = ST.LIST;
  function make(E) {
    const DEFAULTS = { turnSec: 60 }, OPTS_OK = { turnSec: [45, 60, 90, 0] };
    const W = 5, HH = 4, FN = W * HH, K = ['toc', 'suc', 'tam', 'tri'], PH = ['toc', 'suc'], ME = ['tam', 'tri'];
    const START = { hall: 37, foyer: 32, stairs: 27, landing: 47, cellar: 7 };
    const DIR = { n: [0, -1, 's'], e: [1, 0, 'w'], s: [0, 1, 'n'], w: [-1, 0, 'e'] }, DN = 'nesw';
    const rnd = n => Math.floor(Math.random() * n), sum = a => a.reduce((x, y) => x + y, 0), roll = n => { let t = 0; for (let i = 0; i < n; i++) t += rnd(3); return t; };
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const floorOf = c => Math.floor(c / FN), arr = x => Array.isArray(x) ? x : x == null ? [] : [x];
    function step(c, d) { const f = floorOf(c), i = c % FN, x = i % W + DIR[d][0], y = Math.floor(i / W) + DIR[d][1]; return x < 0 || y < 0 || x >= W || y >= HH ? -1 : f * FN + y * W + x; }
    const turnDoors = (d, r) => d.split('').map(x => DN[(DN.indexOf(x) + r) % 4]).join('');
    const byName = (s, n) => s.players.find(p => p.name === n);
    const opts = s => Object.assign({}, DEFAULTS, s.nhOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const card = id => D.ITEMS[id] || D.OMENS[id] || D.QUEST[id];
    const story = g => g.story ? STORIES[g.story - 1] : null, tw = g => g.haunt ? story(g).tw : {};
    const RN = (g, c) => D.ROOMS[g.tiles[c].r].n;
    // counts in stories.js: 'N' players, 'H' explorers, '/2' half up, '/2-' half down, '+1', or '3:5 5:4' by number of players
    function cnt(g, x) {
      if (typeof x === 'number') return x;
      if (x.indexOf(':') > 0) { let v = 0; x.split(' ').forEach(p => { const a = p.split(':'); if (g.n >= +a[0]) v = +a[1]; }); return v; }
      let v = x[0] === 'N' ? g.n : g.H; if (x.indexOf('/2') > 0) v = x.indexOf('/2-') > 0 ? Math.floor(v / 2) : Math.ceil(v / 2); if (x.indexOf('+1') > 0) v++; return Math.max(1, v);
    }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 40) s.events.shift(); }
    // the night's journal: [vi, en] lines by round; only: the side (or the name) that alone may read it
    function log(s, ic, who, vi, en, only) { const g = s.nh; g.log.push({ i: ++g.logN, r: g.haunt ? g.hround : g.round, h: g.haunt ? 1 : 0, ic, who: who || null, t: [vi, en], only: only || null }); if (g.log.length > 260) g.log.shift(); }
    const st = (g, n) => (g.stats[n] = g.stats[n] || { rooms: 0, won: 0, goals: 0, kills: 0, dice: 0 });

    /* ---------- people ---------- */
    const track = (h, k) => D.HEROES[h.id][k][0], startOf = (h, k) => D.HEROES[h.id][k][1];
    const val = (h, k) => h.t[k] < 0 ? 0 : track(h, k)[h.t[k]];
    const live = g => g.order.filter(n => g.heroes[n] && !g.heroes[n].dead && !g.heroes[n].gone);
    const side = (g, n) => !g.haunt ? 'H' : story(g).mode === 'f' ? n : n === g.traitor || g.turned[n] ? 'F' : 'H';
    const explorers = g => live(g).filter(n => side(g, n) === 'H');
    const has = (h, f) => h.items.map(card).filter(c => c[f]);
    const holds = (h, id) => Array.isArray(id) ? id.some(x => holds(h, x)) : h.items.indexOf(id) >= 0;
    const unit = (g, u) => u[0] === 'm' ? g.mons.find(m => m.id === u) : g.heroes[u.slice(2)];
    const uSide = (g, u) => u[0] === 'm' ? (unit(g, u).side || 'F') : side(g, u.slice(2));
    const uAlive = (g, u) => { const x = unit(g, u); return !!x && !x.dead && !x.gone; };
    const uName = (g, u) => u[0] === 'm' ? D.MON[unit(g, u).m].n : [u.slice(2), u.slice(2)];
    const units = g => live(g).map(n => 'h:' + n).concat(g.mons.map(m => m.id));
    const at = (g, c) => units(g).filter(u => unit(g, u).pos === c);
    const hidden = g => g.haunt && story(g).mode === 'h' && !g.known;
    const foes = (g, u) => { if (!g.haunt) return []; const a = uSide(g, u); return units(g).filter(x => x !== u && (uSide(g, x) !== a || (hidden(g) && u[0] === 'h' && x[0] === 'h')) && !(story(g).mode === 'f' && (u[0] === 'm') === (x[0] === 'm') && u[0] === 'm')); };
    const openFoes = (g, u) => foes(g, u).filter(x => !(hidden(g) && x[0] === 'h' && u[0] === 'h') && !(tw(g).unseen && x === 'h:' + g.traitor));

    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const ns = E.seatOrder(s);
      if (ns.length < 3) return 'Cần ít nhất 3 người';
      if (ns.length > 6) return 'Nhà Ma dành cho 3–6 người';
      const ids = shuffle(Object.keys(D.HEROES));
      s.game = (s.game || 0) + 1; s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = ns.map(name => ({ name, chips: 0, alive: true, place: null, hand: [] }));
      const g = s.nh = { n: ns.length, order: ns.slice(), turnMs: (+opts(s).turnSec || 0) * 1000, heroes: {}, tiles: Array(3 * FN).fill(null), links: [],
        deck: shuffle(Object.keys(D.ROOMS).filter(r => START[r] == null)), items: shuffle(Object.keys(D.ITEMS)), omenDeck: shuffle(Object.keys(D.OMENS)), events: shuffle(Object.keys(D.EVENTS)),
        omens: [], dying: [], haunt: false, story: null, traitor: null, turned: {}, known: false, mons: [], monN: 0, goal: {}, loot: {}, supply: {}, fire: [], goo: [], seg: [], traps: [], dolls: {}, out: [], deaths: 0, eaten: 0, plus: 0, seals: 0, aidUsed: [],
        turn: -1, round: 1, hround: 0, cur: null, steps: 0, did: { act: [], use: [] }, stage: 'q', q: [{ op: 'next' }], roll: null, mo: null, moN: 0, rollN: 0, read: [], stageAt: null, deadline: null,
        log: [], logN: 0, stats: {}, win: null, why: null, winners: [] };
      Object.keys(START).forEach(r => { g.tiles[START[r]] = { r, d: D.ROOMS[r].d, used: [], tk: null }; });
      ns.forEach((n, i) => { const id = ids[i], t = {}; K.forEach(k => { t[k] = D.HEROES[id][k][1]; }); g.heroes[n] = { id, pos: START.hall, t, items: [], dead: false, bless: 0, saved: null, st: null, bats: 0 }; st(g, n); });
      log(s, '🏚️', null, 'Cửa chính đóng sập sau lưng cả nhóm.', 'The front door slams shut behind you all.');
      ev(s, { type: 'begin' }); run(s, Date.now());
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.nh = null; return E.again(s); }
    // a room still holding a game from before the rebuild (24 Dec 2026) goes back to its lobby
    function old(s) { if (!s.nh || s.nh.links) return false; s.nh = null; s.phase = 'over'; E.again(s); return true; }

    /* ---------- the house ---------- */
    const cellOf = (g, r) => g.tiles.findIndex(t => t && t.r === r);
    const cells = g => g.tiles.map((t, c) => t ? c : -1).filter(c => c >= 0);
    const open = (g, a, d) => { const b = step(a, d); return b >= 0 && g.tiles[a] && g.tiles[a].d.indexOf(d) >= 0 && g.tiles[b] && g.tiles[b].d.indexOf(DIR[d][2]) >= 0 ? b : -1; };
    const darkAt = (g, a) => !g.tiles[a] ? [] : g.tiles[a].d.split('').map(d => ({ d, c: step(a, d) })).filter(x => x.c >= 0 && !g.tiles[x.c]);
    const deckFor = (g, f) => g.deck.some(r => D.ROOMS[r].fl.indexOf(f) >= 0);
    function next(g, c, phase) { // rooms one step away
      const t = g.tiles[c], out = []; if (!t) return out;
      DN.split('').forEach(d => { const b = phase ? step(c, d) : open(g, c, d); if (b >= 0 && g.tiles[b]) out.push(b); });
      (D.ROOMS[t.r].go || []).forEach(r => { const b = cellOf(g, r); if (b >= 0) out.push(b); });
      g.links.forEach(l => { if (l[0] === c && g.tiles[l[1]]) out.push(l[1]); else if (l[1] === c && !l[2] && g.tiles[l[0]]) out.push(l[0]); });
      return out;
    }
    const phaser = (g, u) => u[0] === 'm' ? !!unit(g, u).phase : g.haunt && !!tw(g).souls && side(g, u.slice(2)) === 'H';
    const calm = (h, r) => holds(h, 'medallion') && ['seance', 'crypt', 'grave'].indexOf(r) >= 0;
    const mustRoll = (g, x, c) => { const L = D.ROOMS[g.tiles[c].r].leave; return L && !calm(x, g.tiles[c].r) ? L : null; };
    function reach(g, u, steps) { // { cell: { c, d, from, dark } }
      const x = unit(g, u), out = {}, dist = { [x.pos]: 0 }, prev = {}, mon = u[0] === 'm', ph = phaser(g, u), todo = [x.pos];
      const heavy = c => at(g, c).some(v => openFoes(g, u).indexOf(v) >= 0 && !unit(g, v).stun && !unit(g, v).safe) || (g.seg.indexOf(c) >= 0 && uSide(g, u) === 'H') ? 1 : 0;
      while (todo.length) {
        todo.sort((a, b) => dist[a] - dist[b]); const c = todo.shift(), rm = D.ROOMS[g.tiles[c].r];
        if (!mon && c !== x.pos && (mustRoll(g, x, c) || (rm.enter && !rm.enter.first))) continue; // you stop there
        const cost = dist[c] + 1 + (mon ? 0 : heavy(c)); if (cost > steps) continue;
        next(g, c, ph).forEach(b => { if (dist[b] != null && dist[b] <= cost) return; dist[b] = cost; prev[b] = c; if (todo.indexOf(b) < 0) todo.push(b); });
        if (!mon && deckFor(g, floorOf(c))) darkAt(g, c).forEach(k => { if (dist[k.c] == null || dist[k.c] > cost) { dist[k.c] = cost; prev[k.c] = c; } });
      }
      Object.keys(dist).map(Number).forEach(c => { if (c !== x.pos) out[c] = { c, d: dist[c], from: prev[c], dark: !g.tiles[c] }; });
      return out;
    }
    function dists(g, from, ph) { const d = { [from]: 0 }, q = [from]; while (q.length) { const c = q.shift(); next(g, c, ph).forEach(b => { if (d[b] == null) { d[b] = d[c] + 1; q.push(b); } }); } return d; }
    function toward(g, from, goal, steps, ph) { // walk that many rooms towards a cell
      const d = dists(g, goal, ph); let c = from; // links are two-way except slides: good enough for a shove
      for (let i = 0; i < steps && c !== goal; i++) { const b = next(g, c, ph).filter(x => d[x] != null).sort((a, e) => d[a] - d[e])[0]; if (b == null || (d[c] != null && d[b] >= d[c])) break; c = b; } return c;
    }
    function lay(g, c, room, from) { // turn the tile so it joins the door you came through and keeps the house growing
      const need = DN.split('').filter(d => step(c, d) === from)[0], base = D.ROOMS[room].d; let best = null, bs = -1e9;
      for (let r = 0; r < 4; r++) {
        const d = turnDoors(base, r); if (need && d.indexOf(need) < 0) continue;
        let sc = Math.random();
        d.split('').forEach(x => { const b = step(c, x); if (b < 0) sc -= 2; else if (!g.tiles[b]) sc += 2; else sc += g.tiles[b].d.indexOf(DIR[x][2]) >= 0 ? 1.5 : -1; });
        if (sc > bs) { bs = sc; best = d; }
      }
      return best || base;
    }
    const exits = (g, f) => { let n = 0; for (let c = f * FN; c < (f + 1) * FN; c++) n += darkAt(g, c).length; return n; };
    function putRoom(g, c, from, want) {
      const f = floorOf(c); let i = want ? g.deck.indexOf(want) : -1;
      if (i < 0) {
        const fit = g.deck.map((r, j) => ({ r, j })).filter(x => D.ROOMS[x.r].fl.indexOf(f) >= 0); if (!fit.length) return null;
        i = fit[0].j;
        if (exits(g, f) <= 1 && D.ROOMS[g.deck[i]].d.length < 2) { const o = fit.find(x => D.ROOMS[x.r].d.length > 1); if (o) i = o.j; } // never wall the floor off
      }
      const r = g.deck.splice(i, 1)[0]; g.tiles[c] = { r, d: lay(g, c, r, from), used: [], tk: null };
      return r;
    }
    function reveal(g, want, fl) { // a room opens by itself; returns its cell
      const spots = []; cells(g).forEach(c => darkAt(g, c).forEach(x => spots.push({ c: x.c, from: c }))); shuffle(spots);
      const okf = f => fl == null ? (want ? D.ROOMS[want].fl.indexOf(f) >= 0 : deckFor(g, f)) : f === fl;
      let sp = spots.find(x => okf(floorOf(x.c)) && (want || deckFor(g, floorOf(x.c))));
      if (!sp) { // no door left: a secret one
        for (let c0 = 0, cs = shuffle(g.tiles.map((t, c) => c)); c0 < cs.length && !sp; c0++) { const c = cs[c0]; if (g.tiles[c] || !okf(floorOf(c)) || (!want && !deckFor(g, floorOf(c)))) continue; const d = DN.split('').find(x => { const b = step(c, x); return b >= 0 && g.tiles[b]; }); if (d) { const b = step(c, d); g.tiles[b].d += g.tiles[b].d.indexOf(DIR[d][2]) < 0 ? DIR[d][2] : ''; sp = { c, from: b }; } }
      }
      return sp ? (putRoom(g, sp.c, sp.from, want) ? sp.c : -1) : -1;
    }
    function moveRoom(s, c, f, fx) { // the elevator, and the room that walks away: the tile and everything in it
      const g = s.nh, spots = []; cells(g).forEach(a => { if (a !== c && floorOf(a) === f) darkAt(g, a).forEach(x => { if (x.c !== c) spots.push({ c: x.c, from: a }); }); });
      const sp = shuffle(spots)[0]; if (!sp) return c; const T = g.tiles[c], who = at(g, c); g.tiles[c] = null; g.tiles[sp.c] = T; T.d = lay(g, sp.c, T.r, sp.from);
      who.forEach(u => { unit(g, u).pos = sp.c; }); Object.keys(g.heroes).forEach(n => { if (g.heroes[n].pos === c) g.heroes[n].pos = sp.c; }); /* the dead too */ if (g.loot[c]) { g.loot[sp.c] = g.loot[c]; delete g.loot[c]; }
      ['fire', 'goo', 'seg', 'traps'].forEach(k => { g[k] = g[k].map(x => x === c ? sp.c : x); }); g.links.forEach(l => { if (l[0] === c) l[0] = sp.c; if (l[1] === c) l[1] = sp.c; });
      ['hcell', 'secret', 'bombAt', 'boxAt'].forEach(k => { if (g[k] === c) g[k] = sp.c; }); g.mons.forEach(m => { if (m.lair === c) m.lair = sp.c; }); fx.push({ moved: T.r, c: sp.c }); return sp.c;
    }

    /* ---------- hurt and help ---------- */
    // deaths wait in g.dying until the moment is over. Before the haunt nobody can drop to the skull.
    function bump(s, n, k, d, fx) {
      const g = s.nh, h = g.heroes[n]; if (!h || h.dead || !d) return;
      const was = h.t[k]; h.t[k] = Math.max(g.haunt ? -1 : 0, Math.min(7, was + d));
      if (h.t[k] !== was) { const o = fx.find(x => x.n === n && x.k === k); if (o) o.d += h.t[k] - was; else fx.push({ n, k, d: h.t[k] - was }); }
      if (h.t[k] < 0) { if (g.imm && armoured(g, n)) h.t[k] = 0; else if (g.dying.indexOf(n) < 0) g.dying.push(n); }
    }
    const armoured = (g, n) => g.haunt && story(g).T.imm === 'silver' && side(g, n) === 'F' && !g.silverHit;
    function hurt(s, n, kind, d, fx) {
      const g = s.nh, h = g.heroes[n]; if (!h || h.dead || h.gone || d <= 0) return;
      if (kind === 'ment' && tw(g).souls && side(g, n) === 'H') { /* souls take it all in the mind */ } else if (tw(g).souls && side(g, n) === 'H') kind = 'ment';
      if (kind === 'phys') d -= sum(has(h, 'guard').map(c => c.guard)); if (d <= 0) { fx.push({ n, guard: 1 }); return; }
      for (let i = 0; i < d; i++) {
        let ks = kind === 'phys' ? PH : ME; if (kind === 'ment' && holds(h, 'skull') && Math.max(h.t.tam, h.t.tri) <= 0) ks = PH;
        const k = h.t[ks[0]] >= h.t[ks[1]] ? ks[0] : ks[1]; if (h.t[k] < 0 || (!g.haunt && h.t[k] <= 0)) break; bump(s, n, k, -1, fx); const o = fx.find(x => x.n === n && x.k === k); if (o) o.h = (o.h || 0) + 1; if (h.t[k] < 0) break;
      }
    }
    const dmg = (s, n, kind, dice, fx) => { const r = roll(dice); if (r) hurt(s, n, kind, r, fx); else fx.push({ n, miss: 1 }); };
    function setCheck(s, n, fx) { const h = s.nh.heroes[n], f = ['bell', 'book', 'candle'].every(x => holds(h, x)); if (f !== !!h.set) { h.set = f; K.forEach(k => { const w = h.t[k]; h.t[k] = Math.max(0, Math.min(7, w + (f ? 2 : -2))); }); fx.push({ n, set: f ? 1 : 0 }); } }
    function gain(s, n, id, fx) { const h = s.nh.heroes[n], c = card(id); h.items.push(id); if (c.up) K.forEach(k => c.up[k] && bump(s, n, k, c.up[k], fx)); if (c.dn) K.forEach(k => { if (c.dn[k] && h.t[k] > 0) bump(s, n, k, -Math.min(c.dn[k], h.t[k]), fx); }); setCheck(s, n, fx); }
    function drop(s, n, id, fx) {
      const h = s.nh.heroes[n], i = h.items.indexOf(id); if (i < 0) return; h.items.splice(i, 1); const c = card(id), lo = k => Math.max(0, h.t[k]);
      if (id === 'mask' && h.mask) { h.mask = 0; c.up = null; h.t.tri = Math.max(0, h.t.tri - 2); h.t.tam = Math.min(7, h.t.tam + 2); }
      if (c.up) K.forEach(k => { const d = c.up[k] ? (c.curse || c.up[k]) : 0; if (d) { const w = h.t[k]; h.t[k] = Math.min(w, Math.max(0, w - d)); if (w !== h.t[k]) fx.push({ n, k, d: h.t[k] - w }); } }); if (c.dn) K.forEach(k => { if (c.dn[k]) h.t[k] = Math.min(7, lo(k) + c.dn[k]); }); setCheck(s, n, fx);
    }
    const put = (g, c, id) => { g.loot[c] = (g.loot[c] || []).concat(id); };
    function drawItem(s, n, fx) { const g = s.nh, id = g.items.shift(); if (!id) return null; gain(s, n, id, fx); fx.push({ n, got: id }); return id; }
    const loose = h => h.items.filter(i => !card(i).keep), stealable = h => loose(h).filter(i => !card(i).nosteal);
    function take(s, from, to, fx, want) { // a stolen thing changes hands
      const g = s.nh, a = g.heroes[from], L = stealable(a), id = want || L.find(i => card(i).quest) || L.find(i => D.OMENS[i]) || L[0]; if (!id) return null; drop(s, from, id, fx);
      if (id === 'dagger') dmg(s, from, 'phys', 2, fx); if (to && g.heroes[to] && !g.heroes[to].dead) gain(s, to, id, fx); fx.push({ n: from, lost: id, to: to || null }); return id;
    }
    function goTo(s, n, c, fx, keep) { const g = s.nh, h = g.heroes[n]; if (c < 0 || !h || h.dead) return; h.pos = c; if (!keep && g.cur === 'h:' + n) g.steps = 0; fx.push({ n, to: g.tiles[c].r, c }); g.moved = (g.moved || []).concat(n); }
    const pickLow = (h, ks) => ks.slice().sort((a, b) => (h.t[a] - startOf(h, a)) - (h.t[b] - startOf(h, b)))[0];
    function eff(s, n, e, fx, ctx) {
      const g = s.nh, h = g.heroes[n]; if (!h || !e) return; ctx = ctx || {};
      if (e.up) K.forEach(k => e.up[k] && bump(s, n, k, e.up[k], fx));
      if (e.dn) K.forEach(k => e.dn[k] && bump(s, n, k, -e.dn[k], fx));
      if (e.any) bump(s, n, e.any > 0 ? pickLow(h, K) : K.slice().sort((a, b) => h.t[b] - h.t[a])[0], e.any, fx);
      if (e.best) bump(s, n, ctx.k, 1, fx);
      if (e.sink) { const k = h.t[ctx.k] > 0 ? ctx.k : K.slice().sort((a, b) => h.t[b] - h.t[a])[0]; if (h.t[k] > 0) bump(s, n, k, -h.t[k], fx); }
      if (e.phys) hurt(s, n, 'phys', e.phys, fx); if (e.ment) hurt(s, n, 'ment', e.ment, fx);
      if (e.pd) dmg(s, n, 'phys', e.pd, fx); if (e.md) dmg(s, n, 'ment', e.md, fx);
      if (e.hit) { const a = roll(e.hit), b = roll(Math.min(8, val(h, 'suc'))); fx.push({ n, atk: a, def: b }); if (a > b) hurt(s, n, 'phys', a - b, fx); }
      if (e.heal) e.heal.forEach(k => { if (h.t[k] < startOf(h, k)) bump(s, n, k, startOf(h, k) - h.t[k], fx); });
      for (let i = 0; i < (e.item || 0); i++) drawItem(s, n, fx);
      if (e.lose) { const L = loose(h).filter(i => !D.OMENS[i]); if (L.length) { const id = L[rnd(L.length)]; drop(s, n, id, fx); fx.push({ n, lost: id }); } }
      if (e.trade) { const id = h.items.find(i => D.ITEMS[i]); if (id) { drop(s, n, id, fx); g.items.push(id); shuffle(g.items); fx.push({ n, lost: id }); bump(s, n, 'tri', 1, fx); } }
      if (e.save) { h.saved = ctx.total; fx.push({ n, saved: ctx.total }); }
      if (e.jonah) { const o = live(g).find(m => holds(g.heroes[m], 'puzzle')); if (o) { drop(s, o, 'puzzle', fx); drawItem(s, o, fx); bump(s, n, 'tam', 1, fx); } else dmg(s, n, 'ment', 1, fx); }
      if (e.four) { let ok = true; K.forEach(k => { if (roll(val(h, k)) < 2) { ok = false; bump(s, n, k, -1, fx); } }); if (ok) bump(s, n, pickLow(h, K), 1, fx); }
      if (e.rage) { const o = live(g).filter(m => m !== n && g.heroes[m].pos === h.pos).sort((a, b) => val(g.heroes[a], 'suc') - val(g.heroes[b], 'suc'))[0]; if (o) dmg(s, o, 'phys', 1, fx); else dmg(s, n, 'ment', 1, fx); }
      if (e.trap) { h.st = { k: 'trap', tries: 0 }; g.steps = 0; fx.push({ n, st: 'trap' }); }
      if (e.status) { h[e.status] = 1; fx.push({ n, st: e.status }); }
      if (e.tok) { g.tiles[h.pos].tk = e.tok; fx.push({ n, tok: e.tok }); }
      if (e.all) live(g).forEach(m => eff(s, m, e.all, fx));
      if (e.near) { const o = live(g).filter(m => m !== n).map(m => ({ m, d: dists(g, h.pos)[g.heroes[m].pos] })).filter(x => x.d != null).sort((a, b) => a.d - b.d)[0]; [n].concat(o ? o.m : []).forEach(m => eff(s, m, e.near, fx)); }
      if (e.every) live(g).filter(m => { const c = g.heroes[m].pos; return (e.every.fl == null || floorOf(c) === e.every.fl) && (!e.every.win || D.ROOMS[g.tiles[c].r].win); }).forEach(m => { const r = roll(Math.max(1, val(g.heroes[m], e.every.k))); fx.push({ n: m, rolled: r }); eff(s, m, e.every.out.find(o => r >= o[0])[1], fx); });
      if (e.link) { const o = cells(g).filter(c => c !== h.pos); let c = -1; if (e.link === 'same') { c = reveal(g, null, floorOf(h.pos)); if (c < 0) c = shuffle(o.filter(x => floorOf(x) === floorOf(h.pos)))[0]; } else { const f = e.link === 'floor' ? (ctx.total >= 6 ? null : ctx.total >= 4 ? 2 : ctx.total >= 2 ? 1 : 0) : null; const L = o.filter(x => (f == null || floorOf(x) === f) && (e.link !== 'other' || floorOf(x) !== floorOf(h.pos))); c = L.length ? L[rnd(L.length)] : -1; } if (c != null && c >= 0) { g.links.push([h.pos, c]); fx.push({ n, link: g.tiles[c].r, c }); if (e.link !== 'floor') goTo(s, n, c, fx); } }
      if (e.slide) { const f = floorOf(h.pos), from = h.pos, L = cells(g).filter(c => floorOf(c) < f), c = f ? (e.pd ? reveal(g, null, 0) : L[rnd(L.length)]) : -1; if (c != null && c >= 0) { g.links.push([from, c, 1]); goTo(s, n, c, fx); } }
      if (e.shift) moveRoom(s, h.pos, floorOf(h.pos), fx);
      if (e.lift) { const r = ctx.total, f = r >= 4 ? rnd(3) : r === 3 ? 2 : r === 2 ? 1 : 0; if (r === 0) dmg(s, n, 'phys', 1, fx); if (f !== floorOf(h.pos)) moveRoom(s, h.pos, f, fx); }
      if (e.to) {
        const m = /^new(\d?)$/.exec(e.to); let c = -1;
        if (e.to === 'floor') { const r = roll(3); c = r >= 6 ? START.hall : r >= 4 ? cellOf(g, 'landing') : reveal(g, null, r >= 2 ? 2 : 0); if (c < 0) c = cellOf(g, 'hall'); }
        else if (m) { c = reveal(g, null, m[1] === '' ? floorOf(h.pos) : +m[1]); if (c < 0) c = cellOf(g, 'cellar'); }
        else if (e.to === 'patio') { c = cellOf(g, 'patio'); if (c < 0 && g.deck.indexOf('patio') >= 0) c = reveal(g, 'patio'); }
        else if (e.to === 'grave') { c = cellOf(g, 'grave'); if (c < 0) c = cellOf(g, 'crypt'); } else c = cellOf(g, e.to);
        goTo(s, n, c, fx);
      }
    }

    /* ---------- the queue ---------- */
    function mo(s, m, now) { const g = s.nh; m.id = ++g.moN; g.mo = m; g.stage = 'beat'; g.stageAt = now; g.deadline = now + m.ms; ev(s, { type: 'mo', mo: m.type, who: m.who || null, fx: m.fx || null, ok: m.ok, win: m.win, card: m.card || null, id: m.id, g: m.type === 'goal' ? 1 : 0, side: m.side || null, only: m.only || null }); if (Object.keys(g.heroes).some(n => shifts(g, n).length)) { m.ms = Math.max(m.ms, 4800); g.deadline = now + m.ms; } }
    // damage goes to the higher of the two traits; until the moment is over its victim may move it to the other one
    function shifts(g, n) {
      const m = g.mo, h = g.heroes[n], out = []; if (!m || !m.fx || g.stage !== 'beat' || !h || h.dead || g.dying.indexOf(n) >= 0) return out;
      [PH, ME].forEach(P => P.forEach((k, i) => { const to = P[1 - i], f = m.fx.find(x => x.n === n && x.k === k && x.h > 0); if (f && h.t[k] < 7 && h.t[to] > 0) out.push({ from: k, to }); })); return out;
    }
    // a trait roll of a person: what they carry and where they stand
    function dice(g, n, k) { const h = g.heroes[n], T = g.tiles[h.pos]; return Math.max(1, Math.min(8, val(h, k) + (T && T.tk && D.TOK[T.tk].dice || 0))); }
    function ask(s, r, now) { // who throws, how many dice, then what
      const g = s.nh, h = r.unit !== 'm' && g.heroes[r.who];
      if (h && h.bless) { r.n += h.bless; r.bless = h.bless; h.bless = 0; }
      r.n = Math.max(1, Math.min(r.n > 8 && r.unit === 'm' ? 12 : 8, r.n)); r.id = ++g.rollN; r.dice = []; r.add = 0; r.help = [];
      if (h && !h.dead) { h.items.forEach(i => { const c = card(i).roll; if (c && !(c.again && g.did.idol) && !(c.cost && h.t[c.cost] <= 0)) r.help.push(i); }); if (h.saved != null) r.help.push('saved'); }
      g.roll = r; g.stage = 'roll'; g.stageAt = now; g.deadline = now + (r.auto ? 900 : g.cur === 'h:' + r.who ? 15000 : 20000);
      ev(s, { type: 'ask', who: r.who, n: r.n, id: r.id });
    }
    function settled(s, now) { const g = s.nh, r = g.roll, h = r.unit !== 'm' && g.heroes[r.who]; r.total = r.set != null ? r.set : sum(r.dice) + r.add; r.re = h && !h.dead ? h.items.filter(i => card(i).re && !(i === 'foot' && g.did.foot) && r.set == null && (i === 'foot' ? r.dice.some(d => d < 2) : r.dice.indexOf(0) >= 0)) : []; g.stage = 'rolled'; g.stageAt = now; g.deadline = now + (r.re.length ? 6000 : 1900); }
    function throwDice(s, all, now) {
      const g = s.nh, r = g.roll, k = all ? r.n - r.dice.length : 1;
      for (let i = 0; i < k; i++) r.dice.push(g.rig ? g.rig(r) : rnd(3)); // rig: the practice round only
      if (r.who && g.stats[r.who]) g.stats[r.who].dice += k;
      ev(s, { type: 'throw', who: r.who, k, id: r.id, done: r.dice.length >= r.n });
      if (r.dice.length < r.n) { g.stageAt = now; g.deadline = now + 12000; return; }
      settled(s, now);
    }
    const RETURN = { op: 'back' }; // back to whoever's turn it is
    function push(g, list) { g.q = list.concat(g.q); }
    function run(s, now) {
      const g = s.nh; let guard = 0;
      while (s.phase === 'play' && ['roll', 'rolled', 'beat', 'read', 'turn'].indexOf(g.stage) < 0 && guard++ < 400) {
        if (g.dying.length) { die(s, g.dying.shift(), now); continue; }
        if (g.moved && g.moved.length) { const n = g.moved.shift(); arrive(s, n); continue; }
        if (g.haunt && !g.hold && checkWin(s, now)) return;
        const o = g.q.shift(); if (!o) { g.q.push({ op: 'next' }); continue; }
        OPS[o.op](s, o, now);
      }
    }
    function die(s, n, now) {
      const g = s.nh, h = g.heroes[n], S = story(g); if (!h || h.dead) return; const was = side(g, n), V = RN(g, h.pos);
      h.dead = true; h.st = null; h.bats = 0; h.items.slice().forEach(i => { if (!card(i).keep || card(i).pal) put(g, h.pos, i); }); h.items = [];
      if (was === 'H') {
        g.deaths++; if (S.no === 14 || S.no === 42) put(g, h.pos, 'body');
        const F = g.goal.F, X = F && stepOf(g, 'F'); if (X && X.t === 'eat') { F.n++; g.eaten++; const T = g.heroes[g.traitor]; if (S.T.on === 'absorb' && T) { T.sucUp = (T.sucUp || 0) + 1; } if (F.n >= cnt(g, X.c)) advance(s, 'F', g.traitor); }
        else if (X && X.t === 'slay' && n === g.mark) advance(s, 'F', g.traitor);
        if (S.T.feeds && g.heroes[g.traitor] && !g.heroes[g.traitor].dead) { const fx = []; for (let i = roll(3); i > 0; i--) bump(s, g.traitor, pickLow(g.heroes[g.traitor], K), 1, fx); }
        if (g.dolls[n]) g.dolls[n].gone = 1;
      }
      if (n === g.traitor) g.known = true;
      let back = false; if (was === 'H' && tw(g).rise && explorers(g).length) { back = true; h.dead = false; g.turned[n] = 1; K.forEach(k => { h.t[k] = 2; }); }
      log(s, '💀', n, back ? n + ' chết ở ' + V[0] + ', rồi mở mắt. Giờ là phe bên kia!' : n + ' chết ở ' + V[0] + '.', back ? n + ' dies in the ' + V[1] + ', then opens their eyes. On the other side now!' : n + ' dies in the ' + V[1] + '.');
      mo(s, { type: 'dead', ms: 3800, who: n, turned: back, room: g.tiles[h.pos].r }, now);
    }
    function turnSide(s, n, vi, en) { const g = s.nh, h = g.heroes[n]; g.turned[n] = 1; h.st = null; h.bit = 0; K.forEach(k => { if (h.t[k] < startOf(h, k)) h.t[k] = startOf(h, k); }); log(s, '🌑', n, vi, en); ev(s, { type: 'turned', who: n }); }
    // whoever just stands somewhere new: traps, bombs, music, things to deliver
    function arrive(s, n) {
      const g = s.nh, h = g.heroes[n]; if (!h || h.dead || h.gone) return; const fx = [], c = h.pos, R = D.ROOMS[g.tiles[c].r];
      if (R.enter && !R.enter.k && side(g, n) === 'H') { eff(s, n, R.enter.eff, fx); }
      if (g.haunt) {
        const ti = g.traps.indexOf(c); if (ti >= 0 && side(g, n) === 'H') { g.traps.splice(ti, 1); dmg(s, n, 'phys', 2, fx); log(s, '🗡️', n, 'Sát thủ nhảy ra đâm ' + n + ' rồi biến mất.', 'An assassin strikes ' + n + ' and is gone.'); }
        if (h.bomb && g.heroes[g.traitor] && !g.heroes[g.traitor].dead && (g.heroes[g.traitor].pos === c || DN.split('').some(d => step(c, d) === g.heroes[g.traitor].pos))) { log(s, '💥', n, 'Bom của ' + n + ' nổ khi lại gần kẻ phản bội.', n + '’s bomb goes off near the traitor.'); g.dying.push(n); }
        carry(s, n);
      }
      if (fx.length) ev(s, { type: 'arrive', who: n, fx });
    }

    /* ---------- fights ---------- */
    // how: fist, a weapon's id, 'steal', 'mind' (a story that lets you), 'spray'
    function atkDice(g, u, how) {
      if (u[0] === 'm') { const m = unit(g, u); if (m.pack) return { n: Math.min(8, sum(at(g, m.pos).filter(v => v[0] === 'm' && unit(g, v).pack).map(v => unit(g, v).st))), k: 'suc' }; return m.hits === 'tam' ? { n: m.san, k: 'tam', mind: 1 } : { n: m.st + Math.min(4, (m.bag || []).length), k: 'suc', mind: m.mental ? 1 : 0 }; }
      const n = u.slice(2), h = g.heroes[n], c = card(how) || {}, V = story(g).T, foe = n === g.traitor;
      const k = how === 'gun' || how === 'torch' ? 'toc' : how === 'ring' || how === 'mind' || (tw(g).souls && how !== 'gun') ? 'tam' : 'suc';
      const base = foe && k === 'suc' && V.st ? V.st + (h.sucUp || 0) : dice(g, n, k); return { n: Math.max(1, Math.min(8, base + (c.atk || 0))), k, mind: k === 'tam' ? 1 : 0, far: k === 'toc' ? 1 : 0 };
    }
    function defDice(g, u, k) { if (u[0] === 'm') { const m = unit(g, u); return k === 'toc' ? Math.max(1, m.sp) : k === 'tam' ? m.san : m.st + Math.min(4, (m.bag || []).length); } const n = u.slice(2), h = g.heroes[n]; if (h.st && h.st.k === 'frog') return 1; return n === g.traitor && k === 'suc' && story(g).T.st ? story(g).T.st + (h.sucUp || 0) : dice(g, n, k); }
    function ways(g, u, v, near) { // every way u can attack v now
      const h = g.heroes[u.slice(2)], y = unit(g, v), mon = v[0] === 'm', out = [], S = story(g), my = side(g, u.slice(2)); if (y.safe || y.noweapon) return out;
      const killer = my === 'H' ? S.hero.concat(S.hero2 || []).find(x => x.t === 'kill' && (x.mind || x.by === 'spray') && armed(g, x)) : null;
      if (near) {
        if (mon ? y.st || y.m === 'phantom' : true) { out.push('fist'); h.items.forEach(i => { if (card(i).atk && !card(i).far) out.push(i); }); }
        if (killer && killer.mind && (!killer.by || holds(h, killer.by)) && (mon ? y.san : 1)) out.push('mind');
        if (killer && killer.by === 'spray' && holds(h, 'spray') && mon && killer.what.indexOf(y.m) >= 0) out.push('spray');
        if (!mon && stealable(y).length) out.push('steal');
        if (tw(g).souls && out.indexOf('mind') < 0) out.push('mind');
      }
      if (holds(h, 'ring') && near && (mon ? y.san : 1)) out.push('ring');
      if (holds(h, 'gun') && !y.nofar) out.push('gun'); if (holds(h, 'torch') && mon && y.kill === 'torch') out.push('torch');
      return out.filter((x, i) => out.indexOf(x) === i);
    }
    // is this kill step open yet (its turn on its route)?
    const armed = (g, x) => ['H', 'H2'].some(k => stepOf(g, k) === x) && !(x.wait && !g.awake);
    function canKill(g, m, u, how, mind) {
      const S = story(g), steps = S.hero.concat(S.hero2 || []).filter(x => x.t === 'kill' && Array.isArray(x.what) && x.what.indexOf(m.m) >= 0); if (steps.length && !steps.some(x => armed(g, x))) return false;
      if (u[0] === 'm') return m.kill === 'any'; const h = g.heroes[u.slice(2)];
      if (how === 'spray') return true; if (how === 'mind' && steps.some(x => x.mind)) return true;
      if (m.killAt && g.tiles[m.pos].r === m.killAt && mind) return true;
      if (m.twin) return holds(h, 'crystal') && (m.own === u.slice(2) || !g.heroes[m.own] || g.heroes[m.own].dead);
      if (!m.kill) { const x = steps.find(x => armed(g, x)); return !!x && (!x.by || holds(h, x.by)) && !x.mind && !x.trap; }
      return m.kill === 'any' ? true : m.kill === 'mind' ? !!mind : m.kill === 'weapon' ? !!(card(how) && card(how).weapon) : how === m.kill || (card(m.kill) && !card(m.kill).weapon && holds(h, m.kill)) || (m.kill === 'spear' && how === 'spear');
    }
    function loseMon(s, id, u, d, how, mind, fx) {
      const g = s.nh, m = unit(g, id), H = u[0] === 'h';
      if (H && m.tame && how === 'ring') { m.side = 'H'; m.stun = 1; m.auto = 1; fx.push({ mon: m.m, tame: 1 }); return; }
      free(g, m.id, fx);
      if (canKill(g, m, u, how, mind)) { m.hp = (m.hp || 1) - (m.dmg ? d : 1); if (m.hp <= 0) { killMon(s, m, H ? u.slice(2) : null, fx); return; } fx.push({ mon: m.m, hp: m.hp, max: m.max }); if (!m.nostun && m.kill !== 'torch') m.stun = 1; return; }
      if (m.back) { g.mons = g.mons.filter(x => x !== m); g.jack = { st: m.st + 1, sp: m.sp + 1, san: m.san + 1 }; fx.push({ mon: m.m, away: 1 }); return; }
      if (!m.nostun) { m.stun = 1; fx.push({ mon: m.m, stun: 1 }); }
    }
    function killMon(s, m, by, fx) { const g = s.nh; free(g, m.id, fx); g.mons = g.mons.filter(x => x !== m); g.killed = g.killed || {}; g.killed[m.m] = (g.killed[m.m] || 0) + 1; if (by) st(g, by).kills++; fx.push({ mon: m.m, gone: 1 }); (m.bag || []).forEach(i => put(g, m.pos, i)); if (m.flees) { g.bombAt = m.pos; if (by) { const i = (g.lostGirl || []).splice(0, 1)[0]; if (i) gain(s, by, i, fx); } } }
    const free = (g, id, fx) => Object.keys(g.heroes).forEach(n => { const h = g.heroes[n]; if (h.st && h.st.by === id) { h.st = null; fx.push({ n, freed: 1 }); } });
    function loseHero(s, n, u, d, how, mind, fx) { // n lost to u by d
      const g = s.nh, h = g.heroes[n], M = u[0] === 'm' ? unit(g, u) : null, w = M ? null : u.slice(2), S = story(g), T = S.T, foe = w && side(g, w) === 'F';
      if (h.st && h.st.k === 'thrall' && w && !foe) { h.st = null; h.imm = 1; hurt(s, n, 'phys', Math.floor(d / 2), fx); fx.push({ n, freed: 1 }); return; }
      if (n === g.traitor && T.imm === true) { fx.push({ n, imm: 1 }); return; }
      if (side(g, n) === 'F' && T.imm === 'silver') { if (how === 'gun' && w && (holds(g.heroes[w], 'silver') || g.silver)) { g.silverHit = 1; g.dying.push(n); g.silverHit = 0; fx.push({ n, silver: 1 }); return; } K.forEach(() => 0); const b = Math.ceil(d / 2), f = []; PH.forEach(k => { const x = Math.min(h.t[k], b); if (x > 0 && !f.length) { h.t[k] -= x; f.push(1); fx.push({ n, k, d: -x }); } }); return; }
      const on = M ? M.on : foe ? (T.on === 'absorb' || T.on === 'bite' ? T.on : null) : null;
      const X = foe && stepOf(g, 'F'); if (X && X.t === 'wreck' && !X.k && holds(h, X.thing)) { drop(s, n, X.thing, fx); fx.push({ n, broke: X.thing }); if (++g.goal.F.n >= cnt(g, X.c)) advance(s, 'F', w); return; }
      if (foe && X && X.dump && holds(h, X.items[0]) && d >= 2) { take(s, n, w, fx, X.items[0]); return; }
      if (how === 'steal' && d >= 2 && w) { if (take(s, n, w, fx)) return; }
      if (S.no === 50 && w && holds(h, 'clue')) { take(s, n, w, fx, 'clue'); return; }
      if (S.mode === 'f' && w) { const id = h.items.find(i => card(i).quest); if (id) { take(s, n, w, fx, id); return; } }
      if (on === 'absorb') { fx.push({ n, eaten: 1 }); g.dying.push(n); return; }
      if (on === 'grab' && !h.st) { h.st = { k: 'caught', by: M.id }; h.items.filter(i => !card(i).keep && !card(i).quest).slice(0, 1).forEach(i => { drop(s, n, i, fx); put(g, h.pos, i); }); fx.push({ n, st: 'caught' }); return; }
      if (on === 'frog') { h.st = { k: 'frog' }; fx.push({ n, st: 'frog' }); if (!g.frogged) { g.frogged = 1; spawnWait(s, 'frog'); } return; }
      if (M && M.eats === 'frog') { if (h.st && h.st.k === 'frog') { fx.push({ n, eaten: 1 }); g.dying.push(n); return; } }
      if (on === 'thrall') { if (h.imm) { hurt(s, n, 'ment', d, fx); return; } h.st = { k: 'thrall' }; fx.push({ n, st: 'thrall' }); return; }
      if (on === 'steal' && d >= 2 && stealable(h).length) { const id = take(s, n, M.items ? null : g.traitor, fx); if (M.items && id) M.bag = (M.bag || []).concat(id); return; }
      if (on === 'latch') { h.bats++; g.mons = g.mons.filter(x => x !== M); fx.push({ n, bats: h.bats }); return; }
      if (on === 'drain') { bump(s, n, 'toc', -Math.min(d, Math.max(0, h.t.toc)), fx); if (h.t.toc <= 0) { turnSide(s, n, n + ' bị hút cạn, thành ma cà rồng.', n + ' is drained and becomes a vampire.'); fx.push({ n, turned: 1 }); } return; }
      hurt(s, n, mind ? 'ment' : 'phys', d, fx);
      if (on === 'bite' && !h.bit && side(g, n) === 'H') { h.bit = 1; fx.push({ n, bit: 1 }); }
    }
    const noise = (g, u) => u[0] === 'm' && !g.mons.some(m => m.id === u);

    const OPS = {
      next(s, o, now) { // seat order; after the anchor (the traitor, or whoever woke the house) the monsters go, then the round ends
        const g = s.nh, was = g.turn >= 0 ? g.order[g.turn] : null; g.mo = null; g.roll = null; g.stage = 'q';
        if (g.haunt && !o.mons && was === anchor(g)) { push(g, g.mons.map(m => ({ op: 'mon', id: m.id })).concat([{ op: 'round' }, { op: 'next', mons: 1 }])); return; }
        g.turn++; if (g.turn >= g.order.length) { g.turn = 0; if (!g.haunt) { g.round++; const below = cellOf(g, 'stairsup') < 0 && live(g).every(n => floorOf(g.heroes[n].pos) === 0); /* all fell in, no way up yet */ if (![0, 1, 2].some(f => deckFor(g, f) && exits(g, f) && (f ? !below : cellOf(g, 'stairsup') >= 0 || live(g).some(n => floorOf(g.heroes[n].pos) === 0)))) { const c = reveal(g, below ? 'stairsup' : null); if (c >= 0) log(s, '🚪', null, 'Một cánh cửa bí mật bật mở: ' + RN(g, c)[0] + '.', 'A secret door swings open: the ' + RN(g, c)[1] + '.'); }
          if (g.round > 13 && g.omens.length) { const om = g.omens[g.omens.length - 1], who = live(g).find(n => holds(g.heroes[n], om)) || live(g)[0]; log(s, '🕛', null, 'Đồng hồ điểm nửa đêm.', 'The clock strikes midnight.'); push(g, [{ op: 'haunt', who, omen: om }]); return; } } }
        push(g, [{ op: 'begin' }]);
      },
      begin(s, o, now) {
        const g = s.nh, n = g.order[g.turn], h = g.heroes[n], S = story(g), fx = [], Hs = g.haunt && side(g, n) === 'H';
        g.cur = 'h:' + n; g.did = { act: [], use: [] }; g.mo = null; g.roll = null; g.steps = 0; if (g.seen != null && n === g.traitor) g.seen = null;
        if (h.gone) { push(g, [{ op: 'next' }]); return; }
        if (h.dead) { if (!live(g).some(m => side(g, m) === side(g, n)) || (S && S.mode === 'f')) { push(g, [{ op: 'next' }]); return; } ev(s, { type: 'turn', who: n }); turnStage(s, now); return; }
        if (h.stun) { h.stun = 0; mo(s, { type: 'stun', ms: 1800, who: n }, now); push(g, [{ op: 'next' }]); return; }
        if (h.dirt) { if (['balcony', 'garden', 'grave', 'gym', 'larder', 'patio', 'tower'].indexOf(g.tiles[h.pos].r) >= 0) h.dirt = 0; else hurt(s, n, 'phys', 1, fx); }
        if (h.dark && (live(g).some(m => m !== n && g.heroes[m].pos === h.pos) || holds(h, 'candle') || g.tiles[h.pos].r === 'boiler')) h.dark = 0;
        if (h.bats && Hs) hurt(s, n, 'phys', Math.min(2, h.bats), fx);
        if (S && S.T.gallery && n === g.traitor && g.tiles[h.pos].r === 'gallery' && roll(dice(g, n, 'tam')) < 4) dmg(s, n, 'ment', 1, fx);
        if (Hs) {
          g.mons.filter(m => m.fear && m.pos === h.pos).forEach(() => { if (roll(dice(g, n, 'tam')) < 3) { bump(s, n, 'tam', -1, fx); bump(s, n, 'suc', -1, fx); } });
          if (h.bit) { const r = roll(dice(g, n, 'tam')); if (r < 4) { turnSide(s, n, n + ' gieo ' + r + ' và hoá sói.', n + ' rolls ' + r + ' and becomes a wolf.'); fx.push({ n, turned: 1 }); } else log(s, '🌕', n, n + ' gieo ' + r + ', cố không hoá sói.', n + ' rolls ' + r + ' and holds the wolf back.'); }
          if (tw(g).dance && !holds(h, 'symbol')) { const r = roll(dice(g, n, 'tam')), b = cellOf(g, 'ballroom'); if (r < 4) { if (h.pos === b || h.t.tam <= 0) { turnSide(s, n, n + ' nhảy mãi không dừng, thuộc về kẻ kéo đàn.', n + ' cannot stop dancing and belongs to the fiddler.'); fx.push({ n, turned: 1 }); } else { bump(s, n, 'tam', -1, fx); const c = toward(g, h.pos, b, 2); if (c !== h.pos) goTo(s, n, c, fx, 1); log(s, '🎻', n, n + ' bị tiếng đàn kéo về Phòng khiêu vũ.', 'The fiddle pulls ' + n + ' towards the ballroom.'); } } }
        }
        if (h.st && h.st.k === 'thrall') { if (h.pos === g.hcell) { log(s, '🛸', n, n + ' bước lên phi thuyền.', n + ' walks aboard the ship.'); g.dying.push(n); push(g, [{ op: 'next' }]); return; } const c = toward(g, h.pos, g.hcell, val(h, 'toc')); goTo(s, n, c, fx); mo(s, { type: 'thrall', ms: 2400, who: n, fx }, now); push(g, [{ op: 'next' }]); return; }
        if (box(s, n, fx)) { mo(s, { type: 'stun', ms: 2000, who: n, box: 1 }, now); push(g, [{ op: 'next' }]); return; }
        let sp = n === g.traitor && S && S.T.sp ? cnt(g, S.T.sp) - g.eaten : val(h, 'toc');
        if (h.dark) sp = 1; if (Hs && h.bats) sp -= h.bats;
        if (Hs && tw(g).small) sp = Math.ceil(sp / 2) + (holds(h, 'plane') && g.goal.H.i > 1 ? 3 : 1);
        if (tw(g).flood) { const w = wet(g, floorOf(h.pos)); sp -= w * 2; }
        if (n === g.traitor && S && S.T.fixed) sp = 0; else sp = Math.max(1, sp);
        if (h.st && h.st.k !== 'frog') sp = 0; if (h.st && h.st.k === 'frog') sp = 1;
        g.steps = g.stepMax = sp; ev(s, { type: 'turn', who: n });
        if (fx.length) { mo(s, { type: 'result', who: n, title: ['Đầu lượt', 'Turn start'], ok: false, fx, ms: 2600 }, now); push(g, [{ op: 'onturn', who: n }]); return; }
        carry(s, n); if (g.q[0] && g.q[0].op === 'say') { push(g, [g.q.shift(), { op: 'onturn', who: n }]); return; } turnStage(s, now);
      },
      onturn(s, o, now) { const g = s.nh, h = g.heroes[o.who]; if (!h || h.dead) { push(g, [{ op: 'next' }]); return; } carry(s, o.who); turnStage(s, now, true); },
      back(s, o, now) { turnStage(s, now, true); },
      room(s, o, now) {
        const g = s.nh, R = D.ROOMS[o.r]; st(g, o.who).rooms++;
        log(s, '🚪', o.who, o.who + ' mở ' + R.n[0] + ' (' + D.FLOOR[floorOf(o.c)][0].toLowerCase() + ').', o.who + ' opens the ' + R.n[1] + ' (' + D.FLOOR[floorOf(o.c)][1].toLowerCase() + ').');
        mo(s, { type: 'room', ms: 3200, who: o.who, r: o.r, c: o.c, card: R.card || null }, now);
      },
      card(s, o, now) {
        const g = s.nh, fx = [], n = o.who; if (g.heroes[n].dead) return;
        if (o.kind === 'item') { const id = drawItem(s, n, fx); if (!id) return; fx.shift && fx.splice(fx.findIndex(x => x.got), 1); log(s, '🎒', n, n + ' nhặt được ' + card(id).n[0] + '.', n + ' finds the ' + card(id).n[1] + '.'); mo(s, { type: 'card', kind: 'item', card: id, who: n, fx, ms: 5000 }, now); return; }
        if (o.kind === 'omen') {
          const id = g.omenDeck.shift(); if (!id) return; g.omens.push(id); if (card(id).bite) eff(s, n, { hit: 4 }, fx); gain(s, n, id, fx); log(s, '🌕', n, 'Điềm gở số ' + g.omens.length + ': ' + n + ' có ' + card(id).n[0] + '.', 'Omen ' + g.omens.length + ': ' + n + ' has the ' + card(id).n[1] + '.');
          mo(s, { type: 'card', kind: 'omen', card: id, who: n, fx, ms: 5200 }, now); if (!g.haunt) push(g, [{ op: 'listen', who: n, omen: id }]); return;
        }
        if (!g.events.length) g.events = shuffle(Object.keys(D.EVENTS)); const id = g.events.shift(), e = D.EVENTS[id], h = g.heroes[n];
        if (!e.k && !e.d) { eff(s, n, e.out[0][1], fx); log(s, '🌀', n, 'Biến cố của ' + n + ': ' + e.n[0] + '.', n + '’s event: ' + e.n[1] + '.'); mo(s, { type: 'card', kind: 'event', card: id, who: n, fx, ms: 6500, done: 1 }, now); return; }
        const k = e.k && e.k.slice().sort((a, b) => val(h, b) - val(h, a))[0];
        mo(s, { type: 'card', kind: 'event', card: id, who: n, k: k || null, ms: 6500 }, now);
        push(g, [{ op: 'ask', r: { who: n, ev: id, n: e.d || dice(g, n, k) + sum(has(h, 'ev').map(c => c.ev)), k: k || null, need: e.out[0][0] === 'omens' ? g.omens.length : null, bands: e.out.length > 1 ? e.out.map(x => x[0]) : null, title: e.n, then: { op: 'event', id, who: n, k } } }]);
      },
      ask(s, o, now) { const g = s.nh; if (o.r.who && (!g.heroes[o.r.who] || (o.r.unit !== 'm' && g.heroes[o.r.who].dead))) return; ask(s, o.r, now); },
      event(s, o, now) { const g = s.nh, e = D.EVENTS[o.id], fx = [], b = e.out.find(x => o.total >= (x[0] === 'omens' ? g.omens.length : x[0])) || e.out[e.out.length - 1]; eff(s, o.who, b[1], fx, { k: o.k, total: o.total }); log(s, '🌀', o.who, e.n[0] + ': ' + o.who + ' gieo ' + o.total + '.', e.n[1] + ': ' + o.who + ' rolls ' + o.total + '.'); mo(s, { type: 'result', who: o.who, title: e.n, total: o.total, fx, ok: b === e.out[0], ms: 3000 }, now); },
      listen(s, o, now) { const g = s.nh; push(g, [{ op: 'ask', r: { who: o.who, n: 6, need: g.omens.length, listen: 1, title: ['Gieo ma ám', 'Haunt roll'], then: { op: 'heard', who: o.who, omen: o.omen } } }]); },
      heard(s, o, now) {
        const g = s.nh, k = g.omens.length, hit = o.total < k || k >= 13; log(s, '🎲', o.who, 'Gieo ma ám: ' + o.total + ', có ' + k + ' điềm gở' + (hit ? '. MA ÁM!' : '. Chưa sao.'), 'Haunt roll: ' + o.total + ' against ' + k + ' omens' + (hit ? '. THE HAUNT!' : '. Safe for now.'));
        if (hit) push(g, [{ op: 'haunt', who: o.who, omen: o.omen }]); else mo(s, { type: 'calm', who: o.who, total: o.total, k, ms: 1800 }, now);
      },
      haunt(s, o, now) { haunt(s, o.who, o.omen, now); },
      enter(s, o, now) { // o.first: opened it
        const g = s.nh, h = g.heroes[o.who], R = D.ROOMS[g.tiles[h.pos].r]; arrive(s, o.who); if (h.dead) return; const fx = [];
        if (box(s, o.who, fx)) { g.steps = 0; g.did.done = 1; mo(s, { type: 'stun', ms: 2000, who: o.who, box: 1 }, now); return; }
        if (R.enter && R.enter.k && (o.first || !R.enter.first)) push(g, [{ op: 'ask', r: { who: o.who, n: dice(g, o.who, R.enter.k), k: R.enter.k, need: R.enter.need, title: R.n, then: { op: 'entered', who: o.who, r: g.tiles[h.pos].r } } }]);
      },
      entered(s, o, now) { const R = D.ROOMS[o.r], ok = o.total >= R.enter.need, fx = []; if (!ok) { s.nh.steps = 0; eff(s, o.who, R.enter.eff, fx); } mo(s, { type: 'result', who: o.who, title: R.n, total: o.total, ok, fx, ms: 2200 }, now); },
      left(s, o, now) { // the roll to walk out of a room
        const g = s.nh, h = g.heroes[o.who], R = D.ROOMS[g.tiles[h.pos].r], ok = o.total >= R.leave.need, fx = []; g.did.out = h.pos;
        if (!ok) eff(s, o.who, R.leave.eff, fx);
        if (ok || R.leave.pass) { push(g, [{ op: 'walk', who: o.who, c: o.c }]); if (!ok) mo(s, { type: 'result', who: o.who, title: R.n, total: o.total, ok, fx, ms: 1800 }, now); return; }
        g.did.out = null; g.steps = 0; log(s, '⛓️', o.who, o.who + ' kẹt ở ' + R.n[0] + '.', o.who + ' is stuck in the ' + R.n[1] + '.'); mo(s, { type: 'result', who: o.who, title: R.n, total: o.total, ok, fx, stuck: 1, ms: 2200 }, now);
      },
      walk(s, o, now) { walk(s, 'h:' + o.who, o.c, now); },
      acted(s, o, now) { // a room's own button
        const g = s.nh, T = g.tiles[g.heroes[o.who].pos], A = D.ROOMS[T.r].act, fx = [], ok = A.need == null || o.total >= A.need;
        eff(s, o.who, A.lift ? { lift: 1 } : ok ? A.ok : A.no, fx, { total: o.total }); if (A.lim === 'game' && ok) T.used.push('*');
        log(s, '🏚️', o.who, o.who + ': ' + A.name[0] + (o.total != null ? ' (' + o.total + ')' : '') + '.', o.who + ': ' + A.name[1] + (o.total != null ? ' (' + o.total + ')' : '') + '.');
        mo(s, { type: 'result', who: o.who, title: A.name, total: o.total, ok, fx, ms: 2800 }, now);
      },
      token(s, o, now) { // what an event left here
        const g = s.nh, T = g.tiles[g.heroes[o.who].pos], k = T.tk, fx = [], t = o.total; if (!k) return; let ok = true;
        if (k === 'closet') { if (t >= 4) eff(s, o.who, { item: 1 }, fx); else { ok = false; if (t <= 1) T.tk = null; push(g, [{ op: 'card', who: o.who, kind: 'event' }]); } }
        else if (k === 'safe') { ok = t >= 5; if (ok) T.tk = null; eff(s, o.who, ok ? { item: 2 } : { pd: t >= 2 ? 1 : 2 }, fx); }
        else { ok = t >= 5; if (ok) T.tk = null; eff(s, o.who, ok ? { item: 1 } : { md: 1 }, fx); }
        mo(s, { type: 'result', who: o.who, title: D.TOK[k].n, total: t, ok, fx, ms: 2600 }, now);
      },
      ended(s, o, now) { const h = s.nh.heroes[o.who]; if (!h || h.dead) return; const e = D.ROOMS[o.r].end, fx = []; eff(s, o.who, e.eff, fx); mo(s, { type: 'result', who: o.who, title: D.ROOMS[o.r].n, ok: !!e.eff.up, fx, ms: 1900 }, now); },
      used(s, o, now) { used(s, o, now); },
      goal(s, o, now) { goalRoll(s, o, now); },
      wriggle(s, o, now) { // out of a web, a pile of rubble, a monster's grip
        const g = s.nh, h = g.heroes[o.to], fx = []; if (!h.st) return; const m = h.st.by && unit(g, h.st.by), need = m ? null : 4; let ok;
        if (m) { const b = roll(Math.min(8, m.st)); ok = o.total > b; fx.push({ n: o.to, atk: b, def: o.total }); } else { ok = o.total >= need; if (!ok && ++h.st.tries >= 3) ok = true; }
        if (ok) { h.st = null; fx.push({ n: o.to, freed: 1 }); } mo(s, { type: 'result', who: o.who, title: ['Vùng ra', 'Break free'], total: o.total, ok, fx, ms: 2400 }, now);
      },
      fight(s, o, now) {
        const g = s.nh; if (!uAlive(g, o.a) || !uAlive(g, o.b)) return; const A = atkDice(g, o.a, o.how), bk = A.far ? 'toc' : A.mind && !(o.a[0] === 'm' && unit(g, o.a).mental) ? 'tam' : 'suc', bn = defDice(g, o.b, bk), fx = [];
        const T = [uName(g, o.a)[0] + ' ⚔️ ' + uName(g, o.b)[0], uName(g, o.a)[1] + ' ⚔️ ' + uName(g, o.b)[1]], me = o.a[0] === 'h' && o.a.slice(2), c = card(o.how) || {};
        if (hidden(g) && me === g.traitor) { g.known = true; log(s, '🎭', me, me + ' lộ mặt!', me + ' is exposed!'); }
        if (o.how === 'spray') { const m = unit(g, o.b); killMon(s, m, me, fx); log(s, '🌿', me, me + ' xịt chết ' + D.MON[m.m].n[0] + '.', me + ' sprays the ' + D.MON[m.m].n[1] + '.'); mo(s, { type: 'result', who: me, title: card('spray').n, ok: true, fx, ms: 2400 }, now); return; }
        if (me && c.cost) bump(s, me, c.cost, -1, fx); if (o.how === 'torch') drop(s, me, 'torch', fx);
        if (me && c.price) { const r = roll(dice(g, me, 'tri')); if (r < 3) { dmg(s, me, 'phys', 2, fx); mo(s, { type: 'result', who: me, title: c.n, total: r, ok: false, fx, ms: 2600 }, now); return; } if (r < 6) hurt(s, me, 'ment', 1, fx); }
        const M = o.b[0] === 'm' && unit(g, o.b); if (M && M.twin && me && M.own === me && !holds(g.heroes[me], 'crystal')) K.forEach(k => bump(s, me, k, -1, fx));
        if (tw(g).unseen && me === g.traitor) { // out of thin air: no defence
          const n = o.b.slice(2); dmg(s, n, 'phys', Math.ceil(g.H / 2), fx); const r = g.heroes[n].dead ? 0 : roll(dice(g, n, 'tri')); if (r >= 3) { g.seen = g.heroes[me].pos; log(s, '👣', n, n + ' nghe được tiếng thở: nó ở ' + RN(g, g.seen)[0] + '.', n + ' hears breathing: it is in the ' + RN(g, g.seen)[1] + '.'); }
          log(s, '🗡️', n, n + ' bị đâm từ khoảng không.', n + ' is stabbed out of thin air.'); mo(s, { type: 'result', who: n, title: ['Đòn vô hình', 'An unseen blow'], ok: false, fx, ms: 2600 }, now); return;
        }
        push(g, [{ op: 'ask', r: rollerOf(g, o.a, { n: A.n, title: T, k: A.k, fight: 1, then: { op: 'defend', a: o.a, b: o.b, bn, bk, how: o.how, mind: A.mind, far: A.far, T, pre: fx } }) }]);
      },
      defend(s, o, now) { const g = s.nh; if (!uAlive(g, o.a) || !uAlive(g, o.b)) return; push(g, [{ op: 'ask', r: rollerOf(g, o.b, { n: o.bn, title: o.T, k: o.bk, fight: 2, vs: o.total, vsDice: g.roll ? g.roll.dice.slice() : [], then: { op: 'struck', a: o.a, b: o.b, how: o.how, mind: o.mind, far: o.far, at: o.total, pre: o.pre } }) }]); },
      struck(s, o, now) {
        const g = s.nh, fx = o.pre || [], Ma = o.a[0] === 'm' && unit(g, o.a), Mb = o.b[0] === 'm' && unit(g, o.b), at0 = o.at + (Ma && Ma.plus || 0) + (o.how === 'ring' && Mb && Mb.m === 'demonlord' ? tw(g).ringup || 0 : 0) + (o.how === 'spear' && tw(g).spear || 0), bt = o.total + (Mb && Mb.plus && !o.far ? Mb.plus : 0), d = at0 - bt;
        const A = uName(g, o.a), B = uName(g, o.b), win = d > 0 ? o.a : d < 0 ? o.b : null, lose = win === o.a ? o.b : win ? o.a : null; g.silver = o.a[0] === 'h' && g.goal.H && g.goal.H.i > 1 && story(g).no === 5;
        if (win && win[0] === 'h') st(g, win.slice(2)).won++;
        if (lose && !(o.far && lose === o.a)) {
          if (lose[0] === 'm') loseMon(s, lose, win, Math.abs(d), win === o.a ? o.how : 'fist', o.mind, fx);
          else loseHero(s, lose.slice(2), win, Math.abs(d), win === o.a ? o.how : null, o.mind, fx);
        }
        if (Mb && Mb.flees && d <= 0 && g.mons.indexOf(Mb) >= 0) { const L = cells(g).filter(c => floorOf(c) === 0 && c !== Mb.pos); if (L.length) Mb.pos = L[rnd(L.length)]; fx.push({ mon: Mb.m, away: 1 }); }
        const IC = { toc: '👟', suc: '💪', tam: '🙏', tri: '📖' }, cost = e => { const L = fx.map(f => f.k && f.d && f.n ? f.n + ' ' + (f.d < 0 ? '−' + -f.d : '+' + f.d) + ' ' + IC[f.k] : f.mon && f.stun ? ['Quái choáng', 'The monster is stunned'][e] : f.mon && f.gone ? ['Quái bị diệt', 'The monster is destroyed'][e] : f.lost && f.n ? f.n + [' mất ', ' loses the '][e] + card(f.lost).n[e] : '').filter(Boolean); return L.length ? ' ' + L.join(', ') + '.' : ''; };
        log(s, '⚔️', o.a[0] === 'h' ? o.a.slice(2) : null, A[0] + ' đánh ' + B[0] + ': ' + at0 + '–' + bt + (win ? '. ' + (win === o.a ? A[0] : B[0]) + ' thắng.' : '. Hoà.') + cost(0), A[1] + ' attacks ' + B[1] + ': ' + at0 + '–' + bt + (win ? '. ' + (win === o.a ? A[1] : B[1]) + ' wins.' : '. A draw.') + cost(1));
        mo(s, { type: 'fight', a: o.a, b: o.b, an: A, bn: B, am: Ma ? Ma.m : null, bm: Mb ? Mb.m : null, at: at0, bt, win, fx, mind: !!o.mind, ms: 3200 }, now);
      },
      mon(s, o, now) { // a monster's turn: the traitor moves it, or it hunts by itself
        const g = s.nh, m = g.mons.find(x => x.id === o.id); if (!m) return; g.mo = null; g.roll = null; if (m.fixed && !m.on) return;
        if (m.stun) { m.stun = 0; ev(s, { type: 'mstun', id: m.id }); return; }
        const held = Object.keys(g.heroes).find(n => g.heroes[n].st && g.heroes[n].st.by === m.id), fx = [];
        if (held) { const h = g.heroes[held], V = D.MON[m.m].n; if (h.pos === m.lair || m.lairs === 'here') { log(s, '🩸', held, V[0] + ' nuốt chửng ' + held + '.', 'The ' + V[1] + ' swallows ' + held + '.'); g.dying.push(held); return; } const c = toward(g, m.pos, m.lair, 2); m.pos = c; h.pos = c; if (c === m.pos && dists(g, c)[m.lair] == null) m.pos = h.pos = m.lair; mo(s, { type: 'result', who: held, title: [V[0] + ' kéo ' + held + ' về hang', 'The ' + V[1] + ' drags ' + held + ' to its lair'], ok: false, fx, ms: 2200 }, now); return; }
        g.cur = m.id; g.steps = Math.max(1, m.sp > 5 ? m.sp - 1 + rnd(2) : roll(m.sp)); if (!m.sp) g.steps = 0; g.stepMax = g.steps; g.did = { act: [], use: [] };
        if (m.grows) { serpent(s, m); const v = at(g, m.pos).find(u => foes(g, m.id).indexOf(u) >= 0); if (v) push(g, [{ op: 'fight', a: m.id, b: v }]); return; }
        if (m.auto === 'roam') { roam(s, m, now); return; }
        if (m.side !== 'H' && !m.auto && boss(g)) { ev(s, { type: 'turn', who: g.traitor, mon: m.id }); turnStage(s, now); if (!useful(can(s, g.traitor))) { g.stage = 'q'; } return; }
        const a = hunt(g, m.id), from = m.pos; if (a.c != null && a.c !== m.pos) { m.pos = a.c; ev(s, { type: 'walk', u: m.id, c: a.c }); trapMon(s, m); if (!unit(g, m.id)) return; }
        if (a.hit && !m.passive) push(g, [{ op: 'pause', ms: 700 }, { op: 'fight', a: m.id, b: a.hit }]); else if (from !== m.pos) push(g, [{ op: 'pause', ms: 600 }]);
      },
      pause(s, o, now) { mo(s, { type: 'pause', ms: o.ms }, now); },
      round(s, o, now) { roundTick(s, now); },
      say(s, o, now) { mo(s, o.m, now); }
    };
    const anchor = g => g.traitor && g.heroes[g.traitor] ? g.traitor : g.finder && g.heroes[g.finder] ? g.finder : g.order[g.order.length - 1];
    const boss = g => !!(g.traitor && g.heroes[g.traitor]) && story(g).mode === 't';
    function box(s, n, fx) { const g = s.nh, h = g.heroes[n]; if (g.boxAt == null || h.dead) return false; const o = Object.keys(g.heroes).find(m => holds(g.heroes[m], 'musicbox') && !g.heroes[m].dead); const c = o ? g.heroes[o].pos : g.boxAt; g.boxAt = c; if (h.pos !== c) return false; const r = roll(dice(g, n, 'tam')); fx.push({ n, rolled: r }); if (r >= 4) return false; if (o === n) g.boxAt = null; return true; }
    // people throw their own dice; the traitor throws for the monsters; with nobody behind them they fall by themselves
    function rollerOf(g, u, r) {
      if (u[0] === 'h') { r.who = u.slice(2); r.unit = 'h'; return r; }
      const m = unit(g, u), t = m.side !== 'H' && !m.auto && boss(g) ? g.traitor : null; r.unit = 'm'; r.mon = m.m; r.who = t; if (!t) r.auto = 1; return r;
    }

    /* ---------- a turn ---------- */
    function turnStage(s, now, back) {
      const g = s.nh, n = ctl(g);
      g.stage = 'turn'; g.mo = null; g.roll = null; g.stageAt = now; g.deadline = g.turnMs ? now + (g.cur[0] === 'm' ? Math.min(g.turnMs, 25000) : back ? Math.max(20000, g.turnMs / 2) : g.turnMs) : null;
      if (back && g.cur[0] === 'h' && !uAlive(g, g.cur)) { endTurn(s, now); return; }
      if (back && (g.did.done || !useful(can(s, n)))) endTurn(s, now);
      else if (!back && g.cur[0] === 'h' && !useful(can(s, n))) { endTurn(s, now); push(g, [{ op: 'say', m: { type: 'result', who: n, title: ['Lượt này không làm gì được', 'Nothing to do this turn'], ok: false, fx: [], ms: 1900 } }]); }
    }
    const ctl = g => !g.cur ? null : g.cur[0] === 'm' ? g.traitor : g.cur.slice(2); // who holds the controls now
    const useful = k => k.go.length || k.acts.length;
    function endTurn(s, now) {
      const g = s.nh, u = g.cur; g.stage = 'q'; if (u[0] === 'm') return;
      const n = u.slice(2), h = g.heroes[n], list = [];
      if (h && !h.dead && !h.gone) { const T = g.tiles[h.pos], e = D.ROOMS[T.r].end; if (e && !(g.haunt && side(g, n) === 'F' && !e.hero) && !calm(h, T.r) && !(e.hero && T.used.indexOf(n) >= 0)) { if (e.hero) T.used.push(n); list.push({ op: 'ended', who: n, r: T.r }); } }
      g.q = list.concat(g.q.filter(x => x.op !== 'next' && x.op !== 'back'), [{ op: 'next' }]);
    }
    const LBL = { fist: ['Tay không', 'Bare hands'], steal: ['Giật đồ', 'Snatch'], mind: ['Bằng Tinh thần', 'With Sanity'] };
    function can(s, name) { // everything the player in control can do now
      const g = s.nh, out = { go: [], acts: [], end: false };
      if (!g || s.phase !== 'play' || g.stage !== 'turn' || ctl(g) !== name) return out;
      out.end = true; const u = g.cur, x = unit(g, u), A = out.acts; if (!x) return out;
      if (u[0] === 'h' && x.dead) { live(g).filter(m => m !== name && side(g, m) === side(g, name)).forEach(m => A.push({ id: 'bless', to: m, n: [m, m] })); return out; }
      if (g.steps > 0) out.go = Object.values(reach(g, u, g.steps));
      const quiet = g.haunt && tw(g).peace && !g.awake;
      if (u[0] === 'm') {
        if (!g.did.fight && !quiet && !x.passive && !x.safe) foes(g, u).filter(v => unit(g, v).pos === x.pos && !(v[0] === 'h' && unit(g, v).st && unit(g, v).st.k === 'caught')).forEach(v => A.push({ id: 'fight', u: v, how: 'fist', n: uName(g, v), my: atkDice(g, u).n, his: defDice(g, v, atkDice(g, u).k) }));
        const X = stepOf(g, 'F'); if (X && X.t === 'flee' && inAt(g, X, x.pos) && g.goal.F.done.indexOf(g.tiles[x.pos].r) < 0) A.push({ id: 'flee', n: X.n }); if (X && X.t === 'possess' && x.m === 'astral' && inAt(g, X, x.pos) && !g.did.goal) A.push({ id: 'possess', n: X.n, dice: x.san, need: X.need });
        return out;
      }
      const T = g.tiles[x.pos], R = D.ROOMS[T.r], V = side(g, name), mates = live(g).filter(m => m !== name && g.heroes[m].pos === x.pos && side(g, m) === V && !(hidden(g) && g.haunt && V === 'F'));
      if (x.st) { // stuck: only wriggle
        if (x.st.k === 'frog') return out; if (!g.did.free) A.push({ id: 'free', to: name, n: ['Vùng ra', 'Break free'], k: 'suc', dice: dice(g, name, 'suc'), need: x.st.by ? null : 4, vs: x.st.by ? unit(g, x.st.by).st : null }); return out;
      }
      live(g).filter(m => m !== name && g.heroes[m].pos === x.pos && side(g, m) === V && g.heroes[m].st).forEach(m => { const z = g.heroes[m].st; if (z.k === 'trap' && !g.did.free) A.push({ id: 'free', to: m, n: ['Gỡ cho ' + m, 'Free ' + m], k: 'suc', dice: dice(g, name, 'suc'), need: 4 }); if (z.k === 'frog' && holds(x, 'book') && !g.did.cure) A.push({ id: 'cure', to: m, n: ['Giải bùa ếch cho ' + m, 'Turn ' + m + ' back'], k: 'tri', dice: dice(g, name, 'tri'), need: 4 }); if (z.k === 'thrall' && !g.did.fight) A.push({ id: 'fight', u: 'h:' + m, how: 'fist', wake: 1, n: ['Đánh thức ' + m, 'Snap ' + m + ' out of it'], my: dice(g, name, 'suc'), his: defDice(g, 'h:' + m, 'suc') }); });
      if (g.haunt && !g.did.fight && !quiet) {
        const fs = foes(g, u).filter(v => !(tw(g).unseen && v === 'h:' + g.traitor));
        fs.forEach(v => { const y = unit(g, v), near = y.pos === x.pos, by = near || next(g, x.pos).indexOf(y.pos) >= 0; if (!by) return; ways(g, u, v, near).forEach(w => { const a = atkDice(g, u, w); A.push({ id: 'fight', u: v, how: w, by: LBL[w] || card(w).n, art: LBL[w] ? null : w, n: uName(g, v), mon: v[0] === 'm' ? y.m : null, kills: v[0] === 'm' ? (y.st || y.m === 'phantom' || a.n) && canKill(g, y, u, w, a.mind) ? 1 : 0 : null, my: a.n, k: a.k, his: w === 'spray' ? 0 : defDice(g, v, a.k), idle: hidden(g) && v[0] === 'h' ? 1 : 0 }); }); });
        if (tw(g).unseen && V === 'H') A.push({ id: 'swing', n: ['Đánh vào khoảng không ở đây', 'Swing at the empty air here'], my: dice(g, name, 'suc') });
      }
      if (g.haunt) goalActs(g, name).forEach(a => A.push(a));
      const act = R.act; if (act && T.used.indexOf('*') < 0 && g.did.act.indexOf(T.r) < 0 && !(act.need1 && cellOf(g, act.need1) < 0)) A.push({ id: 'room', n: act.name, k: act.k || null, need: act.need || null, dice: act.k ? dice(g, name, act.k) : act.lift ? 2 : 0 });
      if (T.tk && D.TOK[T.tk].k + '' !== 'undefined' || T.tk === 'closet') { const t = D.TOK[T.tk]; if (g.did.act.indexOf('tok') < 0) A.push({ id: 'token', n: t.n, k: t.k || null, need: t.need || null, dice: t.d || dice(g, name, t.k) }); }
      (g.loot[x.pos] || []).forEach((i, j, L) => { if (L.indexOf(i) === j) A.push({ id: 'loot', item: i, n: card(i).n }); });
      if (x.bats && !g.did.peel) A.push({ id: 'peel', to: name, n: ['Gỡ 1 con dơi', 'Pull off a bat'], k: 'suc', dice: dice(g, name, 'suc'), need: 2 });
      x.items.forEach(i => { const c = card(i), U = c.use; if (!U || g.did.use.indexOf(i) >= 0 || (U.haunt && !g.haunt)) return; if (U.fetch && !fetchCell(g, name)) return; if (U.pick && !live(g).some(m => m !== name && g.heroes[m].pos === x.pos && stealable(g.heroes[m]).length)) return; if (U.peek && (g.did.walked || !g.steps)) return; if (U.boom && !boomCell(g, u)) return; if (U.heal && !hurtMate(g, name, U.heal)) return; if (U.med && !hurtMate(g, name, PH)) return; A.push({ id: 'use', item: i, n: c.n, k: U.k || null, dice: U.k ? dice(g, name, U.k) : U.d || 0, idle: U.puzzle || U.heal || U.fetch ? 0 : 1 }); });
      mates.forEach(m => x.items.forEach((i, j) => { if (!card(i).keep && !card(i).nogive && x.items.indexOf(i) === j) A.push({ id: 'give', item: i, to: m, n: card(i).n, idle: 1 }); }));
      return out;
    }
    const fetchCell = (g, n) => { const d = dists(g, g.heroes[n].pos); return Object.keys(g.loot).map(Number).filter(c => g.loot[c].some(i => !card(i).pal) && c !== g.heroes[n].pos && d[c] != null && d[c] <= 6).sort((a, b) => d[a] - d[b])[0] || 0; };
    const boomCell = (g, u) => next(g, unit(g, u).pos).find(c => at(g, c).some(v => openFoes(g, u).indexOf(v) >= 0 && !unit(g, v).safe) && !at(g, c).some(v => uSide(g, v) === uSide(g, u))) || 0;
    const hurtMate = (g, n, ks) => live(g).filter(m => g.heroes[m].pos === g.heroes[n].pos && side(g, m) === side(g, n)).map(m => ({ m, d: Math.min(...ks.map(k => g.heroes[m].t[k] - startOf(g.heroes[m], k))) })).filter(x => x.d < 0).sort((a, b) => a.d - b.d).map(x => x.m)[0] || null;
    function used(s, o, now) { // a thing from your pocket, after its roll
      const g = s.nh, n = o.who, h = g.heroes[n], c = card(o.item), U = c.use, fx = [], t = o.total; let ok = true, m = n;
      if (U.heal) { m = hurtMate(g, n, U.heal) || n; eff(s, m, { heal: U.heal }, fx); }
      if (U.med) { m = hurtMate(g, n, PH) || n; let k = t >= 8 ? 3 : t >= 6 ? 2 : t >= 4 ? 1 : 0; ok = k > 0; while (k-- > 0) { const q = pickLow(g.heroes[m], PH); if (g.heroes[m].t[q] < startOf(g.heroes[m], q)) bump(s, m, q, 1, fx); } }
      if (U.puzzle) { ok = t >= 6; if (ok) { drop(s, n, 'puzzle', fx); eff(s, n, { item: 2 }, fx); } }
      if (U.bottle) { drop(s, n, o.item, fx); eff(s, n, [{ dn: { toc: 2, suc: 2, tam: 2, tri: 2 } }, { dn: { suc: 2, toc: 2 } }, { dn: { tri: 2, tam: 2 } }, { up: { tri: 1 }, dn: { suc: 1 } }, { up: { tri: 2, tam: 2 } }, { up: { suc: 2, toc: 2 } }, { heal: K }][t], fx); ok = t >= 3; }
      if (U.dark) { ok = t >= 2; if (t === 6) { const o2 = live(g).filter(x => x !== n && side(g, x) === side(g, n)); if (o2.length) goTo(s, n, g.heroes[o2[rnd(o2.length)]].pos, fx, 1); } else if (t === 4) bump(s, n, pickLow(h, PH), 1, fx); else if (t === 2) bump(s, n, pickLow(h, ME), 1, fx); else if (t === 3) { g.steps += 1; fx.push({ n, step: 1 }); } else if (t === 1) push(g, [{ op: 'card', who: n, kind: 'event' }]); else if (t === 0) { K.forEach(k => { if (h.t[k] > 0) bump(s, n, k, -h.t[k], fx); }); drop(s, n, 'dice', fx); } else { const o2 = live(g).find(x => x !== n && g.heroes[x].pos === h.pos), b = next(g, h.pos)[0]; if (o2 && b != null) goTo(s, o2, b, fx, 1); } }
      if (U.bell) { ok = t >= 5; const mv = ok ? live(g).filter(x => x !== n && side(g, x) === side(g, n)).map(x => 'h:' + x) : g.mons.filter(x => !x.fixed && x.side !== 'H').map(x => x.id); mv.forEach(v => { const q = unit(g, v), to = toward(g, q.pos, h.pos, 1, q.phase); if (to !== q.pos) { q.pos = to; if (v[0] === 'h') goTo(s, v.slice(2), to, fx, 1); else fx.push({ mon: q.m, near: 1 }); } }); }
      if (U.crystal) { ok = t >= 4; if (ok) { const top = ['gun', 'axe', 'medkit', 'armor', 'salve', 'adrenaline', 'feather', 'dynamite'].find(i => g.items.indexOf(i) >= 0); if (top) { g.items.splice(g.items.indexOf(top), 1); g.items.unshift(top); fx.push({ n, next: top }); } } else bump(s, n, 'tam', t === 0 ? -2 : -1, fx); }
      if (U.mask) { ok = t >= 4; if (ok) { h.mask = h.mask ? 0 : 1; const q = h.mask ? 1 : -1; bump(s, n, 'tri', q > 0 ? 2 : -Math.min(2, h.t.tri), fx); bump(s, n, 'tam', q > 0 ? -Math.min(2, h.t.tam) : 2, fx); } }
      if (U.peek) { const f = floorOf(h.pos), r = g.deck.find(x => D.ROOMS[x].fl.indexOf(f) >= 0); if (r) fx.push({ n, peek: r }); }
      if (U.fetch) { const q = fetchCell(g, n), i = q && g.loot[q].find(x => !card(x).pal); if (i) { g.loot[q].splice(g.loot[q].indexOf(i), 1); gain(s, n, i, fx); fx.push({ n, got: i }); } }
      if (U.pick) { const v = live(g).filter(x => x !== n && g.heroes[x].pos === h.pos && stealable(g.heroes[x]).length).sort((a, b) => (side(g, a) === side(g, n)) - (side(g, b) === side(g, n)))[0]; drop(s, n, o.item, fx); if (v) take(s, v, n, fx); }
      if (U.box) { g.boxAt = g.boxAt == null ? h.pos : null; fx.push({ n, box: g.boxAt == null ? 0 : 1 }); }
      if (U.boom) { const q = boomCell(g, 'h:' + n); drop(s, n, o.item, fx); at(g, q).slice().forEach(v => { const y = unit(g, v); if (y.safe) return; const r = roll(v[0] === 'm' ? Math.max(1, y.sp) : dice(g, v.slice(2), 'toc')); if (r >= 5) return; if (v[0] === 'm') loseMon(s, v, 'h:' + n, 4, y.kill === 'weapon' ? 'axe' : 'fist', 0, fx); else hurt(s, v.slice(2), 'phys', 4, fx); }); }
      log(s, '🎒', n, n + ' dùng ' + c.n[0] + (t != null ? ' (' + t + ')' : '') + '.', n + ' uses the ' + c.n[1] + (t != null ? ' (' + t + ')' : '') + '.');
      mo(s, { type: 'result', who: n, title: c.n, total: t, ok, fx, ms: 2800, card: o.item, only: U.peek ? n : null }, now);
    }
    function walk(s, u, c, now) {
      const g = s.nh, x = unit(g, u), t = reach(g, u, g.steps)[c], n = u.slice(2); if (!t) { push(g, [RETURN]); return; }
      if (u[0] === 'h') { // a room that will not let you go
        const L = mustRoll(g, x, x.pos);
        if (L && g.did.out !== x.pos) { push(g, [{ op: 'ask', r: { who: n, n: dice(g, n, L.k), k: L.k, need: L.need, title: RN(g, x.pos), then: { op: 'left', who: n, c } } }, RETURN]); return; }
      }
      g.steps -= t.d; g.did.walked = 1; if (g.did.out != null && g.did.out !== c) g.did.out = null;
      if (!t.dark) { x.pos = c; ev(s, { type: 'walk', u, c }); if (u[0] === 'h') push(g, [{ op: 'enter', who: n }, RETURN]); else { trapMon(s, x); push(g, unit(g, u) ? [RETURN] : []); } return; }
      const r = putRoom(g, c, t.from); if (!r) { push(g, [RETURN]); return; }
      const k = D.ROOMS[r].card; x.pos = c; if (k) g.steps = 0; ev(s, { type: 'walk', u, c, dark: 1 });
      push(g, [{ op: 'room', who: n, r, c }].concat(k && !(g.haunt && k === 'omen' && !g.omenDeck.length) ? [{ op: 'card', who: n, kind: k }] : [], [{ op: 'enter', who: n, first: 1 }, RETURN]));
    }

    /* ---------- the haunt ---------- */
    function pickTraitor(g, S, finder) {
      const o = g.order, i = o.indexOf(finder); let w = S.who; const no = w.slice(-1) === '!'; if (no) w = w.slice(0, -1);
      if (w === 'finder') return finder; if (w === 'none') return null; if (w === 'left') return o[(i + 1) % o.length]; if (w === 'hidden') return o[rnd(o.length)];
      const k = w.slice(3).toLowerCase(), sg = w.slice(0, 3) === 'max' ? -1 : 1;
      return o.map((n, j) => ({ n, v: sg * val(g.heroes[n], k), j: (j - i + o.length) % o.length })).filter(x => !no || x.n !== finder).sort((a, b) => a.v - b.v || a.j - b.j)[0].n;
    }
    const allSteps = S => S.hero.concat(S.hero2 || [], S.foe);
    function haunt(s, finder, omen, now) {
      const g = s.nh, F = g.heroes[finder], room = g.tiles[F.pos].r, no = g.force || ST.pick(omen, room) || 1 + rnd(50), S = STORIES[no - 1], fx = [];
      g.haunt = true; g.story = no; g.hround = 1; g.finder = finder; g.homen = omen; g.hroom = room; g.hcell = F.pos; g.rounds = S.rounds; g.supply = {};
      g.traitor = pickTraitor(g, S, finder); g.known = S.mode !== 'h'; const T = g.traitor && g.heroes[g.traitor]; g.H = g.n - (T ? 1 : 0); g.imm = S.T.imm === 'silver';
      Object.keys(g.heroes).forEach(n => { const h = g.heroes[n]; h.st = null; h.dark = 0; });
      if (cellOf(g, 'stairsup') < 0 && g.deck.indexOf('stairsup') >= 0) { const c = reveal(g, 'stairsup'); if (c >= 0) log(s, '🪜', null, 'Cầu thang hầm hiện ra.', 'The basement stairs appear.'); }
      if (S.no === 9 && cellOf(g, 'ballroom') < 0) reveal(g, 'ballroom');
      if (T) { // the traitor turns whole again, and stronger where the story says so
        K.forEach(k => { if (T.t[k] < startOf(T, k)) T.t[k] = startOf(T, k); if (S.T.boost) T.t[k] = Math.min(7, T.t[k] + roll(S.T.boost)); }); K.forEach(k => { if (S.T.up && S.T.up[k]) T.t[k] = Math.min(7, T.t[k] + S.T.up[k]); });
        if (S.T.gone) { T.gone = true; T.items.slice().forEach(i => put(g, T.pos, i)); T.items = []; }
      }
      // what the story needs is somewhere in the house
      const need = []; allSteps(S).forEach(x => { arr(x.with).concat(x.near || [], x.by || [], x.items || []).forEach(i => { if (!arr(i).some(q => D.QUEST[q] || q === 'weapon')) need.push(arr(i)); }); }); S.mon.forEach(m => { if (D.ITEMS[m.kill] || D.OMENS[m.kill]) need.push([m.kill]); }); if (S.tw.lose) need.push([S.tw.lose]); if (S.tw.twins) need.push(['crystal']); if (S.hero[0] && S.hero[0].offer) need.push(S.hero[0].offer);
      need.forEach(L => { if (L.some(i => i !== 'girl' || S.no !== 16 ? holdAny(g, i) : false)) return; const i = L[rnd(L.length)]; if (holdAny(g, i)) return; g.items = g.items.filter(q => q !== i); g.omenDeck = g.omenDeck.filter(q => q !== i); const c = shuffle(cells(g).filter(q => q !== START.hall))[0]; put(g, c, i); log(s, '👁️', null, card(i).n[0] + ' nằm ở ' + RN(g, c)[0] + '.', 'The ' + card(i).n[1] + ' lies in the ' + RN(g, c)[1] + '.'); });
      if (S.tw.lose) { const o = live(g).find(n => holds(g.heroes[n], S.tw.lose)); if (o) drop(s, o, S.tw.lose, fx); Object.keys(g.loot).forEach(c => { g.loot[c] = g.loot[c].filter(i => i !== S.tw.lose); }); g.lostGirl = [S.tw.lose]; }
      const keys = S.mode === 'f' ? g.order.slice() : ['H'].concat(S.hero2 ? ['H2'] : [], ['F']); keys.forEach(k => { g.goal[k] = { i: 0, n: 0, done: [] }; });
      const Hs = g.order.filter(n => side(g, n) !== 'F'); if (S.tw.groom) g.mark = Hs.find(n => holds(g.heroes[n], 'ring')) || Hs[rnd(Hs.length)]; if (S.tw.heir) g.mark = (Hs.filter(n => n !== finder)[0] ? shuffle(Hs.filter(n => n !== finder))[0] : finder);
      if (S.no === 46) g.supply.victim = g.H; if (S.no === 40) { const L = cells(g).filter(c => floorOf(c) === 0); while (L.length < 5) { const c = reveal(g, null, 0); if (c < 0) break; L.push(c); } g.secret = L[rnd(L.length)]; g.air = S.tw.choke + 3 * g.n; }
      if (S.tw.collar || S.tw.bombs) g.order.forEach(n => { if (S.tw.collar) g.heroes[n].collar = 1; else if (n !== g.traitor) g.heroes[n].bomb = 1; });
      if (S.tw.age) g.order.forEach(n => { g.heroes[n].age = 20 + 10 * rnd(2); });
      if (S.tw.dolls) { const rs = shuffle(cells(g).filter(c => c !== START.hall)); while (rs.length < Hs.length + 2) { const c = reveal(g); if (c < 0) break; rs.push(c); } Hs.forEach((n, i) => { const c = rs[i % rs.length]; g.dolls[n] = { c, kind: ['wax', 'glass', 'china', 'stone', 'rag'][i % 5], hint: shuffle([c].concat(shuffle(rs.filter(x => x !== c)).slice(0, 2))) }; }); }
      if (S.tw.traps) setTraps(g, g.n); if (S.tw.goo) g.goo = [F.pos]; if (S.no === 41) g.seen = null;
      S.mon.forEach(m => { if (!m.wait) for (let i = 0, k = m.n ? cnt(g, m.n) : 0; i < k; i++) spawn(g, m, i); });
      keys.forEach(k => setStep(s, k));
      if (S.tw.goo && T && T.pos === F.pos) T.pos = next(g, F.pos)[0] != null ? next(g, F.pos)[0] : START.hall; if (S.tw.goo) Hs.forEach(n => { if (g.heroes[n].pos === F.pos) g.heroes[n].pos = next(g, F.pos)[0] != null ? next(g, F.pos)[0] : START.hall; });
      if (S.T.fixed && T) { T.pos = F.pos; g.order.filter(n => n !== g.traitor && dists(g, F.pos)[g.heroes[n].pos] <= 1).forEach(n => { g.heroes[n].pos = START.hall; }); }
      log(s, '👻', finder, 'MA ÁM! ' + card(omen).n[0] + ' ở ' + D.ROOMS[room].n[0] + '.' + (g.traitor && g.known ? ' ' + g.traitor + ' trở mặt.' : ''), 'THE HAUNT! The ' + card(omen).n[1] + ' in the ' + D.ROOMS[room].n[1] + '.' + (g.traitor && g.known ? ' ' + g.traitor + ' turns.' : ''));
      g.turn = g.order.indexOf(anchor(g)); g.stage = 'read'; g.read = []; g.stageAt = now; g.deadline = now + 150000; g.mo = null; g.roll = null; g.steps = 0; g.moved = [];
      g.q = [{ op: 'next', mons: 1 }]; ev(s, { type: 'haunt', who: finder, traitor: g.known ? g.traitor : null, story: no });
    }
    const holdAny = (g, i) => g.order.some(n => g.heroes[n] && !g.heroes[n].dead && holds(g.heroes[n], i)) || Object.values(g.loot).some(L => L.indexOf(i) >= 0);
    const itemCell = (g, i) => { const n = g.order.find(x => g.heroes[x] && !g.heroes[x].dead && holds(g.heroes[x], i)); if (n) return { c: g.heroes[n].pos, n }; const c = Object.keys(g.loot).find(q => g.loot[q].indexOf(i) >= 0); return c == null ? null : { c: +c }; };
    function setTraps(g, k) { shuffle(cells(g).filter(c => g.traps.indexOf(c) < 0 && !at(g, c).length && ['statuary', 'hall', 'foyer', 'stairs'].indexOf(g.tiles[c].r) < 0)).slice(0, k).forEach(c => g.traps.push(c)); }
    function spawn(g, M, i, pos) {
      if (pos != null && !g.tiles[pos]) pos = START.hall;
      const all = cells(g).filter(c => g.tiles[c].r !== 'hall'), far = shuffle(all.filter(c => !live(g).some(n => g.heroes[n].pos === c && side(g, n) === 'H'))), a = M.at, one = L => L.length ? L[(i || 0) % L.length] : g.hcell;
      const wins = all.filter(c => D.ROOMS[g.tiles[c].r].win), T = g.heroes[g.traitor];
      const c = pos != null ? pos : a === 'X' ? g.hcell : a === 'foe' ? (T && g.tiles[T.pos] ? T.pos : g.tiles[g.hcell] ? g.hcell : START.hall) : a === 'spread' ? one(far.length ? far : all) : a === 'win' ? one(shuffle(wins)) : a === 'base' ? one(shuffle(all.filter(q => floorOf(q) === 0 && q !== START.cellar).concat(all.filter(q => floorOf(q) === 0)))) : cellOf(g, a) >= 0 ? cellOf(g, a) : g.hcell;
      const m = { id: 'm' + (++g.monN), m: M.m, pos: c, sp: M.sp === 'N' ? g.n : M.sp, st: M.st, san: M.san, stun: 0 };
      ['hits', 'on', 'kill', 'killAt', 'auto', 'phase', 'fixed', 'safe', 'passive', 'nofar', 'noweapon', 'plus', 'back', 'fear', 'pack', 'dmg', 'mental', 'eats', 'flees', 'breath', 'burns', 'scream', 'tame', 'nostun', 'items', 'twin', 'prey', 'vamp', 'grows', 'only', 'traps'].forEach(k => { if (M[k]) m[k] = M[k]; });
      if (M.only) m.kill = 0; if (M.hp) m.hp = m.max = cnt(g, M.hp); if (M.lair) { m.lair = c; m.lairs = M.lair; }
      if (M.twin) { const n = g.order[i]; m.own = n; const h = g.heroes[n]; m.sp = Math.max(2, val(h, 'toc')); m.st = Math.max(2, val(h, 'suc')); m.san = Math.max(1, val(h, 'tam')); }
      g.mons.push(m); return m;
    }
    function spawnWait(s, w) { const g = s.nh, S = story(g); S.mon.forEach(m => { if (m.wait !== w || (g.came || []).indexOf(m.m) >= 0) return; g.came = (g.came || []).concat(m.m); for (let i = 0; i < cnt(g, m.n); i++) spawn(g, m, i); log(s, '👁️', null, D.MON[m.m].n[0] + ' xuất hiện.', 'The ' + D.MON[m.m].n[1] + ' appears.'); }); }
    const routeOf = (g, k) => { const S = story(g); return k === 'F' ? S.foe : k === 'H2' ? S.hero2 || [] : S.hero; };
    const stepOf = (g, k) => g.goal[k] ? routeOf(g, k)[g.goal[k].i] || null : null;
    const keysOf = (g, n) => { const v = side(g, n); return v === 'H' ? ['H', 'H2'].filter(k => g.goal[k]) : g.goal[v] ? [v] : []; };
    const roomsFor = x => { const a = x.src && typeof x.src === 'object' ? x.src.tam.concat(x.src.tri).filter(r => D.ROOMS[r]) : (x.at || []).filter(r => D.ROOMS[r]); return a.concat(x.src2 ? x.src2.at.filter(r => a.indexOf(r) < 0) : [], typeof x.src === 'string' ? x.src.split(' ') : []); };
    function setStep(s, k) { // rooms this step needs, still in the dark: near the top of the pile, and they open by themselves later
      const g = s.nh, x = stepOf(g, k), G = g.goal[k]; if (!x) return; G.n = 0; if (!x.uniq || !G.done.length) G.done = [];
      const L = [roomsFor(x)].concat(typeof x.src === 'string' ? [(x.at || []).filter(r => D.ROOMS[r]), x.src.split(' ')] : [], x.src2 ? [x.src2.at] : []); G.lost = [];
      L.forEach(R => { const seen = R.filter(r => cellOf(g, r) >= 0).length, want = Math.min(R.length, x.uniq && R === L[0] ? cnt(g, x.c) : 1); shuffle(R.filter(r => cellOf(g, r) < 0 && g.deck.indexOf(r) >= 0)).slice(0, Math.max(0, want - seen)).forEach(r => { g.deck.splice(g.deck.indexOf(r), 1); g.deck.splice(rnd(4), 0, r); if (G.lost.indexOf(r) < 0) G.lost.push(r); }); });
      if (x.supply && g.supply[x.thing] == null) g.supply[x.thing] = cnt(g, x.supply);
      if (x.t === 'find' && x.thing === 'gun') { const o = explorers(g).find(n => holds(g.heroes[n], 'gun')); if (o) { G.i++; setStep(s, k); } }
      if (k === 'H' && G.i > 0) spawnWait(s, 'step');
    }
    const edgeOf = (g, c) => g.goo.indexOf(c) < 0 && next(g, c).some(b => g.goo.indexOf(b) >= 0);
    function inAt(g, x, c, h) { // is this cell a place for this step?
      const T = g.tiles[c]; return !x.at || x.at.some(a => a === 'any' || a === T.r || (a === 'X' && c === g.hcell) || (a === 'same' && floorOf(c) === floorOf(g.hcell)) || (a === 'base' && floorOf(c) === 0) || (a === 'win' && D.ROOMS[T.r].win) || (a === 'mon' && g.mons.some(m => m.pos === c && (!x.mon || m.m === x.mon))) || (a === 'foe' && g.heroes[g.traitor] && g.heroes[g.traitor].pos === c) || (a === 'edge' && edgeOf(g, c)) || (a === 'secret' && c === g.secret) || (a === 'bomb' && c === g.bombAt) || (h && D.OMENS[a] && holds(h, a)));
    }
    const kDice = (g, n, k) => k ? k.map(q => ({ k: q, d: dice(g, n, q) })).sort((a, b) => b.d - a.d)[0] : { k: null, d: 0 };
    const adj = (g, x, c) => inAt(g, x, c) || (x.adj && next(g, c).some(b => inAt(g, x, b)));
    function goalActs(g, n) {
      const h = g.heroes[n], c = h.pos, r = g.tiles[c].r, out = [], S = story(g), V = side(g, n), A = (id, x, k, o) => { const q = kDice(g, n, x.k); out.push(Object.assign({ id, n: x.n, k: q.k, dice: q.d, need: x.need || null, key: k, goal: 1 }, o)); };
      keysOf(g, n).forEach(k => {
        const x = stepOf(g, k), G = g.goal[k]; if (!x || (x.wait && !g.awake)) return; const one = !g.did.goal;
        if (x.t === 'do' && one) {
          if (x.src && typeof x.src === 'object') { ['tam', 'tri'].forEach(q => x.src[q].forEach(id => { if (G.done.indexOf(id) < 0 && (r === id || (!D.ROOMS[id] && holds(h, id)))) out.push({ id: 'goal', n: x.n, by: D.ROOMS[id] ? D.ROOMS[id].n : card(id).n, src: id, k: q, dice: dice(g, n, q), need: x.need, key: k, goal: 1 }); })); return; }
          if (x.src2 && !holds(h, x.eat) && x.src2.at.indexOf(r) >= 0) A('take', { n: ['Lấy ' + card(x.eat).n[0], 'Take the ' + card(x.eat).n[1]], k: x.src2.k ? [x.src2.k] : null, need: x.src2.need }, k, { item: x.eat, roll: x.src2.k ? 1 : 0 });
          if (x.offer && inAt(g, x, c)) { x.offer.filter(i => holds(h, i)).forEach(i => A('goal', x, k, { item: i, by: card(i).n })); return; }
          if (!inAt(g, x, c, h) || !arr(x.with).every(i => holds(h, i)) || (x.eat && !holds(h, x.eat)) || (x.uniq && G.done.indexOf(r) >= 0) || (x.near && !(live(g).some(m => side(g, m) === V && g.heroes[m].pos === c && holds(g.heroes[m], x.near)) || (g.loot[c] || []).indexOf(x.near) >= 0))) return;
          if (S.no === 46 && k === 'F' && !g.supply.victim) return;
          if (x.need === 'chess') A('goal', { n: x.n, k: x.k }, k, { dice: Math.min(8, dice(g, n, 'tri') + (holds(h, 'book') ? 1 : 0)), vs: deathDice(g) }); else A('goal', { n: x.n, k: x.k, need: typeof x.need === 'string' ? Math.max(1, cnt(g, x.need) - plusNow(g)) : x.need }, k);
        }
        if (x.t === 'find' && one && !holds(h, x.thing) && inAt(g, x, c) && !(x.uniq && G.done.indexOf(r) >= 0) && !(x.supply && !g.supply[x.thing])) A('take', { n: ['Tìm ' + card(x.thing).n[0], 'Look for the ' + card(x.thing).n[1]], k: x.k, need: x.need }, k, { item: x.thing, roll: x.k ? 1 : 0 });
        if (x.t === 'bring' && typeof x.src === 'string' && !holds(h, x.items[0]) && x.src.split(' ').indexOf(r) >= 0 && !(x.items[0] === 'victim' && !g.supply.victim)) A('take', { n: ['Lấy ' + card(x.items[0]).n[0], 'Take the ' + card(x.items[0]).n[1]] }, k, { item: x.items[0], roll: 0 });
        if (x.t === 'out' && r === 'hall') A('leave', { n: ['Thoát ra ngoài', 'Get out'] }, k);
        if (x.t === 'wreck' && x.k && one) { const q = itemCell(g, x.thing); if (q && q.c === c) A('goal', x, k); }
        if (x.t === 'dolls' && one && g.dolls[n] && !g.dolls[n].gone && g.dolls[n].hint.indexOf(c) >= 0) A('goal', x, k);
        if (x.t === 'hunt' && g.steps + (g.did.hunted ? 0 : 1) > 0 && G.done.indexOf(r) < 0 && ['hall', 'foyer', 'stairs', 'landing', 'cellar'].indexOf(r) < 0 && g.tiles[c].used.indexOf('clue') < 0) A('goal', { n: x.n, k: x.k, need: Math.max(1, x.need - 2 * h.items.filter(i => i === 'clue').length) }, k);
        if (x.t === 'unlock') { if (x.at.indexOf(r) >= 0 && one && g.tiles[c].used.indexOf('k' + n) < 0 && V === 'H' || (V === 'F' && x.at.indexOf(r) >= 0 && one && g.tiles[c].used.indexOf('k' + n) < 0)) A('take', { n: ['Lục tìm chìa khoá', 'Search for a key'], k: x.k, need: x.need }, k, { item: 'key', roll: 1 }); if (h.items.filter(i => i === 'key').length >= 2) live(g).filter(m => g.heroes[m].pos === c && g.heroes[m].collar).forEach(m => out.push({ id: 'unlock', to: m, n: ['Mở vòng cổ cho ' + m, 'Free ' + m], key: k, goal: 1 })); }
        if (x.t === 'dose' && one) live(g).filter(m => g.heroes[m].pos === c && !g.heroes[m].dosed).forEach(m => out.push({ id: 'dose', to: m, n: m === n ? ['Tự tiêm', 'Inject yourself'] : ['Tiêm cho ' + m, 'Inject ' + m], key: k, goal: 1 }));
      });
      if (hidden(g) && V === 'F') { const x = stepOf(g, 'H'); if (x && x.t === 'unlock') { if (x.at.indexOf(r) >= 0 && !g.did.goal && g.tiles[c].used.indexOf('k' + n) < 0) A('take', { n: ['Lục tìm chìa khoá', 'Search for a key'], k: x.k, need: x.need }, 'H', { item: 'key', roll: 1 }); } }
      if (S.tw.sick && V === 'F' && !g.did.infect) live(g).filter(m => m !== n && side(g, m) === 'H' && g.heroes[m].pos === c && !g.heroes[m].dosed).forEach(m => out.push({ id: 'infect', to: m, n: ['Lén lây bệnh cho ' + m, 'Secretly infect ' + m], goal: 1 }));
      if (h.bomb || (S.tw.bombs && V === 'H')) if (!g.did.goal) live(g).filter(m => g.heroes[m].pos === c && g.heroes[m].bomb).forEach(m => out.push({ id: 'defuse', to: m, n: m === n ? ['Tự gỡ bom', 'Defuse your bomb'] : ['Gỡ bom cho ' + m, 'Defuse ' + m], k: 'tri', dice: dice(g, n, 'tri'), need: holds(h, 'madman') ? 5 : 7, goal: 1 }));
      (V === 'H' ? S.aid : V === 'F' ? S.aidF || [] : []).forEach((x, i) => { const id = V + i + '|' + r; if (!inAt(g, x, c) || (x.once && g.aidUsed.indexOf(id) >= 0) || (x.item && (holds(h, x.item) || (!x.cap && holdAny(g, x.item)))) || g.did.aid || (x.push && !g.mons.some(m => m.m === x.push && m.pos === c))) return; const q = kDice(g, n, x.k); out.push({ id: 'aid', i, n: x.n, k: q.k, dice: q.d, need: x.need || null, goal: 1 }); });
      return out;
    }
    const deathDice = g => Math.max(1, 8 - g.seals * (g.n <= 4 ? 2 : 1));
    const plusNow = g => { const c = cellOf(g, 'music'); return g.plus + cells(g).filter(q => D.ROOMS[g.tiles[q].r].card === 'omen').length + ['book', 'madman'].filter(i => { const q = itemCell(g, i); return q && q.c === c; }).length * 2; };
    function carry(s, n) { // bring what you carry to its room
      const g = s.nh, h = g.heroes[n]; if (!g.haunt || !h || h.dead || h.gone) return;
      keysOf(g, n).forEach(k => {
        const x = stepOf(g, k), G = g.goal[k]; if (!x) return;
        if (x.t === 'offer' && n === g.traitor && inAt(g, x, h.pos)) { let v = 0; h.items.slice().forEach(i => { if (i === 'paint') return; v += i === 'body' ? 4 : card(i).pal ? 2 : 1; h.items.splice(h.items.indexOf(i), 1); }); if (v) { G.n += v; log(s, '🕯️', n, n + ' dâng lễ vật: ' + G.n + '/13 điểm.', n + ' makes an offering: ' + G.n + '/13.'); ev(s, { type: 'goal', side: k, who: n }); if (G.n >= x.c) advance(s, k, n); } return; }
        if (x.t !== 'bring' || !adj(g, x, h.pos) || (x.who === 'heir' && n !== g.mark) || !x.items.every(i => holds(h, i)) || (x.mon && !g.mons.some(m => m.m === x.mon && m.pos === h.pos))) return;
        if (x.all && explorers(g).some(m => g.heroes[m].pos !== h.pos)) return;
        if (x.use) { while (holds(h, x.items[0])) h.items.splice(h.items.indexOf(x.items[0]), 1); } G.n++; st(g, n).goals++;
        const c = cnt(g, x.c); log(s, '✨', n, n + (x.items.length ? ' mang ' + x.items.map(i => card(arr(i).find(q => holds(h, q)) || arr(i)[0]).n[0]).join(', ') + ' tới ' : ' tới ') + RN(g, h.pos)[0] + (c > 1 ? ' (' + G.n + '/' + c + ')' : '') + '.', n + (x.items.length ? ' brings ' + x.items.map(i => card(arr(i).find(q => holds(h, q)) || arr(i)[0]).n[1]).join(', ') + ' to the ' : ' reaches the ') + RN(g, h.pos)[1] + (c > 1 ? ' (' + G.n + '/' + c + ')' : '') + '.', S0(g, k));
        ev(s, { type: 'goal', side: k, who: n }); if (G.n >= c) advance(s, k, n);
      });
    }
    const S0 = (g, k) => k === 'H2' ? 'H' : k;
    function goalRoll(s, o, now) { // the dice of a mission step have settled
      const g = s.nh, n = o.who, h = g.heroes[n], k = o.key, x = o.aid != null ? (side(g, n) === 'F' ? story(g).aidF : story(g).aid)[o.aid] : stepOf(g, k), G = g.goal[k], r = g.tiles[h.pos].r, fx = [], t = o.total, S = story(g); if (!x || h.dead) return; let ok = o.need == null || t >= o.need, title = o.n || x.n, done = false, clue = 0, away = 0, shown = t;
      const say = (m) => mo(s, Object.assign({ type: 'goal', who: n, title, total: shown, ok, clue, away, side: S.mode === 'f' ? null : k ? S0(g, k) : side(g, n), fx, ms: 2800 }, m), now);
      if (o.aid != null) { if (ok) { if (x.once) g.aidUsed.push(side(g, n) + o.aid + '|' + r); if (x.item) { g.items = g.items.filter(i => i !== x.item); gain(s, n, x.item, fx); fx.push({ n, got: x.item }); } if (x.plus) g.plus += x.plus; if (x.seal) g.seals++; if (x.spawn) spawn(g, S.mon.find(m => m.m === x.spawn), 0, h.pos); if (x.push) g.mons.filter(m => m.m === x.push && m.pos === h.pos).forEach(m => killMon(s, m, n, fx)); } log(s, ok ? '✨' : '✖️', n, n + ': ' + x.n[0] + (ok ? ' xong.' : ' hụt.'), n + ': ' + x.n[1] + (ok ? ': done.' : ': no luck.'), side(g, n)); say({}); return; }
      if (o.take) { if (ok) { if (g.supply[o.take] != null) g.supply[o.take]--; if (o.take === 'gun') g.items = g.items.filter(i => i !== 'gun'); if (o.take === 'key') { g.tiles[h.pos].used.push('k' + n); } gain(s, n, o.take, fx); fx.push({ n, got: o.take }); if (x.uniq && x.t === 'find') G.done.push(r); if (x.t === 'find' && ++G.n >= cnt(g, x.c)) done = true; } }
      else if (x.t === 'dolls') { const L = g.dolls[n]; L.hint = L.hint.filter(c => c !== h.pos); if (h.pos !== L.c) { away = ok ? 1 : 0; ok = false; } else if (!ok) L.hint.push(h.pos); if (ok) { L.gone = 1; G.n++; } }
      else if (x.t === 'hunt') { g.tiles[h.pos].used.push('clue'); g.did.hunted = 1; g.steps = Math.max(0, g.steps - 1); const all = t + 2 * h.items.filter(i => i === 'clue').length; ok = all >= x.need; shown = all; if (ok) done = true; else if (t === 0) dmg(s, n, 'phys', 2, fx); else if (all >= 13) dmg(s, n, 'phys', 1, fx); else if (rnd(5) === 0) dmg(s, n, 'phys', 1, fx); else { gain(s, n, 'clue', fx); fx.push({ n, got: 'clue' }); clue = 1; } }
      else if (x.t === 'wreck') { if (ok) { G.n++; if (G.n >= x.c) done = true; } }
      else if (x.need === 'chess') { const b = roll(deathDice(g)); ok = t > b; fx.push({ n, atk: b, def: t }); if (ok) done = true; else explorers(g).forEach(m => bump(s, m, g.heroes[m].t.suc > g.heroes[m].t.tam ? 'suc' : 'tam', -1, fx)); }
      else {
        if (x.seek) { away = ok && h.pos !== g.secret ? 1 : 0; ok = ok && !away; if (t >= o.need) G.done.push(r); }
        if (x.eat && (ok || x.burn)) drop(s, n, x.eat, fx);
        if (x.offer && ok) { const m = spawn(g, story(g).ally, 0, g.hcell); m.side = 'H'; m.auto = 1; m.safe = 1; m.drain = { symbol: 'toc', axe: 'suc', crystal: 'tam', book: 'tri' }[o.item]; drop(s, n, o.item, fx); }
        if (ok) { G.n++; if (x.uniq) G.done.push(o.src || r); if (x.gives) { gain(s, n, x.gives, fx); fx.push({ n, got: x.gives }); } if (x.spawn && g.mons.length < 9) spawn(g, S.mon.find(m => m.m === x.spawn), 0, h.pos); if (x.weaken) g.mons.forEach(m => { if (m.m === x.mon && m.pos === h.pos) m.st = x.weaken; }); if (x.clears) { g.mons = g.mons.filter(m => m.m !== x.clears); g.quiet = 1; } if (x.fire) g.fire = [h.pos]; if (S.no === 46 && k === 'F') g.supply.victim--; if (G.n >= cnt(g, x.c)) done = true; }
      }
      if (ok) st(g, n).goals++;
      const c = x.t === 'hunt' || !G ? 0 : cnt(g, x.c || 1), pub = S.mode === 'f' ? null : S0(g, k);
      if (clue || away) log(s, clue ? '🔎' : '✖️', n, n + (clue ? ' tìm được 1 manh mối.' : ': ' + title[0] + '. Không phải ở ' + D.ROOMS[r].n[0] + '.'), n + (clue ? ' finds a clue.' : ': ' + title[1] + '. Not in the ' + D.ROOMS[r].n[1] + '.'), pub);
      else log(s, ok ? '✨' : '✖️', n, n + ': ' + title[0] + (ok ? ' thành công' + (c > 1 && !o.take ? ' (' + G.n + '/' + c + ')' : '') + '.' : ' hụt' + (t != null ? ' (' + t + ')' : '') + '.'), n + ': ' + title[1] + (ok ? ': done' + (c > 1 && !o.take ? ' (' + G.n + '/' + c + ')' : '') + '.' : ': no luck' + (t != null ? ' (' + t + ')' : '') + '.'), pub);
      if (pub) log(s, '👁️', n, n + ' làm gì đó ở ' + D.ROOMS[r].n[0] + '…', n + ' does something in the ' + D.ROOMS[r].n[1] + '…', pub === 'H' ? 'F' : 'H');
      say({ cnt: c > 1 && !o.take ? G.n : null, need: c > 1 && !o.take ? c : null, item: o.take || null });
      if (done) { if (x.escape) { escape(s, n); return; } advance(s, k, n); }
    }
    function advance(s, k, n) {
      const g = s.nh, G = g.goal[k], S = story(g); const was = stepOf(g, k); G.i++; ev(s, { type: 'step', side: S0(g, k), who: n });
      if (was && was.t === 'eat' && was.gives) { /* the body already lies there */ }
      if (!stepOf(g, k)) { if (k === 'F' && S.foeThen) { G.last = 1; wake(s, 'foe'); if (was && was.lastGone && g.heroes[n]) { g.heroes[n].dead = true; g.heroes[n].items.splice(0).forEach(i => put(g, g.heroes[n].pos, i)); } return; } G.won = n || true; return; }
      setStep(s, k); push(g, [{ op: 'say', m: { type: 'step', who: n || null, side: S.mode === 'f' ? k : S0(g, k), ms: 3400 } }]);
    }
    function wake(s, w) { const g = s.nh; if (g.awake) return; g.awake = 1; spawnWait(s, 1); spawnWait(s, w); if (tw(g).collapse && tw(g).collapse.wait) g.fall = 1; log(s, '👻', null, 'Hồn ma đã thức dậy!', 'The spirit is awake!'); }
    function escape(s, n) { const g = s.nh, h = g.heroes[n]; g.out.push(n); h.gone = true; h.out = true; h.items = h.items.filter(i => !card(i).quest); log(s, '🚪', n, n + ' chạy thoát!', n + ' gets away!'); }
    function checkWin(s, now) {
      const g = s.nh, S = story(g), w = S.tw, H = explorers(g), inPlay = n => g.heroes[n] && !g.heroes[n].dead;
      if (S.mode === 'f') {
        const a = live(g); if (w.many) { if (!a.length || (!g.supply.chute2 && !g.order.some(n => inPlay(n) && !g.heroes[n].gone && holds(g.heroes[n], 'chute2')) && !Object.values(g.loot).some(L => L.indexOf('chute2') >= 0))) return finish(s, g.out.slice(), g.out.length ? 'out' : 'none', now); return false; }
        const k = Object.keys(g.goal).find(q => g.goal[q].won); if (k) return finish(s, [k], 'goal', now); if (a.length <= 1) return finish(s, a, a.length ? 'last' : 'none', now); return false;
      }
      ['H', 'H2'].forEach(k => { // steps that finish by themselves
        const x = stepOf(g, k); if (!x || (x.wait && !g.awake)) return; let ok = false; const T = g.heroes[g.traitor], fd = !T || T.dead;
        if (x.t === 'kill') { if (x.what === 'foe') ok = fd && !(S.no === 5 && live(g).some(n => g.turned[n])); else if (x.what === 'all') ok = fd && !g.mons.some(m => m.side !== 'H'); else ok = !g.mons.some(m => x.what.indexOf(m.m) >= 0) && x.what.every(m => (g.killed || {})[m] || g.trapped); }
        else if (x.t === 'burn') ok = !!T && !T.dead && g.fire.indexOf(T.pos) >= 0; else if (x.t === 'drained') ok = fd; else if (x.t === 'clean') ok = !g.mons.some(m => m.m === 'bat') && !H.some(n => g.heroes[n].bats);
        else if (x.t === 'dolls') ok = H.length > 0 && H.every(n => !g.dolls[n] || g.dolls[n].gone); else if (x.t === 'unlock') ok = H.length > 0 && H.every(n => !g.heroes[n].collar); else if (x.t === 'dose') ok = live(g).length > 0 && live(g).every(n => g.heroes[n].dosed);
        else if (x.t === 'out') ok = g.out.length >= cnt(g, x.c) && !H.length;
        if (ok) advance(s, k, null);
      });
      const won = k => g.goal[k] && g.goal[k].won;
      if (won('F')) return finish(s, ['F'], 'goal', now);
      if (w.half && g.deaths > g.H / 2) return finish(s, ['F'], 'half', now);
      if (won('H') || won('H2')) return finish(s, ['H'], 'goal', now);
      if (!H.filter(n => !(g.heroes[n].st && g.heroes[n].st.k === 'frog')).length) return finish(s, g.out.length ? ['H'] : ['F'], g.out.length ? 'out' : 'dead', now);
      if (w.last && H.length <= 1 && g.H > 1) return finish(s, ['F'], 'dead', now);
      const T = g.heroes[g.traitor], calmNow = T && T.dead && !live(g).some(n => side(g, n) === 'F') && !g.mons.some(m => m.side !== 'H') && !['collapse', 'goo', 'age', 'choke', 'air', 'flood', 'bombs', 'collar', 'sick', 'dolls', 'guard', 'bomb', 'spawn', 'respawn', 'dance', 'traps'].some(k => w[k]) && !g.jack && !S.mon.some(m => m.wait && !g.awake && m.wait !== 'step');
      if (calmNow) return finish(s, ['H'], 'slain', now);
      return false;
    }
    const wet = (g, f) => { const r = g.hround - 1 - 2 * f; return r < 0 ? 0 : r < 2 ? 1 : 2; }; // 1 ankle deep, 2 under water
    function trapMon(s, m) { // the zombies' favourite rooms
      const g = s.nh, w = tw(g).traps; if (!Array.isArray(w) || !m.traps) return; const r = g.tiles[m.pos].r; if (w.indexOf(r) < 0 || g.tiles[m.pos].used.indexOf('zombie') >= 0) return;
      const t = roll(3); if (t >= 4) return; g.tiles[m.pos].used.push('zombie'); g.mons = g.mons.filter(x => x !== m); g.trapped = (g.trapped || 0) + 1; log(s, '🧟', null, 'Một thây ma mê mẩn ở ' + D.ROOMS[r].n[0] + ', không đi nữa.', 'A zombie settles in the ' + D.ROOMS[r].n[1] + ' for good.'); ev(s, { type: 'trapped', r });
    }
    function serpent(s, m) { const g = s.nh, L = next(g, m.pos, true), f = shuffle(L.filter(c => g.seg.indexOf(c) < 0 && !g.mons.some(x => x.pos === c)))[0]; if (g.seg.indexOf(m.pos) < 0) g.seg.push(m.pos); if (f != null) m.pos = f; else if (L.length) m.pos = L[rnd(L.length)]; ev(s, { type: 'walk', u: m.id, c: m.pos }); }
    function roam(s, m, now) { // the banshee: anywhere, through everyone
      const g = s.nh, fx = [], hit = {}; let c = m.pos, last = -1; for (let i = roll(4) + 1; i > 0; i--) { const L = next(g, c).filter(x => x !== last), b = L.length ? L[rnd(L.length)] : next(g, c)[0]; if (b == null) break; last = c; c = b; live(g).forEach(n => { if (g.heroes[n].pos === c && !hit[n] && !(n === g.traitor && holds(g.heroes[n], 'board'))) { hit[n] = 1; const r = roll(dice(g, n, 'tam')); fx.push({ n, rolled: r }); dmg(s, n, 'ment', r >= 6 ? 1 : r >= 3 ? 2 : 4, fx); } }); }
      m.pos = c; ev(s, { type: 'walk', u: m.id, c }); if (fx.length) mo(s, { type: 'result', who: null, title: ['Tiếng thét của nữ thần khóc', 'The banshee screams'], ok: false, fx, ms: 3000 }, now);
    }
    function roundTick(s, now) { // the end of a round: the clock, and everything the story does to the house
      const g = s.nh, S = story(g), w = S.tw, fx = [], say = [], H = S.mode === 'f' ? live(g) : explorers(g), T = g.heroes[g.traitor]; g.hround++; const r = g.hround, left = g.rounds - r + 1, end = (vi, en) => { log(s, '⏳', null, vi, en); finish(s, S.mode === 'f' ? g.out.slice() : ['F'], 'clock', now); };
      if (left <= 0) { end('Hết giờ.', 'Time is up.'); return; }
      const lose = c => { const V = RN(g, c); at(g, c).forEach(u => { const x = unit(g, u); if (u[0] === 'm') { x.pos = START.hall; return; } const n = u.slice(2), t = roll(dice(g, n, 'toc')), b = next(g, c)[0]; if (t >= 4 && b != null) { x.pos = b; fx.push({ n, rolled: t }); } else { x.pos = START.hall; fx.push({ n, fell: 1 }); g.dying.push(n); } }); (g.loot[c] || []).forEach(i => put(g, START.hall, i)); delete g.loot[c]; Object.keys(g.heroes).forEach(n => { if (g.heroes[n].pos === c) g.heroes[n].pos = START.hall; }); g.tiles[c] = null; g.links = g.links.filter(l => l[0] !== c && l[1] !== c); g.goo = g.goo.filter(q => q !== c); g.fire = g.fire.filter(q => q !== c); return V; };
      if (w.collapse && (!w.collapse.wait || g.fall)) { const from = w.collapse.from, order = from === 0 ? [0, 1, 2] : [2, 1, 0], k = r <= 3 ? 1 : 1 + rnd(r > 8 ? 4 : 3); for (let i = 0; i < k; i++) { const fl = order.find(f => cells(g).some(c => floorOf(c) === f && c !== START.hall)); if (fl == null) break; const L = cells(g).filter(c => floorOf(c) === fl && c !== START.hall), safe = L.filter(q => q !== g.hcell && g.tiles[q].r !== 'crypt' && g.tiles[q].r !== 'grave' && g.tiles[q].r !== 'seance' && g.tiles[q].r !== 'stairs' && g.tiles[q].r !== 'landing'), M = safe.length ? safe : L, c = M[rnd(M.length)], V = lose(c); say.push([V[0] + ' sụp mất.', 'The ' + V[1] + ' is gone.']); if (cells(g).length < 3) { end('Căn nhà không còn gì.', 'Nothing is left of the house.'); return; } } }
      if (w.goo) { const L = shuffle([].concat(...g.goo.map(c => next(g, c)))).filter((c, i, a) => g.goo.indexOf(c) < 0 && a.indexOf(c) === i).slice(0, 1 + (rnd(3) === 2 ? 1 : 0)); g.goo = g.goo.concat(L); live(g).forEach(n => { const h = g.heroes[n]; if (g.goo.indexOf(h.pos) < 0) return; const b = next(g, h.pos).filter(c => g.goo.indexOf(c) < 0)[0], q = roll(dice(g, n, 'toc')); if (b != null && q >= 3) { h.pos = b; fx.push({ n, rolled: q, ran: 1 }); } else { fx.push({ n, eaten: 1 }); g.dying.push(n); } }); say.push(['Khối thịt lan tới ' + g.goo.length + ' phòng.', 'The blob fills ' + g.goo.length + ' rooms.']); }
      if (g.fire.length) { const L = shuffle([].concat(...g.fire.map(c => next(g, c, true)))).filter((c, i, a) => g.fire.indexOf(c) < 0 && a.indexOf(c) === i).slice(0, 3); g.fire = g.fire.concat(L); H.forEach(n => { if (g.fire.indexOf(g.heroes[n].pos) >= 0) dmg(s, n, 'phys', 1, fx); }); say.push(['Lửa lan tới ' + g.fire.length + ' phòng.', 'The fire fills ' + g.fire.length + ' rooms.']); }
      if (w.flood) { live(g).forEach(n => { if (n !== g.traitor && wet(g, floorOf(g.heroes[n].pos)) > 1) hurt(s, n, 'phys', 2, fx); }); const f = [0, 1, 2].filter(q => wet(g, q) > 1).length; say.push(f ? ['Nước ngập kín ' + f + ' tầng.', f + (f > 1 ? ' floors are' : ' floor is') + ' under water.'] : ['Nước tràn vào tầng hầm.', 'Water pours into the basement.']); }
      if (w.air) { H.forEach(n => { for (let i = 0; i < 2; i++) bump(s, n, K.slice().sort((a, b) => g.heroes[n].t[b] - g.heroes[n].t[a])[0], -1, fx); }); say.push(['Không khí độc ngấm vào phổi.', 'The alien air burns your lungs.']); }
      if (w.age) { H.forEach(n => { const h = g.heroes[n]; h.age += 10 * (holds(h, 'medallion') ? rnd(2) : rnd(3)); if (h.age >= 40) bump(s, n, 'toc', -1, fx); if (h.age >= 60) bump(s, n, 'suc', -1, fx); if (h.age >= 80) { bump(s, n, 'tam', -1, fx); bump(s, n, 'tri', -1, fx); } }); say.push(['Ai cũng già thêm mấy chục tuổi.', 'Everyone ages by decades.']); }
      if (w.choke) { const q = roll(Math.min(8, r - 1)); g.air -= q; say.push(['Người bị chôn còn ' + Math.max(0, g.air) + ' hơi.', 'The buried friend has ' + Math.max(0, g.air) + ' breaths left.']); if (g.air <= 0) { end('Người dưới đất hết hơi.', 'The friend below runs out of air.'); return; } }
      if (w.bomb) { const q = roll(Math.min(8, r - 1)), lim = 11 - g.n; say.push(['Đồng hồ bom: gieo ' + q + ', ' + lim + ' thì nổ.', 'The bomb clock rolls ' + q + '. It blows at ' + lim + '.']); if (q >= lim) { end('Bom nổ tung căn nhà.', 'The bomb takes the house with it.'); return; } }
      if (w.bombs) { const q = roll(Math.min(8, r - 1 + H.length)), v = H.filter(n => g.heroes[n].bomb); if (q >= 8 && v.length) { say.push(['Bom của ' + v[0] + ' phát nổ!', v[0] + '’s bomb goes off!']); fx.push({ n: v[0], eaten: 1 }); g.dying.push(v[0]); } else say.push(['Tích tắc… gieo ' + q + ', 8 thì có người nổ.', 'Tick tock… rolled ' + q + '. At 8 somebody goes.']); }
      if (w.collar) { const v = shuffle(live(g).filter(n => g.heroes[n].collar))[0]; if (v) { const q = roll(3), need = Math.min(5, r - 1); if (q >= need) say.push(['Vòng cổ của ' + v + ' siết: gieo ' + q + ', cần ' + need + '. Thoát.', v + '’s collar tightens: ' + q + ' against ' + need + '. Safe.']); else if (v === g.traitor) { if (!g.known) { g.known = true; say.push(['Vòng cổ của ' + v + ' là đồ giả. ' + v + ' là kẻ phản bội!', v + '’s collar is a fake. ' + v + ' is the traitor!']); } } else { say.push(['Vòng cổ của ' + v + ' khép lại.', v + '’s collar closes.']); fx.push({ n: v, eaten: 1 }); g.dying.push(v); } } }
      if (w.sick) { live(g).forEach(n => { const h = g.heroes[n]; if (h.dosed || side(g, n) === 'F') return; const q = roll(Math.min(6, 1 + Math.floor(r / 2))), t = roll(dice(g, n, 'suc')); if (q > t) hurt(s, n, 'phys', q - t, fx); }); say.push(['Căn bệnh nặng thêm.', 'The sickness gets worse.']); }
      if (w.dolls) { H.forEach(n => { const L = g.dolls[n], h = g.heroes[n]; if (!L || L.gone) return; if (L.kind === 'wax') hurt(s, n, 'phys', 1, fx); else if (L.kind === 'glass') hurt(s, n, 'ment', 1, fx); else if (L.kind === 'china') { if (roll(2) === 0) hurt(s, n, 'phys', 3, fx); } else { const k = L.kind === 'stone' ? 'suc' : 'tri'; if (roll(dice(g, n, k)) < r - 1) hurt(s, n, k === 'suc' ? 'phys' : 'ment', 1, fx); } }); say.push(['Những con búp bê cựa mình.', 'The dolls stir.']); }
      g.mons.forEach(m => {
        const M = S.mon.find(q => q.m === m.m) || {}; if (M.grow) { m.st = M.grow[Math.min(M.grow.length, r) - 1]; m.sp = M.growSp[Math.min(M.growSp.length, r) - 1]; }
        if (m.burns) H.forEach(n => { if (g.heroes[n].pos === m.pos) dmg(s, n, 'phys', 1, fx); });
        if (m.breath) { const z = [m.pos].concat(next(g, m.pos)); live(g).forEach(n => { const h = g.heroes[n]; if (z.indexOf(h.pos) < 0 || live(g).some(q => g.heroes[q].pos === h.pos && holds(g.heroes[q], 'shield')) || n === g.traitor) return; const t = roll(dice(g, n, 'toc')); fx.push({ n, rolled: t }); if (t < 4) dmg(s, n, 'phys', 2, fx); }); say.push(['Rồng phun lửa!', 'The dragon breathes fire!']); }
        if (m.drain && T && !T.dead && T.pos === m.pos) { T.t[m.drain]--; fx.push({ n: g.traitor, k: m.drain, d: -1 }); if (T.t[m.drain] < 0) { T.t[m.drain] = -1; g.dying.push(g.traitor); } }
      });
      if (w.sunrise) { if (!g.sun && roll(g.n) < r - 1) { g.sun = 1; say.push(['Mặt trời mọc! Ma cà rồng yếu dần.', 'The sun is up! The vampires fade.']); } else if (g.sun) { g.mons.filter(m => m.vamp).forEach(m => { m.st--; m.san--; if (m.st <= 0 || m.san <= 0) killMon(s, m, null, fx); }); live(g).filter(n => side(g, n) === 'F').forEach(n => K.forEach(k => bump(s, n, k, -1, fx))); } }
      if (w.strong) live(g).filter(n => side(g, n) === 'F').forEach(n => bump(s, n, rnd(2) ? 'suc' : 'toc', 1, fx));
      if (w.segments) { say.push(['Thân rắn quấn ' + g.seg.length + '/' + w.segments + ' phòng.', 'The serpent coils through ' + g.seg.length + '/' + w.segments + ' rooms.']); if (g.seg.length >= Math.min(w.segments, cells(g).length - 1)) { end('Con rắn siết nát căn nhà.', 'The serpent crushes the house.'); return; } }
      if (w.guard && r > 3 && !H.some(n => g.heroes[n].pos === g.hcell)) { end('Không ai ngồi đối diện Tử thần.', 'Nobody sits across from Death.'); return; }
      if (w.traps && (r === 4 || r === 7)) { setTraps(g, g.n); say.push(['Thêm sát thủ lẻn vào nhà.', 'More assassins slip into the house.']); }
      if (w.wake && !g.awake && r >= w.wake.r) wake(s, 'r'); if (r >= 2) spawnWait(s, 'r2');
      if (g.jack) { const m = spawn(g, S.mon[0], 0); m.st = Math.min(8, g.jack.st); m.sp = Math.min(6, g.jack.sp); m.san = g.jack.san; g.jack = null; say.push(['Jack áo đỏ quay lại, mạnh hơn.', 'Crimson Jack is back, and stronger.']); }
      if (w.spawn && !g.quiet && r % w.spawn.every === 0) { const M = S.mon.find(m => m.m === w.spawn.m); let k = 0; for (let i = 0; i < (w.spawn.n || 1) && g.mons.filter(m => m.m === M.m).length < w.spawn.max; i++, k++) spawn(g, M, i); if (k) say.push([D.MON[M.m].n[0] + ' kéo tới thêm.', 'More of them: ' + D.MON[M.m].n[1].toLowerCase() + '.']); }
      if (w.respawn) { const M = S.mon[0]; while (g.mons.filter(m => m.m === M.m).length < Math.min(cnt(g, w.respawn), g.mons.length + 1)) spawn(g, M, 0); }
      const F = g.goal.F, X = F && stepOf(g, 'F'); if (X && X.t === 'monAt' && g.mons.some(m => m.m === X.mon && X.at.indexOf(g.tiles[m.pos].r) >= 0)) { F.n++; say.push(['Đám cưới ma: ' + F.n + '/' + X.c + '.', 'The wedding: ' + F.n + '/' + X.c + '.']); if (F.n >= X.c) advance(s, 'F', g.traitor); }
      Object.keys(g.goal).forEach(k => { const G = g.goal[k]; if (!G.lost || r < 3) return; const q = G.lost.filter(x => cellOf(g, x) < 0)[0]; if (q && g.deck.indexOf(q) >= 0) { const c = reveal(g, q); if (c >= 0) say.push(['Một cánh cửa tự mở: ' + D.ROOMS[q].n[0] + '.', 'A door opens by itself: the ' + D.ROOMS[q].n[1] + '.']); } });
      say.forEach(t => log(s, '🕯️', null, t[0], t[1]));
      mo(s, { type: 'round', ms: say.length || fx.length ? 3600 : 1400, left, r, say, fx }, now);
    }

    /* ---------- moves ---------- */
    function act(s, name, msg, now) { if (old(s)) return 'Không có ván nào';
      now = now || Date.now(); const g = s.nh, p = byName(s, name); msg = msg || {};
      if (!g || s.phase !== 'play') return 'Không có ván nào'; if (!p) return 'Bạn không ở trong ván';
      if (msg.type === 'endgame') { if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Chỉ chủ phòng (' + hostOf(s) + ') mới kết thúc được'; finish(s, [], 'host', now); return null; }
      if (g.stage === 'read') { if (msg.type !== 'read') return 'Chờ mọi người đọc xong'; if (g.read.indexOf(name) < 0) g.read.push(name); if (g.order.every(n => g.read.indexOf(n) >= 0)) { g.stage = 'q'; run(s, now); } return null; }
      if (g.stage === 'beat' && msg.type === 'shift') {
        const o = shifts(g, name).find(x => x.to === msg.to), m = g.mo, h = g.heroes[name]; if (!o) return 'Không đổi được nữa';
        const f = m.fx.find(x => x.n === name && x.k === o.from && x.h > 0); let q = m.fx.find(x => x.n === name && x.k === o.to); h.t[o.from]++; h.t[o.to]--; f.d++; f.h--; if (!q) m.fx.splice(m.fx.indexOf(f) + 1, 0, q = { n: name, k: o.to, d: 0, h: 0 }); q.d--; q.h = (q.h || 0) + 1; m.fx = m.fx.filter(x => !(x.k && x.n && x.d === 0)); g.deadline = Math.max(g.deadline, now + 3000); return null;
      }
      if (g.stage === 'beat') { if (msg.type === 'ok' && !shifts(g, name).length && g.order.some(n => shifts(g, n).length)) return null; if (shifts(g, name).length && msg.type === 'ok' && now - g.stageAt >= 600) { endBeat(s, now); return null; } if (msg.type !== 'ok') return 'Chờ chút'; const m = g.mo; if ((m.who && m.who !== name && ctl(g) !== name) || now - g.stageAt < 600) return null; endBeat(s, now); return null; }
      if (g.stage === 'roll') {
        const r = g.roll; if (r.who !== name) return msg.type === 'throw' || msg.type === 'help' ? 'Không phải bạn gieo' : 'Đang gieo xúc xắc';
        if (msg.type === 'help') { // something that bends the dice
          if (r.help.indexOf(msg.item) < 0) return 'Không dùng được lúc này'; const h = g.heroes[name], fx = []; r.help = r.help.filter(i => i !== msg.item);
          if (msg.item === 'saved') { r.set = h.saved; h.saved = null; } else { const c = card(msg.item).roll; if (c.again) g.did.idol = 1; else drop(s, name, msg.item, fx); if (c.cost) bump(s, name, c.cost, -1, fx); if (c.dice) r.n = Math.min(8, r.n + c.dice); if (c.add) r.add += c.add; if (c.set != null) r.set = c.set; }
          ev(s, { type: 'help', who: name, item: msg.item }); if (r.set != null) settled(s, now); return null;
        }
        if (msg.type !== 'throw') return 'Đang gieo xúc xắc'; throwDice(s, !!msg.all, now); return null;
      }
      if (g.stage === 'rolled') {
        const r = g.roll; if (r.who !== name) return 'Chờ chút';
        if (msg.type === 'reroll') { const i = msg.item || r.re[0]; if (r.re.indexOf(i) < 0) return 'Hết lượt gieo lại'; const fx = []; if (i === 'foot') { g.did.foot = 1; r.dice.splice(r.dice.indexOf(Math.min(...r.dice)), 1); } else { drop(s, name, i, fx); r.dice = r.dice.filter(d => d > 0); } r.total = null; g.stage = 'roll'; throwDice(s, true, now); return null; }
        if (msg.type === 'ok') { if (now - g.stageAt > 500) settle(s, now); return null; } return 'Chờ chút';
      }
      if (g.stage !== 'turn' || ctl(g) !== name) return 'Chưa tới lượt bạn';
      const k = can(s, name), u = g.cur, x = unit(g, u), back = RETURN, h = g.heroes[name];
      if (msg.type === 'go') { const t = k.go.find(t => t.c === +msg.to); if (!t) return 'Không tới được phòng đó'; g.stage = 'q'; walk(s, u, t.c, now); run(s, now); return null; }
      if (msg.type === 'end') { endTurn(s, now); run(s, now); return null; }
      const a = k.acts.find(q => q.id === msg.type && ['item', 'to', 'u', 'how', 'src', 'key', 'i'].every(f => msg[f] == null || q[f] === msg[f])); if (!a) return 'Không làm được lúc này';
      const askFor = (then, o) => push(g, [{ op: 'ask', r: Object.assign({ who: name, n: a.dice, k: a.k || null, need: a.need || null, title: a.n, then }, o) }, back]); g.stage = 'q';
      if (a.id === 'fight') { g.did.fight = true; push(g, [{ op: 'fight', a: u, b: a.u, how: a.how }, back]); }
      else if (a.id === 'swing') { g.did.fight = true; const T = g.heroes[g.traitor]; if (T && !T.dead && T.pos === x.pos) { g.seen = T.pos; push(g, [{ op: 'fight', a: u, b: 'h:' + g.traitor, how: 'fist' }, back]); } else push(g, [{ op: 'say', m: { type: 'result', who: name, title: a.n, ok: false, fx: [], ms: 1800 } }, back]); }
      else if (a.id === 'room') { const A = D.ROOMS[g.tiles[x.pos].r].act; g.did.act.push(g.tiles[x.pos].r); if (a.dice) askFor({ op: 'acted', who: name }); else push(g, [{ op: 'acted', who: name }, back]); }
      else if (a.id === 'token') { g.did.act.push('tok'); askFor({ op: 'token', who: name }); }
      else if (a.id === 'free') { g.did.free = 1; askFor({ op: 'wriggle', who: name, to: a.to }); }
      else if (a.id === 'use') { g.did.use.push(a.item); if (a.dice) askFor({ op: 'used', who: name, item: a.item }); else push(g, [{ op: 'used', who: name, item: a.item }, back]); }
      else if (a.id === 'goal') { if (!(stepOf(g, a.key) || {}).t || stepOf(g, a.key).t !== 'hunt') g.did.goal = true; const then = { op: 'goal', who: name, key: a.key, need: a.need, src: a.src || null, item: a.item || null, n: a.n }; if (a.dice) askFor(then, { only: S0(g, a.key), need: a.vs ? null : a.need }); else push(g, [then, back]); }
      else if (a.id === 'take') { g.did.goal = true; const then = { op: 'goal', who: name, key: a.key, need: a.need, take: a.item, n: a.n }; if (a.roll) askFor(then, { only: S0(g, a.key) }); else push(g, [then, back]); }
      else if (a.id === 'aid') { g.did.aid = 1; const then = { op: 'goal', who: name, aid: a.i, need: a.need }; if (a.dice) askFor(then, { only: side(g, name) }); else push(g, [then, back]); }
      else if (a.id === 'leave') { escape(s, name); push(g, [{ op: 'next' }]); }
      else if (a.id === 'flee') { const G = g.goal.F; G.done.push(g.tiles[x.pos].r); G.n++; g.mons = g.mons.filter(m => m !== x); log(s, '🪟', null, 'Một ác mộng thoát ra ngoài (' + G.n + '/' + cnt(g, 'N') + ').', 'A nightmare gets out (' + G.n + '/' + cnt(g, 'N') + ').'); if (G.n >= cnt(g, 'N')) advance(s, 'F', name); }
      else if (a.id === 'possess') { g.did.goal = 1; const t = roll(x.san), ok = t >= a.need; if (ok) g.goal.F.n++; log(s, '👻', null, 'Tinh linh chiếm xác: ' + t + (ok ? ', được ' + g.goal.F.n + '/' + g.n : ', hụt') + '.', 'The spirit reaches for a body: ' + t + (ok ? ', ' + g.goal.F.n + '/' + g.n : ', no') + '.'); if (g.goal.F.n >= g.n) advance(s, 'F', name); push(g, [{ op: 'say', m: { type: 'result', who: name, title: a.n, total: t, ok, fx: [], ms: 2200 } }]); }
      else if (a.id === 'bless') { g.heroes[a.to].bless = 2; log(s, '🕊️', name, 'Hồn ' + name + ' phù hộ ' + a.to + ': +2 viên lần gieo tới.', name + '’s spirit watches over ' + a.to + ': +2 dice next roll.'); ev(s, { type: 'bless', who: name, to: a.to }); push(g, [{ op: 'next' }]); }
      else if (a.id === 'cure' || a.id === 'peel' || a.id === 'defuse') { g.did[a.id === 'defuse' ? 'goal' : a.id] = 1; askFor({ op: 'help', kind: a.id, who: name, to: a.to, need: a.need }); }
      else {
        const fx = [];
        if (a.id === 'loot') { const L = g.loot[x.pos], c = card(a.item); L.splice(L.indexOf(a.item), 1); gain(s, name, a.item, fx); log(s, '🎒', name, name + ' nhặt ' + c.n[0] + '.', name + ' picks up the ' + c.n[1] + '.'); carry(s, name); }
        else if (a.id === 'give') { const c = card(a.item); drop(s, name, a.item, fx); gain(s, a.to, a.item, fx); log(s, '🤝', name, name + ' đưa ' + c.n[0] + ' cho ' + a.to + '.', name + ' hands ' + a.to + ' the ' + c.n[1] + '.'); carry(s, a.to); }
        else if (a.id === 'unlock') { drop(s, name, 'key', fx); drop(s, name, 'key', fx); g.heroes[a.to].collar = 0; log(s, '🔓', name, name + ' mở vòng cổ cho ' + a.to + '.', name + ' unlocks ' + a.to + '.'); }
        else if (a.id === 'infect') { g.did.infect = 1; if (roll(dice(g, name, 'tri')) >= 4) { log(s, '🦠', name, a.to + ' đã nhiễm bệnh, giờ là phe mình.', a.to + ' is infected and is one of us now.', 'F'); g.turned[a.to] = 1; } else log(s, '🦠', name, 'Lây hụt cho ' + a.to + '.', a.to + ' did not catch it.', 'F'); }
        else if (a.id === 'dose') { g.did.goal = 1; const m = g.heroes[a.to], bad = side(g, a.to) === 'F'; let ok = true; if (bad && a.to !== name) ok = roll(dice(g, name, 'toc')) > roll(dice(g, a.to, 'toc')); if (ok) { m.dosed = 1; if (bad) { fx.push({ n: a.to, eaten: 1 }); if (a.to === g.traitor) g.known = true; g.dying.push(a.to); } } log(s, '💉', name, name + (ok ? ' tiêm cho ' + a.to + (bad ? '. ' + a.to + ' là kẻ nhiễm bệnh!' : '.') : ' tiêm hụt, ' + a.to + ' giãy ra.'), name + (ok ? ' injects ' + a.to + (bad ? '. ' + a.to + ' was infected!' : '.') : ' misses, ' + a.to + ' pulls away.')); push(g, [{ op: 'say', m: { type: 'result', who: name, title: a.n, ok, fx, ms: 2400 } }]); }
        if (a.id !== 'infect') ev(s, { type: 'item', who: name, id: a.id, item: a.item || null, to: a.to || null }); g.q.push(back); if (g.q.length > 1) { const i = g.q.lastIndexOf(back), says = g.q.filter(q => q.op === 'say'); g.q = says.concat([back], g.q.filter((q, j) => q.op !== 'say' && j !== i)); }
      }
      run(s, now); return null;
    }
    OPS.help = function (s, o, now) { // turning a frog back, pulling bats, wires
      const g = s.nh, h = g.heroes[o.to], fx = []; let ok = o.total >= o.need; if (!h || h.dead) return;
      if (o.kind === 'cure' && ok) { h.st = null; fx.push({ n: o.to, freed: 1 }); } if (o.kind === 'peel' && ok) { h.bats--; fx.push({ n: o.to, bats: h.bats }); }
      if (o.kind === 'defuse') { if (ok) { h.bomb = 0; fx.push({ n: o.to, freed: 1 }); log(s, '✂️', o.who, o.who + ' gỡ bom cho ' + o.to + '.', o.who + ' defuses ' + o.to + '.'); } else if (o.total <= 2) { const v = live(g).filter(m => g.heroes[m].pos === h.pos && g.heroes[m].bomb); v.forEach(m => { fx.push({ n: m, eaten: 1 }); g.dying.push(m); }); log(s, '💥', o.who, 'Cắt lộn dây. Bom nổ!', 'Wrong wire. Boom!'); } }
      mo(s, { type: 'result', who: o.who, title: { cure: ['Giải bùa', 'Break the spell'], peel: ['Gỡ dơi', 'Pull off a bat'], defuse: ['Gỡ bom', 'Defuse'] }[o.kind], total: o.total, ok, fx, ms: 2400 }, now);
    };
    function settle(s, now) { const g = s.nh, r = g.roll; g.stage = 'q'; push(g, [Object.assign({}, r.then, { total: r.total })]); run(s, now); }
    function endBeat(s, now) { const g = s.nh; g.stage = 'q'; g.mo = null; run(s, now); }
    function finish(s, sides, why, now) {
      const g = s.nh, S = story(g); g.stage = 'end'; g.deadline = null; g.mo = null; g.roll = null; g.q = []; g.why = why; g.win = sides[0] || null; s.phase = 'over'; g.known = true;
      g.winners = !S ? [] : S.mode === 'f' ? sides.slice() : g.order.filter(n => sides.indexOf(side(g, n)) >= 0);
      s.players.forEach(p => { p.place = g.winners.indexOf(p.name) >= 0 ? 1 : 2; }); s.winner = g.winners[0] || null;
      ev(s, { type: 'gameover', win: g.win, why, winners: g.winners.slice() }); return true;
    }

    /* ---------- clocks and bots ---------- */
    function tick(s, now) { if (old(s)) return true;
      const g = s.nh; if (s.phase !== 'play' || !g) return false; let ch = false;
      for (let i = 0; i < 40 && s.phase === 'play' && g.deadline && now >= g.deadline; i++) {
        const t = g.deadline; ch = true;
        if (g.stage === 'beat') endBeat(s, t); else if (g.stage === 'rolled') settle(s, t); else if (g.stage === 'roll') throwDice(s, true, t);
        else if (g.stage === 'read') { g.stage = 'q'; run(s, t); }
        else { const n = ctl(g), m = n && botMove(s, n); if (!m || act(s, n, m, t)) { endTurn(s, t); run(s, t); } }
      }
      return ch;
    }
    const due = s => { const g = s.nh; return g && s.phase === 'play' && g.deadline ? [g.deadline] : []; };
    function needed(s) { if (old(s)) return [];
      const g = s.nh; if (!g || s.phase !== 'play') return [];
      if (g.stage === 'read') return g.order.filter(n => g.read.indexOf(n) < 0);
      if (g.stage === 'roll') return g.roll.who ? [g.roll.who] : [];
      return g.stage === 'turn' ? [ctl(g)] : [];
    }
    function hunt(g, u) { // a monster by itself (or its master's autopilot): the nearest prey, and whether it can strike now
      const x = unit(g, u), R = reach(g, u, g.steps), ph = phaser(g, u); let prey = openFoes(g, u).filter(v => !(v[0] === 'h' && unit(g, v).st && ['caught', 'thrall'].indexOf(unit(g, v).st.k) >= 0) && !unit(g, v).safe);
      if (x.twin && prey.indexOf('h:' + x.own) >= 0) prey = ['h:' + x.own]; if (x.prey && prey.indexOf('h:' + g.mark) >= 0) prey = ['h:' + g.mark]; if (x.on === 'frog') prey = prey.filter(v => !unit(g, v).st); if (x.eats) { const f = prey.filter(v => v[0] === 'h' && unit(g, v).st); if (f.length) prey = f; } if (x.drain) prey = g.heroes[g.traitor] && !g.heroes[g.traitor].dead ? ['h:' + g.traitor] : [];
      const weak = v => v[0] === 'h' ? sum(K.map(k => unit(g, v).t[k])) : 99, hit = c => prey.filter(v => unit(g, v).pos === c).sort((a, b) => weak(a) - weak(b))[0];
      const X = stepOf(g, 'F'); if (X && X.t === 'monAt' && x.m === X.mon) { const c = cellOf(g, X.at[0]); if (c >= 0) return { c: x.pos === c ? c : R[c] ? c : toward(g, x.pos, c, g.steps, ph), hit: null }; }
      if (hit(x.pos)) return { c: x.pos, hit: hit(x.pos) };
      const near = Object.values(R).filter(t => !t.dark && hit(t.c)).sort((a, b) => a.d - b.d)[0]; if (near) return { c: near.c, hit: hit(near.c) };
      let best = null, bd = 99; const ds = prey.map(v => dists(g, unit(g, v).pos, ph)); Object.values(R).filter(t => !t.dark).forEach(t => ds.forEach(d => { const q = d[t.c]; if (q != null && q < bd) { bd = q; best = t.c; } }));
      const here = Math.min(99, ...ds.map(d => d[x.pos] == null ? 99 : d[x.pos])); return { c: bd < here ? best : null, hit: null };
    }
    function targets(g, n) { // where a player of this side wants to be: cells, best first; a missing room by name
      const out = [], h = g.heroes[n], S = story(g), want = (cs, room) => out.push({ cs: cs.filter(c => c != null && c >= 0), room });
      const place = x => { const cs = cells(g).filter(c => inAt(g, x, c) && !(x.uniq && g.goal && keysOf(g, n).some(k => stepOf(g, k) === x && g.goal[k].done.indexOf(g.tiles[c].r) >= 0))); want(cs, cs.length ? null : (x.at || []).filter(r => D.ROOMS[r] && g.deck.indexOf(r) >= 0)[0]); };
      const fetch = i => { const L = arr(i); if (holds(h, i)) return true; const q = L.map(z => itemCell(g, z)).filter(Boolean); q.sort((a, b) => (a.n ? 1 : 0) - (b.n ? 1 : 0)); if (q[0]) { if (!q[0].n || side(g, q[0].n) !== side(g, n) || S.mode === 'f') want([q[0].c]); else return null; } return false; };
      const foesAt = f => foes(g, 'h:' + n).filter(v => !unit(g, v).safe && (!f || f(v))).map(v => unit(g, v).pos);
      if (S.tw.collar && hidden(g) && side(g, n) === 'F') { place(stepOf(g, 'H') || { at: [] }); return out; }
      if (S.tw.sick && side(g, n) === 'F') { want(explorers(g).filter(m => !g.heroes[m].dosed).map(m => g.heroes[m].pos)); return out; }
      keysOf(g, n).forEach(k => {
        const x = stepOf(g, k); if (!x || (x.wait && !g.awake)) return;
        if (x.t === 'do') {
          if (x.src && typeof x.src === 'object') { const G = g.goal[k]; want(cells(g).filter(c => x.src.tam.concat(x.src.tri).indexOf(g.tiles[c].r) >= 0 && G.done.indexOf(g.tiles[c].r) < 0), x.src.tam.concat(x.src.tri).filter(r => D.ROOMS[r] && g.deck.indexOf(r) >= 0)[0]); x.src.tam.concat(x.src.tri).forEach(i => { if (!D.ROOMS[i] && G.done.indexOf(i) < 0 && !holds(h, i)) { const q = itemCell(g, i); if (q && !q.n) want([q.c]); } }); return; }
          const miss = arr(x.with).concat(x.near || [], x.offer ? [x.offer] : []).map(fetch); if (miss.indexOf(false) >= 0) return; if (miss.indexOf(null) >= 0 && !x.near) { return; }
          if (x.eat && !holds(h, x.eat)) { if (x.src2) place({ at: x.src2.at }); else fetch(x.eat); return; }
          place(x);
        } else if (x.t === 'find' || x.t === 'unlock') { if (x.t === 'unlock') { const hk = h.items.filter(i => i === 'key').length; if (hk >= 2) { want(explorers(g).filter(m => g.heroes[m].collar).map(m => g.heroes[m].pos)); return; } want(cells(g).filter(c => x.at.indexOf(g.tiles[c].r) >= 0 && g.tiles[c].used.indexOf('k' + n) < 0), x.at.filter(r => g.deck.indexOf(r) >= 0)[0]); return; } if (!holds(h, x.thing)) { const q = S.mode === 'f' && !g.supply[x.thing] ? itemCell(g, x.thing) : null; if (q) want([q.c]); else place(x); } }
        else if (x.t === 'bring') {
          if (typeof x.src === 'string' && !holds(h, x.items[0])) { place({ at: x.src.split(' ') }); return; } const m = x.items.map(fetch);
          if (x.who === 'heir' && n !== g.mark) { const mk = g.heroes[g.mark]; if (x.items.some(i => holds(h, i))) want([mk.pos]); return; }
          if (m.every(q => q === true)) { if (x.mon) { const mm = g.mons.find(q => q.m === x.mon); if (mm) want([g.hcell]); } else place(x); } else if (m.indexOf(false) < 0) place(x);
        } else if (x.t === 'kill' && x.trap) { const L = S.tw.traps.filter(q => cellOf(g, q) < 0 || g.tiles[cellOf(g, q)].used.indexOf('zombie') < 0); want(L.map(q => cellOf(g, q)), L.filter(q => g.deck.indexOf(q) >= 0)[0]); }
        else if (x.t === 'kill') { if (x.by && x.by !== 'weapon' && x.by !== 'silver' && !holds(h, x.by)) { const q = itemCell(g, x.by); if (q && !q.n) want([q.c]); if (x.by === 'torch') place({ at: S.aid[0].at }); if (!q || q.n) return; } want(foesAt(v => x.what === 'foe' ? v[0] === 'h' : x.what === 'all' ? true : v[0] === 'm' && x.what.indexOf(unit(g, v).m) >= 0)); }
        else if (x.t === 'out') place({ at: ['hall'] }); else if (x.t === 'dolls') { if (g.dolls[n] && !g.dolls[n].gone) want(g.dolls[n].hint); }
        else if (x.t === 'dose') want(live(g).filter(m => !g.heroes[m].dosed).map(m => g.heroes[m].pos)); else if (x.t === 'wreck') { const q = itemCell(g, x.thing); if (q) want([q.c]); }
        else if (x.t === 'offer') { if (h.items.filter(i => i !== 'paint').length >= 2 || holds(h, 'body')) place(x); Object.keys(g.loot).forEach(c => { if (g.loot[c].length) want([+c]); }); want(foesAt()); }
        else if (x.t === 'hunt') want(cells(g).filter(c => g.goal[k].done.indexOf(g.tiles[c].r) < 0 && g.tiles[c].used.indexOf('clue') < 0 && ['hall', 'foyer', 'stairs', 'landing', 'cellar'].indexOf(g.tiles[c].r) < 0), 'any');
        else if (x.t === 'burn' || x.t === 'clean') { /* wait it out */ } else if (x.t === 'slay' && !x.heir) want([g.heroes[g.mark] ? g.heroes[g.mark].pos : -1]); else want(foesAt(v => v[0] === 'h'));
      });
      if (side(g, n) === 'F') want(foesAt(v => v[0] === 'h'));
      return out;
    }
    function botMove(s, name) {
      const g = s.nh; if (!g || s.phase !== 'play') return null;
      if (g.stage === 'read') return g.read.indexOf(name) < 0 ? { type: 'read' } : null;
      if (g.stage === 'roll') return g.roll.who === name ? { type: 'throw', all: true } : null;
      if (g.stage !== 'turn' || ctl(g) !== name) return null;
      const k = can(s, name), u = g.cur, x = unit(g, u), end = { type: 'end' }, find = id => k.acts.find(a => a.id === id), send = a => { const m = { type: a.id }; ['item', 'to', 'u', 'how', 'src', 'key', 'i'].forEach(f => { if (a[f] != null) m[f] = a[f]; }); return m; };
      if (u[0] === 'm') { const f = find('flee') || find('possess') || find('fight'); if (f) return send(f); const X = stepOf(g, 'F'); if (X && (X.t === 'flee' || (X.t === 'possess' && x.m === 'astral'))) { const cs = cells(g).filter(c => inAt(g, X, c) && !(X.t === 'flee' && g.goal.F.done.indexOf(g.tiles[c].r) >= 0)), d = k.go.map(t => ({ t, d: Math.min(99, ...cs.map(c => { const q = dists(g, t.c, x.phase)[c]; return q == null ? 99 : q; })) })).sort((a, b) => a.d - b.d)[0]; if (d && !g.did.ran) { g.did.ran = 1; return { type: 'go', to: d.t.c }; } } const h = hunt(g, u); return h.c != null && h.c !== x.pos && k.go.some(t => t.c === h.c) ? { type: 'go', to: h.c } : end; }
      if (x.dead) return k.acts.length ? send(k.acts[rnd(k.acts.length)]) : end;
      const quick = find('free') || find('unlock') || find('cure') || k.acts.find(a => a.id === 'loot' && !(a.item === 'body' && side(g, name) === 'H')) || k.acts.find(a => a.id === 'use' && !a.idle) || k.acts.find(a => a.id === 'use' && ['medkit', 'dynamite', 'crystal'].indexOf(a.item) >= 0); if (quick) return send(quick);
      const room = find('room'), tok = find('token'); if (room && room.dice >= 4 && !g.haunt) return send(room); if (tok && tok.dice >= 4) return send(tok); if (room && g.tiles[x.pos].r === 'lift' && Math.random() < .5) return send(room);
      const go = cs => { const ok = k.go.filter(t => !g.haunt || t.dark || (g.fire.indexOf(t.c) < 0 && g.goo.indexOf(t.c) < 0 && !(x.bomb && g.heroes[g.traitor] && DN.split('').some(d => step(t.c, d) === g.heroes[g.traitor].pos)))), inR = ok.filter(t => cs.indexOf(t.c) >= 0).sort((a, b) => a.d - b.d)[0]; if (inR) return { type: 'go', to: inR.c }; const ph = phaser(g, u); let best = null, bd = 99; const here = dists(g, x.pos, ph); cs.forEach(c => { if (here[c] != null && here[c] < bd) bd = here[c]; }); ok.filter(t => !t.dark).forEach(t => { const d = dists(g, t.c, ph); cs.forEach(c => { if (d[c] != null && d[c] < bd) { bd = d[c]; best = t.c; } }); }); return best != null ? { type: 'go', to: best } : null; };
      const explore = want => { const f = want && D.ROOMS[want] ? D.ROOMS[want].fl : [0, 1, 2], dk = k.go.filter(t => t.dark && f.indexOf(floorOf(t.c)) >= 0); if (dk.length) return { type: 'go', to: dk[rnd(dk.length)].c }; return go(cells(g).filter(c => c !== x.pos && f.indexOf(floorOf(c)) >= 0 && deckFor(g, floorOf(c)) && darkAt(g, c).length)); };
      g.did.go = (g.did.go || 0) + 1; if (g.did.go > 14) return end;
      if (!g.haunt) return explore() || end;
      const V = side(g, name), S = story(g), X = keysOf(g, name).map(q => stepOf(g, q)).filter(Boolean), hunter = V === 'F' || X.some(q => q.t === 'kill');
      const good = k.acts.filter(a => a.goal && a.id !== 'infect' && !(a.id === 'defuse' && a.dice < 4) && !(a.id === 'dose' && false)).sort((a, b) => (b.dice || 9) - (b.need || 0) - (a.dice || 9) + (a.need || 0))[0]; const inf = find('infect'); if (inf) return send(inf);
      const fs = k.acts.filter(a => a.id === 'fight' && !a.idle && !(a.how === 'steal')).map(a => { const m = a.mon && unit(g, a.u), kill = m ? canKill(g, m, u, a.how, a.k === 'tam') : side(g, a.u.slice(2)) !== V; return { a, v: a.my - a.his + (kill ? 3 : 0) + (a.how === 'spray' ? 9 : 0) + (a.wake ? 2 : 0) - (card(a.how) && card(a.how).cost ? 1 : 0), kill }; }).sort((a, b) => b.v - a.v)[0];
      if (fs && fs.kill && fs.v >= 2) return send(fs.a); if (good) return send(good); if (fs && fs.v >= (hunter ? -1 : 1)) return send(fs.a);
      const sw = find('swing'); if (sw && g.seen === x.pos) return send(sw);
      const gv = k.acts.find(a => a.id === 'give' && X.some(q => { const need = arr(q.with).concat(q.items || [], q.by || []).map(i => arr(i)); return need.some(L => L.indexOf(a.item) >= 0) && (q.who === 'heir' ? a.to === g.mark && name !== g.mark : q.items && q.items.length > 1 && q.items.every(i => holds(g.heroes[a.to], i) || holds(x, i)) && a.to > name); })); if (gv) return send(gv); const twin = S.tw.twins && k.acts.find(a => a.id === 'give' && a.item === 'crystal' && !g.mons.some(m => m.own === name) && g.mons.some(m => m.own === a.to)); if (twin) return send(twin);
      if (S.tw.guard && x.pos === g.hcell && !explorers(g).some(m => m !== name && g.heroes[m].pos === g.hcell)) return end;
      for (const t of targets(g, name)) { if (t.cs.indexOf(x.pos) >= 0 && !(good || fs)) { if (X.some(q => q.t === 'bring' || q.t === 'kill' || q.all || q.near) || g.did.goal) return end; continue; } const m = t.cs.length ? go(t.cs) : null; if (m) return m; if (t.room) { const e = explore(t.room); if (e) return e; } }
      if (S.tw.collapse && V === 'H') { const up = k.go.filter(t => !t.dark && floorOf(t.c) !== floorOf(x.pos))[0]; if (up && floorOf(x.pos) === (S.tw.collapse.from || 0)) return { type: 'go', to: up.c }; }
      if (V === 'H' && !g.did.ran && k.go.length) { const L = k.go.filter(t => !t.dark).map(t => ({ c: t.c, d: Math.min(9, ...openFoes(g, u).map(v => { const q = dists(g, unit(g, v).pos)[t.c]; return q == null ? 9 : q; })) })).sort((a, b) => b.d - a.d)[0]; const cur = Math.min(9, ...openFoes(g, u).map(v => { const q = dists(g, unit(g, v).pos)[x.pos]; return q == null ? 9 : q; })); if (L && L.d > cur && cur < 4) { g.did.ran = 1; return { type: 'go', to: L.c }; } }
      return end;
    }
    function kick(s, name) {
      const g = s.nh, p = byName(s, name); if (s.phase !== 'play' || !p || !g) return 'Cannot remove';
      const now = Date.now(), idx = g.order.indexOf(name), was = g.order[g.turn] === name || ctl(g) === name, h = g.heroes[name];
      s.players = s.players.filter(q => q !== p); log(s, '🚪', name, name + ' rời ván.', name + ' leaves the game.');
      if (h && !h.dead && !h.gone) h.items.forEach(i => put(g, h.pos, i));
      if (name === g.traitor) { delete g.heroes[name]; g.order.splice(idx, 1); finish(s, ['H'], 'left', now); return null; }
      if (g.haunt && side(g, name) === 'H') g.H = Math.max(1, g.H - 1);
      delete g.heroes[name]; g.order.splice(idx, 1); g.n = Math.max(1, g.order.length); g.dying = g.dying.filter(n => n !== name); g.moved = (g.moved || []).filter(n => n !== name); g.read = g.read.filter(n => n !== name); if (story(g) && story(g).mode === 'f') delete g.goal[name]; delete g.dolls[name]; g.mons.forEach(m => { if (m.own === name) m.auto = 'near'; });
      if (name === g.mark) { const L = explorers(g); g.mark = L[0] || null; }
      const uses = o => !!o && (o.who === name || o.to === name || o.a === 'h:' + name || o.b === 'h:' + name || (o.r && (o.r.who === name || uses(o.r.then))) || (o.m && o.m.who === name)), stuck = (g.roll && (g.roll.who === name || uses(g.roll.then))) || (g.mo && (g.mo.who === name || g.mo.a === 'h:' + name || g.mo.b === 'h:' + name));
      g.q = g.q.filter(o => !uses(o)); if (idx <= g.turn) g.turn--;
      if (g.order.length < 2 || (g.haunt && story(g).mode !== 'f' && !explorers(g).length && !g.out.length)) { finish(s, [], 'empty', now); return null; }
      if (g.haunt) ['H', 'F'].forEach(k => { const x = g.goal[k] && !g.goal[k].won && stepOf(g, k); if (x && ['do', 'find', 'wreck'].indexOf(x.t) >= 0 && g.goal[k].n && g.goal[k].n >= cnt(g, x.c || 1)) advance(s, k, null); }); // fewer people, fewer to do
      if (g.stage === 'read') { if (g.order.every(n => g.read.indexOf(n) >= 0)) { g.stage = 'q'; run(s, now); } }
      else if (was) { g.stage = 'q'; g.q = [{ op: 'next', mons: 1 }]; run(s, now); }
      else if (stuck) { g.stage = 'q'; g.mo = null; g.roll = null; if (!g.q.length) g.q = [RETURN]; run(s, now); }
      return null;
    }

    /* ---------- why something cannot be done here and now: said on the phone, never left to guess ---------- */
    function block(g, n) {
      const h = g.heroes[n], out = []; if (!g.haunt || !h || h.dead || h.gone) return out; const c = h.pos, mine = g.cur === 'h:' + n && g.stage === 'turn', nm = i => arr(i).map(q => q === 'weapon' ? ['vũ khí', 'a weapon'] : card(q).n);
      const or = i => [nm(i).map(x => x[0]).join(' hoặc '), nm(i).map(x => x[1]).join(' or ')], say = (x, vi, en) => out.push({ n: x, why: [vi, en] });
      keysOf(g, n).forEach(k => {
        const x = stepOf(g, k), G = g.goal[k]; if (!x) return;
        if (x.wait && !g.awake) { say(x.n || ['Đánh hồn ma', 'Fight the spirit'], 'Hồn ma chưa thức dậy', 'The spirit is not awake yet'); return; }
        if (x.t === 'kill') { const m = arr(x.what), near = g.mons.filter(q => q.pos === c && m.indexOf(q.m) >= 0); if (near.length && x.by && !holds(h, x.by) && !(x.by === 'weapon' && h.items.some(i => card(i).weapon))) { const w = or([x.by]); const q = arr(x.by).map(z => itemCell(g, z)).filter(Boolean)[0]; say(D.MON[near[0].m].n, 'Chưa có ' + w[0] + (q ? ' (' + (q.n ? q.n + ' đang giữ' : 'ở ' + RN(g, q.c)[0]) + ')' : '') + ' thì chỉ làm nó choáng', 'Without the ' + w[1] + (q ? ' (' + (q.n ? q.n + ' has it' : 'in the ' + RN(g, q.c)[1]) + ')' : '') + ' you can only stun it'); } return; }
        if (['do', 'find', 'bring', 'wreck'].indexOf(x.t) < 0) return; const nmx = x.n || (x.thing ? ['Tìm ' + card(x.thing).n[0], 'Find the ' + card(x.thing).n[1]] : null); if (!nmx) return;
        const here = inAt(g, x, c, h) || (x.src && typeof x.src === 'object' && x.src.tam.concat(x.src.tri).indexOf(g.tiles[c].r) >= 0) || (x.src2 && x.src2.at.indexOf(g.tiles[c].r) >= 0); if (!here) return;
        if (x.uniq && G.done.indexOf(g.tiles[c].r) >= 0) { say(nmx, 'Phòng này làm rồi, qua phòng khác', 'Done in this room, try another'); return; }
        arr(x.with).filter(i => !holds(h, i)).forEach(i => { const w = or(i), q = arr(i).map(z => itemCell(g, z)).filter(Boolean)[0]; say(nmx, 'Phải cầm ' + w[0] + (q ? ' (' + (q.n ? q.n + ' đang giữ' : 'ở ' + RN(g, q.c)[0]) + ')' : ''), 'You must hold the ' + w[1] + (q ? ' (' + (q.n ? q.n + ' has it' : 'in the ' + RN(g, q.c)[1]) + ')' : '')); });
        if (x.near && !(live(g).some(m => side(g, m) === side(g, n) && g.heroes[m].pos === c && holds(g.heroes[m], x.near)) || (g.loot[c] || []).indexOf(x.near) >= 0)) { const q = itemCell(g, x.near); say(nmx, 'Phải có ' + card(x.near).n[0] + ' trong phòng này' + (q ? ' (' + (q.n ? q.n + ' đang giữ' : 'ở ' + RN(g, q.c)[0]) + ')' : ''), 'The ' + card(x.near).n[1] + ' must be in this room' + (q ? ' (' + (q.n ? q.n + ' has it' : 'in the ' + RN(g, q.c)[1]) + ')' : '')); }
        if (x.eat && !holds(h, x.eat) && !(x.src2 && x.src2.at.indexOf(g.tiles[c].r) >= 0)) say(nmx, 'Phải có ' + card(x.eat).n[0] + ' trước', 'You need the ' + card(x.eat).n[1] + ' first');
        if (x.offer && !x.offer.some(i => holds(h, i))) { const w = or(x.offer); say(nmx, 'Phải dâng ' + w[0], 'It takes the ' + w[1]); }
        if (mine && g.did.goal && x.t !== 'bring') say(nmx, 'Mỗi lượt làm 1 lần', 'Once a turn');
      });
      const near = g.mons.filter(m => m.pos === c && m.side !== side(g, n) && uSide(g, m.id) !== side(g, n));
      if (tw(g).peace && !g.awake) say(['Đánh', 'Fight'], 'Hồn ma chưa thức, chưa ai đánh được ai', 'Nobody can fight until the spirit wakes');
      else if (mine && g.did.fight && near.concat(openFoes(g, 'h:' + n).filter(u => u[0] === 'h' && unit(g, u).pos === c)).length) say(['Đánh', 'Fight'], 'Mỗi lượt đánh 1 lần', 'One fight a turn');
      near.filter(m => m.safe).slice(0, 1).forEach(m => say(D.MON[m.m].n, 'Không ai đánh được nó', 'Nothing can hurt it'));
      return out;
    }

    /* ---------- what each phone may see ---------- */
    function goalView(g, k) { const G = g.goal[k]; return G ? { i: G.i, n: G.n, done: G.done.slice(), won: !!G.won, steps: routeOf(g, k).map(x => { const y = Object.assign({}, x); y.cnt = x.t === 'dolls' || x.t === 'unlock' ? null : cnt(g, x.c || 1); if (typeof x.need === 'string' && x.need !== 'chess') y.need = Math.max(1, cnt(g, x.need) - plusNow(g)); return y; }) } : null; }
    function view(s, name, now) { if (old(s)) return E.view(s, name, now);
      now = now || Date.now(); const g = s.nh, me = name ? byName(s, name) : null, over = s.phase === 'over';
      const base = { gameId: 'nhama', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: opts(s), events: s.events.slice(), winner: s.winner, awards: null, notices: [], inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))), players: s.players.map((p, i) => ({ name: p.name, seat: i, alive: true, place: p.place })) };
      if (!g) return base; const S = story(g), my = me && g.haunt ? side(g, name) : me ? 'H' : null, w = tw(g);
      const secret = !!S && S.mode === 'h' && !g.known && !over, unseen = w.unseen && !over && my !== 'F', bad = n => g.haunt && side(g, n) === 'F';
      const v = Object.assign(base, {
        tiles: g.tiles.map(t => t && { r: t.r, d: t.d, tk: t.tk, used: t.used.filter(u => u === '*' || u === name || u === 'clue' || u === 'k' + name) }), links: g.links.slice(), stage: g.stage, turn: ctl(g), cur: g.cur, round: g.round, steps: g.steps, omens: g.omens.slice(), left: g.deck.length,
        players: s.players.map((p, i) => { const h = g.heroes[p.name] || { t: {} }, hush = secret && p.name !== name && !(my === 'F'); return { name: p.name, seat: i, alive: !h.dead, dead: !!h.dead, gone: !!h.gone && !h.out, out: !!h.out, place: p.place, hero: h.id, pos: h.gone || (unseen && p.name === g.traitor && g.seen !== h.pos) ? null : h.pos, t: Object.assign({}, h.t), v: K.reduce((o, k) => { o[k] = h.id ? val(h, k) : 0; return o; }, {}), items: (h.items || []).slice(), traitor: p.name === g.traitor && !hush, turned: !!g.turned[p.name] && !hush, side: g.haunt && !hush ? side(g, p.name) : null, stun: h.stun || 0, bless: h.bless || 0, st: h.st ? h.st.k : null, bats: h.bats || 0, bit: h.bit || 0, bomb: h.bomb || 0, collar: h.collar || 0, dosed: h.dosed || 0, age: h.age || null, dirt: h.dirt || 0, dark: h.dark || 0, mask: h.mask || 0, saved: p.name === name ? h.saved : null, stats: Object.assign({}, g.stats[p.name]) }; }),
        haunt: g.haunt, story: S ? S.no : null, mode: S ? S.mode : null, traitor: secret ? (my === 'F' ? g.traitor : null) : g.traitor, secret, finder: g.finder || null, homen: g.homen || null, hroom: g.hroom || null, hcell: g.hcell == null ? null : g.hcell, H: g.H || 0,
        mark: g.mark && (S.no !== 39 || my === 'H' || over) ? g.mark : null, side: my, hround: g.hround, rounds: g.rounds || 0, mons: g.mons.map(m => ({ id: m.id, m: m.m, pos: m.pos, sp: m.sp, st: m.st + Math.min(4, (m.bag || []).length), san: m.san, hp: m.hp || 0, max: m.max || 0, stun: m.stun, killAt: m.killAt || null, on: m.on || null, fixed: m.fixed || 0, phase: m.phase || 0, side: m.side || 'F', own: m.own || null, hits: m.hits || 'suc', safe: m.safe || 0, kill: m.kill || 0, auto: m.auto ? 1 : 0, lair: m.lair == null ? null : m.lair })),
        fire: g.fire.slice(), goo: g.goo.slice(), seg: g.seg.slice(), traps: my === 'F' || over ? g.traps.slice() : [], wet: w.flood ? [0, 1, 2].map(f => wet(g, f)) : null, out: g.out.slice(), air: w.choke ? Math.max(0, g.air) : null, plus: w.sum ? plusNow(g) : null, death: w.guard ? deathDice(g) : null, sun: !!g.sun, awake: !!g.awake, box: g.boxAt == null ? null : g.boxAt, supply: Object.assign({}, g.supply), doll: me && g.dolls[name] ? { hint: g.dolls[name].hint.slice(), gone: !!g.dolls[name].gone, kind: g.dolls[name].kind } : null,
        goal: g.haunt && my ? goalView(g, my) : null, goal2: g.haunt && my === 'H' ? goalView(g, 'H2') : null, cover: secret && my === 'F' ? goalView(g, 'H') : null, goals: over && g.haunt ? Object.keys(g.goal).reduce((o, k) => { o[k] = goalView(g, k); return o; }, {}) : null, loot: Object.assign({}, g.loot), lost: my && g.goal[my] ? (g.goal[my].lost || []).filter(r => cellOf(g, r) < 0) : [],
        read: g.read.slice(), ms: g.deadline ? Math.max(0, g.deadline - now) : null, msTotal: g.deadline && g.stageAt ? g.deadline - g.stageAt : 0,
        can: me && !over ? can(s, name) : null, win: over ? g.win : null, why: g.why, winners: g.winners.slice(),
        log: g.log.filter(l => !l.only || over || l.only === my || l.only === name).filter(l => !(unseen && l.h && l.who === g.traitor && /🚪|⛓️|🏚️|👁️/.test(l.ic))).map(l => ({ i: l.i, r: l.r, h: l.h, ic: l.ic, who: l.who, t: l.t }))
      });
      v.block = me && !over ? block(g, name) : [];
      if (g.haunt && !over && my) v.spots = cells(g).filter(c => keysOf(g, name).some(k => { const x = stepOf(g, k), G = g.goal[k]; if (!x) return false; const r = g.tiles[c].r; if (x.src && typeof x.src === 'object') return x.src.tam.concat(x.src.tri).indexOf(r) >= 0 && G.done.indexOf(r) < 0; if (x.t === 'dolls') return !!g.dolls[name] && !g.dolls[name].gone && g.dolls[name].hint.indexOf(c) >= 0; const s1 = typeof x.src === 'string' ? x.src.split(' ') : x.src2 ? x.src2.at : []; if (s1.indexOf(r) >= 0) return true; return !!x.at && x.at[0] !== 'any' && x.at[0] !== 'same' && !(x.at[0] === 'secret') && inAt(g, x, c) && !(x.uniq && G.done.indexOf(r) >= 0) && !(x.seek && G.done.indexOf(r) >= 0) || (x.at && x.at[0] === 'secret' && c === g.secret); })); else v.spots = [];
      const hush = x => !!x && !over && x.who !== name && ((x.only && x.only !== my && x.only !== name) || (x.type === 'goal' && x.side && x.side !== my));
      const lurk = w => unseen && w === g.traitor, DARK = ['Đi trong bóng tối', 'Moving unseen']; // where the invisible one is stays unsaid
      v.events = base.events.map(e => over ? e : e.type === 'mo' && hush({ type: e.g ? 'goal' : '', side: e.side, only: e.only, who: e.who }) ? { seq: e.seq, type: 'mo', mo: 'hid', who: e.who } : e.type === 'walk' && e.u === 'h:' + g.traitor && unseen ? { seq: e.seq, type: 'walk', u: '' } : e.type === 'step' && e.side && name && e.side !== my ? { seq: e.seq, type: 'hid' } : e);
      if (g.roll) { const r = g.roll, q = hush(r), dk = lurk(r.who) && !r.fight; v.roll = { id: r.id, who: r.who, n: r.n, dice: r.dice.slice(), k: r.k || null, need: q ? null : r.need || null, ev: r.ev || null, bands: r.bands || null, title: q ? ['Làm gì đó…', 'Doing something…'] : dk ? DARK : r.title || null, fight: r.fight || 0, vs: r.vs == null ? null : r.vs, vsDice: r.vsDice || null, mon: r.mon || null, listen: !!r.listen, bless: r.bless || 0, add: r.add || 0, set: r.set == null ? null : r.set, total: r.total == null ? null : r.total, help: r.who === name ? r.help.slice() : [], re: r.who === name && r.re ? r.re.slice() : [] }; }
      if (g.mo) { v.mo = JSON.parse(JSON.stringify(g.mo)); if (hush(v.mo)) { v.mo.title = ['Làm gì đó…', 'Doing something…']; v.mo.ok = null; v.mo.cnt = null; v.mo.fx = []; v.mo.item = null; v.mo.total = null; v.mo.hushed = 1; } if (g.mo.type === 'step' && g.mo.side !== my && !over) v.mo.hushed = 1; if (lurk(v.mo.who) && ['room', 'result', 'goal'].indexOf(v.mo.type) >= 0) v.mo = { type: 'result', id: v.mo.id, who: v.mo.who, title: DARK, ok: null, fx: v.mo.type === 'room' ? [] : v.mo.fx || [], ms: v.mo.ms }; v.moAgo = now - g.stageAt; }
      v.shift = me && !over ? shifts(g, name) : []; v.shiftBy = over ? null : g.order.find(n => shifts(g, n).length) || null; v.mustAct = !over && g.stage === 'roll' && g.roll.who || null; v.stepMax = g.stepMax || 0;
      return v;
    }
    return { DEFAULTS, OPTS_OK, W, H: HH, FN, START, K, D, STORIES, ST, floorOf, step, DIR, start, again, act, tick, due, needed, botMove, kick, view, can, reach, haunt, side, cellOf, val, putRoom, reveal, turnDoors, dists, story, spawn, cells, next, gain };
  }
  if (node) module.exports = make; else root.NhaMa = make(root.Engine);
})(this);
