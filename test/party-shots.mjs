// Screenshots + UI checks of the Party games page: node test/party-shots.mjs <outdir> [regex]   (needs test/serve.py on 5190)
// Prints JS errors, sideways overflow, text cut by its box, and tap targets under 40 px.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const OUT = process.argv[2] || 'shots-party', ONLY = process.argv[3] ? new RegExp(process.argv[3]) : null;
const BASE = process.env.PARTY_URL || 'http://localhost:5190/party/', port = +(process.env.SHOTS_PORT || 9444);
const EDGE = process.env.EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const wait = ms => new Promise(r => setTimeout(r, ms));
const S = [390, 650], P = [390, 760], D = [1440, 900];
const q = s => `document.querySelector(${JSON.stringify(s)})`;
const SHOTS = [
  ['a1-library-650', S, ''], ['a2-library-760', P, ''], ['a3-library-desk', D, ''], ['a4-library-small', [340, 620], ''], ['a5-library-tablet', [820, 1100], ''],
  ['b1-search', P, '', [`(()=>{const i=${q('input[type=search]')};i.value='cuop co';i.dispatchEvent(new Event('input',{bubbles:true}))})()`, 600]],
  ['b2-none', P, '', [`(()=>{const i=${q('input[type=search]')};i.value='zzzz';i.dispatchEvent(new Event('input',{bubbles:true}))})()`, 600]],
  ['b3-filters', P, '', [`[...document.querySelectorAll('button')].find(b=>/^\\s*Filters/.test(b.textContent)&&b.offsetWidth).click()`, 600]],
  ['b4-filters-650', S, '', [`[...document.querySelectorAll('button')].find(b=>/^\\s*Filters/.test(b.textContent)&&b.offsetWidth).click()`, 600]],
  ["b5-21plus", P, "#?players=21%2B"], ["b6-just2", P, "#?players=2"],
  ...(process.env.GAMES || 'flip-cup').split(',').flatMap(g => [['g-' + g + '-650', S, '#' + g], ['g-' + g + '-760', P, '#' + g], ['g-' + g + '-desk', D, '#' + g]]),
];
// Whole comic of every game named in LONG=a,b on one tall picture; landing page tab row
SHOTS.push(...(process.env.LONG || '').split(',').filter(Boolean).map(g => ['l-' + g, [390, 2600], '#' + g]));
// The online games' covers, whole library on one tall picture
const lay = n => [`document.querySelector('[data-lib-lay=${n}]')?.click()`, 500];
SHOTS.push(['k1-wall-phone', [390, 4000], '../', lay('grid')], ['k2-wall-desk', [1440, 1700], '../', lay('grid')], ['k3-big-phone', [390, 1500], '../', lay('big')], ['k4-list-phone', [390, 1500], '../', lay('list')], ['k5-big-desk', [1440, 1400], '../', lay('big')], ['k7-search', [1440, 800], '../', [`(()=>{const i=document.querySelector('input[type=search]');i.focus();i.value='t';i.dispatchEvent(new Event('input',{bubbles:true}))})()`, 600]], ['k6-wall-en', [390, 800], '../?lang=en', []]);
SHOTS.push(['h3-menu', P, '../?lang=en', [`document.querySelector('.ar-menu button').click()`, 400]], ['h4-menu-vi', D, '../?lang=vi', [`document.querySelector('.ar-menu button').click()`, 400]], ['h5-menu-party', P, '?lang=en', [`${q('#menu-btn')}.click()`, 400]], ['b9-lost', P, '#does-not-exist'], ['h1-landing', P, '../'], ['h2-landing-desk', D, '../'], ['b7-slides', P, '#flip-cup', [`${q('[data-view=slides]')}.click()`, 600]], ['b8-adults-search', P, '', [`(()=>{const i=${q('input[type=search]')};i.value='balloon';i.dispatchEvent(new Event('input',{bubbles:true}))})()`, 600]]);
const edge = spawn(EDGE, ['--headless=new', '--remote-debugging-port=' + port, '--disable-gpu', '--no-first-run', '--user-data-dir=' + join(process.env.TEMP || '.', 'party-edge' + port), 'about:blank'], { stdio: 'ignore' });
let url = null;
for (let i = 0; i < 60 && !url; i++) { await wait(200); try { url = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page')?.webSocketDebuggerUrl; } catch { /* starting */ } }
const ws = new WebSocket(url); await new Promise(r => { ws.onopen = r; });
let id = 0, errs = []; const pend = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { pend.get(m.id)?.(m.result || m); pend.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.exception?.description?.split('\n')[0]); };
const cdp = (method, params = {}) => new Promise(r => { pend.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const ev = async x => { const r = await cdp('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) errs.push('step: ' + r.exceptionDetails.exception?.description?.split('\n')[0]); return r.result?.value; };
for (const m of ['Page', 'Runtime', 'Network']) await cdp(m + '.enable'); await cdp('Network.setCacheDisabled', { cacheDisabled: true });
const CHECK = `(()=>{const o=[],W=innerWidth;if(document.documentElement.scrollWidth>W+1)o.push('page sideways +'+(document.documentElement.scrollWidth-W));
 const top=document.querySelector('[role=dialog]:not([hidden])')||document.body;
 for(const b of top.querySelectorAll('button,a,input')){const r=b.getBoundingClientRect();if(!r.width||r.bottom<0||r.top>innerHeight)continue;const n=(b.getAttribute('aria-label')||b.textContent||'').trim().slice(0,24);
  if((r.height<40||r.width<36)&&getComputedStyle(b).display!=='inline')o.push('small '+Math.round(r.width)+'x'+Math.round(r.height)+' '+n);}
 for(const e of top.querySelectorAll('h1,h2,h3,p,span,b,li')){const c=getComputedStyle(e);if(e.offsetWidth&&c.overflow!=='visible'&&(e.scrollHeight>e.clientHeight+2||e.scrollWidth>e.clientWidth+2))o.push('cut: '+e.textContent.trim().slice(0,40));}
 return [...new Set(o)].slice(0,12)})()`;
mkdirSync(OUT, { recursive: true });
for (const [name, [w, h], hash, steps = []] of SHOTS) {
  if (ONLY && !ONLY.test(name)) continue;
  errs = []; await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: w < 900 ? 2 : 1, mobile: w < 900 });
  await cdp('Page.navigate', { url: 'about:blank' }); await cdp('Page.navigate', { url: BASE + hash }); await wait(1600);
  for (const s of steps) typeof s === 'number' ? await wait(s) : await ev(s);
  const bad = await ev(CHECK) || [];
  const r = await cdp('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(OUT, name + '.png'), Buffer.from(r.data, 'base64'));
  console.log(bad.length || errs.length ? '!! ' : 'ok ', name, errs.length ? 'ERR ' + errs.join('; ') : '', bad.join(' | '));
}
ws.close(); edge.kill(); process.exit(0);
