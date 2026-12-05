// Xuyên Việt shots: [file, group, title, note, scene, 'phone'|'tv', extra, steps]
const P = 'phone', T = 'tv', ME = '&room=DEMO&cid=c0', TV = '&host&code=DEMO';
const G = 'Xuyên Việt — phone', GT = 'Xuyên Việt — big screen';
const tap = sel => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('missing ${sel.replace(/'/g, '')}'); e.dispatchEvent(new MouseEvent('click', { bubbles: true })); })()`;
// picking a route the way a player does: a tap zooms the map in, then a tap on the route's middle (the nearest side wins)
const route = id => [
  `(() => { const U = window.XuyenVietUI, g = U._geo(window.XuyenViet.RT[${JSON.stringify(id)}]); U._state.zoom = { x: Math.max(70, Math.min(290, g.mid[0])), y: Math.max(95, Math.min(360, g.mid[1])), k: 2.2 }; window.__fake.broadcast(); })()`,
  `(() => { const p = document.querySelector('.xv-hit[data-r=${JSON.stringify(id)}]'); if (!p) throw new Error('missing hit ${id}'); const q = p.getPointAtLength(p.getTotalLength() / 2), m = p.getScreenCTM();
    p.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: q.x * m.a + q.y * m.c + m.e, clientY: q.x * m.b + q.y * m.d + m.f })); })()`];
// Hoàng Sa and Trường Sa (names and dots) must be in sight on every unzoomed map: inside the frame, nothing over them
const isles = `(() => { const bad = []; if (!document.querySelector('.xv-mapin')) throw new Error('islands: no map');
  document.querySelectorAll('.xv-mapin:not(.zoomed)').forEach(mi => {
    const R0 = mi.getBoundingClientRect(), svg = mi.querySelector(':scope > .xv-svg'); if (!R0.width || !svg) return;
    svg.querySelectorAll('.xv-isn, .xv-isl circle').forEach(e => {
      const r = e.getBoundingClientRect(), y = r.top + r.height / 2, nm = e.textContent || 'dot';
      (e.tagName === 'text' ? [r.left + 1, r.left + r.width / 2, r.right - 1] : [r.left + r.width / 2]).forEach(x => {
        if (x < R0.left || x > R0.right || r.top < R0.top || r.bottom > R0.bottom) { bad.push(nm + ' outside the frame'); return; }
        const h = document.elementFromPoint(x, y);
        if (!h || h.closest('.xv-mapin') !== mi || h.closest('.xv-tix, .xv-last, .xv-emn, .xv-cyn')) bad.push(nm + ' covered by ' + (h ? h.tagName + '#' + h.id + '.' + String(h.className.baseVal ?? h.className) + '<' + (h.parentElement && h.parentElement.tagName + '#' + h.parentElement.id + '.' + h.parentElement.className) + '@' + Math.round(x) + ',' + Math.round(y) : 'nothing'));
      });
    });
  });
  if (bad.length) throw new Error('islands: ' + bad.slice(0, 4).join('; ')); })()`;
const claim = (n, r) => `window.__xv.claim(${JSON.stringify(n)}, ${JSON.stringify(r)})`;
// ticket names never run past their card or under its points
const fits = `(() => { const bad = [];
  document.querySelectorAll('.xv-tk b, .xv-otk b, .xv-etk li b').forEach(b => {
    const box = b.closest('button, li').getBoundingClientRect(), rg = document.createRange(); rg.selectNodeContents(b); const r = rg.getBoundingClientRect(), em = b.closest('button, li').querySelector('em');
    if (r.right > box.right - 2) bad.push(b.textContent + ' runs out');
    if (em) { const e = em.getBoundingClientRect(); if (r.right > e.left - 1 && r.left < e.right && r.bottom > e.top + 1 && r.top < e.bottom - 1) bad.push(b.textContent + ' under its points ' + [r.left, r.right, r.top, r.bottom, e.left, e.right, e.top, e.bottom].map(Math.round).join(',')); }
  });
  if (bad.length) throw new Error('fit: ' + bad.slice(0, 4).join('; ')); })()`;
export default [
  ['v01-lobby', G, 'Waiting room set to Xuyên Việt', 'Toa per player, turn clock; seat order is the turn order.', 'xvlobby', P, ME, [`document.querySelector('.pk-opts') && document.querySelector('.pk-opts').scrollIntoView({ block: 'center' })`]],
  ['v02-start', G, 'Start: choose your tickets', '3 vé, keep at least 2; the map draws each ticket; tap one to drop it.', 'xvstart', P, ME, [isles, fits]],
  ['v03-start-drop', G, 'Start: one ticket dropped', '', 'xvstart', P, ME, [tap('.xv-otk[data-act=xv-keep]')]],
  ['v04-start-wait', G, 'Start: waiting for the others', '', 'xvstartwait', P, ME, [fits]],
  ['v05-turn', G, 'Your turn', 'Tap a card or the deck to draw, tap a route to claim, or Rút vé.', 'xvturn', P, ME, [isles]],
  ['v06-ticket-lit', G, 'A ticket tapped: its cities light up', '', 'xvturn', P, ME, [tap('.xv-tk[data-id=t1]')]],
  ['v07-route', G, 'A route picked: Hà Nội – Hải Phòng', 'The cost shows on the hand (−2 Lục); the map zooms in on it.', 'xvturn', P, ME, [...route('r15')]],
  ['v08-route-grey', G, 'A grey route: pay with any colour', 'Tap a colour or Đầu Máy on the hand to change how you pay.', 'xvturn', P, ME, [...route('r4'), tap('.xv-hc[data-c=vang]')]],
  ['v09-route-loco', G, 'Paying with Đầu Máy', 'BMT – Nha Trang (Tím 2): 1 Tím + 1 Đầu Máy.', 'xvturn', P, ME, [...route('r52')]],
  ['v10-route-short', G, 'A route you can’t pay for', 'Says what is missing; only Bỏ chọn.', 'xvturn', P, ME, [...route('r34a')]],
  ['v11-claimed', G, 'Claim: the cars drop in', '', 'xvturn', P, ME, [...route('r15'), tap('[data-act=xv-claim]'), 'WAIT:900']],
  ['v12-drew', G, 'One card drawn: one more', 'A face-up Đầu Máy is dimmed for the second card.', 'xvdrew', P, ME, []],
  ['v13-tickets', G, 'Rút vé: keep at least 1', '', 'xvtickets', P, ME, []],
  ['v14-wait', G, 'Someone else’s turn', '', 'xvwait', P, ME, [isles]],
  ['v15-other-claim', G, 'Someone else claims (Erik)', '', 'xvwait', P, ME, [claim('Erik', 'r23'), 'WAIT:1100']],
  ['v16-zoom', G, 'Map zoomed in (tap the map)', '', 'xvwait', P, ME, [`(() => { const s = document.querySelector('.xv-svg'), r = s.getBoundingClientRect(); s.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: r.left + r.width * .35, clientY: r.top + r.height * .2 })); })()`]],
  ['v17-clock', G, 'With a turn clock', '', 'xvturnclock', P, ME, []],
  ['v18-last', G, 'The last round', '', 'xvlast', P, ME, []],
  ['v38-keep-done', G, 'Start: the last ticket choice is in', 'Every seat shows its ✓ for a beat (900 ms) before the first turn: the phase finishes on screen.', 'xvkept', P, ME, []],
  ['v39-final-claim', G, 'The very last turn: the claim plays out first', 'Nam claims on the final turn: the board stays (Hết ván) while the cards fly, the cars drop and the points pop; only then the end screen.', 'xvfin', P, ME, [...route('r15'), tap('[data-act=xv-claim]'), 'WAIT:1300']],
  ['v19b-end-reveal', G, 'The end, mid-reveal', 'The rows count in from last place up (routes, + tickets, ⭐, − tickets, the total); "Ai thắng?" until the winner lands.', 'xvend', P, ME, ['WAIT:4200']],
  ['v19-end', G, 'The end: scores counted, your map, the moments', 'Settled: the winner stamped, gold ring and slow rays on the winner’s row.', 'xvend', P, ME, ['WAIT:16000', isles, fits]],
  ['v20-end-sel', G, 'The end: another player’s map', '', 'xvend', P, ME, ['WAIT:15000', tap('.xv-er:nth-child(2)'), isles]],
  ['v21-end-2', G, 'The end: 2 players', '', 'xvend2', P, ME + '&n=2', ['WAIT:9000', isles, fits]],
  ['v22-rules', G, 'Rules', '', 'xvturn', P, ME, [tap('[data-act=xv-guide]')]],
  ['v23-5p', G, '5 players, two-digit counts', 'Every player with 10+ cards and 10 tickets: nothing in the strip may clip.', 'xvturn', P, ME + '&n=5', [`(() => { const S = window.__S(); S.xv.order.forEach(n => { S.xv.tickets[n] = S.xv.tickets[n].concat(['t2', 't4', 't5', 't6', 't7', 't8', 't10', 't11', 't12', 't13']).slice(0, 10); S.xv.hands[n].do += 10; }); window.__fake.broadcast(); })()`, isles]],
  ['v24-2p', G, '2 players: your turn', '', 'xvturn', P, ME + '&n=2', [isles]],
  ['v25-start-clock', G, 'Start with a clock', '', 'xvstartclock', P, ME, []],
  ['v26-tickets7', G, 'Seven tickets in hand', 'Past 4, the 3 that matter most show over the sea and +N vé opens the rest; Hoàng Sa and Trường Sa stay in sight.', 'xvturn7', P, ME, [isles, fits]],
  ['v32-tickets-open', G, 'Seven tickets: the whole list', 'Tapped +4 vé nữa: every ticket, two columns, over the map; tap one (its cities ring) or Thu gọn.', 'xvturn7', P, ME, [tap('.xv-more'), fits]],
  ['v33-double-side', G, 'Picking the second side of a double', 'Zoomed in, a tap goes to the nearest route: the right-hand side of Hà Nội – Ninh Bình.', 'xvturn', P, ME, [...route('r17b')]],
  ['v27-blocked', G, 'Being blocked', 'Erik takes a route on your ticket: after his cars land, a shake and the word floats off the ticket itself.', 'xvwait', P, ME, ['window.__xv.blockNam()', 'WAIT:3200']],
  ['v28-ticket-done', G, 'Finishing a ticket mid-game', 'Hà Nội – Ninh Bình completes Lạng Sơn – Ninh Bình: the cities ring green.', 'xvdone', P, ME, [...route('r17a'), tap('[data-act=xv-claim]'), 'WAIT:2300']],
  ['v29-redeal', G, 'Three Đầu Máy face up: the row is dealt again', 'The old row slides away, new cards come off the deck.', 'xvredeal', P, ME, [tap('.xv-slot[data-i="2"]'), 'WAIT:750']],
  ['v30-shut', G, '3 players: a double route with one side shut', 'Quy Nhơn – Nha Trang: Mít has one side, the other fades out.', 'xvshut', P, ME + '&n=3', ['window.__xv.zoom(195, 318)']],
  ['v31-claimed-after', G, 'Claim: the points, then it settles', '', 'xvturn', P, ME, [...route('r15'), tap('[data-act=xv-claim]'), 'WAIT:1900']],
  ['v52-tap-route-out', G, 'Zoomed out: a tap right on a lone route picks it', 'Điện Biên – Viêng Chăn has no other route near: one tap selects it and zooms in (a tap between routes only zooms).', 'xvturn', P, ME, [`(() => { const g = window.XuyenVietUI._geo(window.XuyenViet.RT.r24), s = document.querySelector('.xv-svg'), m = s.getScreenCTM(); s.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: g.mid[0] * m.a + g.mid[1] * m.c + m.e, clientY: g.mid[0] * m.b + g.mid[1] * m.d + m.f })); })()`, 'WAIT:500', `(() => { if (window.XuyenVietUI._state.sel !== 'r24') throw new Error('not picked: ' + window.XuyenVietUI._state.sel); })()`]],
  ['v34-zoom-myturn', G, 'Zoomed in while waiting, then my turn comes', 'The zoom stays: the next tap picks a route, it does not zoom again.', 'xvwait', P, ME, ['window.__xv.zoom(150, 175)', 'WAIT:300', 'window.__xv.toNam()', 'WAIT:600']],
  ['v35-zoom-other-claim', G, 'Zoomed in while someone else claims', 'Erik claims right where I am looking: the cars drop in at the zoomed scale.', 'xvwait', P, ME, [`(() => { const g = window.XuyenVietUI._geo(window.XuyenViet.RT['r23']); window.__xv.zoom(Math.max(70, Math.min(290, g.mid[0])), Math.max(95, Math.min(360, g.mid[1]))); })()`, 'WAIT:300', claim('Erik', 'r23'), 'WAIT:1100']],
  ['v36-end-5p', G, 'The end: 5 players', '', 'xvend', P, ME + '&n=5', ['WAIT:19000', isles, fits]],
  ['v37-ticket-pick', G, 'A ticket tapped: its cities pulse, their names light up', '', 'xvturn', P, ME, [tap('.xv-tk[data-id=t27]')]],
  ['v53-hand-pick', G, 'Beginner help: tap a colour in your hand', 'Only the colours you hold show. Tapping Vàng puts a ✚ marker on every route Vàng pays for.', 'xvturn', P, ME, [tap('.xv-hc[data-c=vang]'), `(() => { if (!document.querySelector('.xv-mk')) throw new Error('no markers'); })()`]],
  ['v54-marker-pick', G, 'Beginner help: tap a marker', 'The map zooms in on that route and picks it; Chiếm names the route (pick, then confirm).', 'xvturn', P, ME, [tap('.xv-hc[data-c=vang]'), tap('.xv-mk.one'), 'WAIT:400']],
  ['v54b-marker-claim', G, 'Beginner help: marker → Chiếm', 'A lone marker picked, then Chiếm: the map stays zoomed in while the cars drop and the points pop.', 'xvturn', P, ME, [tap('.xv-hc[data-c=vang]'), tap('.xv-mk.one'), 'WAIT:400', tap('[data-act=xv-claim]'), 'WAIT:1100']],
  ['v54c-marker-cluster', G, 'Beginner help: a ✚N disc tapped', 'Markers too close together share one disc; a tap zooms in until they stand apart.', 'xvturn', P, ME, [tap('.xv-hc[data-c=vang]'), tap('.xv-mk.many'), 'WAIT:400']],
  ['v56-eu-turn', G, 'Châu Âu: your turn', 'The Europe map fills the phone’s width; the tickets sit in the band over North Africa.', 'xvturn', P, ME + '&map=eu', [fits]],
  ['v57-eu-marks', G, 'Châu Âu: tap a colour', 'Trắng in hand: ✚ on every route it pays for.', 'xvturn', P, ME + '&map=eu', [tap('.xv-hc[data-c=trang]'), `(() => { if (!document.querySelector('.xv-mk')) throw new Error('no markers'); })()`]],
  ['v58-eu-pick', G, 'Châu Âu: a marker tapped', '', 'xvturn', P, ME + '&map=eu', [tap('.xv-hc[data-c=trang]'), tap('.xv-mk.one'), 'WAIT:400']],
  ['v58b-eu-claim', G, 'Châu Âu: marker → Chiếm', '', 'xvturn', P, ME + '&map=eu', [tap('.xv-hc[data-c=trang]'), tap('.xv-mk.one'), 'WAIT:400', tap('[data-act=xv-claim]'), 'WAIT:1100']],
  ['v59-eu-end', G, 'Châu Âu: the end', '', 'xvend', P, ME + '&map=eu', ['WAIT:16000', fits]],
  ['v60-world-turn', G, 'Thế giới: your turn', 'The world map: the Atlantic in the middle; tickets in the Southern Ocean band.', 'xvturn', P, ME + '&map=world', [fits]],
  ['v61-world-marks', G, 'Thế giới: tap a colour', '', 'xvturn', P, ME + '&map=world', [tap('.xv-hc[data-c=trang]'), `(() => { if (!document.querySelector('.xv-mk')) throw new Error('no markers'); })()`]],
  ['v62-world-pick', G, 'Thế giới: a marker tapped', '', 'xvturn', P, ME + '&map=world', [tap('.xv-hc[data-c=trang]'), tap('.xv-mk.one'), 'WAIT:400']],
  ['v63-world-end', G, 'Thế giới: the end', '', 'xvend', P, ME + '&map=world', ['WAIT:16000', fits]],
  ['v55-block-impact', G, 'Being blocked: the impact frame', 'Mid-shake: the bar, the hand and the ticket panel stay put.', 'xvwait', P, ME, ['window.__xv.blockNam()', 'WAIT:2150']],
  ['v40-tv-start', GT, 'Big screen: choosing tickets', '', 'xvstartwait', T, TV, []],
  ['v41-tv-turn', GT, 'Big screen: mid-game', '', 'xvwait', T, TV, [isles]],
  ['v42-tv-claim', GT, 'Big screen: a long claim drops in', '', 'xvwait', T, TV, [claim('Erik', 'r58'), 'WAIT:1300']],
  ['v43-tv-last', GT, 'Big screen: the last round', '', 'xvlast', T, TV, []],
  ['v49-tv-keep-done', GT, 'Big screen: everyone has chosen tickets', 'Every seat ✓ for a beat before the first turn.', 'xvkept', T, TV, []],
  ['v50-tv-final-claim', GT, 'Big screen: the final claim plays out', 'Erik’s claim on the very last turn: Hết ván, the cars drop and the points pop on the board before the end screen.', 'xvfinwait', T, TV, [claim('Erik', 'r58'), 'WAIT:1500', isles]],
  ['v44b-tv-end-reveal', GT, 'Big screen: the end, mid-reveal', 'Last place counted first; the moments roll in down the right column.', 'xvend', T, TV, ['WAIT:5000']],
  ['v44-tv-end', GT, 'Big screen: the end', 'Settled: the winner stamped, rays and the gold ring on the winner’s row; the ranking and the moments fill their columns.', 'xvend', T, TV, ['WAIT:16000', isles]],
  ['v45-tv-end-b', GT, 'Big screen: the end, next player’s map', '', 'xvend', T, TV, ['WAIT:21000']],
  ['v51-tv-end-5p', GT, 'Big screen: the end, 5 players', '', 'xvend', T, TV + '&n=5', ['WAIT:19000', isles]],
  ['v46-tv-5p', GT, 'Big screen: 5 players', '', 'xvwait', T, TV + '&n=5', [isles]],
  ['v64-tv-eu', GT, 'Big screen: Châu Âu mid-game', '', 'xvwait', T, TV + '&map=eu', []],
  ['v65-tv-world', GT, 'Big screen: Thế giới mid-game', '', 'xvwait', T, TV + '&map=world', []],
  ['v66-tv-eu-end', GT, 'Big screen: Châu Âu, the end', '', 'xvend', T, TV + '&map=eu', ['WAIT:16000']],
  ['v67-tv-world-end', GT, 'Big screen: Thế giới, the end', '', 'xvend', T, TV + '&map=world', ['WAIT:16000']],
  ['v47-tv-clock', GT, 'Big screen: with a clock', '', 'xvturnclock', T, TV, [isles]],
  ['v48-tv-lastbanner', GT, 'Big screen: the last-round banner', 'Linh drops to 2 toa: after the cars land and the points, the banner.', 'xvwait', T, TV, ["window.__xv.lastBy('Linh')", 'WAIT:2300']]
];
