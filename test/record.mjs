// Record the big screen playing a short scripted round (headless Edge screencast → ffmpeg MP4).
// node test/record.mjs <out.mp4> [baseUrl]   (needs the static server on :5190 and ffmpeg on PATH or FFMPEG=…)
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';

const OUT = resolve(process.argv[2] || 'tv-demo.mp4');
// REC picks the recording: (default) Pháo big screen · swipe = Pháo phone zoom · pokertv / pokerphone = a poker hand · talatv / talaphone · samtv / samphone
const REC = process.env.REC || 'phao';
const PHONE_REC = /swipe|phone|online/.test(REC);
const SWIPE = REC === 'swipe';
const SCENE = { phao: 'tvdemo&host&code=DEMO', swipe: 'zoomfood&room=DEMO&cid=c0', pokertv: 'pkfresh6&host&code=DEMO', pokerphone: 'pkwait&room=DEMO&cid=c0',
  talatv: 'tlplay&host&code=DEMO', talaphone: 'tlplay&room=DEMO&cid=c0', samtv: 'smplay&host&code=DEMO', samphone: 'smplay&room=DEMO&cid=c0',
  tienlentv: 'tnplay&host&code=DEMO', tienlenphone: 'tnplay&room=DEMO&cid=c0', unotv: 'unplay&host&code=DEMO', unophone: 'unplay&room=DEMO&cid=c0', masoitv: 'msfastseer&host&code=DEMO', masoiphone: 'msplay&room=DEMO&cid=c0', masoiphonewolf: 'msfastwolf&room=DEMO&cid=c0', masoiphonenarr: 'msfastnarr&room=DEMO&cid=c0', masoiphonevill: 'msfastvill&room=DEMO&cid=c0', masoiphoneseer: 'msfastseer&room=DEMO&cid=c0', masoionline: 'msonline&live&room=DEMO&cid=c0', tranhketv: 'tkrec&host&code=DEMO', tranhkephone: 'tkrec&room=DEMO&cid=c0', tkcuttv: 'tkend&host&code=DEMO', tkcutphone: 'tkend&room=DEMO&cid=c0', baucuatv: 'bcrec&host&code=DEMO', baucuaphone: 'bcrec&room=DEMO&cid=c0', spytv: 'sprec&host&code=DEMO', spyphone: 'sprec&room=DEMO&cid=c0', matmatv: 'mmrec&host&code=DEMO', matmaphone: 'mmrec&room=DEMO&cid=c0', gianghotv: 'ghrec&host&code=DEMO', gianghophone: 'ghrec&room=DEMO&cid=c0', noigiantv: 'ngrec&host&code=DEMO', noigianphone: 'ngrec&room=DEMO&cid=c0', khanhoangtv: 'khrec&host&code=DEMO', khanhoangphone: 'khrec&room=DEMO&cid=c0', xuyenviettv: 'xvrec&host&code=DEMO', xuyenvietphone: 'xvrec&room=DEMO&cid=c0', lathinhtv: 'lhrec&host&code=DEMO', lathinhphone: 'lhrec&room=DEMO&cid=c0', baylatv: 'blrec&host&code=DEMO', baylaphone: 'blrec&room=DEMO&cid=c0', thoikhoitv: 'txrec&host&code=DEMO', thoikhoiphone: 'txrec&room=DEMO&cid=c0', daovangtv: 'dvrec&host&code=DEMO', daovangphone: 'dvrec&room=DEMO&cid=c0', chemgiotv: 'cgrec&host&code=DEMO', chemgiophone: 'cgrec&room=DEMO&cid=c0', bangmautv: 'bmrec&host&code=DEMO', bangmauphone: 'bmrec&room=DEMO&cid=c0', nhanhmattv: 'nmrec&host&code=DEMO', nhanhmatphone: 'nmrec&room=DEMO&cid=c0', canguatv: 'cnrec&host&code=DEMO', canguaphone: 'cnrec&room=DEMO&cid=c0', dongtamtv: 'dtrec&host&code=DEMO', dongtamphone: 'dtrec&room=DEMO&cid=c0', oanquantv: 'oqrec&host&code=DEMO', oanquanphone: 'oqrec&room=DEMO&cid=c0', duatrautv: 'dlrec&host&code=DEMO', duatrauphone: 'dlrec&room=DEMO&cid=c0', chongoctv: 'cqrec&host&code=DEMO', chongocphone: 'cqrec&room=DEMO&cid=c0', typhutv: 'tprec&host&code=DEMO', typhuphone: 'tprec&room=DEMO&cid=c0', nhamatv: 'nhrec&host&code=DEMO', nhamaphone: 'nhrec&room=DEMO&cid=c0', tamquoctv: 'tqrec&host&code=DEMO', tamquocphone: 'tqrec&room=DEMO&cid=c0', nothantv: 'ntrec&host&code=DEMO', nothanphone: 'ntrec&room=DEMO&cid=c0' }[REC];
const BASE = (process.argv[3] || 'http://localhost:5190') + '/test/shots.html?scene=' + SCENE;
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const W = PHONE_REC ? 390 : 1600, H = PHONE_REC ? 844 : 900;
const wait = ms => new Promise(r => setTimeout(r, ms));

// [wait before (ms), what happens, page expression]
const F = 'window.__fake';
// a finger in the page: pointer events along a path, ~60 per second, easing like a real flick
const drag = (x0, y0, x1, y1, ms) => `(() => { const n = Math.round(${ms} / 16), el = document.elementFromPoint(${x0}, ${y0}), o = { bubbles: true, pointerId: 9 };
  el.dispatchEvent(new PointerEvent('pointerdown', Object.assign({ clientX: ${x0}, clientY: ${y0} }, o))); let i = 0;
  const t = setInterval(() => { i++; const k = Math.min(1, i / n), e = 1 - Math.pow(1 - k, 2), x = ${x0} + (${x1} - ${x0}) * e, y = ${y0} + (${y1} - ${y0}) * e;
    document.dispatchEvent(new PointerEvent('pointermove', Object.assign({ clientX: x, clientY: y }, o)));
    if (k >= 1) { clearInterval(t); document.dispatchEvent(new PointerEvent('pointerup', Object.assign({ clientX: x, clientY: y }, o))); } }, 16); })()`;
const SWIPE_STEPS = [
  [1200, 'open a card', `document.querySelectorAll('.in-fan')[2].click()`],
  [1300, 'slow drag left, finger follows', drag(300, 420, 120, 426, 900)],
  [1500, 'quick flick left', drag(290, 420, 200, 424, 140)],
  [1200, 'quick flick left', drag(290, 420, 200, 424, 140)],
  [1200, 'flick right (back)', drag(100, 420, 200, 418, 140)],
  [1200, 'half drag then let go: springs back', drag(260, 420, 200, 422, 500)],
  [1300, 'tap the next card peeking from the hand', `(() => { const r = document.querySelector('.zslot[data-k="1"]').getBoundingClientRect(); const x = Math.min(r.right - 20, 370), y = r.top + 30, el = document.elementFromPoint(x, y), o = { bubbles: true, pointerId: 9, clientX: x, clientY: y }; el.dispatchEvent(new PointerEvent('pointerdown', o)); document.dispatchEvent(new PointerEvent('pointerup', o)); })()`],
  [1300, 'arrow to the end of the hand', `document.querySelector('[data-act=znav][data-d="1"]').click()`],
  [900, 'drag down: back into the hand', drag(200, 380, 210, 560, 380)],
  [1500, 'end', '0']
];
// Poker: real moves through the engine; on the phone, Nam's own moves are taps on the buttons
const A = (n, t, to) => `${F}.act(${JSON.stringify(n)}, ${t === 'raise' ? `{ type: 'raise', to: ${to} }` : `{ type: '${t}' }`})`;
const R = (n, e) => `${F}.react(${JSON.stringify(n)}, '${e}')`;
const tap = sel => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (e) e.click(); else throw new Error('no ${sel.replace(/'/g, '')}'); })()`;
const POKER_TV = [
  [1500, 'Erik calls', A('Erik', 'call')], [1300, 'Huy raises to 60', A('Huy', 'raise', 60)], [1100, 'Thu folds', A('Thu', 'fold')], [1000, 'Linh folds', A('Linh', 'fold')],
  [1200, 'Nam calls', A('Nam', 'call')], [1100, 'Mít calls', A('Mít', 'call')], [1100, 'Erik calls → the flop; bets fly into the pot', A('Erik', 'call')],
  [2400, 'Nam checks', A('Nam', 'check')], [1200, 'Mít bets 150', A('Mít', 'raise', 150)], [800, 'Thu reacts', R('Thu', 'shock')], [900, 'Erik calls', A('Erik', 'call')],
  [1100, 'Huy folds', A('Huy', 'fold')], [1200, 'Nam calls → the turn', A('Nam', 'call')],
  [2400, 'Nam checks', A('Nam', 'check')], [1100, 'Mít checks', A('Mít', 'check')], [1400, 'Erik: ALL-IN', A('Erik', 'allin')],
  [2600, 'Nam calls', A('Nam', 'call')], [900, 'Linh reacts', R('Linh', 'fire')], [900, 'Mít folds → cards up, the river runs out slowly', A('Mít', 'fold')],
  [2000, 'reactions', R('Huy', 'laugh')], [7600, 'showdown: pot flies to Nam, Erik busts', R('Erik', 'cry')], [8500, 'next hand is dealt', '0'], [2500, 'end', '0']
];
const POKER_PHONE = [
  [1500, 'Erik raises to 60', A('Erik', 'raise', 60)], [1300, 'Nam peeks', tap('[data-act=pk-peek]')], [1300, 'Linh calls', A('Linh', 'call')],
  [1800, 'Nam: Call 50', tap('[data-act=pk-do][data-t=call]')], [1300, 'Mít calls → the flop', A('Mít', 'call')],
  [2200, 'Nam: Bet → sheet', tap('[data-act=pk-raise]')], [1200, 'Pot preset', tap('[data-act=pk-set]:nth-child(3)')], [1500, 'Bet', tap('[data-act=pk-raise-go]')],
  [1200, 'Mít folds', A('Mít', 'fold')], [1200, 'Erik calls', A('Erik', 'call')], [900, 'Erik reacts', R('Erik', 'sweat')], [900, 'Linh folds → the turn', A('Linh', 'fold')],
  [2200, 'Nam checks', tap('[data-act=pk-do][data-t=check]')], [1400, 'Erik checks → the river', A('Erik', 'check')],
  [2200, 'Nam: Bet → All-in', tap('[data-act=pk-raise]')], [1000, 'All-in preset', tap('[data-act=pk-set]:nth-child(4)')], [1300, 'Go', tap('[data-act=pk-raise-go]')],
  [2200, 'Erik calls → showdown, Nam wins', A('Erik', 'call')], [6500, 'result', '0'], [1000, 'end', '0']
];
// Tá Lả / Sâm: an autoplayer in the page — bots for everyone else, and on the phone recordings Nam's moves are taps on the buttons
const AUTOPLAY = `(() => { const F = window.__fake, G = window.Games, me = /cid=/.test(location.search) ? 'Nam' : null; let busy = false;
  const tapq = sel => { const e = document.querySelector(sel); if (e) e.click(); };
  setInterval(() => {
    if (busy) return; const S = F.S, t = S.tl || S.sm || S.tn || S.un; if (!t || S.phase !== 'play') return;
    if (S.sm && S.sm.step === 'sam') { S.players.forEach(p => { if (p.name !== me) F.act(p.name, { type: 'nosam' }); }); if (me) tapq('[data-act=sm-nosam]'); return; }
    const n = G.needed(S)[0]; if (!n) return;
    const m = G.botMove(S, n); if (!m) return;
    if (m.type === 'ready') { window.__resAt = window.__resAt || Date.now(); if (Date.now() - window.__resAt < 6500) return; } else window.__resAt = 0; // let the result be read
    if (n !== me) { F.act(n, m); return; }
    busy = true;
    if (m.type === 'ready') tapq('[data-act=tl-ready],[data-act=sm-ready],[data-act=tn-ready],[data-act=un-ready]');
    else if (S.un) {
      if (m.type === 'draw') tapq('[data-act=un-draw]'); else if (m.type === 'keep') tapq('[data-act=un-keep]'); else if (m.type === 'catch') tapq('[data-act=un-catch]');
      else if (S.un.drew) { tapq('[data-act=un-playdrawn]'); if (m.color) setTimeout(() => tapq('[data-act=un-color][data-col=' + m.color + ']'), 900); }
      else {
        const go = () => { tapq('.hc[data-c="' + m.card + '"]'); setTimeout(() => tapq('[data-act=un-play]'), 700); if (m.color) setTimeout(() => tapq('[data-act=un-color][data-col=' + m.color + ']'), 1500); };
        if (m.uno) { tapq('[data-act=un-uno]'); setTimeout(go, 500); } else go();
      }
    }
    else if (S.tl) {
      if (m.type === 'eat') tapq('[data-act=tl-eat]'); else if (m.type === 'draw') tapq('[data-act=tl-draw]'); else if (m.type === 'u') tapq('[data-act=tl-u]');
      else if (m.type === 'ha') tapq('[data-act=tl-ha]');
      else if (m.type === 'gui') { tapq('.hc[data-c="' + m.card + '"]'); setTimeout(() => tapq('[data-act=tl-gui]'), 800); }
      else { tapq('.hc[data-c="' + m.card + '"]'); setTimeout(() => tapq('[data-act=tl-throw]'), 800); }
    }
    else { const pre = S.tn ? 'tn' : 'sm'; if (m.type === 'pass') tapq('[data-act=' + pre + '-pass]');
    else { m.cards.forEach((c, i) => setTimeout(() => tapq('.hc[data-c="' + c + '"]'), i * 260)); setTimeout(() => tapq('[data-act=' + pre + '-play]'), m.cards.length * 260 + 700); } }
    setTimeout(() => { busy = false; }, 2000);
  }, ${'${PACE}'}); })()`;
const PACE = 1300;
const autoSteps = (ms, reacts) => [[600, 'autoplay', AUTOPLAY.replace('${PACE}', PACE)]].concat(reacts || [], [[ms, 'end', '0']]);
// Ma Sói: Nam narrates (on the phone recording his moves are taps on the narrator's buttons), the bots play; the morning strip gets time to play out
const MS_AUTO = `(() => { window.__errs = []; window.addEventListener('error', e => window.__errs.push(e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno)); const F = window.__fake, G = window.Games; let me = null; setTimeout(() => { if (F.S.ms && F.S.ms.narrator === 'Nam') me = 'Nam'; }, 300); let busy = false, waitTo = 0, pinDay = -1;
  const tapq = sel => { const e = document.querySelector(sel); if (e) e.click(); return !!e; };
  setInterval(() => { try {
    const S = F.S, t = S.ms; if (busy || !t || S.phase !== 'play' || Date.now() < waitTo) return;
    const need = G.needed(S); let n = null, m = null;
    for (const x of need) { const y = G.botMove(S, x); if (y) { n = x; m = y; break; } }
    if (t.stage === 'day' && pinDay !== t.day) { pinDay = t.day; const al = S.players.filter(p => p.alive && p.name !== t.narrator).map(p => p.name); // the bots pin suspicions
      al.forEach((a, i) => { if (i % 2 === 0 || Math.random() < .3) { const b = al[(i + 1 + Math.floor(Math.random() * (al.length - 1))) % al.length]; if (b !== a && a !== 'Nam') setTimeout(() => F.act(a, { type: 'pin', target: b, x: 15 + Math.random() * 70, y: 15 + Math.random() * 70 }), 400 + i * 500); } }); waitTo = Date.now() + 4500; return; }
    if (!m) return;
    if (n === 'Nam' && m.type === 'vote' && m.target !== '-' && document.querySelector('[data-act=ms-vsel]')) { // a player's phone: tap someone, change his mind, then 🔒 Chốt
      const other = S.players.find(p => p.alive && p.name !== 'Nam' && p.name !== m.target && document.querySelector('[data-act=ms-vsel][data-v="' + p.name + '"]'));
      busy = true; if (other) tapq('[data-act=ms-vsel][data-v="' + other.name + '"]');
      setTimeout(() => tapq('[data-act=ms-vsel][data-v="' + m.target + '"]'), other ? 1600 : 0);
      setTimeout(() => { if (!tapq('[data-act=ms-vote]')) F.act(n, m); busy = false; }, other ? 3400 : 1800); return; }
    if (n !== t.narrator) { F.act(n, m); return; }
    if (m.type === 'next') waitTo = Date.now() + ({ dawn: 1200, verdict: 4500, day: 1500, deal: 1500, vote: 1500 }[t.stage] || 1800);
    if (n !== me) { F.act(n, m); return; }
    busy = true;
    if (m.type === 'set' && m.key === 'heal') { if (!tapq('[data-act=ms-heal][data-v="' + (m.val ? 1 : 0) + '"]')) F.act(n, m); }
    else if (m.type === 'set') { if (!tapq('.ms-p[data-k=' + m.key + '][data-v="' + (m.val || '') + '"]')) F.act(n, m); }
    else if (m.type === 'next') tapq('[data-act=ms-next]');
    else F.act(n, m);
    setTimeout(() => { busy = false; }, 900);
  } catch (e) { window.__msErr = String(e && e.stack || e); busy = false; } }, 700); })()`;
const MS_OVER = 'window.__fake.S.phase === "over"';
// the game narrates (online): bots act at a human pace, each a few seconds into the stage; Nam's moves are real taps on the phone
const MSO_AUTO = `(() => { window.__errs = []; window.addEventListener('error', e => window.__errs.push(e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno)); const F = window.__fake, G = window.Games;
  const tap = sel => { const e = document.querySelector(sel); if (e) e.click(); return !!e; }; let key = '', at = 0, gap = {}, nam = 0, first = true, agreeAt = 0;
  const GAP = { deal: [2500, 6000], act: [2500, 9000], witch: [3000, 6000], hunter: [3000, 5000], day: [7000, 12000], vote: [2000, 7000], verdict: [4500, 7000] };
  setInterval(() => { try {
    const S = F.S, t = S.ms; if (!t || S.phase !== 'play') return;
    const k = t.stage + t.night + t.day; if (k !== key) { key = k; at = Date.now(); gap = {}; nam = 0; agreeAt = 0; }
    const el = Date.now() - at, g = GAP[t.stage] || [3000, 6000];
    G.needed(S).forEach(n => { if (n === 'Nam') return; if (gap[n] == null) gap[n] = g[0] + Math.random() * (g[1] - g[0]); if (el < gap[n]) return; const m = G.botMove(S, n); if (m && m.type === 'night' && m.key === 'bite' && G.needed(S).indexOf('Nam') >= 0) return; /* Nam's pack: he presses Cắn himself */ if (m) { F.act(n, m); gap[n] = el + 1500; } });
    if (G.needed(S).indexOf('Nam') < 0 || Date.now() < nam) return;
    const m = G.botMove(S, 'Nam'); if (!m) return;
    const wait = { deal: 3500, act: 4000, day: 9000, vote: 4500, verdict: 5000 }[t.stage] || 3000; if (el < wait) return;
    nam = Date.now() + 2500;
    if (m.type === 'ready') { tap('[data-act=ms-ready]'); return; }
    if (m.type === 'vready') { tap('[data-act=ms-vready]'); return; }
    if (m.type === 'sleep') { tap('[data-act=ms-sleep]'); return; }
    if (m.type === 'vote') { // the real phone flow: tap someone, change his mind, tap the one he wants, then 🔒 Chốt
      const sel = n => tap('[data-act=ms-vsel][data-v="' + n + '"]'), other = S.players.find(p => p.alive && p.name !== 'Nam' && p.name !== m.target);
      if (m.target === '-' || !sel(other ? other.name : m.target)) { F.act('Nam', m); return; }
      nam = Date.now() + 6000; setTimeout(() => sel(m.target), 1600); setTimeout(() => { if (!tap('[data-act=ms-vote]')) F.act('Nam', m); }, 3400); return; }
    if (m.type === 'night' && m.key === 'bite') { // the pack agrees: Cắn lights up and stays lit a few seconds, then a real tap
      if (!agreeAt) agreeAt = Date.now(); if (Date.now() - agreeAt < 3500) { nam = 0; return; } tap('[data-act=ms-bite]'); return; }
    if (m.type === 'night' && m.key === 'wolf') { // the first night Nam picks someone else first: the pack disagrees, then he follows Mít
      const mate = t.wp['Mít']; let want = m.val; if (first && mate) { first = false; want = S.players.find(p => p.alive && p.name !== mate && t.roles[p.name] !== 'wolf').name; }
      if (!tap('.ms-v[data-act=ms-night][data-k=wolf][data-v="' + want + '"]')) F.act('Nam', Object.assign({}, m, { val: want })); return; }
    F.act('Nam', m);
  } catch (e) { window.__msErr = String(e && e.stack || e); } }, 500); })()`;
// Tranh Kể: the bots play at a human pace; on the phone, Nam's moves are real taps (pick, type the clue, give, vote, ready)
const TK_AUTO = `(() => { window.__errs = []; window.addEventListener('error', e => window.__errs.push(e.message)); const F = window.__fake, G = window.Games, phone = !!document.querySelector('.pk-ph'); let busy = 0, last = {};
  const tap = sel => { const e = document.querySelector(sel); if (e) e.click(); return !!e; };
  const CL = ['Ngày xửa ngày xưa', 'Thương nhau củ ấu cũng tròn', 'Một mình', 'Đi đâu cũng nhớ quê nhà', 'Trăng tròn'];
  setInterval(() => { try { const S = F.S, t = S.tk; if (!t || S.phase !== 'play' || Date.now() < busy) return; if (t.stage !== last.stage) { last.stage = t.stage; t.stageAt = Date.now() + (t.stage === 'vote' ? t.table.length * 600 : 0); }
    const need = G.needed(S); if (!need.length) return;
    for (const n of need) { if (n === 'Nam' && (phone || true)) continue; const m = G.botMove(S, n); if (!m) continue; const gap = m.type === 'ready' ? 2500 : m.type === 'vote' ? 4500 : 3000; if (Date.now() - (t.stageAt || 0) < gap) continue; F.act(n, m); busy = Date.now() + 1400; return; }
    if (need.indexOf('Nam') < 0) return; const m = G.botMove(S, 'Nam'); if (!m) return;
    if (!phone) { if (Date.now() - (last.Nam || 0) > 1500) { last.Nam = Date.now(); F.act('Nam', m); } return; }
    busy = Date.now() + 1300;
    if (m.type === 'ready') { tap('[data-act=tk-ready]'); return; }
    if (m.type === 'tell') { if (!tap('.tk-card.sel')) { const c = document.querySelectorAll('.tk-grid .tk-card')[2]; if (c) c.click(); setTimeout(() => { const i = document.getElementById('tk-clue'); if (i) { i.value = CL[t.round % CL.length]; i.dispatchEvent(new Event('input', { bubbles: true })); } }, 500); setTimeout(() => tap('[data-act=tk-tell]'), 1100); } return; }
    if (m.type === 'pick') { const c = document.querySelectorAll('.tk-grid .tk-card[data-act=tk-pick]')[1]; if (c) c.click(); setTimeout(() => tap('[data-act=tk-give]'), 700); return; }
    if (m.type === 'vote') { const ok = document.querySelectorAll('.tk-slot[data-act=tk-vote]'); const want = [...ok].find(x => x.dataset.c === m.card) || ok[0]; if (want) want.click(); setTimeout(() => tap('[data-act=tk-cast]'), 800); return; }
  } catch (e) { window.__tkErr = String(e && e.stack || e); } }, 400); })()`;
// Bầu Cua · Gián Điệp · Mật Mã: bots at a human pace; on the phone Nam's moves are real taps
const NEW_AUTO = `(() => { window.__errs = []; window.addEventListener('error', e => window.__errs.push(e.message)); const F = window.__fake, G = window.Games, phone = !!document.querySelector('.pk-ph'); let busy = 0, stAt = 0, st = '', did = {};
  const tap = sel => { const e = document.querySelector(sel); if (e) e.click(); return !!e; };
  const spFix = (S, n, m) => { if (!m || S.gameId !== 'spy') return m; const t = S.sp;
    if (m.type === 'vote') { const want = t.round === 1 ? 'Linh' : 'Erik', alt = t.round === 1 ? 'Erik' : 'Mít'; return { type: 'vote', target: n === want ? alt : want }; }
    if (m.type === 'guess' && t.pair && m.text === t.pair[0]) return { type: 'guess', text: 'Bánh xèo' };
    return m; };
  const CLUES = ['Thiên nhiên', 'Gia đình', 'Mùa hè', 'Ẩm thực', 'Âm nhạc', 'Thể thao', 'Lịch sử', 'Du lịch', 'Tình yêu', 'Trường học', 'Thời tiết', 'Phương Đông'];
  setInterval(() => { try { const S = F.S, g = S.gameId, t = S[{ baucua: 'bc', spy: 'sp', matma: 'mm' }[g]]; if (!t || S.phase !== 'play') return;
    // Bầu Cua: the recording shows a double in round 2 and a triple in round 3 (the lightning), whatever the dice said
    if (g === 'baucua' && t.stage === 'roll' && t.dice && t.fixRound !== t.round) { t.fixRound = t.round; if (t.round === 2) t.dice = ['cua', 'cua', 'ga']; if (t.round === 3) t.dice = ['tom', 'tom', 'tom']; }
    if (Date.now() < busy) return;
    const key = t.stage + '|' + (t.round || 0) + '|' + (t.turn || '') + '|' + (t.clues ? t.clues.length : 0); if (key !== st) { st = key; stAt = Date.now(); did = {}; }
    const since = Date.now() - stAt, need = G.needed(S);
    const GAP = { baucua: { bet: 1500, show: 4200 }, spy: { see: 2500, desc: 3800, vote: 2600, out: 4200, guess: 4000 }, matma: { teams: 3500, clue: 3500, guess: 3200 } }[g][t.stage] || 3000;
    for (const n of need) {
      if (n === 'Nam') continue; if (since < GAP || did[n] && Date.now() - did[n] < GAP * 0.7) continue;
      let m = spFix(S, n, G.botMove(S, n)); if (!m) continue;
      if (g === 'matma' && m.type === 'clue') { F.act(n, { type: 'clue', word: CLUES[Math.floor(Math.random() * CLUES.length)], n: m.n }); if (S.mm.stage === 'clue') F.act(n, m); did[n] = Date.now(); busy = Date.now() + 900; return; }
      // Mật Mã: the team talks first: the guesser pins the card, a teammate pins it too, then it is flipped
      if (g === 'matma' && m.type === 'open') { const mate = S.mm.teams[S.mm.turn].find(x => x !== n && x !== S.mm.boss[S.mm.turn]);
        F.act(n, { type: 'pick', i: m.i }); if (mate && mate !== 'Nam') setTimeout(() => F.act(mate, { type: 'pick', i: m.i }), 700); setTimeout(() => F.act(n, m), 1600); did[n] = Date.now(); busy = Date.now() + 2400; return; }
      F.act(n, m); did[n] = Date.now(); busy = Date.now() + (g === 'baucua' ? 350 : 1100); return;
    }
    if (need.indexOf('Nam') < 0 || since < GAP) return; const m = spFix(S, 'Nam', G.botMove(S, 'Nam')); if (!m) return;
    if (!phone) { if (!did.Nam) { did.Nam = Date.now(); F.act('Nam', m); } return; }
    if (did.Nam && Date.now() - did.Nam < 2500) return; did.Nam = Date.now(); busy = Date.now() + 1200;
    if (g === 'baucua') {
      if (m.type === 'next') { tap('[data-act=bc-next]'); return; }
      const syms = ['cua', 'ga', 'tom', 'ca', 'bau', 'nai'], s1 = syms[(t.round * 2) % 6], s2 = syms[(t.round * 2 + 3) % 6];
      tap('[data-act=bc-chip][data-c="5"]'); setTimeout(() => tap('[data-act=bc-bet][data-sym=' + s1 + ']'), 400); setTimeout(() => tap('[data-act=bc-bet][data-sym=' + s1 + ']'), 800);
      setTimeout(() => tap('[data-act=bc-bet][data-sym=' + s2 + ']'), 1300); setTimeout(() => tap('[data-act=bc-done]'), 2300); busy = Date.now() + 2800; return;
    }
    if (g === 'spy') {
      if (m.type === 'seen') { tap('.sp-secret'); setTimeout(() => tap('.sp-secret'), 1800); setTimeout(() => tap('[data-act=sp-seen]'), 2400); busy = Date.now() + 3000; return; }
      if (m.type === 'done') { tap('[data-act=sp-done]'); return; }
      if (m.type === 'next') { tap('[data-act=sp-next]'); return; }
      if (m.type === 'vote') { const b = document.querySelector('[data-act=sp-vote][data-n="' + m.target + '"]') || document.querySelector('[data-act=sp-vote]'); if (b) b.click(); setTimeout(() => tap('[data-act=sp-cast]'), 900); return; }
      F.act('Nam', m); return;
    }
    if (g === 'matma') {
      if (m.type === 'go') { tap('[data-act=mm-go]'); return; }
      if (m.type === 'stop') { tap('[data-act=mm-stop]'); return; }
      if (m.type === 'open') { tap('[data-act=mm-pick][data-i="' + m.i + '"]'); setTimeout(() => tap('[data-act=mm-flip]'), 1400); busy = Date.now() + 2200; return; }
      F.act('Nam', m); return;
    }
  } catch (e) { window.__newErr = String(e && e.stack || e); } }, 300); })()`;
const GEN_AUTO = `(() => { window.__errs = []; window.addEventListener('error', e => window.__errs.push(e.message)); const F = window.__fake, G = window.Games, phone = !!document.querySelector('.pk-ph');
  const UI = { giangho: window.GiangHoUI, noigian: window.NoiGianUI, khanhoang: window.KhanHoangUI, xuyenviet: window.XuyenVietUI , lathinh: window.LatHinhUI , bayla: window.BayLaUI , thoikhoi: window.ThoiKhoiUI , daovang: window.DaoVangUI , chemgio: window.ChemGioUI , bangmau: window.BangMauUI , nhanhmat: window.NhanhMatUI , cangua: window.CaNguaUI , dongtam: window.DongTamUI , oanquan: window.OAnQuanUI , duatrau: window.DuaTrauUI , chongoc: window.ChoNgocUI , typhu: window.TyPhuUI , nhama: window.NhaMaUI , tamquoc: window.TamQuocUI , nothan: window.NoThanUI }[F.S.gameId] || {};
  const GAP = UI.recGap || 1600; let busy = 0;
  setInterval(() => { try { const S = F.S; if (S.phase !== 'play' || Date.now() < busy) return; const need = G.needed(S);
    if (!need.length) { if (G.tick && G.tick(S, Date.now())) F.broadcast(); return; } // an engine beat (the last ✓, the final move): let its deadline pass
    for (const n of need) { if (n === 'Nam' && phone) continue; const m = G.botMove(S, n); if (!m) continue; F.act(n, m); busy = Date.now() + (UI.recGapFor ? UI.recGapFor(S, m) : GAP); return; }
    if (phone && need.indexOf('Nam') >= 0) { const m = G.botMove(S, 'Nam'); if (!m) return; busy = Date.now() + Math.max(GAP + 600, UI.recGapFor ? UI.recGapFor(S, m) + 300 : 0);
      if (!(UI.recTap && UI.recTap(m, S))) F.act('Nam', m); }
  } catch (e) { window.__errs.push(String(e)); } }, 250); return 'ok'; })()`;
globalThis.GEN_REC = [[600, 'autoplay', GEN_AUTO], [600000, 'until', 'window.__fake.S.phase === "over"'], [20000, 'end', '0']];
globalThis.NEW_REC = [[600, 'autoplay', NEW_AUTO], [240000, 'until', 'window.__fake.S.phase === "over"'], [12000, 'end', '0']];
globalThis.TK_REC = [[600, 'autoplay', TK_AUTO], [230000, 'until', 'window.__fake.S.phase === "over"'], [18000, 'end', '0']];
globalThis.MS_TV = [[600, 'autoplay', MS_AUTO], [240000, 'until', MS_OVER], [9000, 'end', '0']];
globalThis.MSO_REC = [[600, 'autoplay', MSO_AUTO], [400000, 'until', MS_OVER], [9000, 'end', '0']];
globalThis.MS_FAST = [[600, 'autoplay', MS_AUTO], [240000, 'until', MS_OVER], [8000, 'end', '0']];
globalThis.MS_PHONE = [[600, 'autoplay', MS_AUTO], [5000, 'debug', 'JSON.stringify({ errs: window.__errs, err: window.__msErr || null, stage: window.__fake.S.ms && window.__fake.S.ms.stage, ready: window.__fake.S.ms && window.__fake.S.ms.ready.length })'], [90000, 'end', '0']];
globalThis.TALA_TV = autoSteps(62000, [[9000, 'reaction', R('Mít', 'shock')], [12000, 'reaction', R('Erik', 'laugh')]]);
globalThis.TALA_PHONE = autoSteps(72000, [[14000, 'reaction', R('Linh', 'fire')]]);
globalThis.SAM_TV = autoSteps(34000, [[8000, 'reaction', R('Linh', 'cool')], [10000, 'reaction', R('Nam', 'laugh')]]);
globalThis.SAM_PHONE = autoSteps(40000, [[12000, 'reaction', R('Erik', 'sweat')]]);
globalThis.TN_TV = autoSteps(100000, [[9000, 'reaction', R('Erik', 'shock')], [14000, 'reaction', R('Linh', 'laugh')]]);
globalThis.TN_PHONE = autoSteps(105000, [[12000, 'reaction', R('Mít', 'fire')]]);
globalThis.UN_TV = autoSteps(60000, [[8000, 'reaction', R('Mít', 'laugh')], [15000, 'reaction', R('Erik', 'shock')]]);
globalThis.UN_PHONE = autoSteps(65000, [[12000, 'reaction', R('Linh', 'cool')]]);
const STEPS = { swipe: SWIPE_STEPS, pokertv: POKER_TV, pokerphone: POKER_PHONE, talatv: globalThis.TALA_TV, talaphone: globalThis.TALA_PHONE, samtv: globalThis.SAM_TV, samphone: globalThis.SAM_PHONE, tienlentv: globalThis.TN_TV, tienlenphone: globalThis.TN_PHONE, unotv: globalThis.UN_TV, unophone: globalThis.UN_PHONE, masoitv: globalThis.MS_TV, masoiphone: globalThis.MS_PHONE, masoiphonewolf: globalThis.MS_FAST, masoiphonenarr: globalThis.MS_FAST, masoiphonevill: globalThis.MS_FAST, masoiphoneseer: globalThis.MS_FAST, masoionline: globalThis.MSO_REC, tranhketv: globalThis.TK_REC, tranhkephone: globalThis.TK_REC, tkcuttv: [[11000, 'end', '0']], tkcutphone: [[11000, 'end', '0']], baucuatv: globalThis.NEW_REC, baucuaphone: globalThis.NEW_REC, spytv: globalThis.NEW_REC, spyphone: globalThis.NEW_REC, matmatv: globalThis.NEW_REC, matmaphone: globalThis.NEW_REC, gianghotv: globalThis.GEN_REC, gianghophone: globalThis.GEN_REC, noigiantv: globalThis.GEN_REC, noigianphone: globalThis.GEN_REC, khanhoangtv: globalThis.GEN_REC, khanhoangphone: globalThis.GEN_REC, xuyenviettv: globalThis.GEN_REC, xuyenvietphone: globalThis.GEN_REC, lathinhtv: globalThis.GEN_REC, lathinhphone: globalThis.GEN_REC, baylatv: globalThis.GEN_REC, baylaphone: globalThis.GEN_REC, thoikhoitv: globalThis.GEN_REC, thoikhoiphone: globalThis.GEN_REC, daovangtv: globalThis.GEN_REC, daovangphone: globalThis.GEN_REC, chemgiotv: globalThis.GEN_REC, chemgiophone: globalThis.GEN_REC, bangmautv: globalThis.GEN_REC, bangmauphone: globalThis.GEN_REC, nhanhmattv: globalThis.GEN_REC, nhanhmatphone: globalThis.GEN_REC, canguatv: globalThis.GEN_REC, canguaphone: globalThis.GEN_REC, dongtamtv: globalThis.GEN_REC, dongtamphone: globalThis.GEN_REC, oanquantv: globalThis.GEN_REC, oanquanphone: globalThis.GEN_REC, duatrautv: globalThis.GEN_REC, duatrauphone: globalThis.GEN_REC, chongoctv: globalThis.GEN_REC, chongocphone: globalThis.GEN_REC, typhutv: globalThis.GEN_REC, typhuphone: globalThis.GEN_REC, nhamatv: globalThis.GEN_REC, nhamaphone: globalThis.GEN_REC, tamquoctv: globalThis.GEN_REC, tamquocphone: globalThis.GEN_REC, nothantv: globalThis.GEN_REC, nothanphone: globalThis.GEN_REC }[REC] || [
  [1500, 'Nam lifts a Trà Sữa', `${F}.holdT('Nam', 'trasua', 1)`],
  [800, '…and the second one', `${F}.holdT('Nam', 'trasua', 2)`],
  [1100, 'Nam plays the pair at Mít (flies from Nam’s seat)', `${F}.act('Nam', { type: 'play', ids: ${F}.ids('Nam', 'trasua', 2), target: 'Mít' })`],
  [1500, 'Linh: Đéo! (lands beside the pair)', `${F}.act('Linh', { type: 'nope' })`],
  [1500, 'Nam: Đéo! back', `${F}.act('Nam', { type: 'nope' })`],
  [4600, 'window closed: the two Đéo! tuck under the pair, which glows blue; Mít holds out the hand', `${F}.act('Mít', { type: 'present', order: ${F}.S.players[1].hand.map(c => c.id) })`],
  [1300, 'Nam reaches for a card', `${F}.act('Nam', { type: 'lift', i: 2 })`],
  [1000, 'Nam takes it', `${F}.act('Nam', { type: 'take', i: 2 })`],
  [1500, 'Nam lifts Tấn Công', `${F}.holdT('Nam', 'attack', 1)`],
  [900, 'Nam attacks: Mít owes 2 turns; the piles fly to the discard pile in order', `${F}.act('Nam', { type: 'play', ids: ${F}.ids('Nam', 'attack') })`],
  [6200, 'Mít lifts Trốn Tiết', `${F}.holdT('Mít', 'skip', 1)`],
  [900, 'Mít skips…', `${F}.act('Mít', { type: 'play', ids: ${F}.ids('Mít', 'skip') })`],
  [1400, 'Erik: Đéo!', `${F}.act('Erik', { type: 'nope' })`],
  [5400, 'window closed: CANCELLED, Mít still has to draw… a Pháo', `${F}.S.deck.unshift({ id: 4242, t: 'bomb' }); ${F}.act('Mít', { type: 'draw' })`],
  [7000, 'end', '0']
];

const port = +(process.env.REC_PORT || 9334); // set REC_PORT to run two recordings at once
const edge = spawn(EDGE, ['--headless=new', '--remote-debugging-port=' + port, '--disable-gpu', '--no-first-run', '--hide-scrollbars', '--user-data-dir=' + join(process.env.TEMP || '.', 'phao-rec-edge' + (process.env.REC_PORT || '')), 'about:blank'], { stdio: 'ignore' });
let wsUrl = null;
for (let i = 0; i < 50 && !wsUrl; i++) {
  await wait(200);
  try { const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); const pg = list.find(t => t.type === 'page'); if (pg) wsUrl = pg.webSocketDebuggerUrl; } catch (e) { /* not up yet */ }
}
if (!wsUrl) { console.error('Edge did not start'); edge.kill(); process.exit(1); }
const ws = new WebSocket(wsUrl);
await new Promise(r => { ws.onopen = r; });
let id = 0; const pending = new Map(); const frames = []; let lastFrame = 0;
const cdp = (method, params) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
  if (m.method === 'Page.screencastFrame') {
    frames.push({ t: m.params.metadata.timestamp, data: m.params.data }); lastFrame = Date.now();
    ws.send(JSON.stringify({ id: ++id, method: 'Page.screencastFrameAck', params: { sessionId: m.params.sessionId } }));
  }
};
await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Network.enable'); await cdp('Network.setCacheDisabled', { cacheDisabled: true });
await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: PHONE_REC ? 2 : 1, mobile: PHONE_REC });
const FILM_REC = /^tkcut/.test(REC); // the Dragon Gate film starts the moment the page renders: capture from the start
if (FILM_REC) await cdp('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: W * (PHONE_REC ? 2 : 1), maxHeight: H * (PHONE_REC ? 2 : 1), everyNthFrame: 1 });
await cdp('Page.navigate', { url: BASE });
await wait(FILM_REC ? 300 : 1800);
for (let i = 0; i < 60 && !FILM_REC; i++) { const r = await cdp('Runtime.evaluate', { expression: '!!(window.Games && window.__fake && window.__fake.S && window.__fake.S.gameId)' }); if (r.result && r.result.result && r.result.result.value) break; if (i === 10) await cdp('Page.reload', {}); await wait(500); } // a slow CDN script can hold the games back
// the fake room has no server clock: tick the engine so Đéo! windows close and turns move on
await cdp('Runtime.evaluate', { expression: `setInterval(() => { if ((window.Games || window.Engine).tick(${F}.S, Date.now())) ${F}.broadcast(); }, 200); localStorage.setItem('phao-sound', 'false'); document.getElementById('toasts').innerHTML = ''` });
if (!FILM_REC) await cdp('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: W * (PHONE_REC ? 2 : 1), maxHeight: H * (PHONE_REC ? 2 : 1), everyNthFrame: 1 });
// Edge sometimes stops sending screencast frames minutes into a long game (the page keeps running): restart the cast when it goes quiet
const CAST = { format: 'jpeg', quality: 88, maxWidth: W * (PHONE_REC ? 2 : 1), maxHeight: H * (PHONE_REC ? 2 : 1), everyNthFrame: 1 };
let recasts = 0; lastFrame = Date.now();
const castDog = setInterval(async () => { if (Date.now() - lastFrame < 3000) return; lastFrame = Date.now(); recasts++; await cdp('Page.stopScreencast'); await cdp('Page.startScreencast', CAST); }, 1000);
for (const [ms, what, expr] of STEPS) {
  if (what === 'until') { // poll until the expression is true (or ms runs out)
    const t0 = Date.now(); let ok = false;
    while (!ok && Date.now() - t0 < ms) { await wait(1000); const r = await cdp('Runtime.evaluate', { expression: expr }); ok = !!(r.result && r.result.result && r.result.result.value); }
    console.log((ok ? 'ok ' : 'WARN timeout ') + 'until ' + expr + ' after ' + Math.round((Date.now() - t0) / 1000) + 's'); continue;
  }
  await wait(ms);
  const r = await cdp('Runtime.evaluate', { expression: expr });
  const ex = r.result && r.result.exceptionDetails;
  console.log((ex ? 'WARN ' : 'ok ') + what + (ex ? ' ' + (ex.exception && ex.exception.description) : ''));
  if (what === 'debug') console.log('  →', r.result && r.result.result && r.result.result.value);
}
clearInterval(castDog); if (recasts) console.log('screencast restarted ' + recasts + 'x');
await cdp('Page.stopScreencast');
ws.close(); edge.kill();

// frames → constant 30 fps video (each frame held until the next one arrived)
const dir = join(dirname(OUT), 'rec-frames' + (process.env.REC_PORT || ''));
rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
let list = 'ffconcat version 1.0\n';
frames.forEach((f, i) => {
  const name = 'f' + String(i).padStart(5, '0') + '.jpg';
  writeFileSync(join(dir, name), Buffer.from(f.data, 'base64'));
  const dur = i < frames.length - 1 ? frames[i + 1].t - f.t : 1;
  list += 'file ' + name + '\nduration ' + Math.max(0.001, dur).toFixed(3) + '\n';
});
list += 'file f' + String(frames.length - 1).padStart(5, '0') + '.jpg\n';
writeFileSync(join(dir, 'list.txt'), list);
// every frame is scaled to the most common (even) frame size: a restarted cast can deliver an odd-sized frame, which libx264 refuses
const jpgSize = b => { for (let i = 2; i < b.length - 9;) { if (b[i] !== 0xFF) { i++; continue; } const m = b[i + 1]; if (m >= 0xC0 && m <= 0xC3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + b.readUInt16BE(i + 2); } return null; };
const tally = {}; frames.forEach((f, i) => { if (i % 25) return; const z = jpgSize(Buffer.from(f.data, 'base64')); if (z) tally[z] = (tally[z] || 0) + 1; });
const [VW, VH] = (Object.keys(tally).sort((x, y) => tally[y] - tally[x])[0] || '1280,720').split(',').map(n => Math.floor(n / 2) * 2);
const ff = spawnSync(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(dir, 'list.txt'), '-vf', 'scale=' + VW + ':' + VH + ',setsar=1,fps=30,format=yuv420p', '-c:v', 'libx264', '-crf', '22', '-preset', 'slow', '-movflags', '+faststart', OUT], { stdio: 'inherit' });
rmSync(dir, { recursive: true, force: true });
console.log(frames.length + ' frames → ' + OUT + (ff.status ? ' (ffmpeg failed)' : ''));
process.exit(ff.status || 0);
