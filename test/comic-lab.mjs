// Comic layout lab: render many different crop-aware layouts of real morning strips (round 7 brainstorm).
// node test/comic-lab.mjs <outDir> [phoneCount] [tvCount]   (needs the static server on :5190)
// Each shot forces a distinct tree (games/masoi/comic.js) among the ones that fit that night's pictures.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const OUT = process.argv[2] || 'lab', NP = +(process.argv[3] || 10), NT = +(process.argv[4] || 5);
const BASE = 'http://localhost:5190/test/shots.html';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const wait = ms => new Promise(r => setTimeout(r, ms));
const port = 9334;
const edge = spawn(EDGE, ['--headless=new', '--remote-debugging-port=' + port, '--disable-gpu', '--no-first-run', '--user-data-dir=' + join(process.env.TEMP || '.', 'phao-lab-edge'), 'about:blank'], { stdio: 'ignore' });
let wsUrl = null;
for (let i = 0; i < 50 && !wsUrl; i++) { await wait(200); try { const l = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); const pg = l.find(t => t.type === 'page'); if (pg) wsUrl = pg.webSocketDebuggerUrl; } catch (e) { } }
const ws = new WebSocket(wsUrl); await new Promise(r => { ws.onopen = r; });
let id = 0; const pending = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') console.log('PAGE ERROR', (m.params.exceptionDetails.exception || {}).description); };
const cdp = (method, params) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
const ev = async x => { const r = await cdp('Runtime.evaluate', { expression: x, returnByValue: true }); return r.result && r.result.result ? r.result.result.value : null; };
await cdp('Page.enable'); await cdp('Runtime.enable');
mkdirSync(OUT, { recursive: true });
// stories: [names who died, seed]; the scene msdawnN builds the night's strip with that seed
const STORIES = [[['Linh'], 4], [['Linh', 'Erik'], 5], [[], 6], [['Thu'], 11], [['Erik'], 21], [[], 8], [['Linh', 'Thu'], 13], [['Emma'], 17], [[], 31], [['Huy'], 9], [['Thu', 'Emma'], 23], [['Linh'], 41], [['Erik', 'Huy'], 51], [[], 61], [['Emma'], 71], [['Thu'], 81], [[], 91], [['Linh'], 101]];
const used = new Set(), index = [];
async function run(device, count) {
  const phone = device === 'phone'; let k = 0;
  for (let si = 0; k < count && si < STORIES.length * 3; si++) {
    const [names, seed] = STORIES[si % STORIES.length];
    await cdp('Emulation.setDeviceMetricsOverride', phone ? { width: 390, height: 760, deviceScaleFactor: 2, mobile: true } : { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp('Page.navigate', { url: BASE + '?scene=mslab&lab=' + encodeURIComponent(JSON.stringify([names, seed])) + (phone ? '&room=DEMO&cid=c0' : '&host&code=DEMO') });
    await wait(1500);
    const list = await ev('window.MaSoiUI._tplList()') || [];
    const pick = list.slice(0, 40).find(x => !used.has(x)); if (!pick) continue;
    used.add(pick); await ev(`window.MaSoiUI._tpl(${JSON.stringify(pick)})`); await wait(700);
    const info = await ev(`[...document.querySelectorAll('.mc-p img')].map(i => i.src.split('/').pop().split('.')[0]).join(' ')`);
    const shot = await cdp('Page.captureScreenshot', { format: 'png' });
    const f = (phone ? 'ph' : 'tv') + '-' + String(++k).padStart(2, '0');
    writeFileSync(join(OUT, f + '.png'), Buffer.from(shot.result.data, 'base64'));
    index.push({ f, device, tree: pick, imgs: info, rank: list.indexOf(pick) + 1, of: list.length }); console.log(f, pick, info);
  }
}
await run('phone', NP); await run('tv', NT);
writeFileSync(join(OUT, 'index.json'), JSON.stringify(index, null, 1));
ws.close(); edge.kill(); process.exit(0);
