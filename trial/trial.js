/* Ván nháp: a practice round inside the real game (docs/TRIAL.md). ?trial=<game> opens a private room in this browser: the
   real engine and the real phone screen, bots in the other seats, and a coach that stops the game, lights up the thing it
   talks about and says what it means. Nothing reaches the server, nothing is recorded.
   One script per game: trial/<id>.js sets window.Trials.<id> = { bots, opts, setup, tips, bot, realtime, win, lose }.
   Time: engines read the clock through Date.now(), so every engine call runs on the room's own clock, which stands still
   while the coach talks; and nobody ever runs out of time on their own move. */
(function (root) {
  'use strict';
  const E = root.Engine, G = root.Games;
  if (!E || !G) return;
  root.Trials = root.Trials || {};
  const EN = () => !!(root.I18N && root.I18N.en);
  const tx = o => (typeof o === 'string' ? o : o ? (EN() ? o.en : o.vi) || '' : '');
  const W = { prev: { vi: 'Lùi', en: 'Back' }, next: { vi: 'Tiếp', en: 'Next' }, tap: { vi: 'Chạm vào chỗ sáng', en: 'Tap the lit spot' }, tag: { vi: 'Ván nháp', en: 'Practice' }, quit: { vi: 'Thoát', en: 'Leave' },
    win: { vi: 'Bạn thắng!', en: 'You win!' }, lose: { vi: 'Ván nháp xong', en: 'Practice over' }, real: { vi: 'Chơi thật', en: 'Play for real' }, redo: { vi: 'Chơi nháp lại', en: 'Practice again' }, home: { vi: 'Về trang chủ', en: 'All games' }, seen: { vi: 'Xem bàn', en: 'See the table' }, back: { vi: 'Về phòng', en: 'Back to the room' } };
  const BOTS = ['Mít', 'Huy', 'Emma', 'Tony', 'Út', 'Sơn', 'Thu', 'Toàn', 'Xuân', 'Joakim', 'Dauto', 'Nam'];
  const params = new URLSearchParams(location.search), game = params.get('trial') || '';
  let R = null;

  /* ---------- the room ---------- */
  const realNow = Date.now.bind(Date);
  function vnow() { return R.held ? R.heldAt : realNow() - R.lost; }
  function hold(on) { if (on === R.held) return; if (on) { R.heldAt = vnow(); R.held = true; } else { R.lost = realNow() - R.heldAt; R.held = false; } }
  // run engine code on the room's clock
  function on(f) { const t = vnow(), keep = Date.now; Date.now = () => t; try { return f(t); } finally { Date.now = keep; } }
  const script = () => root.Trials[game] || { tips: [] };
  function open(me, deliver) {
    const s = script(), S = E.newRoom();
    R = { S, me, deliver, lost: 0, held: false, heldAt: 0, wait: {}, ready: {}, seen: {}, tip: null, hist: [], prev: null, v: null, over: false, t0: realNow(), log: [] };
    const names = BOTS.filter(n => n.toLowerCase() !== me.toLowerCase()).slice(0, s.bots || 3);
    on(() => {
      E.claim(S, 'me', me); names.forEach((n, i) => E.claim(S, 'bot' + i, n)); S.host = me;
      G.setGame(S, game); if (s.opts) G.setOpts(S, s.opts, game);
      if (s.before) s.before(S, me, names);
      const err = G.start(S, names.concat(me)); if (err) { root.console.error('trial start', err); R.err = err; }
      if (s.setup) s.setup(S, me, names);
    });
    R.timer = setInterval(step, 120);
    send();
  }
  function send() {
    const S = R.S, v = on(t => G.view(S, R.me, t));
    Object.assign(v, { online: Object.keys(S.claims), bots: Object.keys(S.claims).filter(n => n !== R.me), room: 'NHAP', serverTime: realNow(), away: [], tvs: 0, turnIdle: null, lobbyIn: null, host: R.me, trial: true, backIn: null });
    R.prev = R.v; R.v = v; R.deliver({ type: 'state', view: v });
    setTimeout(coach, 30);
  }
  function step() {
    const S = R.S, s = script(); if (R.held || document.hidden) return;
    if (S.phase !== 'play') { if (!R.over) { R.over = true; send(); } return; }
    let changed = false;
    on(now => {
      const need = G.needed(S), mine = need.indexOf(R.me) >= 0;
      S.away = {}; if (s.realtime) Object.keys(S.claims).forEach(n => { if (n !== R.me) S.away[n] = true; });
      // my move never times out: the clocks only run while the game waits for somebody else (or plays an animation)
      if (!mine || s.realtime) changed = G.tick(S, now) || changed;
      if (S.phase !== 'play') return;
      const nd = G.needed(S).filter(n => n !== R.me);
      nd.forEach(n => { if (!R.wait[n]) R.wait[n] = now; });
      Object.keys(R.wait).forEach(n => { if (nd.indexOf(n) < 0) delete R.wait[n]; });
      for (const n of nd) {
        if (now < R.wait[n] + (s.pace || 1500)) continue;
        let m = s.bot ? s.bot(S, n, R.me) : null, err = m ? G.act(S, n, m, now) : 'none';
        if (err) { m = G.botMove(S, n); err = m ? G.act(S, n, m, now) : null; }
        if (err && G.id(S) === 'phao') G.act(S, n, { type: 'draw' }, now);
        R.wait[n] = now; if (m) { changed = true; break; }
      }
    });
    if (changed) send();
  }
  function handle(m) {
    if (!R || m.type === 'ping' || m.type === 'chat' || m.type === 'hold' || m.type === 'claim') return;
    if (m.type === 'react') { R.deliver({ type: 'react', name: R.me, e: m.e, id: realNow() + '' }); return; }
    if (m.type === 'again' || m.type === 'start' || m.type === 'admin' || m.type === 'release' || m.type === 'watch') { if (m.type === 'again') again(); return; }
    const err = on(t => G.act(R.S, R.me, m, t));
    if (err) R.deliver({ type: 'error', msg: err }); else R.log.push(m.type);
    send();
  }
  const again = () => location.reload();
  function link(role, cid, onMsg, onStatus) {
    // the tips call the bots by name, so somebody with a bot's name plays as Bạn / You
    const nm = String(cid || ''), taken = BOTS.slice(0, script().bots || 3).some(b => b.toLowerCase() === nm.toLowerCase());
    const me = !nm || taken ? (EN() ? 'You' : 'Bạn') : nm;
    onStatus('online'); setTimeout(() => open(me, m => onMsg(m)), 0);
    return { send(m) { handle(m); return true; }, close() { if (R) clearInterval(R.timer); } };
  }

  /* ---------- the coach ---------- */
  let box = null, ring = null, dim = null, poll = 0;
  const q = sel => { const l = sel ? Array.from(document.querySelectorAll(sel)) : []; return l.filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }); };
  const busy = v => !!v && (!!v.beat || v.stage === 'beat');
  function pickTip() {
    const v = R.v, tips = script().tips; R.soon = false;
    if (!v || v.phase !== 'play') return null;
    let blocked = false; // the ordered tips come one after another; the `any` ones whenever their moment comes
    for (let i = 0; i < tips.length; i++) {
      const t = tips[i], k = t.id || i; if (R.seen[k] || (blocked && !t.any)) continue;
      let ok = !busy(v) || !!t.during;
      if (ok && t.when) try { ok = !!t.when(v, R.prev, R); } catch (e) { ok = false; root.console.error('trial tip', k, e); }
      if (ok && (t.at || typeof t.do === 'string') && !q(t.at || t.do).length) ok = false;
      if (ok && t.after) { if (!R.ready[k]) R.ready[k] = realNow(); ok = realNow() - R.ready[k] >= t.after; if (!ok && !t.any) R.soon = true; } // let the reveal play out first
      if (ok) return { t, k };
      if (!t.any) blocked = true;
    }
    return null;
  }
  // the first words wait for the pictures on the screen (5 s at most): a tip about pebbles needs pebbles
  const painted = () => realNow() - R.t0 > 5000 || [...document.images].every(i => { if (i.complete) return true; const r = i.getBoundingClientRect(); return !r.width && !r.height || r.top > innerHeight || r.bottom < 0; });
  function coach() {
    if (!R || !R.v) return;
    if (R.v.phase === 'over') { finale(); return; }
    if (R.tip) { if (R.tip.t.until && check(R.tip.t.until)) done(); else place(); return; }
    if (!R.art) { if (!painted()) { hold(true); return; } R.art = true; hold(false); }
    const n = pickTip(); if (!n) return;
    R.tip = n; R.seen[n.k] = 1; if (!n.t.run) hold(true);
    draw();
  }
  const check = f => { try { return !!f(R.v, R.prev, R); } catch (e) { return false; } };
  function done() {
    const t = R.tip && R.tip.t;
    if (t && !t.do && !t.go && !t.run) R.hist.push({ t, k: R.tip.k, v: R.v }); else R.hist = []; // words only: Lùi can bring them back while nothing has moved
    R.tip = null; wipe(); hold(false);
    if (t && t.go) { on(() => t.go(R.S, R.me, R)); send(); }
    setTimeout(coach, t && t.then != null ? t.then : 60);
  }
  function back() {
    const h = R.hist.pop(); if (!h || !R.tip) return;
    delete R.seen[R.tip.k]; R.tip = { t: h.t, k: h.k }; draw();
  }
  // inside the waiting room (app.js openNhap) the page above closes this frame
  const framed = params.get('in') === '1' && root.parent !== root;
  function leave() { if (!framed) return false; root.parent.postMessage({ nhap: 'close' }, location.origin); return true; }
  function quit() { if (leave()) return; const room = params.get('from'); location.href = room ? '?room=' + encodeURIComponent(room) : './'; }
  function wipe() { if (box) box.remove(); if (ring) ring.remove(); if (dim) dim.remove(); box = ring = dim = null; document.body.classList.remove('tr-on'); }
  function draw() {
    wipe(); const t = R.tip.t, act = !!t.do, sel = t.at || (typeof t.do === 'string' ? t.do : '');
    R.tip.sel = sel; R.tip.also = t.also || (act && !/\.hc/.test(sel) ? '.hc.sel' : '');
    dim = document.createElement('div'); dim.className = 'tr-dim'; document.body.appendChild(dim); document.body.classList.add('tr-on');
    ring = document.createElement('div'); ring.className = 'tr-ring' + (act ? ' act' : ''); document.body.appendChild(ring);
    box = document.createElement('div'); box.className = 'tr-box'; box.setAttribute('role', 'dialog'); box.setAttribute('data-raw', '');
    const total = script().tips.length;
    box.innerHTML = '<div class="tr-txt">' + tx(t) + '</div><div class="tr-foot"><span class="tr-pg">' + Math.min(total, Object.keys(R.seen).length) + '/' + total + '</span>' +
      '<button class="tr-quit" data-tr="quit">' + tx(W.quit) + '</button><i></i>' + (R.hist.length && R.hist[R.hist.length - 1].v === R.v ? '<button class="btn sm ghost" data-tr="back">' + tx(W.prev) + '</button>' : '') +
      (act ? '<span class="tr-tap">' + tx(t.hint || W.tap) + '</span>' : '<button class="btn sm" data-tr="next">' + tx(t.btn || W.next) + '</button>') + '</div>';
    document.body.appendChild(box); place();
  }
  /* The light: one ring round everything `at` matches, and one more round each thing in `also` (the part the words mention but
     do not ask to tap; cards already picked count by themselves). One dark layer with holes, so the lit parts are the real screen. */
  // what the eye sees of an element: a card stops where the next one lies on it, and nothing reaches under the bar of buttons
  function seen(e) {
    const r = e.getBoundingClientRect(), o = { l: r.left, t: r.top, r: r.right, b: r.bottom };
    if (e.classList.contains('hc')) { const n = e.nextElementSibling, x = n && n.classList.contains('hc') ? n.getBoundingClientRect() : null; if (x && x.left > o.l + 8 && x.left < o.r && Math.abs(x.top - r.top) < r.height / 2) o.r = x.left; }
    const bar = !e.closest('.pk-act') && document.querySelector('.pk-act'), y = bar ? bar.getBoundingClientRect() : null;
    if (y && y.height && y.top > o.t + 12 && y.top < o.b) o.b = y.top;
    return o;
  }
  const pads = (o, p) => ({ l: Math.max(4, o.l - p), t: Math.max(4, o.t - p), r: Math.min(innerWidth - 4, o.r + p), b: Math.min(innerHeight - 4, o.b + p) });
  const hit = (a, b, g) => a.l < b.r + g && a.r > b.l - g && a.t < b.b + g && a.b > b.t - g;
  const join = (a, b) => ({ l: Math.min(a.l, b.l), t: Math.min(a.t, b.t), r: Math.max(a.r, b.r), b: Math.max(a.b, b.b) });
  function lights(main) {
    const out = [];
    q(R.tip.also).forEach(e => { let o = pads(seen(e), 4);
      if (main && hit(o, main, 0)) { // side by side: give way to the main ring; inside it: lit already
        const cut = [{ b: main.t - 3 }, { t: main.b + 3 }, { r: main.l - 3 }, { l: main.r + 3 }].map(c => Object.assign({}, o, c)).filter(c => c.r > c.l && c.b > c.t).sort((a, b) => (b.r - b.l) * (b.b - b.t) - (a.r - a.l) * (a.b - a.t))[0];
        if (!cut || (cut.r - cut.l) * (cut.b - cut.t) < .6 * (o.r - o.l) * (o.b - o.t)) return; o = cut;
      }
      if (o.r <= o.l || o.b <= o.t) return; for (let i = out.length; i--;) if (hit(o, out[i], 6)) o = join(o, out.splice(i, 1)[0]); out.push(o); });
    return out;
  }
  const put = (el, o) => { el.style.cssText = 'left:' + o.l + 'px;top:' + o.t + 'px;width:' + (o.r - o.l) + 'px;height:' + (o.b - o.t) + 'px'; };
  function shade(list) {
    const k = innerWidth + 'x' + innerHeight + JSON.stringify(list); if (dim.k === k) return; dim.k = k;
    dim.innerHTML = '<svg width="100%" height="100%"><mask id="tr-mask"><rect width="100%" height="100%" fill="#fff"/>' + list.map(o => '<rect x="' + o.l + '" y="' + o.t + '" width="' + (o.r - o.l) + '" height="' + (o.b - o.t) + '" rx="14" fill="#000"/>').join('') + '</mask><rect width="100%" height="100%" fill="rgb(14,3,6)" fill-opacity=".68" mask="url(#tr-mask)"/></svg>';
    dim.querySelectorAll('.tr-ring').forEach(x => x.remove());
    list.slice(ring.classList.contains('none') ? 0 : 1).forEach(o => { const e = document.createElement('div'); e.className = 'tr-ring also'; put(e, o); dim.appendChild(e); });
  }
  // the words go where there is room: never over the lit part, and over as little as possible of the other lights
  function place() {
    if (!R || !R.tip || !box) return;
    const els = q(R.tip.sel), vw = innerWidth, vh = innerHeight, m = 12, bw = Math.min(360, vw - 2 * m); box.style.width = bw + 'px';
    if (!els.length) { ring.style.cssText = 'left:50%;top:0;width:0;height:0'; ring.classList.add('none'); }
    else ring.classList.remove('none');
    let o = null;
    if (els.length) {
      const u = els.map(seen).reduce(join);
      if (u.t - 6 < 0 && u.b + 6 < 60 || u.t > vh - 40) { els[0].scrollIntoView({ block: 'center' }); return; }
      const full = els[0].getBoundingClientRect(); // mostly cut off by the bar below: bring all of it up, once per tip
      if (R.shown !== R.tip && full.height > 0 && full.height < vh * .5 && u.b - u.t < full.height * .7) { R.shown = R.tip; els[0].scrollIntoView({ block: 'center' }); return; }
      o = pads(u, 6); put(ring, o);
    }
    const more = lights(o); shade((o ? [o] : []).concat(more));
    const h = box.offsetHeight, gap = 14, clampX = x => Math.max(m, Math.min(vw - bw - m, x));
    let x = o ? clampX((o.l + o.r) / 2 - bw / 2) : (vw - bw) / 2, y = Math.max(m, (vh - h) / 2);
    const over = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
    const cost = yy => { const b = { l: x, t: yy, r: x + bw, b: yy + h }; return (o ? over(b, o) * 20 : 0) + more.reduce((n, a) => n + over(b, a), 0); };
    const tries = (o ? [o.b + gap, o.t - gap - h] : [y]).concat(more.reduce((l, a) => l.concat(a.b + gap, a.t - gap - h), []), [vh - h - m, m]).filter(yy => yy >= m && yy + h <= vh - m);
    if (tries.length) y = tries.reduce((a, b) => (cost(b) < cost(a) ? b : a));
    // no room above or below: beside it (a wide screen)
    if (o && over({ l: x, t: y, r: x + bw, b: y + h }, o)) {
      if (vw - o.r - gap - m >= 240) { box.style.width = Math.min(bw, vw - o.r - gap - m) + 'px'; x = o.r + gap; y = Math.max(m, Math.min(vh - box.offsetHeight - m, o.t)); }
      else if (o.l - gap - m >= 240) { const w = Math.min(bw, o.l - gap - m); box.style.width = w + 'px'; x = o.l - gap - w; y = Math.max(m, Math.min(vh - box.offsetHeight - m, o.t)); }
    }
    box.style.left = x + 'px'; box.style.top = y + 'px';
  }
  function finale() {
    if (R.fin) return; R.fin = true; wipe(); hold(false); clearInterval(R.timer);
    const v = R.v, s = script(), p = (v.players || []).find(x => x.name === R.me);
    const won = s.won ? s.won(v, R.me) : v.winner === R.me || (v.winners || []).indexOf(R.me) >= 0 || !!(p && p.place === 1);
    R.won = won;
    if (framed) root.parent.postMessage({ nhap: 'done', game }, location.origin);
    setTimeout(() => {
      const room = params.get('from');
      box = document.createElement('div'); box.className = 'tr-fin'; box.setAttribute('data-raw', '');
      box.innerHTML = '<div class="tr-fcard"><h3>' + tx(won ? W.win : W.lose) + '</h3><p>' + tx(won ? s.win : s.lose) + '</p><div class="tr-fbtns">' +
        (framed ? '<button class="btn" data-tr="quit">' + tx(W.back) + '</button>' : room ? '<a class="btn" href="?room=' + encodeURIComponent(room) + '">' + tx(W.back) + '</a>' : '<a class="btn" href="./?create=' + game + '">' + tx(W.real) + '</a>') +
        '<button class="btn ghost" data-tr="again">' + tx(W.redo) + '</button><button class="btn ghost" data-tr="look">' + tx(W.seen) + '</button></div></div>';
      document.body.appendChild(box); document.body.classList.add('tr-done');
    }, s.finaleMs || 3500);
  }

  // while the coach talks only the lit spot (when it asks for a tap) and the coach itself answer
  const inside = e => { const el = e.target; if (!el || !el.closest) return false; if (el.closest('.tr-box, .tr-fin')) return true; if (el.closest('[data-act=home], [data-act=sound]')) return true; if (!R || !R.tip) return !(R && (R.soon || !R.art)); const t = R.tip.t; if (!t.do) return false; if (t.free) return true; const sel = typeof t.do === 'string' ? t.do : t.at; if (el.closest(sel)) return true;
    // a map answers taps near a spot, not only on its dot: so a tap inside the lit frame counts too
    const c = e.changedTouches ? e.changedTouches[0] : e; return !!(el.closest('svg') || el.querySelector && el.querySelector('svg')) && q(sel).some(x => { const r = x.getBoundingClientRect(); return c.clientX >= r.left - 6 && c.clientX <= r.right + 6 && c.clientY >= r.top - 6 && c.clientY <= r.bottom + 6; }); };
  ['click', 'pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown'].forEach(k => document.addEventListener(k, e => {
    if (!R || !game) return;
    const b = e.target.closest && e.target.closest('[data-tr]');
    if (b) { if (k !== 'click') return; e.stopImmediatePropagation(); const a = b.dataset.tr; if (a === 'next') done(); else if (a === 'back') back(); else if (a === 'quit') quit(); else if (a === 'again') again(); else if (a === 'look') { box.remove(); box = null; } return; }
    if (!inside(e)) { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); if (k === 'click' && ring && ring.animate) ring.animate([{ transform: 'none' }, { transform: 'scale(1.05)' }, { transform: 'none' }], 260); return; }
    if (k === 'click' && R.tip && R.tip.t.do && !R.tip.t.until && !(e.target.closest('.tr-box')) && !e.target.closest('[data-act=home], [data-act=sound]')) setTimeout(done, 0);
  }, true));
  if (game) {
    addEventListener('resize', place); setInterval(coach, 250);
    document.documentElement.classList.add('trial');
  }
  root.Trial = { link, game, tag: () => tx(W.tag), room: () => R, has: k => !!(root.TRIALS || {})[k], leave, next: done, _on: on, _send: send };
})(this);
