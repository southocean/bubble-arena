/* Nội Gián — a band of nghĩa quân plans five phi vụ against the quan phủ; some of them are nội gián. Pure state machine
   on the room (s.ng). Stages:
     deal    everyone looks at their side (hold-to-peek on the phone); the nội gián see each other. Đã xem, or the clock.
     team    the Chỉ Huy (rotates by seat) taps faces to pick the team, then Chốt đội. Optional clock (talkSec): at zero
             the team is filled at random and sent.
     vote    everyone votes Theo / Không, secretly; revealed all at once. Optional clock (voteSec): who has not voted
             counts as Theo.
     reveal  the votes on every face (a few seconds). Majority Theo (more Theo than Không) → mission; else the next
             Chỉ Huy picks (team). Five teams turned down in a row → the nội gián win.
     mission the team plays Thành or Phá, secretly (nghĩa quân can only play Thành). Same clock as the vote (voteSec):
             who has not played plays Thành.
     flip    the cards, shuffled, turn over one by one; one Phá fails the phi vụ (two needed on phi vụ 4 at 7+ players).
     letter  (Mật Thư, option `letter`) after phi vụ 2 and 3 the next Chỉ Huy gets a sealed letter and reads one other
             player's side (only they see it; everyone sees who was read). Nobody can be read twice.
   Three Thành phi vụ → Nghĩa Quân win; three failed → Nội Gián win.
   Browser: window.NoiGian = make(window.Engine). Node: require(...)(E). */
(function (root) {
  'use strict';

  function make(E) {
    const DEFAULTS = { letter: 1, talkSec: 0, voteSec: 0 };
    const OPTS_OK = { letter: [0, 1], talkSec: [0, 60, 120], voteSec: [0, 30, 60] };
    const MOLES = { 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4 };
    const SIZES = { 5: [2, 3, 2, 3, 3], 6: [2, 3, 4, 3, 4], 7: [2, 3, 3, 4, 4], 8: [3, 4, 4, 5, 5], 9: [3, 4, 4, 5, 5], 10: [3, 4, 4, 5, 5] };
    const SIDE = { nq: 'Nghĩa Quân', ng: 'Nội Gián' };
    const DEAL_MS = 30000;            // look at your side, then the first team is picked
    const DONE_MS = 900;              // a phase completes on screen first: the last ✓ lands before the reveal (NAM-NGU §5b)
    const REVEAL_MS = 4200 + DONE_MS; // the votes stay on the faces
    const FLIP_LEAD = 1300 + DONE_MS, FLIP_STEP = 1150, FLIP_HOLD = 2900; // the cards gather, turn one by one, the result stays
    const LETTER_MS = 45000, LETTER_SHOW = 4500; // the Chỉ Huy picks who to read; the seal breaks
    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.ngOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const live = s => s.players.filter(p => !p.gone);
    const flipMs = n => FLIP_LEAD + n * FLIP_STEP + FLIP_HOLD;
    const need2 = (n, i) => i === 3 && n >= 7;
    const wins = (g, side) => g.done.filter(d => d && d.ok === (side === 'nq')).length;

    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 5) return 'Cần ít nhất 5 người';
      if (names.length > 10) return 'Nội Gián dành cho 5–10 người';
      const n = names.length;
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(nm => ({ name: nm, chips: 0, alive: true, place: null, hand: [] }));
      const deal = shuffle(names.slice()), roles = {};
      deal.forEach((nm, i) => { roles[nm] = i < MOLES[n] ? 'ng' : 'nq'; });
      const now = Date.now();
      s.ng = { stage: 'deal', n, roles, nMoles: MOLES[n], sizes: SIZES[n].slice(), need2: SIZES[n].map((_, i) => need2(n, i)),
        mission: 0, done: [null, null, null, null, null], lead: rnd(n), rejects: 0, team: [], votes: {}, plays: {}, cards: [],
        props: [], letters: [], letterBy: null, letterRead: null, ready: [], deadline: now + DEAL_MS, stageAt: now, win: null, why: null };
      log(s, '🏮 Nội Gián · ' + n + ' người · ' + MOLES[n] + ' nội gián');
      ev(s, { type: 'deal' });
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.ng = null; return E.again(s); }

    const leader = s => s.players[s.ng.lead].name;
    // the Chỉ Huy token moves to the next seat (players who left are skipped)
    function nextLead(s) { const g = s.ng; for (let k = 0; k < s.players.length; k++) { g.lead = (g.lead + 1) % s.players.length; if (!s.players[g.lead].gone) return; } }
    function fixLead(s) { const g = s.ng; if (s.players[g.lead] && !s.players[g.lead].gone) return; nextLead(s); }

    function toTeam(s, now) {
      const g = s.ng, o = opts(s);
      g.stage = 'team'; g.team = []; g.votes = {}; g.plays = {}; g.cards = []; g.stageAt = now;
      g.deadline = o.talkSec ? now + o.talkSec * 1000 : null;
      fillGone(s);
      ev(s, { type: 'lead', who: leader(s), mission: g.mission, rejects: g.rejects });
    }
    // too few players left to fill the team: those who left take the missing places (they play Thành by themselves)
    function fillGone(s) {
      const g = s.ng, short = g.sizes[g.mission] - live(s).length, gone = s.players.filter(p => p.gone).map(p => p.name);
      for (const n of gone) if (g.team.filter(t => gone.indexOf(t) >= 0).length < short && g.team.indexOf(n) < 0) g.team.push(n);
    }
    function propose(s, now) {
      const g = s.ng, o = opts(s);
      g.stage = 'vote'; g.votes = {}; g.stageAt = now;
      g.props.push({ m: g.mission, leader: leader(s), team: g.team.slice(), votes: null, ok: null, n: g.rejects + 1 });
      g.deadline = o.voteSec ? now + o.voteSec * 1000 : null;
      s.players.forEach(p => { if (p.gone) g.votes[p.name] = true; }); // players who left vote Theo by themselves
      log(s, '🧭 ' + leader(s) + ' chọn: ' + g.team.join(', '));
      ev(s, { type: 'propose', who: leader(s), team: g.team.slice(), mission: g.mission });
      if (allVoted(s)) reveal(s, now);
    }
    const allVoted = s => s.players.every(p => p.name in s.ng.votes);
    function reveal(s, now) {
      const g = s.ng, pr = g.props[g.props.length - 1];
      const yes = Object.keys(g.votes).filter(n => g.votes[n]).length, no = s.players.length - yes;
      pr.votes = Object.assign({}, g.votes); pr.ok = yes > no;
      g.stage = 'reveal'; g.stageAt = now; g.deadline = now + REVEAL_MS;
      if (pr.ok) g.rejects = 0; else g.rejects++;
      log(s, (pr.ok ? '✅ Đội được duyệt' : '❌ Đéo') + ' · Theo ' + yes + ' · Không ' + no);
      ev(s, { type: 'reveal', ok: pr.ok, yes, no, rejects: g.rejects, mission: g.mission, team: pr.team.slice() });
    }
    function afterReveal(s, now) {
      const g = s.ng, pr = g.props[g.props.length - 1];
      if (!pr.ok) {
        if (g.rejects >= 5) { finish(s, 'ng', 'reject'); return; }
        nextLead(s); toTeam(s, now); return;
      }
      const o = opts(s);
      g.stage = 'mission'; g.plays = {}; g.stageAt = now; g.deadline = o.voteSec ? now + o.voteSec * 1000 : null;
      g.team.forEach(n => { const p = byName(s, n); if (p && p.gone) g.plays[n] = 't'; });
      ev(s, { type: 'mission', team: g.team.slice(), mission: g.mission });
      if (g.team.every(n => g.plays[n])) toFlip(s, now);
    }
    // the cards turn over Thành first, Phá last (or second to last, a Thành after it), so the table holds its breath
    function suspense(c) {
      const t = c.filter(x => x === 't'), p = c.filter(x => x === 'p'), out = t.concat(p);
      if (p.length && t.length && rnd(2)) { out.splice(t.length - 1, 1); out.push('t'); }
      return out;
    }
    function toFlip(s, now) {
      const g = s.ng, fails = g.team.filter(n => g.plays[n] === 'p').length, ok = fails < (g.need2[g.mission] ? 2 : 1);
      g.cards = suspense(g.team.map(n => g.plays[n]));
      g.done[g.mission] = { ok, fails, team: g.team.slice(), leader: leader(s), plays: Object.assign({}, g.plays), tries: g.props.filter(p => p.m === g.mission).length };
      g.stage = 'flip'; g.stageAt = now; g.flipAt = now; g.deadline = now + flipMs(g.cards.length);
      log(s, (ok ? '🏯 Phi vụ ' + (g.mission + 1) + ' thành công' : '🔥 Phi vụ ' + (g.mission + 1) + ' thất bại') + (fails ? ' · ' + fails + ' Phá' : ''));
      ev(s, { type: 'flip', mission: g.mission, cards: g.cards.slice(), ok, fails });
    }
    function afterFlip(s, now) {
      const g = s.ng, m = g.mission;
      if (wins(g, 'nq') >= 3) { finish(s, 'nq', 'three'); return; }
      if (wins(g, 'ng') >= 3) { finish(s, 'ng', 'fail'); return; }
      g.mission++; nextLead(s);
      if (opts(s).letter && (m === 1 || m === 2) && targets(s, leader(s)).length) {
        g.stage = 'letter'; g.letterBy = leader(s); g.letterRead = null; g.stageAt = now; g.deadline = now + LETTER_MS; g.team = []; g.votes = {}; g.plays = {}; g.cards = [];
        log(s, '✉️ ' + g.letterBy + ' nhận Mật Thư');
        ev(s, { type: 'letter', who: g.letterBy, mission: g.mission });
        return;
      }
      toTeam(s, now);
    }
    // a letter reads anyone but yourself, once per player
    const targets = (s, by) => live(s).map(p => p.name).filter(n => n !== by && !s.ng.letters.some(l => l.who === n));
    function read(s, who, now) {
      const g = s.ng, l = { by: g.letterBy, who, side: g.roles[who], m: g.mission };
      g.letters.push(l); g.letterRead = who; g.stageAt = now; g.deadline = now + LETTER_SHOW;
      log(s, '✉️ ' + l.by + ' đọc mật thư về ' + who);
      ev(s, { type: 'read', by: l.by, who });
    }
    function finish(s, win, why) {
      const g = s.ng; g.stage = 'end'; g.deadline = null; g.win = win; g.why = why || null;
      s.phase = 'over'; s.winner = win;
      s.players.forEach(p => { p.place = win && g.roles[p.name] === win ? 1 : 2; });
      g.winners = s.players.filter(p => p.place === 1).map(p => p.name);
      log(s, win ? '🏆 ' + SIDE[win] + ' thắng' : '🛑 Ván dừng');
      ev(s, { type: 'gameover', winner: win, why: why || null, winners: g.winners.slice() });
    }

    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.ng, p = byName(s, name);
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
        if (leader(s) !== name) return 'Chỉ Chỉ Huy (' + leader(s) + ') chọn đội';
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
        if (g.stage !== 'mission') return 'Chưa tới lúc hành động';
        if (g.team.indexOf(name) < 0) return 'Bạn không ở trong đội';
        if (g.plays[name]) return 'Bạn đã nộp thẻ';
        const c = msg.card === 'p' ? 'p' : 't';
        if (c === 'p' && g.roles[name] !== 'ng') return 'Nghĩa Quân chỉ được chọn Thành';
        g.plays[name] = c; ev(s, { type: 'played', who: name });
        if (g.team.every(n => g.plays[n])) toFlip(s, now);
        return null;
      }
      if (msg.type === 'read') {
        if (g.stage !== 'letter' || g.letterRead) return 'Không có mật thư';
        if (g.letterBy !== name) return 'Mật thư của ' + g.letterBy;
        if (targets(s, name).indexOf(msg.who) < 0) return 'Không đọc được người này';
        read(s, msg.who, now); return null;
      }
      return 'Not a move';
    }

    /* ---------- clocks + bots ---------- */
    function tick(s, now) {
      const g = s.ng;
      if (s.phase !== 'play' || !g || !g.deadline || now < g.deadline) return false;
      if (g.stage === 'deal') { toTeam(s, now); return true; }
      if (g.stage === 'team') { // time's up: fill the team at random (the Chỉ Huy first) and send it
        const size = g.sizes[g.mission], L = leader(s);
        if (g.team.indexOf(L) < 0 && g.team.length < size) g.team.push(L);
        shuffle(live(s).map(p => p.name).filter(n => g.team.indexOf(n) < 0)).slice(0, size - g.team.length).forEach(n => g.team.push(n));
        log(s, '⏰ Hết giờ, đội được chọn ngẫu nhiên'); propose(s, now); return true;
      }
      if (g.stage === 'vote') { s.players.forEach(p => { if (!(p.name in g.votes)) g.votes[p.name] = true; }); reveal(s, now); return true; }
      if (g.stage === 'reveal') { afterReveal(s, now); return true; }
      if (g.stage === 'mission') { g.team.forEach(n => { if (!g.plays[n]) g.plays[n] = 't'; }); toFlip(s, now); return true; }
      if (g.stage === 'flip') { afterFlip(s, now); return true; }
      if (g.stage === 'letter') {
        if (!g.letterRead) { const l = targets(s, g.letterBy); if (l.length) { read(s, l[rnd(l.length)], now); return true; } }
        toTeam(s, now); return true;
      }
      return false;
    }
    const due = s => (s.phase === 'play' && s.ng && s.ng.deadline ? [s.ng.deadline] : []);
    function needed(s) {
      const g = s.ng; if (!g || s.phase !== 'play') return [];
      if (g.stage === 'deal') return live(s).map(p => p.name).filter(n => g.ready.indexOf(n) < 0);
      if (g.stage === 'team') return [leader(s)];
      if (g.stage === 'vote') return live(s).map(p => p.name).filter(n => !(n in g.votes));
      if (g.stage === 'mission') return g.team.filter(n => !g.plays[n]);
      if (g.stage === 'letter' && !g.letterRead) return [g.letterBy];
      return [];
    }
    // how suspicious n looks to `viewer` from the open record (and the viewer's own letters): a failed phi vụ splits its
    // Phá over the members the viewer cannot clear (themselves, a letter that said Nghĩa Quân); a clean one clears a bit;
    // the Chỉ Huy who sent a failed team and those who voted it through carry a little of it too
    function suspicion(s, n, viewer) {
      const g = s.ng;
      if (n === viewer) return -9;
      const read = g.letters.find(l => l.by === viewer && l.who === n);
      if (read) return read.side === 'ng' ? 9 : -9;
      const clear = x => x === viewer || g.letters.some(l => l.by === viewer && l.who === x && l.side === 'nq');
      let x = 0;
      g.done.forEach((d, m) => {
        if (!d) return;
        const pr = g.props.filter(p => p.m === m && p.ok).pop();
        if (d.team.indexOf(n) >= 0) {
          if (d.ok) x -= d.fails ? 0.1 : 0.35;
          else x += 2 * Math.min(1, d.fails / Math.max(1, d.team.filter(t => !clear(t)).length));
        } else if (!d.ok && pr) {
          if (pr.leader === n) x += 0.4;
          if (pr.votes && pr.votes[n]) x += 0.15;
        }
      });
      return x;
    }
    // a loyal bot's odds that each other player is a nội gián: every way to seat the nội gián that fits what this bot
    // knows (its own side, its letters, at least as many nội gián on a failed team as there were Phá), weighted by how
    // likely the record is (a nội gián on a team mostly plays Phá)
    function moleOdds(s, viewer) {
      const g = s.ng, others = s.players.map(p => p.name).filter(n => n !== viewer), k = g.nMoles, out = {}, mine = g.letters.filter(l => l.by === viewer);
      let total = 0; others.forEach(n => { out[n] = 0; });
      const walk = (i, set) => {
        if (set.length === k) {
          let w = 1;
          for (const l of mine) if ((set.indexOf(l.who) >= 0) !== (l.side === 'ng')) return;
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
    function botMove(s, name) {
      const g = s.ng; if (!g || s.phase !== 'play') return null;
      const mole = g.roles[name] === 'ng';
      if (g.stage === 'deal') return g.ready.indexOf(name) < 0 ? { type: 'ready' } : null;
      if (g.stage === 'team') {
        if (leader(s) !== name) return null;
        const size = g.sizes[g.mission];
        if (g.team.length === size) return { type: 'propose' };
        if (g.team.length > size) return { type: 'pick', who: g.team[g.team.length - 1] };
        if (g.team.indexOf(name) < 0) return { type: 'pick', who: name };
        const rest = live(s).map(p => p.name).filter(n => g.team.indexOf(n) < 0);
        // a nội gián leader brings no second nội gián (two on one team is a giveaway) but the cleanest-looking loyal faces;
        // a loyal leader picks who looks cleanest to them
        const odds = mole ? null : moleOdds(s, name);
        const looks = n => { let x = 0; live(s).forEach(q => { if (g.roles[q.name] === 'nq') x += suspicion(s, n, q.name); }); return x; };
        const score = n => mole ? (g.roles[n] === 'ng' ? 5 : 0) + looks(n) * 0.2 + Math.random() * 0.5 : odds[n] + Math.random() * 0.08;
        rest.sort((a, b) => score(a) - score(b));
        return { type: 'pick', who: rest[0] };
      }
      if (g.stage === 'vote') {
        if (name in g.votes) return null;
        const hasMole = g.team.some(n => g.roles[n] === 'ng');
        if (g.rejects >= 4) return { type: 'vote', yes: !mole || hasMole };
        if (mole) return { type: 'vote', yes: hasMole ? Math.random() < 0.85 : Math.random() < 0.25 };
        // loyal: Không on any team with a suspect on it, or (once there is a history) a team they are not on
        // loyal: how many nội gián does this team carry, by my odds? Không when it is likely to carry one more than a team
        // I would pick myself (the cleanest faces, me in it)
        const odds = moleOdds(s, name), size = g.team.length;
        const risk = g.team.reduce((x, n) => x + odds[n], 0);
        const best = Object.keys(odds).sort((a, b) => odds[a] - odds[b]).slice(0, size).reduce((x, n) => x + odds[n], 0);
        if (g.rejects >= 3) return { type: 'vote', yes: risk < best + 0.6 };
        return { type: 'vote', yes: risk <= best + 0.15 || (g.mission === 0 && g.props.filter(p => p.m === 0).length < 2 && Math.random() < 0.6) };
      }
      if (g.stage === 'mission') {
        if (g.team.indexOf(name) < 0 || g.plays[name]) return null;
        if (!mole) return { type: 'play', card: 't' };
        const mates = g.team.filter(n => g.roles[n] === 'ng').length;
        return { type: 'play', card: Math.random() < (mates > 1 && !g.need2[g.mission] ? 0.55 : g.mission === 0 ? 0.6 : 0.85) ? 'p' : 't' };
      }
      if (g.stage === 'letter') {
        if (g.letterBy !== name || g.letterRead) return null;
        const l = targets(s, name).sort((a, b) => suspicion(s, b, name) - suspicion(s, a, name) + (Math.random() - 0.5));
        return l.length ? { type: 'read', who: l[0] } : null;
      }
      return null;
    }
    // a player who leaves keeps the seat but acts by themselves (Đã xem, Theo, Thành); the Chỉ Huy token skips them
    function kick(s, name) {
      const g = s.ng, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g || p.gone) return 'Cannot remove';
      p.gone = true; log(s, '🚪 ' + name + ' rời ván');
      const now = Date.now();
      if (!live(s).some(q => g.roles[q.name] === 'ng')) { finish(s, 'nq', 'empty'); return null; }
      if (!live(s).some(q => g.roles[q.name] === 'nq')) { finish(s, 'ng', 'empty'); return null; }
      if (g.stage === 'deal') { fixLead(s); if (live(s).every(q => g.ready.indexOf(q.name) >= 0)) toTeam(s, now); }
      else if (g.stage === 'team') { g.team = g.team.filter(n => n !== name); if (leader(s) === name) { fixLead(s); toTeam(s, now); } else fillGone(s); }
      else if (g.stage === 'vote') { if (!(name in g.votes)) g.votes[name] = true; if (allVoted(s)) reveal(s, now); }
      else if (g.stage === 'mission') { if (g.team.indexOf(name) >= 0 && !g.plays[name]) g.plays[name] = 't'; if (g.team.every(n => g.plays[n])) toFlip(s, now); }
      else if (g.stage === 'letter' && g.letterBy === name && !g.letterRead) { fixLead(s); toTeam(s, now); }
      else fixLead(s);
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.ng || { roles: {}, sizes: [], need2: [], done: [], team: [], votes: {}, plays: {}, cards: [], props: [], letters: [], ready: [] };
      const me = name ? byName(s, name) : null, o = opts(s), over = s.phase === 'over';
      const myRole = me && g.roles ? g.roles[me.name] || null : null;
      const st = g.stage;
      const lastProp = g.props.length ? g.props[g.props.length - 1] : null;
      return {
        gameId: 'noigian', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, alive: !p.gone, gone: !!p.gone, place: p.place, chips: 0, seat: i,
          role: over ? g.roles[p.name] : null,
          ready: (g.ready || []).indexOf(p.name) >= 0,
          voted: st === 'vote' ? p.name in g.votes : false,
          vote: st === 'reveal' && lastProp && lastProp.votes ? lastProp.votes[p.name] : null,
          played: st === 'mission' ? !!g.plays[p.name] : false,
          read: g.letters.some(l => l.who === p.name) })),
        stage: st || null, n: g.n || s.players.length, nMoles: g.nMoles || 0, sizes: g.sizes.slice(), need2: g.need2.slice(),
        mission: g.mission || 0, done: g.done.map(d => d ? { ok: d.ok, fails: d.fails, team: d.team.slice(), leader: d.leader, tries: d.tries, plays: over ? Object.assign({}, d.plays) : null } : null),
        leader: s.ng && s.players.length ? leader(s) : null, rejects: g.rejects || 0, team: g.team.slice(),
        myRole, mates: myRole === 'ng' ? Object.keys(g.roles).filter(n => g.roles[n] === 'ng' && n !== me.name) : [],
        myVote: me && st === 'vote' && me.name in g.votes ? g.votes[me.name] : null, myPlay: me && st === 'mission' ? g.plays[me.name] || null : null,
        onTeam: !!(me && g.team.indexOf(me.name) >= 0),
        nVoted: st === 'vote' ? Object.keys(g.votes).length : 0, nPlayed: st === 'mission' ? Object.keys(g.plays).length : 0,
        last: lastProp ? { leader: lastProp.leader, team: lastProp.team.slice(), ok: lastProp.ok, yes: lastProp.votes ? Object.keys(lastProp.votes).filter(n => lastProp.votes[n]).length : 0, n: lastProp.n, idx: g.props.length } : null,
        props: g.props.map(p => ({ m: p.m, leader: p.leader, team: p.team.slice(), ok: p.ok, n: p.n, votes: p.votes ? Object.assign({}, p.votes) : null })),
        cards: st === 'flip' ? g.cards.slice() : [], flipAgo: st === 'flip' ? now - g.flipAt : null,
        letterBy: st === 'letter' ? g.letterBy : null, letterRead: st === 'letter' ? g.letterRead : null,
        letterSide: st === 'letter' && g.letterRead && me && me.name === g.letterBy ? g.roles[g.letterRead] : null,
        letterTargets: st === 'letter' && !g.letterRead && me && me.name === g.letterBy ? targets(s, me.name) : [],
        letters: g.letters.map(l => ({ by: l.by, who: l.who, m: l.m, side: over || (me && l.by === me.name) ? l.side : null })),
        ms: g.deadline ? Math.max(0, g.deadline - now) : null,
        msTotal: st === 'deal' ? DEAL_MS : st === 'team' ? o.talkSec * 1000 : st === 'vote' || st === 'mission' ? o.voteSec * 1000 : st === 'reveal' ? REVEAL_MS : st === 'flip' ? flipMs(g.cards.length) : st === 'letter' ? (g.letterRead ? LETTER_SHOW : LETTER_MS) : 0,
        stageAgo: g.stageAt ? now - g.stageAt : 0,
        win: g.win || null, why: g.why || null, winners: g.winners || [], sideNames: SIDE,
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, MOLES, SIZES, SIDE, DEAL_MS, DONE_MS, REVEAL_MS, FLIP_LEAD, FLIP_STEP, FLIP_HOLD, LETTER_MS, LETTER_SHOW, flipMs,
      start, again, act, tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.NoiGian = make(root.Engine);
})(this);
