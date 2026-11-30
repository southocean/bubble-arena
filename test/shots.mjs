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
  ['01-landing-phone', 'Start', 'Landing (phone)', 'One short line under the title — no lonely last word.', 'landing', P, '', []],
  ['02-landing-desktop', 'Start', 'Landing (laptop/TV)', 'The big-screen option only shows on a computer.', 'landing', T, '', []],
  ['03-lobby-new', 'Waiting room', 'Joining — who are you?', 'Only the people in the room are listed. Your name goes in the box; known profiles are bubbles (photos for the regulars).', 'lobbynew', P, '&room=DEMO&cid=c9', []],
  ['04-lobby-typing', 'Waiting room', 'Joining — typing “H”', 'Suggestions narrow as you type (Huy).', 'lobbynew', P, '&room=DEMO&cid=c9', [`(() => { const i = document.getElementById('newname'); i.value = 'h'; i.oninput(); })()`]],
  ['05-lobby-host', 'Waiting room', 'Waiting room — host', 'Only the host (crown) can start.', 'lobby', P, '&room=DEMO&cid=c0', []],
  ['06-lobby-guest', 'Waiting room', 'Waiting room — everyone else', '', 'lobby', P, '&room=DEMO&cid=c1', []],
  ['07-tv-lobby', 'Waiting room', 'Big screen — waiting room', '', 'lobby', T, '&host&code=DEMO', []],
  ['08-turn', 'Your turn', 'Your turn', 'The player list shows the turn order: arrows, whose turn (gold), who is next (dashed).', 'turn', P, '&room=DEMO&cid=c0', []],
  ['09-turn-row2', 'Your turn', 'A card picked in the second row', 'The lifted card rises over the first row.', 'turn', P, '&room=DEMO&cid=c0', [click(card('Trà Sữa')), click(`document.querySelector('[data-act=pick]')`)]],
  ['10-zoom-food', 'Your turn', 'Card zoom — food card', '', 'zoomfood', P, '&room=DEMO&cid=c0', [click(card('Trà Sữa'))]],
  ['11-zoom-action', 'Your turn', 'Card zoom — action card', '', 'zoomfood', P, '&room=DEMO&cid=c0', [click(card('Lì Xì'))]],
  ['12-combo-start', 'Combos', 'Combo — first card picked', 'Matching cards glow. No more auto-pick: you tap each card.', 'combo', P, '&room=DEMO&cid=c0', [click(card('Trà Sữa')), click(`document.querySelector('[data-act=pick]')`)]],
  ['13-combo-three', 'Combos', 'Combo — three of a kind', '', 'combo', P, '&room=DEMO&cid=c0', [click(card('Trà Sữa')), click(`document.querySelector('[data-act=pick]')`), click(card('Trà Sữa', 1)), click(card('Trà Sữa', 2))]],
  ['14-five-start', 'Combos', '5 different — started', 'With 5+ different names in hand, every different card glows too (Xô Nước and the charm never do).', 'five', P, '&room=DEMO&cid=c0', [click(card('Trốn')), click(`document.querySelector('[data-act=pick]')`)]],
  ['15-five-ready', 'Combos', '5 different — ready', 'Five picked: “Play 5 → take from the discard”.', 'five', P, '&room=DEMO&cid=c0', [click(card('Trốn')), click(`document.querySelector('[data-act=pick]')`), click(card('Xào')), click(card('Mở')), click(card('Trà')), click(card('Phở'))]],
  ['16-dig', 'Combos', '5 different — take from the discard pile', 'One of each card in the pile; ×2 when there are more.', 'dig', P, '&room=DEMO&cid=c0', []],
  ['17-target', 'Combos', 'Who are you targeting?', 'Card backs, stacked: who holds the most at a glance.', 'combo', P, '&room=DEMO&cid=c0', [click(card('Trà Sữa')), click(`document.querySelector('[data-act=pick]')`), click(card('Trà Sữa', 1)), click(`document.querySelector('[data-act=play]')`)]],
  ['18-other-turn', 'Waiting', 'Someone else’s turn', 'Turn order in the player list; “in 2” on your own name says how far away your turn is.', 'other', P, '&room=DEMO&cid=c0', []],
  ['19-react', 'Waiting', 'Reactions', 'Painted reactions from your sheet. Button bottom right; faces drift up from it.', 'other', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=react-open]')`), `window.__fake.react('Mit','laugh'); window.__fake.react('Erik','skull'); window.__fake.react('Linh','fire')`]],
  ['20-nope', 'Đéo!', 'Đéo! window (instant card)', '', 'nope', P, '&room=DEMO&cid=c0', []],
  ['21-arrange', 'Stealing', 'Being stolen from — arrange', 'Just your cards, already shuffled once. Shuffle until you like it.', 'arrange', P, '&room=DEMO&cid=c0', []],
  ['22-pick', 'Stealing', 'Stealing — pick a card', 'No explanation text; more room between cards and the timer.', 'pick', P, '&room=DEMO&cid=c0', []],
  ['23-pick-one', 'Stealing', 'Stealing — only one card', 'One tap takes it.', 'pick1', P, '&room=DEMO&cid=c0', []],
  ['24-being-picked', 'Stealing', 'Victim watching the pick', '', 'picked', P, '&room=DEMO&cid=c0', []],
  ['25-favor', 'Prompts', 'Lì Xì — 6 cards', '', 'favor', P, '&room=DEMO&cid=c0', []],
  ['26-favor15', 'Prompts', 'Lì Xì — 15 cards', 'More cards → smaller cards and more columns. Never scrolls.', 'favor15', P, '&room=DEMO&cid=c0', []],
  ['27-defuse', 'Prompts', 'Saved — hide the Pháo', '', 'defuse', P, '&room=DEMO&cid=c0', []],
  ['28-alter', 'Prompts', 'Đổi Vận — change the future', 'Left to right; arrows on top. #1 is drawn next.', 'alter', P, '&room=DEMO&cid=c0', []],
  ['29-alter5', 'Prompts', 'Đổi Vận Lớn — five cards', '', 'alter5', P, '&room=DEMO&cid=c0', []],
  ['30-garbage', 'Prompts', 'Gom Rác — throw a card in', '', 'garbage', P, '&room=DEMO&cid=c0', []],
  ['31-blind', 'Prompts', 'Bịt Mắt — notice', 'Tucks itself away after 6 s.', 'blind', P, '&room=DEMO&cid=c0', []],
  ['32-blind-min', 'Prompts', 'Bịt Mắt — tucked away', 'A small button under the turn box; the layout does not move.', 'blind', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=blind-min]')`)]],
  ['33-ghost', 'Out', 'First ghost', 'Once each — use them wisely. Secret powers are labelled.', 'ghost', P, '&room=DEMO&cid=c0', [`(() => { const p = window.__fake.S.players[0]; p.ghost.bomb = 1; window.__fake.S.firstGhost = 'Nam'; window.__fake.broadcast(); })()`]],
  ['34-ghost2', 'Out', 'Later ghost', 'Gài Pháo is greyed out: tapping it says Linh (the first ghost) claimed it.', 'ghost2', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=ghost-claimed]')`)]],
  ['35-away', 'Away', 'Away', 'Tap anywhere to play again.', 'away', P, '&room=DEMO&cid=c0', []],
  ['36-over', 'End', 'Game over (phone)', 'Places with the cards each player still held. The highlight shows who did what to whom.', 'over', P, '&room=DEMO&cid=c0', []],
  ['37-menu', 'Menu', 'Room menu', '', 'other', P, '&room=DEMO&cid=c0', [click(`document.querySelector('[data-act=room]')`)]],
  ['38-tv-game', 'Big screen', 'Big screen — the turn wheel', 'Arrows between seats show the order; the next player is dashed. No turn box on the table.', 'tvgame', T, '&host&code=DEMO', []],
  ['39-tv-few', 'Big screen', 'Big screen — 4 cards left, order reversed', 'Arrows turned round after Quay Xe. Every card in the deck shows when 6 or fewer are left.', 'tvfew', T, '&host&code=DEMO', []],
  ['40-tv-two', 'Big screen', 'Big screen — two players', '', 'tv2', T, '&host&code=DEMO', []],
  ['41-tv-nope', 'Big screen', 'Big screen — Đéo! window', '', 'tvnope', T, '&host&code=DEMO', []],
  ['42-tv-pick', 'Big screen', 'Big screen — a steal in progress', '', 'tvpick', T, '&host&code=DEMO', []],
  ['43-tv-react', 'Big screen', 'Big screen — reactions', '', 'tvgame', T, '&host&code=DEMO', [`window.__fake.react('Mit','laugh'); window.__fake.react('Linh','shock')`]],
  ['44-tv-over', 'Big screen', 'Big screen — game over', '', 'over', T, '&host&code=DEMO', []],
  ['45-tv-empty', 'Big screen', 'Big screen — everyone offline', '', 'lobbyoff', T, '&host&code=DEMO', []]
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
