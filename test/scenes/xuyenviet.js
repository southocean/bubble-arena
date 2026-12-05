/* Xuyên Việt harness rigs: a seeded game, then the bots play real moves until the moment we want.
   Nam is c0. ?n=5 seats five; ?map=eu / ?map=world plays Europe / the world. Helpers for shot steps: window.__xv.claim(name, routeId) etc. */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const q = new URLSearchParams(location.search);
  const NAMES = ['Nam', 'Mít', 'Erik', 'Linh', 'Huy'].slice(0, Math.max(2, Math.min(5, +q.get('n') || 4)));
  const XV = () => window.XuyenViet;
  const x = () => S.xv;
  function start(o, seed) {
    Math.random = seeded(seed || 7); S.gameId = 'xuyenviet'; claimAll(NAMES); S.xvOpts = Object.assign({ cars: 40, turnSec: 0 }, q.get('map') ? { map: q.get('map') } : {}, o || {}); Gm.start(S);
    x().turn = 1; // Mít goes first, Nam last: the bots play a whole round before Nam
  }
  function keepAll(stay) { NAMES.forEach(n => { if (x().offer[n]) Gm.act(S, n, { type: 'keep', ids: x().offer[n].slice(0, 2) }, Date.now()); }); if (!stay && x().stage === 'tickets') Gm.tick(S, x().deadline); }
  // bots play until pred() (Nam too, unless stopAtNam); a beat (the ✓ after the tickets, the final move) is ticked through
  function run(pred, max) {
    for (let i = 0; i < (max || 2000) && S.phase === 'play' && !pred(); i++) {
      const who = Gm.needed(S); if (!who.length) { if (x().deadline) { Gm.tick(S, x().deadline); continue; } break; }
      const m = Gm.botMove(S, who[0]); if (!m || Gm.act(S, who[0], m, Date.now())) break;
    }
  }
  const namTurn = () => x().stage === 'play' && x().order[x().turn] === 'Nam' && !x().drew && !x().offer.Nam;
  // mid-game: about 7 rounds played; Nam's turn, fresh
  function mid(o, seed, turns) {
    start(o, seed); keepAll(); run(() => x().turnNo >= (turns || 28) && namTurn());
    S.events = [];
  }
  const set = (n, h) => { x().hands[n] = Object.assign({ do: 0, cam: 0, vang: 0, luc: 0, lam: 0, tim: 0, trang: 0, den: 0, loco: 0 }, h); };
  const free = id => { delete x().owner[id]; };
  // Nam's hand and tickets for the decision shots (known, so the rows can tap a route he can pay for)
  function namHand() {
    set('Nam', { do: 2, cam: 1, vang: 3, luc: 2, lam: 0, tim: 1, trang: 4, den: 0, loco: 2 });
    if (x().map && x().map !== 'vn') return;   // the other maps: the hand only (the route and ticket ids below are Việt Nam's)
    ['r15', 'r4', 'r34a', 'r52'].forEach(free);   // Hà Nội–Hải Phòng (Lục 2), Lào Cai–Sơn La (xám 2), Quy Nhơn–Nha Trang (Đen 3), BMT–Nha Trang (Tím 2)
    x().tickets.Nam = ['t1', 't14', 't27']; x().done.Nam = { t14: x().turnNo };
  }
  const H = window.__xv = {
    act: (n, m) => F.act(n, m),
    claim: (n, r) => { const h = x().hands[n], R = XV().RT[r]; free(r); const c = R.color === 'xam' ? 'den' : R.color; h[c] = Math.max(h[c], R.len); x().turn = x().order.indexOf(n); x().drew = 0; x().offer[n] = null; return F.act(n, { type: 'build', r }); },
    // Erik takes the free route that hurts one of Nam's open tickets most (Nam's phone gets the block)
    blockNam: () => {
      const open = x().tickets.Nam.filter(t => !x().done.Nam[t]), N = XV()._need; let best = null, gain = 0;
      XV().ROUTES.forEach(r => { if (x().owner[r.id] || (r.twin && x().owner[r.twin])) return; const ex = {}; ex[r.id] = 'Erik';
        open.forEach(t => { const a = N(S, 'Nam', XV().TK[t]), b = N(S, 'Nam', XV().TK[t], ex), d = (b == null ? 99 : b) - (a == null ? 99 : a); if (a != null && d > gain) { gain = d; best = r.id; } }); });
      return best && H.claim('Erik', best);
    },
    // someone drops to 2 toa with a short route: the last round starts
    lastBy: n => { const r = XV().ROUTES.find(q => q.len === 1 && !x().owner[q.id] && !q.twin); x().cars[n] = 3; return H.claim(n, r.id); },
    // the phone's map zoomed on a point (x, y in map units)
    zoom: (zx, zy) => { window.XuyenVietUI._state.zoom = { x: zx, y: zy, k: 2.2 }; F.broadcast(); },
    // the others play their turns (real bot moves) until it is Nam's turn again
    toNam: () => { run(namTurn, 40); F.broadcast(); }
  };
  return {
    xvlobby: () => { claimAll(NAMES); S.gameId = 'xuyenviet'; S.events = []; },
    xvstart: () => { start(); NAMES.filter(n => n !== 'Nam' && n !== 'Mít').forEach(n => Gm.act(S, n, { type: 'keep', ids: x().offer[n].slice(0, 2) }, Date.now())); S.events = []; },
    xvstartclock: () => { start({ turnSec: 60 }); x().deadline = later(64000); S.events = []; },
    xvstartwait: () => { start(); Gm.act(S, 'Nam', { type: 'keep', ids: x().offer.Nam.slice() }, Date.now()); Gm.act(S, 'Erik', { type: 'keep', ids: x().offer.Erik.slice(0, 2) }, Date.now()); S.events = []; },
    xvturn: () => { mid(); namHand(); },
    // seven tickets in hand: the panel over the sea grows, never cuts
    xvturn7: () => { mid(); namHand(); x().tickets.Nam = ['t1', 't14', 't27', 't3', 't9', 't20', 't33']; },
    // one claim away from a ticket: Lạng Sơn–Hà Nội is Nam's, Hà Nội–Ninh Bình (Đỏ 2) finishes Lạng Sơn–Ninh Bình
    xvdone: () => { mid(); namHand(); const t = XV().TICKETS.find(q => (q.a === 'langson' && q.b === 'ninhbinh') || (q.b === 'langson' && q.a === 'ninhbinh')); x().owner.r11 = 'Nam'; free('r17a'); free('r17b'); x().tickets.Nam = ['t1', t.id, 't27']; x().done.Nam = {}; },
    // three Đầu Máy will be face up after Nam's draw: the row is dealt again
    xvredeal: () => { mid(); namHand(); x().row = ['loco', 'loco', 'do', 'cam', 'vang']; x().deck.push('loco'); S.events = []; },
    // 3 players: one side of Quy Nhơn – Nha Trang taken, the other side shut
    xvshut: () => { mid(); namHand(); x().owner.r34a = 'Mít'; delete x().owner.r34b; },
    xvturnclock: () => { mid({ turnSec: 60 }); namHand(); x().deadline = later(47000); },
    xvdrew: () => { mid(); namHand(); x().row[2] = 'loco'; Gm.act(S, 'Nam', { type: 'draw', from: 'deck' }, Date.now()); S.events = []; },
    xvtickets: () => { mid(); namHand(); Gm.act(S, 'Nam', { type: 'tickets' }, Date.now()); S.events = []; },
    xvwait: () => { mid(); namHand(); run(() => x().order[x().turn] === 'Erik'); S.events = []; },
    xvlast: () => { mid({}, 7, 60); namHand(); x().last = { by: 'Linh', left: 3 }; x().cars.Linh = 2; x().hist.push({ k: 'last', who: 'Linh', turn: x().turnNo - 1, cars: 2 }); },
    xvend: () => { start({ cars: 30 }, 11); keepAll(); run(() => S.phase !== 'play', 4000); F.lobbyIn = 30000; },
    xvend2: () => { start({ cars: 30 }, 5); keepAll(); run(() => S.phase !== 'play', 4000); F.lobbyIn = 30000; },
    // a fresh game for the recording: everyone (Nam too) is a bot
    // the last ticket choice is in: every seat shows ✓ for a beat before play starts (not ticked on here)
    xvkept: () => { start(); NAMES.filter(n => n !== 'Nam').forEach(n => Gm.act(S, n, { type: 'keep', ids: x().offer[n].slice(0, 2) }, Date.now())); Gm.act(S, 'Nam', { type: 'keep', ids: x().offer.Nam.slice() }, Date.now()); S.events = S.events.filter(e => e.type === 'allkept'); },
    // the very last turn is Nam's: his claim plays out on the board (stage fin) before the end screen
    xvfin: () => { mid(); namHand(); x().last = { by: 'Linh', left: 1 }; x().cars.Linh = 2; x().hist.push({ k: 'last', who: 'Linh', turn: x().turnNo - 1, cars: 2 }); },
    // the very last turn is Erik's (the big screen watches it)
    xvfinwait: () => { mid(); namHand(); run(() => x().order[x().turn] === 'Erik'); x().last = { by: 'Linh', left: 1 }; x().cars.Linh = 2; S.events = []; },
    xvrec: () => {
      start({ cars: 30, turnSec: 0 }, 9); S.events = [];
      // the beats run on the engine's clock (the Worker's alarm in a real room): tick them here
      setInterval(() => { const X2 = S.xv; if (S.phase === 'play' && X2 && X2.deadline && (X2.stage === 'fin' || X2.stage === 'tickets') && Date.now() >= X2.deadline && Gm.tick(S, Date.now())) F.broadcast(); }, 150);
    }
  };
});
