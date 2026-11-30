// Capture every UI state from test/shots.html with headless Edge over the DevTools protocol.
// node test/shots.mjs <outDir> [baseUrl]   (needs the static server, e.g. the "phao" preview on :5190)
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = process.argv[2] || 'shots';
const BASE = (process.argv[3] || 'http://localhost:5190') + '/test/shots.html';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const wait = ms => new Promise(r => setTimeout(r, ms));
const click = sel => `(() => { const e = ${sel}; if (!e) throw new Error('missing ${sel.replace(/'/g, '')}'); e.click(); })()`;
const card = (t, nth) => `[...document.querySelectorAll('.in-fan')].filter(e => e.querySelector('.ct').textContent.startsWith(${JSON.stringify(t)}))[${nth || 0}]`;

// [file, group, title, note, scene, device, extra url, steps]
const P = 'phone', T = 'tv';
const SHOTS = [
  ['01-landing-phone', 'Start', 'Landing (phone)', 'No “big screen” box on phones.', 'landing', P, '', []],
  ['02-landing-desktop', 'Start', 'Landing (laptop/TV)', 'The big-screen option only shows on a computer.', 'landing', T, '', []],
  ['03-lobby-host', 'Waiting room', 'Waiting room — host', 'Only the host (👑, first one in) can start.', 'lobby', P, '&room=DEMO&cid=c0', []],
  ['04-lobby-guest', 'Waiting room', 'Waiting room — everyone else', 'Guests see who will start the game.', 'lobby', P, '&room=DEMO&cid=c1', []],
  ['05-tv-lobby', 'Waiting room', 'Big screen — waiting room', 'Host marked with 👑.', 'lobby', T, '&host&code=DEMO', []],
  ['06-turn', 'Your turn', 'Your turn', 'Taller real-card shape. The DRAW button outline drains: when it runs out, a bot plays for you.', 'turn', P, '&room=DEMO&cid=c0', []],
  ['07-zoom-food', 'Your turn', 'Card zoom — food card', 'Always fits one screen (art shrinks first). Close + Select at the bottom, ✕ at the top.', 'zoomfood', P, '&room=DEMO&cid=c0', [click(card('Trà Sữa'))]],
  ['08-zoom-action', 'Your turn', 'Card zoom — action card', 'Play now / Select side by side.', 'zoomfood', P, '&room=DEMO&cid=c0', [click(card('Lì Xì'))]],
  ['09-zoom-long', 'Your turn', 'Card zoom — longest text', 'Bùa Hộ Mệnh has the longest rule text.', 'blind', P, '&room=DEMO&cid=c1', [`window.__fake.S.players[1].hand.unshift({id:777,t:'charm'}); window.__fake.broadcast()`, click(card('Bùa'))]],
  ['10-combo-start', 'Combos', 'Combo — first card picked', 'Select one Trà Sữa: the matching ones glow, the rest dim. One tap adds.', 'combo', P, '&room=DEMO&cid=c0', [click(card('Trà Sữa')), click(`document.querySelector('[data-act=pick]')`)]],
  ['11-combo-three', 'Combos', 'Combo — three picked', 'Three of a kind is the max, so nothing glows any more.', 'combo', P, '&room=DEMO&cid=c0', [click(card('Trà Sữa')), click(`document.querySelector('[data-act=pick]')`), click(card('Trà Sữa', 1)), click(card('Trà Sữa', 2))]],
  ['12-combo-pair-auto', 'Combos', 'Combo — only one partner', 'Trà Sữa + one Nước Mắm: Select picks both at once.', 'combowild', P, '&room=DEMO&cid=c0', [click(card('Trà Sữa')), click(`document.querySelector('[data-act=pick]')`)]],
  ['13-target', 'Combos', 'Pick who to steal from', '', 'combo', P, '&room=DEMO&cid=c0', [click(card('Trà Sữa')), click(`document.querySelector('[data-act=pick]')`), click(card('Trà Sữa', 1)), click(`document.querySelector('[data-act=play]')`)]],
  ['14-other-turn', 'Waiting', 'Someone else’s turn', 'Erik is away: 🤖 next to his name.', 'other', P, '&room=DEMO&cid=c0', []],
  ['15-nope', 'Đéo!', 'Đéo! window (instant card)', 'Bar + seconds, and the ĐÉO! button outline drains.', 'nope', P, '&room=DEMO&cid=c0', []],
  ['16-pair-pending', 'Đéo!', 'Đéo! window — someone blocked', '', 'pairpend', P, '&room=DEMO&cid=c0', []],
  ['17-arrange', 'Stealing', 'Being stolen from — arrange', 'Own 20 s clock.', 'arrange', P, '&room=DEMO&cid=c0', []],
  ['18-pick', 'Stealing', 'Stealing — pick a card', 'Fresh 15 s clock, no longer what the victim left over.', 'pick', P, '&room=DEMO&cid=c0', []],
  ['19-pick-one', 'Stealing', 'Stealing — only one card', 'One tap takes it (no pull-up step). The victim with one card skips arranging.', 'pick1', P, '&room=DEMO&cid=c0', []],
  ['20-being-picked', 'Stealing', 'Victim watching the pick', '', 'picked', P, '&room=DEMO&cid=c0', []],
  ['21-favor', 'Prompts', 'Lì Xì — choose a card to give', '', 'favor', P, '&room=DEMO&cid=c0', []],
  ['22-defuse', 'Prompts', 'Saved — hide the Pháo', '', 'defuse', P, '&room=DEMO&cid=c0', []],
  ['23-alter', 'Prompts', 'Đổi Vận — change the future', '', 'alter', P, '&room=DEMO&cid=c0', []],
  ['24-garbage', 'Prompts', 'Gom Rác — throw a card in', '', 'garbage', P, '&room=DEMO&cid=c0', []],
  ['25-blind', 'Prompts', 'Blindfolded turn', '', 'blind', P, '&room=DEMO&cid=c0', []],
  ['26-ghost', 'Out', 'Out — ghost powers', '', 'ghost', P, '&room=DEMO&cid=c0', []],
  ['27-away', 'Away', 'Away — bot playing for you', 'Covers everything until you tap “I’m back”.', 'away', P, '&room=DEMO&cid=c0', []],
  ['28-over', 'End', 'Game over (phone)', '“Back to waiting room” with its countdown outline (goes by itself after 30 s).', 'over', P, '&room=DEMO&cid=c0', []],
  ['29-menu', 'Menu', 'Room menu', 'New line icons in the header.', 'other', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=room]')`)]],
  ['30-tv-game', 'Big screen', 'Big screen — card guide folded away', 'Bot badge on Erik; a “bot takes over in…” bar in the last 20 s of a turn.', 'tvgame', T, '&host&code=DEMO', []],
  ['31-tv-game-ref', 'Big screen', 'Big screen — card guide open', 'Click “What does what” to open or close it; it remembers.', 'tvgame', T, '&host&code=DEMO&ref=1', []],
  ['32-tv-nope', 'Big screen', 'Big screen — Đéo! window', '', 'tvnope', T, '&host&code=DEMO', []],
  ['33-tv-pick', 'Big screen', 'Big screen — a steal in progress', '', 'tvpick', T, '&host&code=DEMO', []],
  ['34-tv-over', 'Big screen', 'Big screen — game over', '', 'over', T, '&host&code=DEMO', []],
  ['35-tv-empty', 'Big screen', 'Big screen — everyone offline', '“Leave room” appears when nobody is connected.', 'lobbyoff', T, '&host&code=DEMO', []]
];

const port = 9333;
const edge = spawn(EDGE, ['--headless=new', '--remote-debugging-port=' + port, '--disable-gpu', '--no-first-run', '--user-data-dir=' + join(process.env.TEMP || '.', 'phao-shots-edge'), 'about:blank'], { stdio: 'ignore' });
let wsUrl = null;
for (let i = 0; i < 50 && !wsUrl; i++) {
  await wait(200);
  try { const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); const pg = list.find(t => t.type === 'page'); if (pg) wsUrl = pg.webSocketDebuggerUrl; } catch (e) { /* not up yet */ }
}
if (!wsUrl) { console.error('Edge did not start'); edge.kill(); process.exit(1); }
const ws = new WebSocket(wsUrl);
await new Promise(r => { ws.onopen = r; });
let id = 0; const pending = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const cdp = (method, params) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
await cdp('Page.enable'); await cdp('Runtime.enable');

mkdirSync(OUT, { recursive: true });
const index = [];
for (const [file, group, title, note, scene, device, extra, steps] of SHOTS) {
  const phone = device === P;
  await cdp('Emulation.setDeviceMetricsOverride', phone ? { width: 390, height: 760, deviceScaleFactor: 2, mobile: true } : { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false });
  await cdp('Emulation.setUserAgentOverride', { userAgent: phone ? PHONE_UA : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36 Edg/130.0' });
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: phone, maxTouchPoints: phone ? 5 : 0 });
  await cdp('Page.navigate', { url: BASE + '?scene=' + scene + extra });
  await wait(1400);
  let err = null;
  for (const s of steps) {
    const r = await cdp('Runtime.evaluate', { expression: s });
    if (r.result && r.result.exceptionDetails) err = r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description;
    await wait(250);
  }
  await cdp('Runtime.evaluate', { expression: "document.getElementById('toasts').innerHTML = ''" });
  await wait(300);
  const shot = await cdp('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(OUT, file + '.png'), Buffer.from(shot.result.data, 'base64'));
  index.push({ file: file + '.png', group, title, note, device });
  console.log(err ? 'WARN ' + file + ' ' + err : 'ok ' + file);
}
writeFileSync(join(OUT, 'index.json'), JSON.stringify(index, null, 1));
ws.close(); edge.kill();
process.exit(0);
