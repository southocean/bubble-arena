/* Ai Là Gián Điệp — the odd-one-out word game. Pure state machine on the shared room object (state in s.sp).
   Everyone gets the Dân thường word except the Gián điệp and, if on, one Mũ Trắng (nothing at all). The Gián điệp gets only
   the topic ("Đồ ăn", option `clue`: 'topic', since 23 Dec 2026: a close word gave the game away in one round) and is told
   what they are; with clue 'word' they get a close word, and option `know` 0 tells nobody which they are. A round: everyone describes their word out loud, one at a time (the phones point at the speaker, a
   short clock each) → everyone votes who to put out (tie: a revote between the tied; a second tie: nobody) → the one put
   out is turned over: their ROLE only, never their word (the words stay the same all game, and whoever is caught still
   gets a last guess at the Dân thường word: a Gián điệp who guesses it wins for the spies, a Mũ Trắng wins alone)
   → next round, until a side wins. The host picks a word pack (chủ đề) everyone knows; 'all' keeps the topic secret.
   Dân thường win when every Gián điệp and Mũ Trắng is out; the Gián điệp (with the Mũ Trắng) win once only one Dân
   thường is left. Browser: window.Spy = make(window.Engine, window.SpyWords). Node: require(...)(E). */
(function (root) {
  'use strict';

  function make(E, W) {
    if (!W && typeof require === 'function') W = require('./words.js');
    const DEFAULTS = { pack: 'all', spies: 0, blank: 0, spyGuess: 1, clue: 'topic', know: 1, descSec: 0, voteSec: 0 }; // 0 = no clock: a talking game, people take their time (the host may set one)
    const clk = (now, sec) => sec ? now + sec * 1000 : null;
    const SEE_MS = 30000;            // everyone looks at their word (or Đã xem)
    const OUT_MS = 7000;             // the reveal of who was put out
    const MIN_OUT_MS = 2500;         // everyone tapped Vòng sau: still let the card turn over
    const GUESS_MS = 30000;          // a Mũ Trắng put out guesses the word
    const ROLE = { civ: 'Dân thường', spy: 'Gián điệp', blank: 'Mũ Trắng' };
    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.spOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const topicOnly = s => (s.sp && s.sp.clue ? s.sp.clue : opts(s).clue) !== 'word';
    const alive = s => s.players.filter(p => p.alive);
    const spiesFor = (n, o) => o.spies || (n >= 7 ? 2 : 1);
    // Vietnamese answers: case, spaces and tone marks don't matter ("bun bo" = "Bún bò")
    const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();

    function pickPair(s) {
      const used = s.spUsed = s.spUsed || [];
      const key = p => p.a + '|' + p.b;
      const pk = opts(s).pack, all = W.ALL.filter(p => !pk || pk === 'all' || p.k === pk), src = all.length ? all : W.ALL;
      let pool = src.filter(p => used.indexOf(key(p)) < 0);
      if (!pool.length) { s.spUsed = used.filter(k => !src.some(p => key(p) === k)); pool = src.slice(); }
      const p = pool[rnd(pool.length)]; s.spUsed.push(key(p));
      const pair = Math.random() < 0.5 ? [p.a, p.b] : [p.b, p.a]; pair.theme = p.t; // either word of the pair can be the spies'
      return pair;
    }

    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s), o = opts(s);
      if (names.length < 4) return 'Cần ít nhất 4 người';
      if (names.length > 12) return 'Gián Điệp dành cho 4–12 người';
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(n => ({ name: n, chips: 0, alive: true, place: null, hand: [] }));
      const pair = pickPair(s), nSpy = Math.min(spiesFor(names.length, o), Math.floor((names.length - 1) / 2)), blank = o.blank && names.length >= 6 ? 1 : 0;
      const roles = E.dealRoles(s, 'spy', names, names.map((n, i) => (i < nSpy ? 'spy' : i < nSpy + blank ? 'blank' : 'civ'))), words = {};
      names.forEach(n => { words[n] = roles[n] === 'spy' ? (o.clue === 'word' ? pair[1] : null) : roles[n] === 'blank' ? null : pair[0]; });
      s.sp = { round: 0, stage: 'see', pair: pair.slice(), theme: pair.theme, clue: o.clue === 'word' ? 'word' : 'topic', roles, words, nSpy, blank, seen: [], order: shuffle(names.slice()), first: 0, turn: 0, spoken: [], deadline: null,
        votes: {}, revote: null, out: null, outs: [], guess: null, why: null };
      log(s, '🕵️ Ai Là Gián Điệp · ' + names.length + ' người · ' + nSpy + ' gián điệp' + (blank ? ' · 1 Mũ Trắng' : ''));
      ev(s, { type: 'deal' });
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.sp = null; return E.again(s); }

    /* The speaking order. Whoever has no word needs something to listen to first, so round 1 is a random order in which the
       Mũ Trắng sits in the second half and a Gián điệp who only knows the topic does not open; every order that fits is equally
       likely (moving a spy who would open to the back made the last speaker the spy half the time). From round 2 the same circle starts one living seat
       further each time, whoever that is: a skipped seat would point at the spy. */
    function setLine(s) {
      const t = s.sp, live = n => byName(s, n) && byName(s, n).alive;
      if (t.round === 1) {
        const n = t.order.length, half = Math.floor(n / 2);
        const ok = l => !(topicOnly(s) && t.roles[l[0]] === 'spy') && l.every((x, i) => t.roles[x] !== 'blank' || i >= half);
        for (let k = 0; k < 500; k++) { shuffle(t.order); if (ok(t.order)) break; }
        t.opener = t.order[0]; t.line = t.order.slice(); return;
      }
      let i = t.order.indexOf(t.opener);
      do i = (i + 1) % t.order.length; while (!live(t.order[i]));
      t.opener = t.order[i]; t.line = t.order.slice(i).concat(t.order.slice(0, i));
    }
    const speakers = s => { const t = s.sp; return (t.line || t.order).filter(n => byName(s, n) && byName(s, n).alive); };
    const speaker = s => speakers(s)[s.sp.turn] || null;

    function newRound(s, now) {
      const t = s.sp;
      t.round++; t.stage = 'desc'; t.turn = 0; t.spoken = []; t.votes = {}; t.revote = null; t.out = null; t.guess = null;
      setLine(s);
      t.deadline = clk(now, opts(s).descSec);
      ev(s, { type: 'round', round: t.round, speaker: speaker(s) });
    }
    function nextSpeaker(s, now, skipped) {
      const t = s.sp, who = speaker(s);
      if (who) { t.spoken.push(who); ev(s, { type: 'spoke', who, skipped: !!skipped }); }
      t.turn++;
      if (t.turn >= speakers(s).length) { openVote(s, now, null); return; }
      t.deadline = clk(now, opts(s).descSec);
      ev(s, { type: 'speaker', who: speaker(s) });
    }
    function openVote(s, now, tied) {
      const t = s.sp; t.stage = 'vote'; t.votes = {}; t.revote = tied; t.deadline = clk(now, tied && opts(s).voteSec ? Math.min(30, opts(s).voteSec) : opts(s).voteSec);
      ev(s, { type: 'vote', revote: tied ? tied.slice() : null });
    }
    const voters = s => alive(s).map(p => p.name);
    const canVote = (s, n, target) => { const t = s.sp, tp = byName(s, target); return !!(tp && tp.alive && target !== n && (!t.revote || t.revote.indexOf(target) >= 0)); };

    function tally(s, now) {
      const t = s.sp, count = {};
      Object.keys(t.votes).forEach(v => { const x = t.votes[v]; if (x) count[x] = (count[x] || 0) + 1; });
      const max = Math.max(0, ...Object.values(count)), top = Object.keys(count).filter(n => count[n] === max);
      const board = {}; Object.keys(t.votes).forEach(v => { const x = t.votes[v]; if (x) (board[x] = board[x] || []).push(v); });
      if (!max) { reveal(s, now, null, board, 'none'); return; }
      if (top.length > 1) {
        if (!t.revote) { ev(s, { type: 'tie', tied: top.slice(), board }); log(s, '⚖️ Hoà phiếu: ' + top.join(', ') + ' — bầu lại'); openVote(s, now, top); return; }
        reveal(s, now, null, board, 'tie'); return;
      }
      reveal(s, now, top[0], board, null);
    }
    function reveal(s, now, name, board, none) {
      const t = s.sp; t.stage = 'out'; t.deadline = now + OUT_MS; t.ready = []; t.outAt = now;
      if (!name) { t.out = { name: null, why: none, board }; log(s, '🤷 Không ai bị loại'); ev(s, { type: 'out', name: null, why: none }); return; }
      const p = byName(s, name); p.alive = false;
      const role = t.roles[name];
      t.out = { name, role, board, round: t.round }; // the role only: the word stays secret (the same words go on, and whoever is caught guesses it)
      (t.outs = t.outs || []).push({ name, role, round: t.round });
      log(s, '🚪 ' + name + ' bị loại: ' + ROLE[role]);
      ev(s, { type: 'out', name, role });
      if (role === 'blank' || (role === 'spy' && opts(s).spyGuess)) { t.stage = 'guess'; t.deadline = opts(s).descSec ? now + GUESS_MS : null; t.guess = { who: name, text: null, ok: null }; }
    }
    function winnerOf(s) {
      const t = s.sp, al = alive(s), n = r => al.filter(p => t.roles[p.name] === r).length;
      const civ = n('civ'), spy = n('spy'), blank = n('blank');
      if (!spy && !blank) return 'civ';
      if (civ <= 1) return spy ? 'spy' : 'blank'; // like Undercover: the hidden ones win once a single Dân thường is left
      return null;
    }
    function afterOut(s, now) {
      const w = winnerOf(s);
      if (w) finish(s, w); else newRound(s, now);
    }
    function finish(s, w, why) {
      const t = s.sp; t.stage = 'end'; t.deadline = null; t.why = why || null;
      s.phase = 'over'; s.winner = w; // a side: civ | spy | blank
      const side = n => t.roles[n] === 'blank' ? (w === 'spy' && why !== 'guess' ? 'spy' : 'blank') : t.roles[n];
      s.players.forEach(p => { p.place = side(p.name) === w ? 1 : 2; });
      t.winners = s.players.filter(p => p.place === 1).map(p => p.name);
      log(s, w === 'civ' ? '🏘️ Dân thường thắng' : w === 'spy' ? '🕵️ Gián điệp thắng' : '🎩 Mũ Trắng thắng');
      ev(s, { type: 'gameover', winner: w, winners: t.winners.slice() });
    }

    function act(s, name, msg, now) {
      now = now || Date.now();
      const t = s.sp, p = byName(s, name);
      if (!t || s.phase !== 'play') return 'Không có ván nào';
      if (!p) return 'Bạn không ở trong ván';
      if (msg.type === 'endgame') {
        if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Chỉ chủ phòng (' + hostOf(s) + ') mới kết thúc được';
        finish(s, winnerOf(s) || 'none', 'host'); return null;
      }
      if (msg.type === 'seen') {
        if (t.stage !== 'see') return null;
        if (t.seen.indexOf(name) < 0) t.seen.push(name);
        ev(s, { type: 'seen', who: name });
        if (t.seen.length >= s.players.length) newRound(s, now);
        return null;
      }
      if (msg.type === 'next') { // the reveal: Vòng sau (everyone ready → on at once, after the card has turned)
        if (t.stage !== 'out') return null;
        if (t.ready.indexOf(name) < 0) t.ready.push(name);
        if (s.players.every(q => t.ready.indexOf(q.name) >= 0)) t.deadline = Math.min(t.deadline, Math.max(now, (t.outAt || now) + MIN_OUT_MS));
        return null;
      }
      if (!p.alive) return 'Bạn đã bị loại';
      if (msg.type === 'done') {
        if (t.stage !== 'desc') return 'Chưa tới lượt tả';
        if (speaker(s) !== name) return 'Chưa tới lượt bạn';
        nextSpeaker(s, now); return null;
      }
      if (msg.type === 'vote') {
        if (t.stage !== 'vote') return 'Chưa tới lúc bỏ phiếu';
        if (msg.target === name) return 'Không bỏ phiếu cho mình được';
        if (msg.target && !canVote(s, name, msg.target)) return t.revote ? 'Bầu lại chỉ giữa ' + t.revote.join(', ') : 'Không bỏ phiếu cho người này được';
        t.votes[name] = msg.target || null;
        ev(s, { type: 'voted', who: name });
        if (voters(s).every(n => n in t.votes)) tally(s, now);
        return null;
      }
      if (msg.type === 'unvote') { if (t.stage === 'vote') delete t.votes[name]; return null; }
      return 'Not a move';
    }
    function guessAct(s, name, msg, now) { // the Mũ Trắng who is out guesses (they are not alive any more, so this sits apart)
      const t = s.sp;
      if (!t || t.stage !== 'guess' || !t.guess || t.guess.who !== name) return 'Không phải lúc đoán';
      const txt = String(msg.text || '').slice(0, 40).trim(); if (!txt) return 'Gõ từ bạn đoán';
      t.guess.text = txt; t.guess.ok = norm(txt) === norm(t.pair[0]);
      log(s, (t.roles[name] === 'spy' ? '🕵️ ' : '🎩 ') + name + ' đoán "' + txt + '": ' + (t.guess.ok ? 'đúng!' : 'sai'));
      ev(s, { type: 'guess', who: name, text: txt, ok: t.guess.ok });
      if (t.guess.ok) { finish(s, t.roles[name] === 'spy' ? 'spy' : 'blank', 'guess'); return null; }
      t.stage = 'out'; t.deadline = now + 3500; t.ready = []; t.outAt = now - OUT_MS + 3500;
      return null;
    }

    /* ---------- clocks + bots ---------- */
    function tick(s, now) {
      if (s.phase !== 'play' || !s.sp || !s.sp.deadline || now < s.sp.deadline) return false;
      const t = s.sp;
      if (t.stage === 'see') { newRound(s, now); return true; }
      if (t.stage === 'desc') { nextSpeaker(s, now, true); return true; }
      if (t.stage === 'vote') { tally(s, now); return true; }
      if (t.stage === 'guess') { t.guess.ok = false; ev(s, { type: 'guess', who: t.guess.who, text: null, ok: false }); t.stage = 'out'; t.deadline = now + 2500; t.ready = []; t.outAt = now - OUT_MS + 2500; return true; }
      if (t.stage === 'out') { afterOut(s, now); return true; }
      return false;
    }
    const due = s => (s.phase === 'play' && s.sp && s.sp.deadline ? [s.sp.deadline] : []);
    function needed(s) {
      const t = s.sp; if (!t || s.phase !== 'play') return [];
      if (t.stage === 'see') return s.players.filter(p => t.seen.indexOf(p.name) < 0).map(p => p.name);
      if (t.stage === 'desc') return [speaker(s)].filter(Boolean);
      if (t.stage === 'vote') return voters(s).filter(n => !(n in t.votes));
      if (t.stage === 'guess') return [t.guess.who];
      if (t.stage === 'out') return s.players.filter(p => (t.ready || []).indexOf(p.name) < 0).map(p => p.name);
      return [];
    }
    function botMove(s, name) {
      const t = s.sp; if (!t || s.phase !== 'play') return null;
      if (t.stage === 'see') return t.seen.indexOf(name) < 0 ? { type: 'seen' } : null;
      if (t.stage === 'out') return (t.ready || []).indexOf(name) < 0 ? { type: 'next' } : null;
      if (t.stage === 'desc') return speaker(s) === name ? { type: 'done' } : null;
      if (t.stage === 'guess') { if (t.guess.who !== name) return null; const near = W.ALL.filter(p => p.k === (W.ALL.find(q => q.a === t.pair[0] || q.b === t.pair[0]) || {}).k).map(p => p.a); return { type: 'guess', text: Math.random() < 0.25 ? t.pair[0] : near[rnd(near.length)] || t.theme }; }
      if (t.stage === 'vote' && !(name in t.votes)) {
        const opts2 = alive(s).map(p => p.name).filter(n => canVote(s, name, n));
        const mine = t.roles[name], pref = opts2.filter(n => mine === 'spy' ? t.roles[n] === 'civ' : true);
        const list = pref.length ? pref : opts2;
        return { type: 'vote', target: list.length ? list[rnd(list.length)] : null };
      }
      return null;
    }
    function kick(s, name) {
      const p = byName(s, name), t = s.sp;
      if (s.phase !== 'play' || !p) return 'Cannot remove';
      if (t.stage === 'desc') { const i = speakers(s).indexOf(name); if (i >= 0 && i < t.turn) t.turn--; } // the speaker leaves: the next one slides into this slot
      s.players = s.players.filter(q => q !== p); t.order = t.order.filter(n => n !== name);
      t.seen = t.seen.filter(n => n !== name); delete t.votes[name];
      Object.keys(t.votes).forEach(v => { if (t.votes[v] === name) delete t.votes[v]; });
      log(s, '🚪 ' + name + ' rời ván');
      const w = winnerOf(s); if (w) { finish(s, w); return null; }
      if (t.stage === 'desc' && t.turn >= speakers(s).length) openVote(s, Date.now(), null);
      else if (t.stage === 'vote' && voters(s).every(n => n in t.votes)) tally(s, Date.now());
      else if (t.stage === 'see' && t.seen.length >= s.players.length) newRound(s, Date.now());
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const t = s.sp || {}, me = name ? byName(s, name) : null, o = opts(s), over = s.phase === 'over';
      const order = t.order ? speakers(s) : [];
      return {
        gameId: 'spy', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map(p => ({ name: p.name, alive: p.alive, place: p.place, chips: 0,
          seen: (t.seen || []).indexOf(p.name) >= 0, spoken: (t.spoken || []).indexOf(p.name) >= 0, voted: t.votes ? p.name in t.votes : false,
          role: over || !p.alive ? t.roles && t.roles[p.name] : null, word: over ? (t.words ? t.words[p.name] : null) : null })),
        round: t.round || 0, stage: t.stage || null, nSpy: t.nSpy || 0, blank: t.blank || 0,
        myWord: me && t.words ? t.words[me.name] : null, iAmBlank: !!(me && t.roles && t.roles[me.name] === 'blank'), know: !!o.know || topicOnly(s), topicOnly: topicOnly(s), hint: me && t.roles && t.roles[me.name] === 'spy' && topicOnly(s) ? t.theme || null : null, iAmSpy: !!(me && (o.know || topicOnly(s)) && t.roles && t.roles[me.name] === 'spy'),
        myRole: me && (over || !me.alive) && t.roles ? t.roles[me.name] : null,
        meAlive: !!(me && me.alive), order, speaker: t.stage === 'desc' ? speaker(s) : null, turn: t.turn || 0,
        myVote: me && t.votes ? (t.votes[me.name] !== undefined ? t.votes[me.name] : undefined) : undefined, revote: t.revote || null,
        nVoted: t.votes ? Object.keys(t.votes).length : 0, nVoters: t.stage === 'vote' ? voters(s).length : 0,
        out: t.out || null, ready: t.stage === 'out' ? (t.ready || []).slice() : [], outs: (t.outs || []).slice(), guess: t.guess || null,
        pair: over ? t.pair : null, theme: o.pack !== 'all' || over ? t.theme || null : null, pack: o.pack, roleNames: ROLE,
        ms: t.deadline ? Math.max(0, t.deadline - now) : null,
        total: t.stage === 'see' ? SEE_MS : t.stage === 'desc' ? o.descSec * 1000 : t.stage === 'vote' ? (t.revote ? Math.min(30, o.voteSec) : o.voteSec) * 1000 : t.stage === 'guess' ? GUESS_MS : OUT_MS,
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        last: t.stage === 'out' && !!winnerOf(s), // this vote decided it: the button leads to the result, not to a new round
        why: t.why || null, winners: t.winners || [],
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, ROLE, SEE_MS, OUT_MS, GUESS_MS, norm, start, again, act: (s, n, m, t) => (m && m.type === 'guess' ? guessAct(s, n, m, t || Date.now()) : act(s, n, m, t)), tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.Spy = make(root.Engine, root.SpyWords);
})(this);
