/* Ma Sói comic pages (round 7): crop-aware panel layouts.

   Every comic picture carries its SUBJECT BOX: the smallest part of the picture that still shows everything that matters
   (who is in it and what they are doing). From the box follows how far the picture may be cropped:
     - wide panels crop the top and bottom: the panel may be at most  A / boxHeight  wide (A = the picture's own w/h),
     - tall panels crop the sides: the panel must be at least  A * boxWidth  wide.
   So each picture has a range of panel shapes it fits; a panel outside that range would cut someone off.

   A page is a guillotine tree: the sheet is cut into rows or columns, each of those again the other way, down to the
   panels. Every tree with 2–3 pieces per cut is a candidate, so the pages come in many shapes. For a given night's pictures
   each tree is fitted: its cut positions are moved until every panel is inside its picture's range, the important panels
   (the morning reveal) are big and no panel is too small. When the cuts cannot get a panel into range, the panel itself
   is narrowed (or shortened) on its inner side, so the gutter next to it grows thicker: a dynamic gutter. Among the trees
   that fit well, the night's seed picks one, so no two mornings look the same. The gutters are slanted, a different
   amount and direction each page.
   Works in the browser (window.MsComic) and in node (require). */
(function (root) {
  'use strict';
  // [x0, y0, x1, y1]: the subject box, fractions of the picture (art/masoi/strip/<name>.webp)
  const SUBJ = {
    'open-1': [.08, .30, .95, .85], 'open-2': [.10, .35, .75, .95], 'open-3': [.22, .10, .90, .70], 'open-4': [.12, .30, .88, .80], 'open-5': [.05, .12, .85, .95], 'open-6': [.10, .35, .95, .95],
    'set-1': [.25, .10, .95, .65], 'set-2': [.30, .20, .95, .72], 'set-3': [.05, .30, .80, .85], 'set-4': [.10, .30, .75, .90],
    'tw-geese': [.00, .25, .95, .88], 'tw-banana': [.20, .12, .75, .90], 'tw-rooster': [.02, .08, .97, .85], 'tw-ghost': [.08, .15, .94, .92], 'tw-broom': [.03, .08, .99, .95], 'tw-scarecrow': [.20, .08, .86, .98],
    'tw-wine': [.00, .10, .95, .95], 'tw-net': [.20, .00, .85, .95], 'tw-durian': [.03, .20, .92, .95], 'tw-karaoke': [.05, .15, .98, .98], 'tw-buffalo': [.00, .10, .98, .85], 'tw-dog': [.02, .25, .88, .88],
    'chaos-1': [.12, .30, .80, .82], 'chaos-2': [.12, .15, .95, .92], 'chaos-3': [.18, .15, .80, .75], 'chaos-4': [.30, .20, .92, .92],
    'end-nobody': [.00, .22, .95, .85], 'quiet-1': [.03, .25, 1, .88], 'quiet-2': [.02, .20, .80, .88], 'quiet-3': [.03, .15, .98, .90], 'quiet-4': [.02, .22, .98, .85], 'quiet-5': [.00, .05, .95, .90], 'quiet-6': [.02, .10, .95, .92],
    'fa-1': [.05, .10, 1, .95], 'fa-2': [.15, .25, .95, .95], 'fa-3': [.08, .15, .95, .90], 'fa-4': [.03, .12, .97, .92],
    'gone-1': [.15, .20, .85, .98], 'gone-2': [.12, .30, .92, .90], 'gone-3': [.05, .35, .95, .95], 'gone-4': [.30, .05, .98, .85], 'gone-5': [.30, .05, .95, .85], 'gone-6': [.22, .35, .85, .75],
    'end-wolf-3': [.28, .02, .75, .72], 'end-wolf-6': [.30, .05, .80, .78], 'many-1': [.25, .05, .80, .70], 'many-2': [.10, .18, .90, .95], 'end-two': [.08, .12, .92, .80],
    'after-1': [.03, .25, .85, .95], 'after-2': [.05, .30, .98, .85], 'after-3': [.00, .15, .90, .95], 'after-4': [.10, .12, .95, .85]
  };
  const aspectOf = img => /^(open|end|quiet)-/.test(img) ? 1 : 1.5;
  // how much each beat matters: the reveal (who is gone, or that nobody is) gets the biggest panel
  const IMP = { set: 1, prowl: 1.1, twist: 1.35, chaos: 1.2, quiet: 1.7, false: 1.7, gone: 1.9, more: 1.5, many: 1.9, after: 1 };
  function range(img) {
    const b = SUBJ[img] || [.15, .15, .85, .85], A = aspectOf(img);
    return { A, b, lo: Math.max(.42, A * (b[2] - b[0])), hi: Math.min(3.4, A / (b[3] - b[1])) };
  }

  /* ---- the trees ---- 'R(…)' stacks its pieces top to bottom (rows), 'C(…)' puts them side by side; 'x' is a panel */
  const TREES = {};
  function trees(n, dir) {
    const k = dir + n; if (TREES[k]) return TREES[k];
    const out = []; if (n === 1) return (TREES[k] = ['x']);
    const other = dir === 'R' ? 'C' : 'R';
    (function parts(left, acc) {
      if (!left) { if (acc.length < 2) return; let combos = [[]]; acc.forEach(p => { const sub = p === 1 ? ['x'] : trees(p, other); const nx = []; combos.forEach(c => sub.forEach(s => nx.push(c.concat([s])))); combos = nx; }); combos.forEach(c => out.push(dir + '(' + c.join(',') + ')')); return; }
      if (acc.length >= 3) return;
      for (let p = 1; p <= left; p++) if (!(acc.length === 0 && p === n)) parts(left - p, acc.concat([p]));
    })(n, []);
    return (TREES[k] = out);
  }
  function parse(s) { let i = 0; function node() { if (s[i] === 'x') { i++; return null; } const d = s[i]; i += 2; const kids = []; for (;;) { kids.push(node()); if (s[i] === ',') { i++; continue; } i++; break; } return { d, kids, w: kids.map(() => 1) }; } return node(); }
  const leaves = t => t ? t.kids.reduce((a, k) => a + leaves(k), 0) : 1;
  function nodes(t, out) { out = out || []; if (t) { out.push(t); t.kids.forEach(k => nodes(k, out)); } return out; }

  /* ---- placing a tree on the sheet ---- */
  function place(t, W, H, g, slant) {
    const out = []; let bi = 0;
    (function go(t, x, y, w, h, E) {
      if (!t) { out.push({ x, y, w, h, E }); return; }
      const n = t.kids.length, sum = t.w.reduce((a, b) => a + b, 0), span = (t.d === 'C' ? w : h) - g * (n - 1);
      let at = t.d === 'C' ? x : y;
      t.kids.forEach((k, j) => {
        const len = span * t.w[j] / sum, E2 = Object.assign({}, E);
        const ln = t.lines || [];
        if (j > 0) E2[t.d === 'C' ? 'l' : 't'] = ln[j - 1];
        if (j < n - 1) E2[t.d === 'C' ? 'r' : 'b'] = ln[j];
        if (t.d === 'C') go(k, at, y, len, h, E2); else go(k, x, at, w, len, E2);
        at += len + g;
      });
    })(t, 0, 0, W, H, {});
    return out;
  }
  // every cut line gets its slant once per page: s = how far its ends lean (px), c / half = the line's middle and half length
  function setLines(t, W, H, rnd, amp) {
    (function go(t, x, y, w, h, depth) {
      if (!t) return;
      const n = t.kids.length, sum = t.w.reduce((a, b) => a + b, 0), span = (t.d === 'C' ? w : h) - 0 * (n - 1);
      t.lines = []; let at = t.d === 'C' ? x : y;
      t.kids.forEach((k, j) => {
        const len = span * t.w[j] / sum;
        if (j < n - 1) { const sgn = (rnd() < .5 ? -1 : 1), a = t.d === 'C' ? amp.c : amp.r; t.lines.push(t.d === 'C' ? { v: 1, s: sgn * a * (.5 + rnd() * .7), c: y + h / 2, half: h / 2 } : { v: 0, s: sgn * a * (.5 + rnd() * .7), c: x + w / 2, half: w / 2 }); }
        if (t.d === 'C') go(k, at, y, len, h, depth + 1); else go(k, x, at, w, len, depth + 1);
        at += len;
      });
    })(t, 0, 0, W, H, 0);
  }
  const off = (L, p) => L ? L.s * Math.max(-1, Math.min(1, (p - L.c) / L.half)) : 0;

  /* ---- fitting one tree to the night's pictures ---- */
  function shrink(r, rg, W, H) {
    let { x, y, w, h } = r; const a = w / h, eps = 1;
    if (a > rg.hi) { const w2 = h * rg.hi, cut = w - w2, L = x < eps, R = x + w > W - eps; x += L && !R ? 0 : R && !L ? cut : cut / 2; w = w2; }
    else if (a < rg.lo) { const h2 = w / rg.lo, cut = h - h2, T = y < eps, B = y + h > H - eps; y += T && !B ? 0 : B && !T ? cut : cut / 2; h = h2; }
    return { x, y, w, h };
  }
  function score(t, P, W, H, g, minSide) {
    const rs = place(t, W, H, g); let s = 0, worst = 1e9;
    rs.forEach((r, i) => {
      const p = P[i], q = shrink(r, p.rg, W, H), a = q.w / q.h, vis = Math.min(a / p.rg.A, p.rg.A / a), m = Math.min(q.w, q.h);
      const waste = 1 - q.w * q.h / (r.w * r.h), ar = q.w * q.h, minA = minSide * minSide * 1.25;
      s += p.imp * (Math.log(ar / (W * H)) + .7 * Math.log(vis)) - 1.5 * waste - 25 * Math.max(0, waste - .15); // a thick gutter is fine, a hole in the page is not
      if (m < minSide) s -= 12 * Math.pow((minSide - m) / minSide, 1.2) + 1;
      if (ar < minA) s -= 8 * (minA - ar) / minA + 1;
      const bigA = p.imp >= 1.5 ? .2 * W * H : 0; // the reveal is the payoff: never a small panel
      if (ar < bigA) s -= 8 * (bigA - ar) / bigA + 1;
      worst = Math.min(worst, m / minSide, ar / minA, bigA ? ar / bigA : 9, waste > .3 ? .5 : 9); // and no slot left more than 30 % empty
    });
    return { s, worst };
  }
  function fit(id, P, W, H, g, minSide) {
    const t = parse(id), ns = nodes(t);
    let best = score(t, P, W, H, g, minSide);
    [1.6, 1.35, 1.18, 1.08, 1.04].forEach(step => {
      for (let pass = 0; pass < 2; pass++) ns.forEach(nd => nd.w.forEach((w0, j) => {
        for (const f of [step, 1 / step]) { nd.w[j] = w0 * f; const sc = score(t, P, W, H, g, minSide); if (sc.s > best.s + 1e-9) { best = sc; w0 = nd.w[j]; } else nd.w[j] = w0; }
      }));
    });
    return { id, t, s: best.s, worst: best.worst };
  }
  const CACHE = {};
  function candidates(panels, W, H, o) {
    const key = panels.map(p => p.img + p.b).join() + '|' + Math.round(W) + 'x' + Math.round(H) + '|' + o.minSide + '|' + o.g;
    if (CACHE[key]) return CACHE[key];
    const P = panels.map(p => ({ rg: range(p.img), imp: IMP[p.b] || 1 })), n = panels.length;
    const all = trees(n, 'R').concat(trees(n, 'C')).map(id => fit(id, P, W, H, o.g, o.minSide)).sort((a, b) => b.s - a.s);
    return (CACHE[key] = { P, all });
  }

  /* ---- the page ----
     panels: [{img, b}] in reading order; W, H: the sheet (px); o: {g gutter, sl / cs slants, minSide, seed, force, pool, top}
     returns [{q: [[x%, y%] ×4], pos: 'x% y%'}] per panel, plus the chosen tree id */
  function lcg(x) { let h = (x >>> 0) || 1; return () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296; }; }
  function layout(panels, W, H, o) {
    const { P, all } = candidates(panels, W, H, o), rnd = lcg(o.seed || 1);
    let pool = all.filter(c => c.worst >= .98);
    if (o.pool) { const p2 = pool.filter(c => o.pool.indexOf(c.id) >= 0); if (p2.length) pool = p2; }
    if (!pool.length) pool = all.slice(0, 1);
    // round 8: every shape that passes the hard rules and scores near the best stays live (no short list, no cap)
    const top = pool.filter(c => c.s >= pool[0].s - (o.margin || 3) * panels.length / 4).slice(0, o.top || Infinity);
    let pick = top[Math.floor(rnd() * top.length)];
    if (o.force) pick = all.find(c => c.id === o.force) || pick;
    const t = pick.t;
    setLines(t, W, H, rnd, { r: o.sl, c: o.cs });
    const rs = place(t, W, H, o.g);
    const out = rs.map((r, i) => {
      const rg = P[i].rg, q = shrink(r, rg, W, H), E = r.E;
      const lx = yy => q.x + (E.l && q.x - r.x < 1 ? off(E.l, yy) : 0), rx = yy => q.x + q.w + (E.r && r.x + r.w - (q.x + q.w) < 1 ? off(E.r, yy) : 0);
      const ty = xx => q.y + (E.t && q.y - r.y < 1 ? off(E.t, xx) : 0), by = xx => q.y + q.h + (E.b && r.y + r.h - (q.y + q.h) < 1 ? off(E.b, xx) : 0);
      const x0 = q.x, x1 = q.x + q.w, y0 = q.y, y1 = q.y + q.h;
      const pts = [[lx(y0), ty(x0)], [rx(y0), ty(x1)], [rx(y1), by(x1)], [lx(y1), by(x0)]].map(c => [+(c[0] / W * 100).toFixed(2), +(c[1] / H * 100).toFixed(2)]);
      // hold the subject in view: centre its box in what the panel shows
      const a = q.w / q.h, b = rg.b; let px = 50, py = 50;
      if (a > rg.A) { const f = rg.A / a; if (f < 1) { const o0 = Math.max(0, Math.min(1 - f, (b[1] + b[3]) / 2 - f / 2)); py = o0 / (1 - f) * 100; } }
      else if (a < rg.A) { const f = a / rg.A; if (f < 1) { const o0 = Math.max(0, Math.min(1 - f, (b[0] + b[2]) / 2 - f / 2)); px = o0 / (1 - f) * 100; } }
      return { q: pts, pos: px.toFixed(1) + '% ' + py.toFixed(1) + '%', a: +a.toFixed(2), lo: +rg.lo.toFixed(2), hi: +rg.hi.toFixed(2) };
    });
    out.id = pick.id; out.n = top.length;
    return out;
  }
  const api = { SUBJ, range, trees, layout, candidates, aspectOf, IMP };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MsComic = api;
})(typeof window !== 'undefined' ? window : this);
