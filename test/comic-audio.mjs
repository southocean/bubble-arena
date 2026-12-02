// Ma Sói: render the morning comic's sound (the underscore + each panel's cue) to audio files, so it can be listened to
// without playing a game. It plays the real strip on the big screen in headless Edge and records what the page sends to
// the speakers (a tap between the page's AudioContext and its destination, recorded with MediaRecorder).
// Needs the preview server on :5190. Usage: FFMPEG=<ffmpeg.exe> node test/comic-audio.mjs <outdir>
import { spawn, spawnSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const OUT = process.argv[2] || 'comic-audio';
const BASE = 'http://localhost:5190/test/shots.html';
const EDGE = process.env.EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const wait = ms => new Promise(r => setTimeout(r, ms));
mkdirSync(OUT, { recursive: true });

// which strips: how the night ends decides the comic (nobody died / one death / two deaths)
const STRIPS = [
  { file: 'comic-1-death', seed: 7, heal: false, poison: false },
  { file: 'comic-0-deaths', seed: 9, heal: true, poison: false },
  { file: 'comic-2-deaths', seed: 11, heal: false, poison: true },
];

const TAP = `(() => { const RA = window.AudioContext || window.webkitAudioContext; if (!RA) return;
  function Tapped(...a) { const c = new RA(...a), tap = c.createGain(), md = c.createMediaStreamDestination(); tap.connect(c.destination); tap.connect(md);
    Object.defineProperty(c, 'destination', { get: () => tap }); window.__rec = { c, md }; return c; }
  Tapped.prototype = RA.prototype; window.AudioContext = Tapped; window.webkitAudioContext = Tapped; })();`;

const port = 9336;
const edge = spawn(EDGE, ['--headless=new', '--remote-debugging-port=' + port, '--disable-gpu', '--no-first-run', '--autoplay-policy=no-user-gesture-required', '--user-data-dir=' + join(process.env.TEMP || '.', 'phao-audio-edge'), 'about:blank'], { stdio: 'ignore' });
let wsUrl = null;
for (let i = 0; i < 50 && !wsUrl; i++) {
  await wait(200);
  try { const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); const pg = list.find(t => t.type === 'page'); if (pg) wsUrl = pg.webSocketDebuggerUrl; } catch (e) { /* not up yet */ }
}
if (!wsUrl) { console.error('Edge did not start'); edge.kill(); process.exit(1); }
const ws = new WebSocket(wsUrl);
await new Promise(r => { ws.onopen = r; });
let id = 0; const pending = new Map();
const cdp = (method, params) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const ev = async (expr, promise) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: !!promise, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception ? r.result.exceptionDetails.exception.description : r.result.exceptionDetails.text); return r.result.result.value; };

await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Network.setCacheDisabled', { cacheDisabled: true });
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: TAP });
await cdp('Emulation.setDeviceMetricsOverride', { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false });

const made = [];
for (const S of STRIPS) {
  await cdp('Page.navigate', { url: BASE + '?scene=msnight&host&code=DEMO&_=' + S.seed });
  await wait(1500);
  // sound on (the harness starts muted), then play the night out as the narrator (Huy) up to the morning
  await ev(`(() => { const b = document.querySelector('[data-act=sound], button[title^="Sound"]'); if (b) b.click(); return !!b; })()`);
  await wait(400);
  const plan = await ev(`(async () => {
    const F = window.__fake, G = window.Games, S = F.S, t = S.ms, nar = t.narrator, A = m => F.act(nar, m);
    const victim = S.players.find(p => p.alive && p.name !== nar && t.roles[p.name] !== 'wolf' && t.roles[p.name] !== 'witch' && p.name !== t.n.guard).name;
    A({ type: 'set', key: 'wolf', val: victim }); A({ type: 'next' });
    for (let i = 0; i < 12 && t.stage !== 'dawn' && S.phase === 'play'; i++) {
      if (t.stage === 'witch') { A({ type: 'set', key: 'heal', val: ${S.heal} }); const p2 = S.players.find(p => p.alive && p.name !== nar && p.name !== victim && t.roles[p.name] !== 'witch'); A({ type: 'set', key: 'poison', val: ${S.poison} ? p2.name : null }); A({ type: 'next' }); continue; }
      const m = G.botMove(S, nar); if (!m) break; if (m.type === 'next') { await new Promise(r => setTimeout(r, 300)); }
      const e = F.act(nar, m); if (e && m.type === 'next') break;
    }
    return { stage: t.stage, deaths: t.deaths, ms: t.strip ? t.strip.ms : 0, panels: t.strip ? t.strip.panels.map(p => p.b + (p.names ? ':' + p.names.join('+') : '')) : [] };
  })()`, true);
  if (plan.stage !== 'dawn') { console.log('SKIP', S.file, JSON.stringify(plan)); continue; }
  // the dawn event already fired with that last act; record from now until the strip ends (the recorder starts within a frame)
  const b64 = await ev(`(async () => {
    const r = window.__rec; if (!r) return 'NOCTX';
    const rec = new MediaRecorder(r.md.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 160000 }), parts = [];
    rec.ondataavailable = e => parts.push(e.data); rec.start();
    await new Promise(res => setTimeout(res, ${plan.ms} + 1500)); rec.stop(); await new Promise(res => { rec.onstop = res; });
    const blob = new Blob(parts, { type: 'audio/webm' }), buf = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000)); return btoa(s);
  })()`, true);
  if (b64 === 'NOCTX') { console.log('NO AUDIO CONTEXT', S.file); continue; }
  const webm = join(OUT, S.file + '.webm'), mp3 = join(OUT, S.file + '.mp3');
  writeFileSync(webm, Buffer.from(b64, 'base64'));
  const r = spawnSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', webm, '-codec:a', 'libmp3lame', '-q:a', '2', mp3]);
  console.log((r.status === 0 ? 'ok ' : 'FFMPEG FAIL ') + S.file + ' ' + (plan.ms / 1000).toFixed(1) + 's  ' + plan.panels.join(' · ') + '  deaths: ' + (plan.deaths || []).join(', '));
  made.push({ file: S.file + '.mp3', seconds: plan.ms / 1000, panels: plan.panels, deaths: plan.deaths });
}
writeFileSync(join(OUT, 'index.json'), JSON.stringify(made, null, 1));
ws.close(); edge.kill();
process.exit(0);
