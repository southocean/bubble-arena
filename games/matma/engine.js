/* Mật Mã — two teams, one 5×5 board of words, one-word clues (like Codenames). Pure state machine on the room (s.mm).
   Stages: teams (auto-balanced Đỏ/Xanh; anyone can swap side or claim Trùm; the host starts) → clue (the Trùm of the team
   on turn types ONE word + a number) → guess (teammates pick cards; any of them confirms Mở; own agent: keep going, up to
   number + 1; anything else ends the turn; the Sát thủ loses the game at once; Dừng after at least one guess) → … → end.
   The key: 9 agents for the team that starts, 8 for the other, 7 người qua đường, 1 sát thủ. First team to uncover all of
   its agents wins (even when the other team opened some of them). Optional clocks for the clue and for the guesses.
   Browser: window.MatMa = make(window.Engine, window.MatmaWords). Node: require(...)(E). */
(function (root) {
  'use strict';

  function make(E, W) {
    if (!W && typeof require === 'function') W = require('./words.js');
    const DEFAULTS = { clueSec: 0, guessSec: 0, packs: 'classic' }; // packs: one or more pack ids, comma-separated
    const TEAMS_MS = 90000;          // setting up the teams, then it starts on its own
    const TEAM = { r: 'Đỏ', b: 'Xanh' };
    const KEY = { r: 'Điệp viên Đỏ', b: 'Điệp viên Xanh', n: 'Người qua đường', k: 'Sát thủ' };
    const other = t => (t === 'r' ? 'b' : 'r');
    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.mmOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    // Vietnamese words: case, spaces and tone marks don't matter ("ngan hang" = "Ngân hàng")
    const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();
    const teamOf = (s, n) => (s.mm.teams.r.indexOf(n) >= 0 ? 'r' : s.mm.teams.b.indexOf(n) >= 0 ? 'b' : null);
    const left = (s, t) => s.mm.key.filter((k, i) => k === t && !s.mm.open[i]).length;
    // a lone player on a team is Trùm and guesser at once (after someone leaves)
    const canGuess = (s, n) => { const t = teamOf(s, n), m = s.mm; return !!t && t === m.turn && (m.boss[t] !== n || m.teams[t].length === 1); };

    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 4) return 'Cần ít nhất 4 người (2 đội, mỗi đội 2)';
      if (names.length > 12) return 'Mật Mã dành cho 4–12 người';
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(n => ({ name: n, chips: 0, alive: true, place: null, hand: [] }));
      const seat = E.dealRoles(s, 'matma', names, names.map((n, i) => (i < 2 ? 'boss' : 'op') + (i % 2 ? 'b' : 'r')), r => (r.indexOf('boss') ? 'op' : 'boss')); // the clue giver changes hands over the evening
      const teams = { r: [], b: [] }; ['boss', 'op'].forEach(k => shuffle(names.slice()).forEach(n => { if (seat[n].indexOf(k) === 0) teams[seat[n].slice(-1)].push(n); }));
      s.mm = { stage: 'teams', teams, boss: { r: teams.r[0], b: teams.b[0] }, deadline: Date.now() + TEAMS_MS,
        words: [], key: [], open: [], openBy: [], openWho: [], first: null, turn: null, clue: null, guesses: 0, picks: {}, clues: [], why: null, win: null };
      log(s, '🗝️ Mật Mã · ' + names.length + ' người · chia đội');
      ev(s, { type: 'teams' });
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.mm = null; return E.again(s); }

    function pickWords(s) {
      const used = s.mmUsed = s.mmUsed || [];
      // the chosen packs' words; topped up from Cổ điển if a small pick can't fill a board
      const ids = String(opts(s).packs || 'classic').split(',').filter(k => W.byId && W.byId[k]);
      let all = [...new Set([].concat(...(ids.length ? ids : ['classic']).map(k => (W.byId ? W.byId[k].words : W.WORDS))))];
      if (all.length < 40) all = [...new Set(all.concat(shuffle(W.WORDS.slice()).slice(0, 40 - all.length)))];
      let pool = all.filter(w => used.indexOf(w) < 0);
      if (pool.length < 25) { s.mmUsed = []; pool = all.slice(); }
      const out = shuffle(pool.slice()).slice(0, 25); s.mmUsed = s.mmUsed.concat(out);
      return out;
    }
    function deal(s, now) {
      const m = s.mm, first = Math.random() < 0.5 ? 'r' : 'b';
      m.words = pickWords(s);
      m.key = shuffle([].concat(Array(9).fill(first), Array(8).fill(other(first)), Array(7).fill('n'), ['k']));
      m.open = m.key.map(() => false); m.openBy = m.key.map(() => null); m.openWho = m.key.map(() => null);
      m.first = first; m.turn = first; m.clues = [];
      log(s, '🃏 Đội ' + TEAM[first] + ' đi trước (9 điệp viên) · Trùm: ' + m.boss.r + ' (Đỏ), ' + m.boss.b + ' (Xanh)');
      ev(s, { type: 'deal', first });
      toClue(s, now);
    }
    function toClue(s, now) {
      const m = s.mm, o = opts(s);
      m.stage = 'clue'; m.clue = null; m.guesses = 0; m.picks = {};
      m.deadline = o.clueSec ? now + o.clueSec * 1000 : null;
    }
    function endTurn(s, now, why) {
      const m = s.mm;
      if (m.clue) { const c = m.clues[m.clues.length - 1]; if (c) c.done = why || 'stop'; }
      m.turn = other(m.turn); ev(s, { type: 'turn', team: m.turn, why: why || null });
      toClue(s, now);
    }
    function finish(s, win, why) {
      const m = s.mm; m.stage = 'end'; m.deadline = null; m.win = win; m.why = why || null;
      s.phase = 'over'; s.winner = win;
      s.players.forEach(p => { p.place = win && teamOf(s, p.name) === win ? 1 : 2; });
      m.winners = s.players.filter(p => p.place === 1).map(p => p.name);
      log(s, win ? '🏆 Đội ' + TEAM[win] + ' thắng' + (why === 'kill' ? ' (đội kia gặp sát thủ)' : '') : '🛑 Ván dừng');
      ev(s, { type: 'gameover', winner: win, why: why || null, winners: m.winners.slice() });
    }
    function openCard(s, name, i, now) {
      const m = s.mm, t = m.turn, k = m.key[i];
      m.open[i] = true; m.openBy[i] = t; m.openWho[i] = name; m.guesses++; delete m.picks[i];
      const c = m.clues[m.clues.length - 1]; if (c) { c.got.push(i); (c.who = c.who || []).push(name); }
      log(s, (k === t ? '✅ ' : k === 'k' ? '💀 ' : '❌ ') + name + ' mở "' + m.words[i] + '": ' + KEY[k]);
      ev(s, { type: 'open', i, key: k, team: t, by: name });
      if (k === 'k') { finish(s, other(t), 'kill'); return; }
      if (!left(s, 'r') || !left(s, 'b')) { finish(s, !left(s, t) ? t : other(t), 'all'); return; }
      if (k !== t) { endTurn(s, now, k === 'n' ? 'miss' : 'wrong'); return; }
      const max = m.clue.n ? m.clue.n + 1 : 99; // 0 = "không giới hạn"
      if (m.guesses >= max) endTurn(s, now, 'max');
    }
    // the clue must be a word or two, and not a word still face down on the board (nor contain one)
    function badClue(s, word) {
      const w = norm(word); if (!w) return 'Gõ một từ gợi ý';
      if (w.split(' ').length > 2 || word.length > 20) return 'Gợi ý chỉ một từ (tối đa 2 tiếng)';
      const m = s.mm, pad = ' ' + w + ' ';
      for (let i = 0; i < 25; i++) {
        if (m.open[i]) continue;
        const b = norm(m.words[i]);
        if (b === w || pad.indexOf(' ' + b + ' ') >= 0 || (' ' + b + ' ').indexOf(pad) >= 0) return '"' + word + '" trùng với một từ trên bàn';
      }
      return null;
    }

    function act(s, name, msg, now) {
      now = now || Date.now();
      const m = s.mm, p = byName(s, name);
      if (!m || s.phase !== 'play') return 'Không có ván nào';
      if (!p) return 'Bạn không ở trong ván';
      const host = name === hostOf(s) || !s.players.some(q => q.name === hostOf(s));
      if (msg.type === 'endgame') { if (!host) return 'Chỉ chủ phòng (' + hostOf(s) + ') mới kết thúc được'; finish(s, null, 'host'); return null; }
      const t = teamOf(s, name);
      if (m.stage === 'teams') {
        if (msg.type === 'swap') {
          const o2 = other(t); m.teams[t] = m.teams[t].filter(n => n !== name); m.teams[o2].push(name);
          if (m.boss[t] === name) m.boss[t] = m.teams[t][0] || null;
          if (!m.boss[o2]) m.boss[o2] = name;
          ev(s, { type: 'swap', who: name, team: o2 }); return null;
        }
        if (msg.type === 'boss') { m.boss[t] = name; ev(s, { type: 'boss', who: name, team: t }); return null; }
        if (msg.type === 'shuffle') {
          if (!host) return 'Chỉ chủ phòng chia lại được';
          const all = shuffle(m.teams.r.concat(m.teams.b)); m.teams = { r: [], b: [] }; all.forEach((n, i) => m.teams[i % 2 ? 'b' : 'r'].push(n));
          m.boss = { r: m.teams.r[0], b: m.teams.b[0] }; ev(s, { type: 'shuffle' }); return null;
        }
        if (msg.type === 'go') {
          if (!host) return 'Chờ chủ phòng (' + hostOf(s) + ') bắt đầu';
          if (m.teams.r.length < 2 || m.teams.b.length < 2) return 'Mỗi đội cần ít nhất 2 người';
          deal(s, now); return null;
        }
        return 'Đang chia đội';
      }
      if (!t) return 'Bạn không ở đội nào';
      if (msg.type === 'clue') {
        if (m.stage !== 'clue') return 'Chưa tới lúc gợi ý';
        if (t !== m.turn || m.boss[t] !== name) return 'Chỉ Trùm đội ' + TEAM[m.turn] + ' gợi ý';
        const word = String(msg.word || '').replace(/\s+/g, ' ').trim(), n = Math.max(0, Math.min(9, Math.floor(+msg.n || 0)));
        const bad = badClue(s, word); if (bad) return bad;
        m.clue = { word, n, by: name, team: t }; m.clues.push({ team: t, word, n, by: name, got: [], who: [], done: null });
        m.stage = 'guess'; m.guesses = 0; m.picks = {};
        const o = opts(s); m.deadline = o.guessSec ? now + o.guessSec * 1000 : null;
        log(s, '💬 ' + name + ' (' + TEAM[t] + '): "' + word + '" · ' + (n || '∞'));
        ev(s, { type: 'clue', team: t, word, n, by: name });
        return null;
      }
      if (msg.type === 'pick' || msg.type === 'open' || msg.type === 'stop') {
        if (m.stage !== 'guess') return 'Chờ Trùm gợi ý';
        if (!canGuess(s, name)) return t !== m.turn ? 'Chưa tới lượt đội bạn' : 'Trùm không được đoán';
        if (msg.type === 'stop') { if (!m.guesses) return 'Đoán ít nhất một từ đã'; log(s, '✋ ' + name + ' dừng'); endTurn(s, now, 'stop'); return null; }
        const i = Math.floor(+msg.i);
        if (!(i >= 0 && i < 25) || m.open[i]) return 'Chọn một thẻ còn úp';
        if (msg.type === 'pick') { // a pin: tells the team "this one"; tap again to take it off
          const l = m.picks[i] || [], on = l.indexOf(name) < 0;
          m.picks[i] = on ? l.concat(name) : l.filter(n => n !== name); if (!m.picks[i].length) delete m.picks[i];
          ev(s, { type: 'pick', who: name, i, on }); return null; }
        openCard(s, name, i, now); return null;
      }
      return 'Not a move';
    }

    /* ---------- clocks + bots ---------- */
    function tick(s, now) {
      const m = s.mm;
      if (s.phase !== 'play' || !m || !m.deadline || now < m.deadline) return false;
      if (m.stage === 'teams') {
        if (m.teams.r.length >= 2 && m.teams.b.length >= 2) deal(s, now); else m.deadline = now + 30000;
        return true;
      }
      if (m.stage === 'clue') { log(s, '⏰ Trùm ' + TEAM[m.turn] + ' hết giờ, mất lượt'); m.clues.push({ team: m.turn, word: null, n: 0, by: m.boss[m.turn], got: [], who: [], done: 'time' }); m.clue = null; endTurn(s, now, 'time'); return true; }
      if (m.stage === 'guess') { log(s, '⏰ Đội ' + TEAM[m.turn] + ' hết giờ đoán'); endTurn(s, now, 'time'); return true; }
      return false;
    }
    const due = s => (s.phase === 'play' && s.mm && s.mm.deadline ? [s.mm.deadline] : []);
    function needed(s) {
      const m = s.mm; if (!m || s.phase !== 'play') return [];
      if (m.stage === 'teams') return [hostOf(s)].filter(n => byName(s, n));
      if (m.stage === 'clue') return [m.boss[m.turn]].filter(Boolean);
      if (m.stage === 'guess') return m.teams[m.turn].filter(n => canGuess(s, n));
      return [];
    }
    function botMove(s, name) {
      const m = s.mm; if (!m || s.phase !== 'play') return null;
      if (m.stage === 'teams') return name === hostOf(s) && m.teams.r.length >= 2 && m.teams.b.length >= 2 ? { type: 'go' } : null;
      if (m.stage === 'clue') {
        if (m.boss[m.turn] !== name) return null;
        const onBoard = m.words.map(norm), pool = W.WORDS.filter(w => onBoard.indexOf(norm(w)) < 0 && !badClue(s, w));
        return { type: 'clue', word: pool[rnd(pool.length)], n: 1 + rnd(Math.min(3, left(s, m.turn))) };
      }
      if (m.stage === 'guess' && canGuess(s, name)) {
        if (m.guesses && Math.random() < 0.25) return { type: 'stop' };
        const shut = m.key.map((k, i) => i).filter(i => !m.open[i]);
        const mine = shut.filter(i => m.key[i] === m.turn); // a bot "understands" the clue 55% of the time
        const list = Math.random() < 0.55 && mine.length ? mine : shut;
        return { type: 'open', i: list[rnd(list.length)] };
      }
      return null;
    }
    function kick(s, name) {
      const m = s.mm, p = byName(s, name);
      if (s.phase !== 'play' || !p || !m) return 'Cannot remove';
      const t = teamOf(s, name);
      s.players = s.players.filter(q => q !== p); Object.keys(m.picks).forEach(i => { m.picks[i] = m.picks[i].filter(n => n !== name); if (!m.picks[i].length) delete m.picks[i]; });
      if (t) {
        m.teams[t] = m.teams[t].filter(n => n !== name);
        if (m.boss[t] === name) m.boss[t] = m.teams[t][0] || null;
        log(s, '🚪 ' + name + ' rời ván');
        if (m.stage !== 'teams' && !m.teams[t].length) { finish(s, other(t), 'empty'); return null; }
      }
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const m = s.mm || { teams: { r: [], b: [] }, boss: {}, words: [], key: [], open: [], openBy: [], picks: {}, clues: [] };
      const me = name ? byName(s, name) : null, o = opts(s), over = s.phase === 'over';
      const myTeam = me && s.mm ? teamOf(s, me.name) : null, iAmBoss = !!(myTeam && m.boss[myTeam] === me.name);
      const seeKey = over || (iAmBoss && m.teams[myTeam].length > 1);
      const picks = {}; Object.keys(m.picks).forEach(i => { picks[i] = m.picks[i].slice(); });
      return {
        gameId: 'matma', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map(p => ({ name: p.name, alive: true, place: p.place, chips: 0, team: s.mm ? teamOf(s, p.name) : null })),
        stage: m.stage || null, teams: { r: m.teams.r.slice(), b: m.teams.b.slice() }, boss: Object.assign({}, m.boss),
        myTeam, iAmBoss, canGuess: !!(me && s.mm && m.stage === 'guess' && canGuess(s, me.name)),
        board: m.words.map((w, i) => ({ w, open: !!m.open[i], key: m.open[i] || seeKey ? m.key[i] : null, by: m.openBy[i], who: (m.openWho || [])[i] || null })),
        first: m.first, turn: m.turn, clue: m.clue, guesses: m.guesses || 0, guessMax: m.clue ? (m.clue.n ? m.clue.n + 1 : 0) : 0,
        picks, myPicks: me ? Object.keys(m.picks).filter(i => m.picks[i].indexOf(me.name) >= 0).map(Number) : [], clues: (m.clues || []).slice(),
        left: m.key.length ? { r: left(s, 'r'), b: left(s, 'b') } : null, total: m.first ? { r: m.first === 'r' ? 9 : 8, b: m.first === 'b' ? 9 : 8 } : null,
        ms: m.deadline ? Math.max(0, m.deadline - now) : null,
        msTotal: m.stage === 'teams' ? TEAMS_MS : m.stage === 'clue' ? o.clueSec * 1000 : m.stage === 'guess' ? o.guessSec * 1000 : 0,
        teamNames: TEAM, keyNames: KEY, win: m.win || null, why: m.why || null, winners: m.winners || [],
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, PACKS: W.PACKS, PACK_IDS: W.IDS, TEAM, KEY, TEAMS_MS, norm, start, again, act, tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.MatMa = make(root.Engine, root.MatmaWords);
})(this);
