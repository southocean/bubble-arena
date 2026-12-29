/* Nỏ Thần: Âu Lạc builds the five rings of the spiral citadel Cổ Loa; spies of nhà Triệu are among the builders.
   A fork of Nội Gián (the same core loop) with special roles and the last chance. Pure state machine on the room (s.nt).
   Sides: 'al' (Âu Lạc) and 'tr' (Triệu). Roles:
     rua   Rùa Vàng (al)    sees every Triệu face at the deal
     my    Mỵ Châu (al)     sees two glowing faces: Rùa Vàng and Rùa Giả, and can't tell which is which
     quan  Quân Âu Lạc (al)
     tt    Trọng Thủy (tr)  knows his teammates; makes the last-chance guess
     gia   Rùa Giả (tr)     shows up glowing to Mỵ Châu
     gd    Gián Điệp (tr)
   Mỵ Châu and Rùa Giả play by the lobby option `roles2` (2 = from 7 players, 1 = always, 0 = never).
   Stages:
     deal    everyone holds Vai to see their role (and what it knows). Đã xem, or the clock.
     team    the Lạc Tướng (rotates by seat) taps faces to pick the team, then Chốt đội. Optional clock (talkSec).
     vote    everyone votes Theo / Không, secretly. Optional clock (voteSec): who has not voted counts as Theo.
     reveal  the votes on every face. Majority Theo → mission; else the next Lạc Tướng. Five rejects in a row → Triệu.
     mission the team plays Xây or Phá, secretly (Âu Lạc can only Xây). Clock voteSec: missing = Xây.
     flip    the cards, Xây first and Phá last, turn one by one; one Phá collapses the ring (two on ring 4 at 7+).
     hunt    three rings stand: every Triệu role is shown to all; Trọng Thủy aims at one Âu Lạc face, then Chỉ mặt.
             90 s clock: at zero the face he is aiming at, or a random Âu Lạc face, is taken.
     strike  the pick is staged (spotlight, drum, the card turns); then the end.
   Three rings collapsed → Triệu win at once. Browser: window.NoThan = make(window.Engine). Node: require(...)(E). */
(function (root) {
  'use strict';

  function make(E) {
    const DEFAULTS = { roles2: 2, talkSec: 0, voteSec: 0 };
    const OPTS_OK = { roles2: [2, 1, 0], talkSec: [0, 60, 120], voteSec: [0, 30, 60] };
    const SPIES = { 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4 };
    const SIZES = { 5: [2, 3, 2, 3, 3], 6: [2, 3, 4, 3, 4], 7: [2, 3, 3, 4, 4], 8: [3, 4, 4, 5, 5], 9: [3, 4, 4, 5, 5], 10: [3, 4, 4, 5, 5] };
    const SIDE = { al: 'Âu Lạc', tr: 'Triệu' };
    const ROLE = { rua: 'Rùa Vàng', my: 'Mỵ Châu', quan: 'Quân Âu Lạc', tt: 'Trọng Thủy', gia: 'Rùa Giả', gd: 'Gián Điệp' };
    const SIDE_OF = { rua: 'al', my: 'al', quan: 'al', tt: 'tr', gia: 'tr', gd: 'tr' };
    const DEAL_MS = 30000;            // look at your role, then the first team is picked
    const DONE_MS = 900;              // a phase completes on screen first: the last ✓ lands before the reveal (NAM-NGU §5b)
    const REVEAL_MS = 4200 + DONE_MS; // the votes stay on the faces
    const FLIP_LEAD = 1300 + DONE_MS, FLIP_STEP = 1150, FLIP_HOLD = 2900; // the cards gather, turn one by one, the result stays
    const HUNT_MS = 90000;            // Trọng Thủy's last chance
    const SPOT_MS = 1100, DRUM_MS = 2200, TURN_MS = 700, STRIKE_HOLD = 3400; // spotlight, drum roll, the card turns, the result stays
    const STRIKE_MS = SPOT_MS + DRUM_MS + TURN_MS + STRIKE_HOLD;
    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.ntOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const live = s => s.players.filter(p => !p.gone);
    const flipMs = n => FLIP_LEAD + n * FLIP_STEP + FLIP_HOLD;
    const need2 = (n, i) => i === 3 && n >= 7;
    const wins = (g, side) => g.done.filter(d => d && d.ok === (side === 'al')).length;
    const extraOn = (n, o) => +o.roles2 === 1 || (+o.roles2 === 2 && n >= 7);

    function deal(s, names, extra) {
      const n = names.length, k = SPIES[n], tr = ['tt'], al = ['rua'];
      if (extra) { tr.push('gia'); al.push('my'); }
      while (tr.length < k) tr.push('gd');
      while (al.length < n - k) al.push('quan');
      const role = E.dealRoles(s, 'nothan', names, tr.concat(al), r => (SIDE_OF[r] === 'al' ? r : 'spy')), side = {};
      names.forEach(nm => { side[nm] = SIDE_OF[role[nm]]; });
      return { role, side };
    }

    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 5) return 'Cần ít nhất 5 người';
      if (names.length > 10) return 'Nỏ Thần dành cho 5–10 người';
      const n = names.length, o = opts(s), extra = extraOn(n, o);
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(nm => ({ name: nm, chips: 0, alive: true, place: null, hand: [] }));
      const d = deal(s, names, extra), now = Date.now();
      s.nt = { stage: 'deal', n, role: d.role, side: d.side, extra, nSpies: SPIES[n], sizes: SIZES[n].slice(), need2: SIZES[n].map((_, i) => need2(n, i)),
        mission: 0, done: [null, null, null, null, null], lead: rnd(n), rejects: 0, team: [], votes: {}, plays: {}, cards: [],
        props: [], ready: [], deadline: now + DEAL_MS, stageAt: now, flipAt: 0, hunter: null, aim: null, trail: [], shot: null, hit: null, win: null, why: null };
      log(s, '🐢 Nỏ Thần · ' + n + ' người · ' + SPIES[n] + ' Triệu' + (extra ? ' · có Mỵ Châu & Rùa Giả' : ''));
      ev(s, { type: 'deal' });
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.nt = null; return E.again(s); }

    const leader = s => s.players[s.nt.lead].name;
    function nextLead(s) { const g = s.nt; for (let k = 0; k < s.players.length; k++) { g.lead = (g.lead + 1) % s.players.length; if (!s.players[g.lead].gone) return; } }
    function fixLead(s) { const g = s.nt; if (s.players[g.lead] && !s.players[g.lead].gone) return; nextLead(s); }

    function toTeam(s, now) {
      const g = s.nt, o = opts(s);
      g.stage = 'team'; g.team = []; g.votes = {}; g.plays = {}; g.cards = []; g.stageAt = now;
      g.deadline = o.talkSec ? now + o.talkSec * 1000 : null;
      fillGone(s);
      ev(s, { type: 'lead', who: leader(s), mission: g.mission, rejects: g.rejects });
    }
    // too few players left to fill the team: those who left take the missing places (they Xây by themselves)
    function fillGone(s) {
      const g = s.nt, short = g.sizes[g.mission] - live(s).length, gone = s.players.filter(p => p.gone).map(p => p.name);
      for (const n of gone) if (g.team.filter(t => gone.indexOf(t) >= 0).length < short && g.team.indexOf(n) < 0) g.team.push(n);
    }
    function propose(s, now) {
      const g = s.nt, o = opts(s);
      g.stage = 'vote'; g.votes = {}; g.stageAt = now;
      g.props.push({ m: g.mission, leader: leader(s), team: g.team.slice(), votes: null, ok: null, n: g.rejects + 1 });
      g.deadline = o.voteSec ? now + o.voteSec * 1000 : null;
      s.players.forEach(p => { if (p.gone) g.votes[p.name] = true; }); // players who left vote Theo by themselves
      log(s, '🧭 ' + leader(s) + ' chọn: ' + g.team.join(', '));
      ev(s, { type: 'propose', who: leader(s), team: g.team.slice(), mission: g.mission });
      if (allVoted(s)) reveal(s, now);
    }
    const allVoted = s => s.players.every(p => p.name in s.nt.votes);
    function reveal(s, now) {
      const g = s.nt, pr = g.props[g.props.length - 1];
      const yes = Object.keys(g.votes).filter(n => g.votes[n]).length, no = s.players.length - yes;
      pr.votes = Object.assign({}, g.votes); pr.ok = yes > no;
      g.stage = 'reveal'; g.stageAt = now; g.deadline = now + REVEAL_MS;
      if (pr.ok) g.rejects = 0; else g.rejects++;
      log(s, (pr.ok ? '✅ Đội được duyệt' : '❌ Đéo') + ' · Theo ' + yes + ' · Không ' + no);
      ev(s, { type: 'reveal', ok: pr.ok, yes, no, rejects: g.rejects, mission: g.mission, team: pr.team.slice() });
    }
    function afterReveal(s, now) {
      const g = s.nt, pr = g.props[g.props.length - 1];
      if (!pr.ok) {
        if (g.rejects >= 5) { finish(s, 'tr', 'reject'); return; }
        nextLead(s); toTeam(s, now); return;
      }
      const o = opts(s);
      g.stage = 'mission'; g.plays = {}; g.stageAt = now; g.deadline = o.voteSec ? now + o.voteSec * 1000 : null;
      g.team.forEach(n => { const p = byName(s, n); if (p && p.gone) g.plays[n] = 'x'; });
      ev(s, { type: 'mission', team: g.team.slice(), mission: g.mission });
      if (g.team.every(n => g.plays[n])) toFlip(s, now);
    }
    // the cards turn over Xây first, Phá last (or second to last, a Xây after it), so the table holds its breath
    function suspense(c) {
      const t = c.filter(x => x === 'x'), p = c.filter(x => x === 'p'), out = t.concat(p);
      if (p.length && t.length && rnd(2)) { out.splice(t.length - 1, 1); out.push('x'); }
      return out;
    }
    function toFlip(s, now) {
      const g = s.nt, fails = g.team.filter(n => g.plays[n] === 'p').length, ok = fails < (g.need2[g.mission] ? 2 : 1);
      g.cards = suspense(g.team.map(n => g.plays[n]));
      g.done[g.mission] = { ok, fails, team: g.team.slice(), leader: leader(s), plays: Object.assign({}, g.plays), tries: g.props.filter(p => p.m === g.mission).length };
      g.stage = 'flip'; g.stageAt = now; g.flipAt = now; g.deadline = now + flipMs(g.cards.length);
      log(s, (ok ? '🏯 Vòng thành ' + (g.mission + 1) + ' dựng xong' : '🔥 Vòng thành ' + (g.mission + 1) + ' sụp') + (fails ? ' · ' + fails + ' Phá' : ''));
      ev(s, { type: 'flip', mission: g.mission, cards: g.cards.slice(), ok, fails });
    }
    function afterFlip(s, now) {
      const g = s.nt;
      if (wins(g, 'al') >= 3) { toHunt(s, now); return; }
      if (wins(g, 'tr') >= 3) { finish(s, 'tr', 'fail'); return; }
      g.mission++; nextLead(s); toTeam(s, now);
    }

    /* ---------- the last chance ---------- */
    // Trọng Thủy hunts; if he has left, the next Triệu still at the table takes the crossbow
    const hunterOf = s => { const g = s.nt, l = live(s); const t = l.find(p => g.role[p.name] === 'tt') || l.find(p => g.side[p.name] === 'tr'); return t ? t.name : null; };
    // every Âu Lạc seat, also of those who left: Rùa Vàng stays a target, and which seats can be aimed at tells nothing
    const huntTargets = s => s.players.map(p => p.name).filter(n => s.nt.side[n] === 'al');
    function toHunt(s, now) {
      const g = s.nt, h = hunterOf(s);
      if (!h) { finish(s, 'al', 'three'); return; }
      g.stage = 'hunt'; g.hunter = h; g.aim = null; g.trail = []; g.team = []; g.votes = {}; g.plays = {}; g.cards = []; g.stageAt = now; g.deadline = now + HUNT_MS;
      log(s, '🏹 Ba vòng thành đứng vững. ' + h + ' tìm Rùa Vàng');
      ev(s, { type: 'hunt', hunter: h });
    }
    function strike(s, who, now) {
      const g = s.nt;
      g.stage = 'strike'; g.shot = who; g.hit = g.role[who] === 'rua'; g.aim = who; g.stageAt = now; g.deadline = now + STRIKE_MS;
      log(s, '🏹 ' + g.hunter + ' chỉ mặt ' + who + (g.hit ? ': trúng Rùa Vàng!' : ': trượt'));
      ev(s, { type: 'strike', hunter: g.hunter, who, hit: g.hit });
    }
    function finish(s, win, why) {
      const g = s.nt; g.stage = 'end'; g.deadline = null; g.win = win; g.why = why || null;
      s.phase = 'over'; s.winner = win;
      s.players.forEach(p => { p.place = win && g.side[p.name] === win ? 1 : 2; });
      g.winners = s.players.filter(p => p.place === 1).map(p => p.name);
      log(s, win ? '🏆 ' + SIDE[win] + ' thắng' : '🛑 Ván dừng');
      ev(s, { type: 'gameover', winner: win, why: why || null, winners: g.winners.slice() });
    }

    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.nt, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'Không có ván nào';
      if (!p || p.gone) return 'Bạn không ở trong ván';
      msg = msg || {};
      if (msg.type === 'endgame') { if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Chỉ chủ phòng (' + hostOf(s) + ') mới kết thúc được'; finish(s, null, 'host'); return null; }
      if (msg.type === 'ready') {
        if (g.stage !== 'deal') return 'Đã bắt đầu';
        if (g.ready.indexOf(name) < 0) { g.ready.push(name); ev(s, { type: 'ready', who: name }); }
        if (live(s).every(q => g.ready.indexOf(q.name) >= 0)) toTeam(s, now);
        return null;
      }
      if (msg.type === 'pick' || msg.type === 'propose') {
        if (g.stage !== 'team') return 'Chưa tới lúc chọn đội';
        if (leader(s) !== name) return 'Chỉ Lạc Tướng (' + leader(s) + ') chọn đội';
        const size = g.sizes[g.mission];
        if (msg.type === 'propose') { if (g.team.length !== size) return 'Chọn đủ ' + size + ' người'; propose(s, now); return null; }
        const t = byName(s, msg.who); if (!t || t.gone) return 'Không có người này';
        const i = g.team.indexOf(t.name);
        if (i >= 0) g.team.splice(i, 1); else { if (g.team.length >= size) return 'Đội đã đủ ' + size + ' người'; g.team.push(t.name); }
        ev(s, { type: 'pick', who: t.name, on: i < 0 }); return null;
      }
      if (msg.type === 'vote') {
        if (g.stage !== 'vote') return 'Chưa tới lúc bỏ phiếu';
        if (name in g.votes) return 'Bạn đã bỏ phiếu';
        g.votes[name] = !!msg.yes; ev(s, { type: 'voted', who: name });
        if (allVoted(s)) reveal(s, now);
        return null;
      }
      if (msg.type === 'play') {
        if (g.stage !== 'mission') return 'Chưa tới lúc xây';
        if (g.team.indexOf(name) < 0) return 'Bạn không ở trong đội';
        if (g.plays[name]) return 'Bạn đã nộp thẻ';
        const c = msg.card === 'p' ? 'p' : 'x';
        if (c === 'p' && g.side[name] !== 'tr') return 'Âu Lạc chỉ được Xây';
        g.plays[name] = c; ev(s, { type: 'played', who: name });
        if (g.team.every(n => g.plays[n])) toFlip(s, now);
        return null;
      }
      if (msg.type === 'aim' || msg.type === 'stab') {
        if (g.stage !== 'hunt') return 'Chưa tới lúc tìm Rùa Vàng';
        if (g.hunter !== name) return g.hunter + ' chỉ mặt';
        if (msg.type === 'stab') { if (!g.aim) return 'Chọn một người trước'; strike(s, g.aim, now); return null; }
        if (huntTargets(s).indexOf(msg.who) < 0) return 'Chỉ chọn người phe Âu Lạc';
        g.aim = g.aim === msg.who ? null : msg.who; if (g.aim) { g.trail = (g.trail || []).concat([g.aim]).slice(-8); } ev(s, { type: 'aim', who: g.aim }); return null;
      }
      return 'Not a move';
    }

    /* ---------- clocks + bots ---------- */
    function tick(s, now) {
      const g = s.nt;
      if (s.phase !== 'play' || !g || !g.deadline || now < g.deadline) return false;
      if (g.stage === 'deal') { toTeam(s, now); return true; }
      if (g.stage === 'team') { // time's up: fill the team at random (the Lạc Tướng first) and send it
        const size = g.sizes[g.mission], L = leader(s);
        if (g.team.indexOf(L) < 0 && g.team.length < size) g.team.push(L);
        shuffle(live(s).map(p => p.name).filter(n => g.team.indexOf(n) < 0)).slice(0, size - g.team.length).forEach(n => g.team.push(n));
        log(s, '⏰ Hết giờ, đội được chọn ngẫu nhiên'); propose(s, now); return true;
      }
      if (g.stage === 'vote') { s.players.forEach(p => { if (!(p.name in g.votes)) g.votes[p.name] = true; }); reveal(s, now); return true; }
      if (g.stage === 'reveal') { afterReveal(s, now); return true; }
      if (g.stage === 'mission') { g.team.forEach(n => { if (!g.plays[n]) g.plays[n] = 'x'; }); toFlip(s, now); return true; }
      if (g.stage === 'flip') { afterFlip(s, now); return true; }
      if (g.stage === 'hunt') { const l = huntTargets(s); if (!l.length) { finish(s, 'al', 'three'); return true; } strike(s, g.aim && l.indexOf(g.aim) >= 0 ? g.aim : l[rnd(l.length)], now); return true; }
      if (g.stage === 'strike') { finish(s, g.hit ? 'tr' : 'al', g.hit ? 'hunt' : 'miss'); return true; }
      return false;
    }
    const due = s => (s.phase === 'play' && s.nt && s.nt.deadline ? [s.nt.deadline] : []);
    function needed(s) {
      const g = s.nt; if (!g || s.phase !== 'play') return [];
      if (g.stage === 'deal') return live(s).map(p => p.name).filter(n => g.ready.indexOf(n) < 0);
      if (g.stage === 'team') return [leader(s)];
      if (g.stage === 'vote') return live(s).map(p => p.name).filter(n => !(n in g.votes));
      if (g.stage === 'mission') return g.team.filter(n => !g.plays[n]);
      if (g.stage === 'hunt') return g.hunter ? [g.hunter] : [];
      return [];
    }
    // what a player knows from the deal: Rùa Vàng sees every Triệu, the Triệu see each other (with roles), Mỵ Châu sees two glows
    function knows(s, name) {
      const g = s.nt, r = g.role[name], all = s.players.map(p => p.name).filter(n => n !== name);
      if (r === 'rua') return all.filter(n => g.side[n] === 'tr').map(n => ({ name: n, mark: 'tr' }));
      if (SIDE_OF[r] === 'tr') return all.filter(n => g.side[n] === 'tr').map(n => ({ name: n, mark: g.role[n] }));
      if (r === 'my') return all.filter(n => g.role[n] === 'rua' || g.role[n] === 'gia').map(n => ({ name: n, mark: 'glow' }));
      return [];
    }
    // how suspicious n looks from the open record: a collapsed ring splits its Phá over the members the viewer cannot
    // clear; a clean one clears a bit; the Lạc Tướng who sent a broken team and those who voted it through carry a little
    function suspicion(s, n, viewer) {
      const g = s.nt;
      if (n === viewer) return -9;
      let x = 0;
      g.done.forEach((d, m) => {
        if (!d) return;
        const pr = g.props.filter(p => p.m === m && p.ok).pop();
        if (d.team.indexOf(n) >= 0) {
          if (d.ok) x -= d.fails ? 0.1 : 0.35;
          else x += 2 * Math.min(1, d.fails / Math.max(1, d.team.filter(t => t !== viewer).length));
        } else if (!d.ok && pr) {
          if (pr.leader === n) x += 0.4;
          if (pr.votes && pr.votes[n]) x += 0.15;
        }
      });
      return x;
    }
    // a loyal bot's odds that each other player is Triệu: every way to seat the Triệu that fits what this bot knows
    // (its own side, Mỵ Châu's glow pair holding exactly one Triệu, at least as many Triệu on a broken team as Phá),
    // weighted by how likely the record is (a Triệu on a team mostly plays Phá)
    function spyOdds(s, viewer) {
      const g = s.nt, others = s.players.map(p => p.name).filter(n => n !== viewer), k = g.nSpies, out = {};
      const glow = g.role[viewer] === 'my' ? knows(s, viewer).map(x => x.name) : null;
      let total = 0; others.forEach(n => { out[n] = 0; });
      const walk = (i, set) => {
        if (set.length === k) {
          let w = 1;
          if (glow && glow.filter(n => set.indexOf(n) >= 0).length !== 1) return;
          for (const d of g.done) { if (!d) continue; const m = d.team.filter(n => set.indexOf(n) >= 0).length; if (m < d.fails) return; w *= Math.pow(0.3, m - d.fails); }
          total += w; set.forEach(n => { out[n] += w; }); return;
        }
        if (others.length - i < k - set.length) return;
        walk(i + 1, set.concat([others[i]])); walk(i + 1, set);
      };
      walk(0, []);
      others.forEach(n => { out[n] = total ? out[n] / total : k / others.length; }); out[viewer] = 0;
      return out;
    }
    // Trọng Thủy's read of the record: who acts like someone who knows? Không on teams that carried a Triệu, Theo on
    // clean ones, clean teams when leading, never on a broken team. Noisy, like a guess at a real table.
    function turtleScore(s, n) {
      const g = s.nt; let x = 0;
      g.props.forEach(p => {
        if (!p.votes) return;
        const dirty = p.team.some(t => g.side[t] === 'tr');
        if (dirty) x += p.votes[n] ? -0.5 : 1; else x += p.votes[n] ? 0.25 : -0.4;
        if (p.leader === n) x += dirty ? -1 : 0.7;
      });
      g.done.forEach(d => { if (d && !d.ok && d.team.indexOf(n) >= 0) x -= 0.3; });
      return x;
    }
    const RUA_SLIP = 0.35;            // Rùa Vàng votes "wrong" now and then so the record doesn't point at the turtle
    const GUESS_NOISE = 4.5;          // how much a bot Trọng Thủy's read of the record is a guess
    function botMove(s, name) {
      const g = s.nt; if (!g || s.phase !== 'play') return null;
      const spy = g.side[name] === 'tr', rua = g.role[name] === 'rua';
      if (g.stage === 'deal') return g.ready.indexOf(name) < 0 ? { type: 'ready' } : null;
      if (g.stage === 'team') {
        if (leader(s) !== name) return null;
        const size = g.sizes[g.mission];
        if (g.team.length === size) return { type: 'propose' };
        if (g.team.length > size) return { type: 'pick', who: g.team[g.team.length - 1] };
        if (g.team.indexOf(name) < 0) return { type: 'pick', who: name };
        const rest = live(s).map(p => p.name).filter(n => g.team.indexOf(n) < 0);
        // a Triệu leader brings no second Triệu but the cleanest-looking loyal faces; Rùa Vàng picks clean faces that
        // also look clean to the table (so the pick doesn't give the turtle away); a loyal leader picks who looks cleanest
        const looks = n => { let x = 0; live(s).forEach(q => { if (g.side[q.name] === 'al') x += suspicion(s, n, q.name); }); return x; };
        const odds = spy || rua ? null : spyOdds(s, name);
        const score = n => spy ? (g.side[n] === 'tr' ? 5 : 0) + looks(n) * 0.2 + Math.random() * 0.5
          : rua ? (g.side[n] === 'tr' ? 5 : 0) + looks(n) * 0.25 + Math.random() * 0.6 : odds[n] + Math.random() * 0.08;
        rest.sort((a, b) => score(a) - score(b));
        return { type: 'pick', who: rest[0] };
      }
      if (g.stage === 'vote') {
        if (name in g.votes) return null;
        const dirty = g.team.some(n => g.side[n] === 'tr');
        if (g.rejects >= 4) return { type: 'vote', yes: !spy || dirty };
        if (spy) return { type: 'vote', yes: dirty ? Math.random() < 0.85 : Math.random() < 0.25 };
        if (rua) { const right = !dirty; return { type: 'vote', yes: Math.random() < RUA_SLIP && g.rejects < 3 ? !right : right }; }
        // loyal: how many Triệu does this team carry, by my odds? Không when it is likely to carry more than a team
        // I would pick myself (the cleanest faces, me in it)
        const odds = spyOdds(s, name), size = g.team.length;
        const risk = g.team.reduce((x, n) => x + odds[n], 0);
        const best = Object.keys(odds).sort((a, b) => odds[a] - odds[b]).slice(0, size).reduce((x, n) => x + odds[n], 0);
        if (g.rejects >= 3) return { type: 'vote', yes: risk < best + 0.6 };
        return { type: 'vote', yes: risk <= best + 0.15 || (g.mission === 0 && g.props.filter(p => p.m === 0).length < 2 && Math.random() < 0.6) };
      }
      if (g.stage === 'mission') {
        if (g.team.indexOf(name) < 0 || g.plays[name]) return null;
        if (!spy) return { type: 'play', card: 'x' };
        const mates = g.team.filter(n => g.side[n] === 'tr').length;
        return { type: 'play', card: Math.random() < (mates > 1 && !g.need2[g.mission] ? 0.55 : g.mission === 0 ? 0.6 : 0.85) ? 'p' : 'x' };
      }
      if (g.stage === 'hunt') {
        if (g.hunter !== name) return null;
        if (g.aim) return { type: 'stab' };
        const l = huntTargets(s).map(n => ({ n, x: turtleScore(s, n) + Math.random() * GUESS_NOISE })).sort((a, b) => b.x - a.x);
        return l.length ? { type: 'aim', who: l[0].n } : null;
      }
      return null;
    }
    // a player who leaves keeps the seat but acts by themselves (Đã xem, Theo, Xây); the Lạc Tướng token skips them
    function kick(s, name) {
      const g = s.nt, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g || p.gone) return 'Cannot remove';
      p.gone = true; log(s, '🚪 ' + name + ' rời ván');
      const now = Date.now();
      if (!live(s).some(q => g.side[q.name] === 'tr')) { finish(s, 'al', 'empty'); return null; }
      if (!live(s).some(q => g.side[q.name] === 'al')) { finish(s, 'tr', 'empty'); return null; }
      if (g.stage === 'deal') { fixLead(s); if (live(s).every(q => g.ready.indexOf(q.name) >= 0)) toTeam(s, now); }
      else if (g.stage === 'team') { g.team = g.team.filter(n => n !== name); if (leader(s) === name) { fixLead(s); toTeam(s, now); } else fillGone(s); }
      else if (g.stage === 'vote') { if (!(name in g.votes)) g.votes[name] = true; if (allVoted(s)) reveal(s, now); }
      else if (g.stage === 'mission') { if (g.team.indexOf(name) >= 0 && !g.plays[name]) g.plays[name] = 'x'; if (g.team.every(n => g.plays[n])) toFlip(s, now); }
      else if (g.stage === 'hunt') { if (g.aim === name) g.aim = null; if (g.hunter === name) { g.hunter = hunterOf(s); g.aim = null; ev(s, { type: 'hunt', hunter: g.hunter }); } fixLead(s); }
      else fixLead(s);
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.nt || { role: {}, side: {}, sizes: [], need2: [], done: [], team: [], votes: {}, plays: {}, cards: [], props: [], ready: [] };
      const me = name ? byName(s, name) : null, o = opts(s), over = s.phase === 'over';
      const myRole = me && g.role ? g.role[me.name] || null : null;
      const st = g.stage, hunting = st === 'hunt' || st === 'strike';
      const lastProp = g.props.length ? g.props[g.props.length - 1] : null;
      // roles in the open: everything at the end; the Triệu side once the hunt begins
      const shownRole = n => over || (hunting && g.side[n] === 'tr') ? g.role[n] || null : null;
      return {
        gameId: 'nothan', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, alive: !p.gone, gone: !!p.gone, place: p.place, chips: 0, seat: i,
          role: shownRole(p.name), side: shownRole(p.name) ? g.side[p.name] : null,
          ready: (g.ready || []).indexOf(p.name) >= 0,
          voted: st === 'vote' ? p.name in g.votes : false,
          vote: st === 'reveal' && lastProp && lastProp.votes ? lastProp.votes[p.name] : null,
          played: st === 'mission' ? !!g.plays[p.name] : false })),
        stage: st || null, n: g.n || s.players.length, nSpies: g.nSpies || 0, extra: !!g.extra, sizes: g.sizes.slice(), need2: g.need2.slice(),
        mission: g.mission || 0, done: g.done.map(d => d ? { ok: d.ok, fails: d.fails, team: d.team.slice(), leader: d.leader, tries: d.tries, plays: over ? Object.assign({}, d.plays) : null } : null),
        leader: s.nt && s.players.length ? leader(s) : null, rejects: g.rejects || 0, team: g.team.slice(),
        myRole, mySide: myRole ? SIDE_OF[myRole] : null, knows: myRole && s.nt ? knows(s, me.name) : [],
        myVote: me && st === 'vote' && me.name in g.votes ? g.votes[me.name] : null, myPlay: me && st === 'mission' ? g.plays[me.name] || null : null,
        onTeam: !!(me && g.team.indexOf(me.name) >= 0),
        nVoted: st === 'vote' ? Object.keys(g.votes).length : 0, nPlayed: st === 'mission' ? Object.keys(g.plays).length : 0,
        last: lastProp ? { leader: lastProp.leader, team: lastProp.team.slice(), ok: lastProp.ok, yes: lastProp.votes ? Object.keys(lastProp.votes).filter(n => lastProp.votes[n]).length : 0, n: lastProp.n, idx: g.props.length } : null,
        props: g.props.map(p => ({ m: p.m, leader: p.leader, team: p.team.slice(), ok: p.ok, n: p.n, votes: p.votes ? Object.assign({}, p.votes) : null })),
        cards: st === 'flip' ? g.cards.slice() : [], flipAgo: st === 'flip' ? now - g.flipAt : null,
        hunter: hunting || (over && g.hunter) ? g.hunter : null, aim: hunting ? g.aim : null, trail: hunting ? (g.trail || []).slice() : [],
        huntTargets: st === 'hunt' && me && me.name === g.hunter ? huntTargets(s) : [],
        shot: st === 'strike' || over ? g.shot || null : null, hit: st === 'strike' || over ? g.hit : null, shotRole: (st === 'strike' || over) && g.shot ? g.role[g.shot] : null,
        // the real Rùa Vàng: shown at the miss stamp (the shot is locked by then: the reveal changes nothing the table can still do)
        rua: (st === 'strike' && !g.hit) || over ? Object.keys(g.role).find(n => g.role[n] === 'rua') || null : null,
        ms: g.deadline ? Math.max(0, g.deadline - now) : null,
        msTotal: st === 'deal' ? DEAL_MS : st === 'team' ? o.talkSec * 1000 : st === 'vote' || st === 'mission' ? o.voteSec * 1000 : st === 'reveal' ? REVEAL_MS : st === 'flip' ? flipMs(g.cards.length) : st === 'hunt' ? HUNT_MS : st === 'strike' ? STRIKE_MS : 0,
        stageAgo: g.stageAt ? now - g.stageAt : 0,
        win: g.win || null, why: g.why || null, winners: g.winners || [], sideNames: SIDE, roleNames: ROLE,
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, SPIES, SIZES, SIDE, ROLE, SIDE_OF, DEAL_MS, DONE_MS, REVEAL_MS, FLIP_LEAD, FLIP_STEP, FLIP_HOLD, HUNT_MS, SPOT_MS, DRUM_MS, TURN_MS, STRIKE_MS, flipMs,
      start, again, act, tick, due, needed, botMove, kick, view, turtleScore };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.NoThan = make(root.Engine);
})(this);
