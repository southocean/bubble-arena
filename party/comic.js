/* A game's six pictures as one comic page: slanted panels, uneven sizes, a different page per game (the look of the Ma Sói
   morning comic, games/masoi/comic.js). There the panels crop the pictures; here they also carry the rule text, so a row is
   as tall as its text needs and the cuts are drawn with clip-path in px. Nothing is measured: no jump when fonts load.
   PartyComic.html({ id, panels: [{ img, alt, tag, num, body }] × 6, aria?: n => label }, wide) → HTML */
(function () {
  'use strict';
  // a page = rows of panel widths, read left to right, top to bottom
  const PHONE = [[[1], [.47, .53], [1], [.53, .47]], [[1], [.53, .47], [.47, .53], [1]], [[1], [1], [.47, .53], [.53, .47]]];
  const WIDE = [[[.40, .28, .32], [.30, .32, .38]], [[.36, .34, .30], [.28, .32, .40]], [[.34, .30, .36], [.38, .32, .30]]];
  const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const px = (base, d) => d ? 'calc(' + base + ' - ' + d.toFixed(1) + 'px)' : base;

  function html(o, wide) {
    const h = hash(o.id), pages = wide ? WIDE : PHONE, rows = pages[h % pages.length];
    const R = wide ? 14 : 9, V = wide ? 26 : 12, G = wide ? 9 : 7; // lean of the row cuts, of the column cuts, gutter
    let k = 0, sgn = h & 8 ? 1 : -1, out = '';
    rows.forEach((row, r) => {
      const up = sgn, down = -sgn; sgn = -sgn; // the cuts above and below lean opposite ways
      let x = 0, lean = h & 16 ? 1 : -1, cells = '';
      row.forEach((w, c) => {
        const x2 = x + w, p = o.panels[k], first = c === 0, last = c === row.length - 1;
        const top = X => r === 0 ? 0 : R * (up > 0 ? X : 1 - X), bot = X => r === rows.length - 1 ? 0 : R * (down > 0 ? 1 - X : X);
        const lt = first ? 0 : lean > 0 ? V : 0, lb = first ? 0 : lean > 0 ? 0 : V; // the left side follows the cut before it
        if (!first) lean = -lean;
        const rt = last ? 0 : lean > 0 ? 0 : V, rb = last ? 0 : lean > 0 ? V : 0;
        const poly = 'polygon(' + lt + 'px ' + top(x).toFixed(1) + 'px,' + px('100%', rt) + ' ' + top(x2).toFixed(1) + 'px,' + px('100%', rb) + ' ' + px('100%', bot(x2)) + ',' + lb + 'px ' + px('100%', bot(x)) + ')';
        const side = w === 1;
        cells += '<button type="button" class="cm-p' + (side ? ' side' + (r % 2 ? ' flip' : '') : '') + (k === 5 ? ' win' : '') + (k === 0 ? ' need' : '') + '" data-panel="' + k + '" style="flex:' + (w * 100).toFixed(0) + ' 1 0;--poly:' + poly + (first ? '' : ';margin-left:' + (G - V) + 'px') + '" aria-label="' + (o.aria ? o.aria(k + 1) : 'Open picture ' + (k + 1) + ' in the slide show') + '">' +
          '<span class="cm-in"><span class="cm-pic"><img src="' + p.img + '" alt="' + p.alt + '" decoding="async"></span>' +
          '<span class="cm-cap">' + (p.num ? '<b class="cm-num">' + p.num + '</b>' : '<b class="cm-tag">' + p.tag + '</b>') + p.body + '</span></span></button>';
        x = x2; k++;
      });
      out += '<div class="cm-row"' + (r ? ' style="margin-top:' + (G - R) + 'px"' : '') + '>' + cells + '</div>';
    });
    return '<div class="comic' + (wide ? ' wide' : '') + '">' + out + '</div>';
  }
  window.PartyComic = { html };
})();
