// node test/trial.mjs <outDir> <game,game…> [vi|en] [WxH] — plays practice rounds in headless Edge like a person: reads each
// tip (Next), taps the lit spot with a real mouse press, and lets a bot choose the free moves. One tab per game, side by side.
// Shoots every tip and the ending; reports tips that never came, words over the lit part, text off the screen, dead taps, errors.
// Needs the static server on :5190 (BASE=… for another one).
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
const [, , OUT = 'trial-shots', LIST = '', LANG = 'vi', SIZE = '390x760'] = process.argv;
const [VW, VH] = SIZE.split('x').map(Number), PORT = +process.env.PORT || 9410, BASE = process.env.BASE || 'http://localhost:5190', MAX = +process.env.MAX || 240000;
const wait = ms => new Promise(r => setTimeout(r, ms));
const prof = tmpdir() + '/ba-trial-' + PORT; mkdirSync(OUT, { recursive: true });
const edge = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', '--remote-debugging-port=' + PORT, '--user-data-dir=' + prof, '--no-first-run', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
for (let i = 0; i < 60; i++) { try { await (await fetch('http://127.0.0.1:' + PORT + '/json/version')).json(); break; } catch { await wait(250); } }
// every page in its own window: a background tab is "hidden", and the practice room (rightly) stops then
const BR=async P=>{const v=await(await fetch(`http://127.0.0.1:${P}/json/version`)).json(),w=new WebSocket(v.webSocketDebuggerUrl);await new Promise(r=>w.onopen=r);let n=0;const q={};w.onmessage=e=>{const m=JSON.parse(e.data);if(q[m.id])q[m.id](m.result)};return async()=>{const id=++n,r=await new Promise(res=>{q[id]=res;w.send(JSON.stringify({id,method:'Target.createTarget',params:{url:'about:blank',newWindow:true}}))});return{id:r.targetId,webSocketDebuggerUrl:`ws://127.0.0.1:${P}/devtools/page/${r.targetId}`}}};
const openPage = await BR(PORT);
async function run(game) {
  const t = await openPage(), ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise(r => { ws.onopen = r; });
  let id = 0; const wq = {}, errs = [], notes = [];
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && wq[m.id]) { wq[m.id](m.result || {}); delete wq[m.id]; }
    if (m.method === 'Runtime.exceptionThrown') errs.push((m.params.exceptionDetails.exception || {}).description || m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errs.push(m.params.args.map(a => a.value || a.description).join(' ')); };
  const cmd = (method, params) => new Promise(r => { const k = ++id; wq[k] = r; ws.send(JSON.stringify({ id: k, method, params: params || {} })); });
  const js = async x => { const r = await cmd('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) errs.push('eval: ' + (r.exceptionDetails.exception || {}).description); return r.result && r.result.value; };
  await cmd('Page.enable'); await cmd('Network.enable'); await cmd('Network.setCacheDisabled', { cacheDisabled: true }); await cmd('Runtime.enable');
  await cmd('Emulation.setDeviceMetricsOverride', { width: VW, height: VH, deviceScaleFactor: 1.5, mobile: true });
  await cmd('Page.navigate', { url: BASE + '/index.html?trial=' + game + '&lang=' + LANG });
  const t0 = Date.now(); let free = 0, n = 0, last = null, stuck = Date.now(), ended = null, tries = 0;
  const shot = async name => { const r = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 72 }); if (r.data) writeFileSync(OUT + '/' + game + '-' + String(++n).padStart(2, '0') + '-' + name + '.jpg', Buffer.from(r.data, 'base64')); };
  let backs = 0, maxSc = 4, scTip = null;
  while (Date.now() - t0 < MAX) {
    await wait(220);
    const s = await js(`(() => { const T = window.Trial, R = T && T.room(); if (!R) return null; const b = document.querySelector('.tr-box'), g = document.querySelector('.tr-ring'), f = document.querySelector('.tr-fin');
      const r = e => { const x = e.getBoundingClientRect(); return [Math.round(x.left), Math.round(x.top), Math.round(x.right), Math.round(x.bottom)]; };
      const tip = R.tip && R.tip.t, S = R.S; let hit = null;
      if (tip && tip.do) { const sel = typeof tip.do === 'string' ? tip.do : tip.at, e = [...document.querySelectorAll(sel)].find(x => x.getBoundingClientRect().width); if (e) { const x = r(e), cx = (x[0] + x[2]) / 2, cy = (x[1] + x[3]) / 2; hit = [cx, cy, (top => !!top.closest(sel) || !!(top.closest('svg') && e.closest('svg') === top.closest('svg')))(document.elementFromPoint(cx, cy) || document.body)]; } }
      return { k: R.tip ? String(R.tip.k) : null, info: tip ? !tip.do : null, free: !!(tip && (tip.until || tip.free)), auto: !!(tip && tip.auto), hit, box: b && r(b), ring: g && !g.classList.contains('none') ? r(g) : null, txt: b ? b.querySelector('.tr-txt').textContent : '',
        fin: f ? f.innerText : null, left: (Trials[T.game] || { tips: [] }).tips.filter((t, i) => !t.any && !R.seen[t.id || i]).length, seen: Object.keys(R.seen), phase: S.phase, mine: S.phase === 'play' && !R.held && !R.soon && window.Games.needed(S).indexOf(R.me) >= 0, err: R.err, sw: document.documentElement.scrollWidth, sig: S.phase + (S.seq || 0) + Object.keys(R.seen).length }; })()`);
    if (!s) { if (Date.now() - t0 > 15000) { notes.push('did not start'); break; } continue; }
    if (s.err) { notes.push('start error: ' + s.err); break; }
    if (s.sig !== last) { last = s.sig; stuck = Date.now(); tries = 0; }
    if (Date.now() - stuck > 25000) { notes.push('STUCK at tip ' + s.k + ' ' + s.txt.slice(0, 60)); await shot('stuck'); break; }
    if (s.fin) { await wait(300); await shot('end'); ended = s.fin.split('\n').slice(0, 2).join(' | '); break; }
    if (s.k != null && s.box) {
      if (!tries) {
        await wait(450); const p = await js(`(() => { const b = document.querySelector('.tr-box').getBoundingClientRect(), g = document.querySelector('.tr-ring'), r = g.getBoundingClientRect(); return { b: [b.left, b.top, b.right, b.bottom], r: g.classList.contains('none') ? null : [r.left, r.top, r.right, r.bottom] }; })()`);
        await shot('tip-' + s.k);
        if (p) { const [l, tp, r, b] = p.b; if (l < 0 || tp < 0 || r > VW || b > VH) notes.push('tip ' + s.k + ': words off the screen');
          if (p.r) { const ox = Math.min(r, p.r[2]) - Math.max(l, p.r[0]), oy = Math.min(b, p.r[3]) - Math.max(tp, p.r[1]); if (ox > 4 && oy > 4) notes.push('tip ' + s.k + ': words cover the lit part by ' + Math.round(oy) + 'px'); } }
        const al = await js(`(() => { const b = document.querySelector('.tr-box').getBoundingClientRect(); return [...document.querySelectorAll('.tr-ring.also')].filter(e => { const r = e.getBoundingClientRect(), w = Math.min(b.right, r.right) - Math.max(b.left, r.left), h = Math.min(b.bottom, r.bottom) - Math.max(b.top, r.top); return w > 0 && h > 0 && w * h > .3 * r.width * r.height; }).length + ':' + (document.documentElement.scrollHeight - innerHeight); })()`) || '0:0', [cv, sc] = al.split(':').map(Number);
        if (cv) notes.push('tip ' + s.k + ': words cover ' + cv + ' other light(s)');
        if (sc > maxSc) { maxSc = sc; scTip = s.k; }
        if (s.txt.length > 190) notes.push('tip ' + s.k + ': long, ' + s.txt.length + ' letters');
      }
      tries++;
      if (tries === 1 && backs < 2 && await js(`!!document.querySelector('.tr-box [data-tr=back]')`)) { // Lùi shows the tip before, and Tiếp comes back to this one
        backs++; const now = `document.querySelector('.tr-box').innerText.replace(/\\s+/g, ' ')`, was = await js(now);
        await js(`document.querySelector('[data-tr=back]').click()`); await wait(400); const mid = await js(now);
        await js(`document.querySelector('[data-tr=next]').click()`); await wait(700); const then = await js(now);
        if (mid === was || then !== was) notes.push('tip ' + s.k + ': Back does not go back and forth');
      }
      if (s.info) await js(`document.querySelector('[data-tr=next]').click()`);
      else if (s.auto) await js(`Trial.room().tip && Trial.room().tip.t.auto(Trial.room())`);
      else if (s.hit) { if (!s.hit[2] && tries === 2) notes.push('tip ' + s.k + ': something covers the spot to tap');
        for (const type of ['mousePressed', 'mouseReleased']) await cmd('Input.dispatchMouseEvent', { type, x: s.hit[0], y: s.hit[1], button: 'left', clickCount: 1 }); }
      free = Date.now(); await wait(tries > 1 ? 600 : 150); continue;
    }
    if (s.mine && Date.now() - Math.max(stuck, free) > (s.left ? 5000 : 900)) await js(`(() => { const R = Trial.room(); Trial._on(t => { const m = Games.botMove(R.S, R.me); if (m) Games.act(R.S, R.me, m, t); }); Trial._send(); })()`);
  }
  const tips = await js(`(Trials['${game}'] || { tips: [] }).tips.map((t, i) => [String(t.id || i), !!t.any])`) || [], seen = await js(`Object.keys(Trial.room().seen)`) || [];
  const miss = tips.filter(x => seen.indexOf(x[0]) < 0);
  if (miss.length) notes.push('never shown: ' + miss.map(x => x[0] + (x[1] ? ' (any)' : '')).join(', '));
  if (!ended) notes.push('NO ENDING');
  console.log((notes.length || errs.length ? '✗ ' : '✓ ') + game + ' ' + LANG + ' · ' + seen.length + '/' + tips.length + ' tips · ' + Math.round((Date.now() - t0) / 1000) + 's · ' + (ended || '') + (maxSc > 4 ? ' · scrolls up to ' + maxSc + 'px (tip ' + scTip + ')' : '') + notes.map(x => '\n    ' + x).join('') + [...new Set(errs)].slice(0, 5).map(x => '\n    error: ' + String(x).slice(0, 300)).join(''));
  await fetch('http://127.0.0.1:' + PORT + '/json/close/' + t.id);
}
await Promise.all(LIST.split(',').filter(Boolean).map(g => run(g).catch(e => console.log('✗ ' + g + ' ' + e.message))));
edge.kill(); await wait(400); try { rmSync(prof, { recursive: true, force: true }); } catch { /* still closing */ }
process.exit(0);
