/* Languages. The games are written in Vietnamese; English is a layer on top, so no game needs to know about it.
   The shell, Pháo Nổ, Câu Chốt and parts of the card games are written in English: in Vietnamese the same layer runs the
   other way with one dictionary, i18n/vi.js ({ 'English': 'Tiếng Việt' }).
   - Every screen passes through morph()/paint() in app.js, which call I18N.dom(); a MutationObserver catches the rest
     (toasts, flying labels, textContent). Its callback runs before the browser paints, so Vietnamese never flashes.
   - Dictionaries: i18n/<id>.js, each calling I18N.add(id, { 'Tiếng Việt': 'English', '{0} đang đánh': '{0} is playing' }).
     Keys are the text between two tags, as shown (trimmed, single spaces). {0}, {1}… stand for anything (names, numbers);
     what they catch is translated too. The game being played is looked up first, then 'common', then the other games.
   - Only the dictionaries of the chosen language load. Vietnamese is the default.
   - What people write or are called is never translated: put data-raw on it (the chat bubbles are in RAW below).
   Docs: docs/I18N.md. Coverage: LANG2=en MISS=out.json node test/shots.mjs … lists the text that has no English yet. */
(function () {
  'use strict';
  const KEY = 'ba-lang';
  const IDS = ['common', 'phao', 'cards', 'poker', 'tala', 'sam', 'tienlen', 'uno', 'tranhke', 'masoi', 'baucua', 'spy', 'matma', 'giangho', 'noigian',
    'khanhoang', 'xuyenviet', 'lathinh', 'bayla', 'thoikhoi', 'daovang', 'chemgio', 'bangmau', 'nhanhmat', 'cangua', 'dongtam', 'oanquan', 'duatrau',
    'chongoc', 'typhu', 'nhama', 'tamquoc', 'cauchot', 'nothan', 'cuopqua'];
  const CARDS = { poker: 1, tala: 1, sam: 1, tienlen: 1 }; // these share games/cards/ui.js
  const ASIS = '[data-raw], .chat-bub, .chat-tt, .cc-pcard p, .cc-acard > span, .cc-play p, .cc-pq, .cc-lines p, script, style'; // people's words, Câu Chốt's cards
  const RAW = ASIS + ', .chat-in, textarea'; // text only: their placeholders are translated
  const ATTRS = ['title', 'aria-label', 'placeholder', 'alt'];
  let lang = 'vi';
  try { lang = new URLSearchParams(location.search).get('lang') || localStorage.getItem(KEY) || 'vi'; } catch (e) { /* private mode */ }
  if (lang !== 'en') lang = 'vi';
  const en = lang === 'en';
  if (!en) IDS.splice(0, IDS.length, 'vi');

  const books = {}; // id -> { exact: Map, pats: [{ re, to, w }] }
  let scope = '', names = new Set(), cache = new Map();
  const norm = s => s.replace(/\s+/g, ' ').trim();
  const HAS = /[A-Za-zÀ-ỹ]/;
  function add(id, dict) {
    const b = books[id] || (books[id] = { exact: new Map(), pats: [] });
    for (const k of Object.keys(dict)) {
      const key = norm(k), to = dict[k];
      if (!/\{\d\}/.test(key)) { b.exact.set(key, to); continue; }
      const order = [], re = key.split(/(\{\d\})/).map(p => {
        const m = /^\{(\d)\}$/.exec(p);
        if (m) { order.push(+m[1]); return '(.+?)'; }
        return p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      }).join('');
      b.pats.push({ re: new RegExp('^' + re + '$'), order, to, w: key.replace(/\{\d\}/g, '').length });
    }
    b.pats.sort((x, y) => y.w - x.w); // the most specific pattern wins
    if (!en) { // an emoji in front often becomes a picture: the words alone count too
      const bare = x => x.replace(/^(?:\p{Extended_Pictographic}[\uFE0F\u200D]*|\s)+/u, ''), more = {};
      for (const k of Object.keys(dict)) { const w = bare(norm(k)); if (w && w !== norm(k) && !b.exact.has(w)) more[w] = bare(dict[k]); }
      if (Object.keys(more).length) add(id, more);
    }
    cache.clear();
  }
  function shelves() {
    const ids = [scope]; if (CARDS[scope]) ids.push('cards'); ids.push('common');
    IDS.forEach(i => { if (ids.indexOf(i) < 0) ids.push(i); });
    return ids.map(i => books[i]).filter(Boolean);
  }
  function look(s, deep) {
    if (names.has(s)) return s;
    const bs = shelves();
    for (const b of bs) if (b.exact.has(s)) return b.exact.get(s);
    for (const b of bs) for (const p of b.pats) {
      const m = p.re.exec(s); if (!m) continue;
      const got = {}; p.order.forEach((n, i) => { const x = m[i + 1]; got[n] = deep < 3 && HAS.test(x) ? (tr(x, deep + 1) || x) : x; });
      return p.to.replace(/\{(\d)\}/g, (_, n) => (got[n] == null ? '' : got[n]));
    }
    return null;
  }
  const SPLIT = /( · |[.!?…:] |, | \(|\)$|^[(]|[.!?…:,]$)/;
  function tr(s, deep) { // null = no English for it
    const hit = look(s, deep); if (hit != null) return hit;
    const lead = /^([^A-Za-zÀ-ỹ0-9“{(]+)(.+)$/.exec(s); // an icon or a sign in front: look up the words alone
    if (lead) { const h = look(lead[2], deep); if (h != null) return lead[1] + h; }
    const parts = s.split(SPLIT); if (parts.length < 2) return null;
    let any = false;
    const out = parts.map((p, i) => {
      if (i % 2 || !HAS.test(p)) return p;
      const k = norm(p), h = look(k, deep); if (h == null) return p;
      any = true; return p.replace(k, () => h);
    });
    return any ? out.join('') : null;
  }
  // '{0} wins' also serves "Bạn": You wins -> You win (also when You and the verb are two pieces of text, see node())
  const base = w => ({ is: 'are', was: 'were', has: 'have', does: 'do', goes: 'go', 'isn’t': 'aren’t', 'doesn’t': 'don’t', 'hasn’t': 'haven’t', 'wasn’t': 'weren’t' })[w] ||
    (/^(always|as|this|its|yours|perhaps|plus|us)$|ss$|us$/.test(w) ? w : /[^aeiou]ies$/.test(w) ? w.slice(0, -3) + 'y' : /(ch|sh|ss|x|zz)es$/.test(w) ? w.slice(0, -2) : /s$/.test(w) ? w.slice(0, -1) : w);
  const VERB = /^(\s*)([a-z]+(?:n’t)?)(?=\s|$|[!.,:])/;
  const you = s => s.replace(/^(\W*You )([a-z]+(?:n’t)?)\b(?!’)/, (_, a, w) => a + base(w));
  const ONE = /(^|[^\d.,])1 (times|hands|kicks|doubles|sticks|cards|points|coins|rounds|votes|turns|squares|players|games|souls|stages)\b/g;
  const neat = s => (en ? s.replace(ONE, (_, a, w) => a + '1 ' + w.slice(0, -1)).replace(/(^|[^\d.])(\d{1,3})\.(\d{3})(?![\d.])/g, '$1$2,$3') : s);
  const miss = new Map();
  function t(text) {
    if (!text) return text;
    if (!HAS.test(text)) return neat(text);
    const k = scope + '|' + text; let r = cache.get(k);
    if (r === undefined) {
      const s = norm(text), h = tr(s, 0);
      if (h == null && !names.has(s)) miss.set(s, scope);
      r = h == null ? text : /^\s*/.exec(text)[0] + neat(en && /^\W*(Bạn|You) /.test(s) ? you(h) : h) + /\s*$/.exec(text)[0];
      if (cache.size > 6000) cache.clear();
      cache.set(k, r);
    }
    return r;
  }
  const done = new WeakMap(); // text node -> what we wrote: never translate our own English again
  function node(n) {
    if (done.get(n) === n.nodeValue) return;
    let v = t(n.nodeValue);
    if (v !== n.nodeValue) {
      const p = n.previousSibling; if (en && p && p.textContent.trim() === 'You') v = v.replace(VERB, (_, a, w) => a + base(w));
      n.nodeValue = v;
    }
    done.set(n, v);
  }
  function attrs(e) { for (const a of ATTRS) if (e.hasAttribute(a)) { const o = e.getAttribute(a), v = t(o); if (v !== o) e.setAttribute(a, v); } }
  function dom(root) {
    if (!root) return root;
    if (root.nodeType === 3) { if (!(root.parentElement && root.parentElement.closest(RAW))) node(root); return root; }
    if (root.nodeType !== 1 || (root.closest && root.closest(ASIS))) return root;
    attrs(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, { acceptNode: n => {
      if (n.nodeType === 1 && n.matches(ASIS)) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    } });
    for (let n = w.nextNode(); n; n = w.nextNode()) { if (n.nodeType === 3) node(n); else attrs(n); }
    return root;
  }
  function watch() {
    new MutationObserver(list => {
      for (const m of list) {
        if (m.type === 'characterData') dom(m.target);
        else if (m.type === 'attributes') { if (!m.target.closest('[data-raw]')) attrs(m.target); }
        else m.addedNodes.forEach(dom);
      }
    }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  function set(l) {
    try { localStorage.setItem(KEY, l); localStorage.setItem('ms-lang', l); } catch (e) { /* private mode */ }
    const u = new URL(location.href); u.searchParams.delete('lang'); location.replace(u.href); // a clean start; a room remembers your seat
    if (u.href === location.href) location.reload();
  }
  /* What people typed (clues, answers) must never be half translated: if the whole of it is not in the dictionary (a bot's
     canned line is), it is treated like a name and left alone. */
  const TYPED = { chemgio: 1, spy: 1, matma: 1, bangmau: 1, tranhke: 1 }, FIELDS = { text: 1, ans: 1, mineAns: 1, word: 1, clue: 1, cue: 1, cues: 1, said: 1 };
  function typed(o, key, out) {
    if (typeof o === 'string') { const s = norm(o); if (FIELDS[key] && s && !names.has(s) && (!en || look(s, 0) == null)) out.push(s); return; }
    if (Array.isArray(o)) o.forEach(x => typed(x, key, out));
    else if (o && typeof o === 'object') Object.keys(o).forEach(k => typed(o[k], FIELDS[k] ? k : FIELDS[key] && typeof o[k] === 'string' ? key : k, out));
  }
  /* An English word typed into a word game goes to the room as the Vietnamese original, so it can be checked there
     (Ai Là Gián Điệp: the last guess; Mật Mã: a clue may not be a word on the board). Anything else is sent as typed. */
  function back(text, id) {
    const b = en && books[id], s = norm(String(text || '')).toLowerCase(); if (!b || !s) return text;
    for (const [vi, e] of b.exact) if (norm(e).toLowerCase() === s) return vi;
    return text;
  }
  // the game on screen, and everyone's names (a player called "Thu" stays Thu)
  function ctx(v) {
    if (!v) return;
    const g = v.phase === 'lobby' ? 'common' : (v.gameId || 'phao');
    const ns = [].concat(v.claims || [], (v.players || []).map(p => p && p.name), v.online || [], v.watchers || []).filter(x => typeof x === 'string');
    if (g !== scope || ns.some(n => !names.has(n))) { scope = g; ns.forEach(n => names.add(n)); cache.clear(); }
    if (TYPED[g]) { const out = []; typed(v, '', out); if (out.length) { out.forEach(x => names.add(x)); cache.clear(); } }
  }
  window.I18N = { lang, en, t, dom, add, set, ctx, back, miss: () => Array.from(miss, ([text, game]) => ({ text, game })) };
  const tag = document.currentScript, dir = tag.src.replace(/i18n\.js.*$/, ''), ver = (/\?v=\w+/.exec(tag.src) || [''])[0];
  document.documentElement.lang = lang;
  if (en) { // html.en: the words written in CSS, i18n/en.css
    document.documentElement.classList.add('en');
    document.write('<link rel="stylesheet" href="' + dir + 'en.css' + ver + '">');
  }
  IDS.forEach(i => document.write('<script src="' + dir + i + '.js' + ver + '"><\/script>'));
  watch();
})();
