// Record the big screen playing a short scripted round (headless Edge screencast → ffmpeg MP4).
// node test/record.mjs <out.mp4> [baseUrl]   (needs the static server on :5190 and ffmpeg on PATH or FFMPEG=…)
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';

const OUT = resolve(process.argv[2] || 'tv-demo.mp4');
const SWIPE = process.env.REC === 'swipe'; // REC=swipe: a phone flicking through the zoomed hand instead of the big screen
const BASE = (process.argv[3] || 'http://localhost:5190') + (SWIPE ? '/test/shots.html?scene=zoomfood&room=DEMO&cid=c0' : '/test/shots.html?scene=tvdemo&host&code=DEMO');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const W = SWIPE ? 390 : 1600, H = SWIPE ? 844 : 900;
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
const STEPS = SWIPE ? SWIPE_STEPS : [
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

const port = 9334;
const edge = spawn(EDGE, ['--headless=new', '--remote-debugging-port=' + port, '--disable-gpu', '--no-first-run', '--hide-scrollbars', '--user-data-dir=' + join(process.env.TEMP || '.', 'phao-rec-edge'), 'about:blank'], { stdio: 'ignore' });
let wsUrl = null;
for (let i = 0; i < 50 && !wsUrl; i++) {
  await wait(200);
  try { const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); const pg = list.find(t => t.type === 'page'); if (pg) wsUrl = pg.webSocketDebuggerUrl; } catch (e) { /* not up yet */ }
}
if (!wsUrl) { console.error('Edge did not start'); edge.kill(); process.exit(1); }
const ws = new WebSocket(wsUrl);
await new Promise(r => { ws.onopen = r; });
let id = 0; const pending = new Map(); const frames = [];
const cdp = (method, params) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
  if (m.method === 'Page.screencastFrame') {
    frames.push({ t: m.params.metadata.timestamp, data: m.params.data });
    ws.send(JSON.stringify({ id: ++id, method: 'Page.screencastFrameAck', params: { sessionId: m.params.sessionId } }));
  }
};
await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Network.enable'); await cdp('Network.setCacheDisabled', { cacheDisabled: true });
await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: SWIPE ? 2 : 1, mobile: SWIPE });
await cdp('Page.navigate', { url: BASE });
await wait(1800);
// the fake room has no server clock: tick the engine so Đéo! windows close and turns move on
await cdp('Runtime.evaluate', { expression: `setInterval(() => { if (window.Engine.tick(${F}.S, Date.now())) ${F}.broadcast(); }, 200); document.getElementById('toasts').innerHTML = ''` });
await cdp('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: W * (SWIPE ? 2 : 1), maxHeight: H * (SWIPE ? 2 : 1), everyNthFrame: 1 });
for (const [ms, what, expr] of STEPS) {
  await wait(ms);
  const r = await cdp('Runtime.evaluate', { expression: expr });
  const ex = r.result && r.result.exceptionDetails;
  console.log((ex ? 'WARN ' : 'ok ') + what + (ex ? ' ' + (ex.exception && ex.exception.description) : ''));
}
await cdp('Page.stopScreencast');
ws.close(); edge.kill();

// frames → constant 30 fps video (each frame held until the next one arrived)
const dir = join(dirname(OUT), 'rec-frames');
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
const ff = spawnSync(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(dir, 'list.txt'), '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-crf', '22', '-preset', 'slow', '-movflags', '+faststart', OUT], { stdio: 'inherit' });
rmSync(dir, { recursive: true, force: true });
console.log(frames.length + ' frames → ' + OUT + (ff.status ? ' (ffmpeg failed)' : ''));
process.exit(ff.status || 0);
