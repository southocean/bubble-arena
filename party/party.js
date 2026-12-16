(function () {
  'use strict';

  const VERSION = '202612162330';
  const FREE_PROP = /^(chairs?|(?:long\s+)?tables?|music(?:\s+player)?|timers?)$/i;
  const YT_ID = /^[a-zA-Z0-9_-]{6,20}$/;

  const FILTER_GROUPS = [
    { key: 'who', label: 'Who', options: [['kids', 'Kids'], ['family', 'Family'], ['adults', 'Adults']] },
    { key: 'energy', label: 'Energy', options: [['active', 'Active'], ['moving', 'Moving'], ['seated', 'Seated']] },
    { key: 'mood', label: 'Mood', options: [['loud', 'Loud'], ['chatty', 'Chatty'], ['quiet', 'Quiet']] },
    { key: 'players', label: 'Players', options: [['2', 'Just 2'], ['3-5', '3\u20135'], ['6-10', '6\u201310'], ['11-20', '11\u201320'], ['21+', '21+']] },
    { key: 'where', label: 'Where', options: [['inside', 'Inside'], ['outside', 'Outside']] }
  ];

  const TOGGLE_FILTERS = [
    ['noProps', 'No props'],
    ['trad', 'Traditional'],
    ['xmas', 'Christmas']
  ];

  const PLAYER_RANGES = {
    '2': [2, 2],
    '3-5': [3, 5],
    '6-10': [6, 10],
    '11-20': [11, 20],
    '21+': [21, 999]
  };

  const ALLOWED = {};
  FILTER_GROUPS.forEach(g => { ALLOWED[g.key] = new Set(g.options.map(o => o[0])); });

  const TILE_PALETTE = [
    { bg: '#EADAC2', ink: '#14213D' },
    { bg: '#D6ECE8', ink: '#14213D' },
    { bg: '#F4DFB0', ink: '#14213D' },
    { bg: '#F7D7CE', ink: '#14213D' },
    { bg: '#DDE3EE', ink: '#14213D' },
    { bg: '#E6E2CE', ink: '#14213D' }
  ];

  const ICONS = {
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6L8.5 12l6 6"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4.5" height="14" rx="1"/><rect x="13.5" y="5" width="4.5" height="14" rx="1"/></svg>',
    tip: '<svg class="note-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.7.5 1.2 1.2 1.4 2.1h4.2c.2-.9.7-1.6 1.4-2.1A6 6 0 0 0 12 3z"/></svg>',
    kids: '<svg class="note-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7.5" r="3.2"/><path d="M6.5 20v-2a5.5 5.5 0 0 1 11 0v2"/></svg>',
    warn: '<svg class="note-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5L2.8 19.5h18.4L12 3.5z"/><path d="M12 10v4.5"/><circle cx="12" cy="17.2" r="0.8" fill="currentColor" stroke="none"/></svg>',
    globe: '<svg class="note-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.5 12h17M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18"/></svg>',
    share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7.5 7.5L12 3l4.5 4.5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>',
    ext: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5h5v5M19 5l-9 9M17 13v6H5V7h6"/></svg>'
  };

  /* ---------------- DOM refs ---------------- */
  const $shell = document.getElementById('page-shell');
  const $search = document.getElementById('search-input');
  const $openFilters = document.getElementById('open-filters');
  const $filterBadge = document.getElementById('filter-badge');
  const $resultCount = document.getElementById('result-count');
  const $clearInline = document.getElementById('clear-inline');
  const $pickBtn = document.getElementById('pick-btn');
  const $desktopFilters = document.getElementById('desktop-filters');
  const $grid = document.getElementById('game-grid');
  const $emptyState = document.getElementById('empty-state');
  const $emptyClear = document.getElementById('empty-clear');
  const $loadError = document.getElementById('load-error');

  const $filterBackdrop = document.getElementById('filter-backdrop');
  const $filterSheet = document.getElementById('filter-sheet');
  const $closeFilters = document.getElementById('close-filters');
  const $mobileFilters = document.getElementById('mobile-filters');
  const $mobileClear = document.getElementById('mobile-clear');
  const $mobileApply = document.getElementById('mobile-apply');

  const $gameBackdrop = document.getElementById('game-backdrop');
  const $gameSheet = document.getElementById('game-sheet');
  const $gameGrab = document.getElementById('game-grab');
  const $gameTopbar = document.getElementById('game-topbar');
  const $gamePrev = document.getElementById('game-prev');
  const $gameNext = document.getElementById('game-next');
  const $gamePos = document.getElementById('game-pos');
  const $gameClose = document.getElementById('game-close');
  const $gameBody = document.getElementById('game-body');

  /* ---------------- State ---------------- */
  let games = [];
  let gamesById = new Map();
  let videos = {};
  let items = []; // { game, el, searchBlob, noProps }
  let filtered = [];
  let lastPickedId = null;

  let filters = emptyFilters();
  let openGameId = null;
  let openedFromLibrary = false;
  let filterSheetOpen = false;
  let savedScrollY = 0;
  let returnFocusEl = null;
  let filterReturnFocusEl = null;

  // Slideshow state
  let currentSlide = 0;
  let scrollLockUntil = 0;
  let autoplayTimer = null;
  let shareClearTimer = null;
  let closeGameTimer = null;
  let closeFilterTimer = null;
  const preloaded = new Set();

  /* ---------------- Helpers ---------------- */
  function emptyFilters() {
    return {
      q: '',
      who: [],
      energy: [],
      mood: [],
      players: [],
      where: [],
      noProps: false,
      trad: false,
      xmas: false
    };
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  function fold(s) {
    return String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[\u0110\u0111]/g, 'd')
      .toLowerCase();
  }

  function cap(s) {
    const t = String(s || '');
    return t ? t.charAt(0).toUpperCase() + t.slice(1) : '';
  }

  function tileColors(id) {
    let h = 2166136261;
    for (let i = 0; i < id.length; i++) {
      h ^= id.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return TILE_PALETTE[(h >>> 0) % TILE_PALETTE.length];
  }

  function shortPlace(place) {
    let s = String(place || '').replace(/\s*\([^)]*\)/g, '').trim();
    if (s.includes(',')) s = s.split(',')[0].trim();
    if (s.length > 18 && /\band\b/i.test(s)) {
      s = s.split(/\s+and\s+/i).map(p => p.replace(/^Ancient\s+/i, '').trim()).join(' \u00b7 ');
    }
    return s;
  }

  function isNoProps(g) {
    return !(g.props || []).some(p => p && p.need && !FREE_PROP.test(String(p.item || '').trim()));
  }

  function buildSearchBlob(g) {
    const parts = [g.name, g.line];
    if (Array.isArray(g.also)) parts.push(g.also.join(' '));
    if (Array.isArray(g.props)) parts.push(g.props.map(p => p.item).join(' '));
    if (g.from) {
      parts.push(g.from.place || '', g.from.local || '');
    }
    return fold(parts.join(' '));
  }

  function formatPlayers(arr) {
    if (!Array.isArray(arr) || arr.length < 2) return '';
    return arr[0] === arr[1] ? String(arr[0]) : arr[0] + '\u2013' + arr[1];
  }

  function formatWhere(arr) {
    if (!Array.isArray(arr) || !arr.length) return '';
    if (arr.includes('inside') && arr.includes('outside')) return 'Inside or outside';
    return arr.map(cap).join(' or ');
  }

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function preloadStepImage(gameId, stepNum) {
    if (stepNum < 1 || stepNum > 6) return;
    const url = 'art/steps/' + encodeURIComponent(gameId) + '-' + stepNum + '.webp?v=' + VERSION;
    if (preloaded.has(url)) return;
    preloaded.add(url);
    const img = new Image();
    img.src = url;
  }

  function activeFilterCount(f) {
    let n = 0;
    FILTER_GROUPS.forEach(g => { n += f[g.key].length; });
    TOGGLE_FILTERS.forEach(t => { if (f[t[0]]) n++; });
    return n;
  }

  function hasAnyFilterOrQuery(f) {
    return activeFilterCount(f) > 0 || f.q.trim().length > 0;
  }

  /* ---------------- Image fallback capture ---------------- */
  document.addEventListener('error', e => {
    const target = e.target;
    if (!target || target.tagName !== 'IMG') return;
    const box = target.closest('.card-art, .slide-art');
    if (box) {
      box.classList.add('is-fallback');
      target.hidden = true;
      return;
    }
    if (target.closest('.video-tile')) {
      target.hidden = true;
    }
  }, true);

  /* ---------------- Hash parsing & serialization ---------------- */
  function parseHash(raw) {
    const str = String(raw || '').replace(/^#/, '');
    const qIdx = str.indexOf('?');
    const idPart = qIdx >= 0 ? str.slice(0, qIdx) : str;
    const qsPart = qIdx >= 0 ? str.slice(qIdx + 1) : '';

    let gameId = null;
    if (idPart) {
      try { gameId = decodeURIComponent(idPart); } catch (e) { gameId = idPart; }
    }

    const f = emptyFilters();
    if (qsPart) {
      const params = new URLSearchParams(qsPart);
      f.q = params.get('q') || '';
      FILTER_GROUPS.forEach(g => {
        const val = params.get(g.key);
        if (!val) return;
        const vals = val.split(',').filter(v => ALLOWED[g.key].has(v));
        f[g.key] = Array.from(new Set(vals));
      });
      TOGGLE_FILTERS.forEach(t => {
        f[t[0]] = params.get(t[0]) === '1';
      });
    }
    return { gameId, filters: f };
  }

  function buildHash(gameId, f) {
    const params = new URLSearchParams();
    const q = f.q.trim();
    if (q) params.set('q', q);
    FILTER_GROUPS.forEach(g => {
      if (f[g.key].length) params.set(g.key, f[g.key].join(','));
    });
    TOGGLE_FILTERS.forEach(t => {
      if (f[t[0]]) params.set(t[0], '1');
    });
    const qs = params.toString();
    const idEnc = gameId ? encodeURIComponent(gameId) : '';
    if (idEnc && qs) return '#' + idEnc + '?' + qs;
    if (idEnc) return '#' + idEnc;
    if (qs) return '#?' + qs;
    return '';
  }

  function syncUrl(mode) {
    const nextHash = buildHash(openGameId, filters);
    const curHash = location.hash || '';
    if (nextHash === curHash) return;
    const url = location.pathname + location.search + nextHash;
    if (mode === 'push') history.pushState(null, '', url);
    else history.replaceState(null, '', url);
  }

  /* ---------------- Filtering ---------------- */
  function matchesGame(item, f) {
    const g = item.game;
    const q = fold(f.q.trim());
    if (q) {
      const tokens = q.split(/\s+/);
      for (let i = 0; i < tokens.length; i++) {
        if (item.searchBlob.indexOf(tokens[i]) < 0) return false;
      }
    }
    if (f.who.length && !f.who.some(v => (g.crowd || []).includes(v))) return false;
    if (f.energy.length && !f.energy.includes(g.energy)) return false;
    if (f.mood.length && !f.mood.includes(g.noise)) return false;
    if (f.players.length) {
      const lo = g.players && g.players[0] != null ? g.players[0] : 1;
      const hi = g.players && g.players[1] != null ? g.players[1] : 99;
      const hit = f.players.some(k => {
        const range = PLAYER_RANGES[k];
        return range && lo <= range[1] && hi >= range[0];
      });
      if (!hit) return false;
    }
    if (f.where.length && !f.where.some(v => (g.where || []).includes(v))) return false;
    if (f.noProps && !item.noProps) return false;
    if (f.trad && !g.from) return false;
    if (f.xmas && !g.xmas) return false;
    return true;
  }

  /* ---------------- Render Filter Controls ---------------- */
  function renderFilterControls() {
    // Desktop inline bar
    const deskParts = FILTER_GROUPS.map(grp =>
      '<div class="fgroup" role="group" aria-label="' + esc(grp.label) + '">' +
        '<span class="fgroup-label">' + esc(grp.label) + '</span>' +
        grp.options.map(o =>
          '<button type="button" class="chip" data-fgroup="' + grp.key + '" data-fval="' + o[0] + '" aria-pressed="false">' + esc(o[1]) + '</button>'
        ).join('') +
      '</div>'
    );
    deskParts.push(
      '<div class="fgroup" role="group" aria-label="Special filters">' +
        TOGGLE_FILTERS.map(t =>
          '<button type="button" class="chip" data-ftoggle="' + t[0] + '" aria-pressed="false">' + esc(t[1]) + '</button>'
        ).join('') +
      '</div>'
    );
    $desktopFilters.innerHTML = deskParts.join('');

    // Mobile bottom sheet
    const mobParts = FILTER_GROUPS.map(grp =>
      '<div class="sheet-fgroup" role="group" aria-label="' + esc(grp.label) + '">' +
        '<h3>' + esc(grp.label) + '</h3>' +
        '<div class="sheet-fchips">' +
          grp.options.map(o =>
            '<button type="button" class="chip" data-fgroup="' + grp.key + '" data-fval="' + o[0] + '" aria-pressed="false">' + esc(o[1]) + '</button>'
          ).join('') +
        '</div>' +
      '</div>'
    );
    mobParts.push(
      '<div class="sheet-fgroup" role="group" aria-label="More options">' +
        '<h3>More</h3>' +
        '<div class="sheet-fchips">' +
          TOGGLE_FILTERS.map(t =>
            '<button type="button" class="chip" data-ftoggle="' + t[0] + '" aria-pressed="false">' + esc(t[1]) + '</button>'
          ).join('') +
        '</div>' +
      '</div>'
    );
    $mobileFilters.innerHTML = mobParts.join('');
  }

  function syncChipStates() {
    document.querySelectorAll('[data-fgroup]').forEach(btn => {
      const on = filters[btn.dataset.fgroup].includes(btn.dataset.fval);
      btn.setAttribute('aria-pressed', String(on));
    });
    document.querySelectorAll('[data-ftoggle]').forEach(btn => {
      const on = !!filters[btn.dataset.ftoggle];
      btn.setAttribute('aria-pressed', String(on));
    });
  }

  /* ---------------- Render Library Grid ---------------- */
  function buildLibraryCards() {
    const frag = document.createDocumentFragment();
    items = games.map(g => {
      const colors = tileColors(g.id);
      const a = document.createElement('a');
      a.className = 'g-card';
      a.href = '#' + encodeURIComponent(g.id);
      a.dataset.gameId = g.id;

      const placeTag = g.from && g.from.place
        ? '<span class="card-tag place">' + esc(shortPlace(g.from.place)) + '</span>'
        : '';
      const adultTag = g.age >= 18
        ? '<span class="card-tag adult">18+</span>'
        : '';

      const metaLine = formatPlayers(g.players) + ' \u00b7 ' + g.minutes + ' min \u00b7 ' + cap(g.energy);

      a.innerHTML =
        '<div class="card-art" style="--tile-bg:' + colors.bg + ';--tile-ink:' + colors.ink + '">' +
          '<img src="art/banner/' + encodeURIComponent(g.id) + '.webp?v=' + VERSION + '" alt="" loading="lazy" decoding="async">' +
          '<div class="art-fallback" aria-hidden="true"><span class="art-fallback-title">' + esc(g.name) + '</span></div>' +
          placeTag + adultTag +
        '</div>' +
        '<div class="card-body">' +
          '<h2 class="card-name">' + esc(g.name) + '</h2>' +
          '<p class="card-line">' + esc(g.line) + '</p>' +
          '<p class="card-meta">' + esc(metaLine) + '</p>' +
        '</div>';

      frag.appendChild(a);
      return {
        game: g,
        el: a,
        searchBlob: buildSearchBlob(g),
        noProps: isNoProps(g)
      };
    });
    $grid.innerHTML = '';
    $grid.appendChild(frag);
  }

  function updateLibrary() {
    filtered = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const ok = matchesGame(item, filters);
      item.el.hidden = !ok;
      if (ok) {
        filtered.push(item.game);
        item.el.href = buildHash(item.game.id, filters) || ('#' + encodeURIComponent(item.game.id));
      }
    }

    // a group size is chosen: games that are at their best with that many people come first
    const fit = g => {
      const n = (String(g.best || '').match(/\d+/g) || g.players || [1, 99]).map(Number), lo = n[0], hi = n[n.length - 1];
      return Math.max(...filters.players.map(k => { const r = PLAYER_RANGES[k]; return Math.max(0, Math.min(hi, r[1]) - Math.max(lo, r[0]) + 1) / (Math.min(r[1], 200) - r[0] + 1); }));
    };
    const rank = new Map(items.map((it, i) => [it, filters.players.length ? i / 1000 - fit(it.game) : i]));
    const order = items.slice().sort((x, y) => rank.get(x) - rank.get(y));
    if (order.some((it, i) => it.el !== $grid.children[i])) order.forEach(it => $grid.appendChild(it.el));
    filtered = order.filter(it => !it.el.hidden).map(it => it.game);

    const total = games.length;
    const shown = filtered.length;
    const fCount = activeFilterCount(filters);
    const anyActive = hasAnyFilterOrQuery(filters);

    if (anyActive) {
      $resultCount.textContent = shown + ' of ' + total + ' games';
    } else {
      $resultCount.textContent = total + (total === 1 ? ' game' : ' games');
    }

    $clearInline.hidden = !anyActive;
    $filterBadge.hidden = fCount === 0;
    $filterBadge.textContent = String(fCount);
    $openFilters.classList.toggle('has-active', fCount > 0);
    $openFilters.setAttribute('aria-label', fCount > 0 ? 'Filters, ' + fCount + ' active' : 'Filters');

    $mobileApply.textContent = 'Show ' + shown + (shown === 1 ? ' game' : ' games');
    $mobileClear.disabled = fCount === 0;

    $pickBtn.disabled = shown === 0;
    $emptyState.hidden = shown > 0 || total === 0;
    const onlyQ = fCount === 0, hasQ = !!filters.q.trim();
    $emptyState.querySelector('.empty-msg').textContent = 'No party games match ' + (onlyQ ? 'that search.' : hasQ ? 'your search and filters.' : 'those filters.');
    $emptyClear.textContent = onlyQ ? 'Clear search' : hasQ ? 'Clear all' : 'Clear filters';

    syncChipStates();

    if (document.activeElement !== $search && $search.value !== filters.q) {
      $search.value = filters.q;
    }

    if (openGameId) updateGameNavButtons();
  }

  /* ---------------- Filter Sheet (Mobile) ---------------- */
  function openFilterSheet() {
    if (filterSheetOpen) return;
    clearTimeout(closeFilterTimer);
    filterReturnFocusEl = document.activeElement;
    filterSheetOpen = true;
    $filterBackdrop.hidden = false;
    document.documentElement.classList.add('sheet-open');
    $shell.inert = true;
    $shell.setAttribute('aria-hidden', 'true');
    void $filterBackdrop.offsetWidth;
    $filterBackdrop.classList.add('open');
    $filterSheet.focus();
  }

  function closeFilterSheet() {
    if (!filterSheetOpen) return;
    filterSheetOpen = false;
    $filterBackdrop.classList.remove('open');
    if (!openGameId) {
      document.documentElement.classList.remove('sheet-open');
      $shell.inert = false;
      $shell.removeAttribute('aria-hidden');
    }
    const finish = () => {
      if (!filterSheetOpen) $filterBackdrop.hidden = true;
    };
    if (prefersReducedMotion()) finish();
    else closeFilterTimer = setTimeout(finish, 210);
    if (filterReturnFocusEl && typeof filterReturnFocusEl.focus === 'function') {
      filterReturnFocusEl.focus();
    }
  }

  /* ---------------- Game Sheet ---------------- */
  function getNavList() {
    if (filtered.some(g => g.id === openGameId)) return filtered;
    return games;
  }

  function updateGameNavButtons() {
    const list = getNavList();
    const idx = list.findIndex(g => g.id === openGameId);
    const canStep = list.length > 1 && idx >= 0;
    $gamePrev.disabled = !canStep;
    $gameNext.disabled = !canStep;
    if (idx >= 0) {
      const prevG = list[(idx - 1 + list.length) % list.length];
      const nextG = list[(idx + 1) % list.length];
      $gamePrev.setAttribute('aria-label', 'Previous game: ' + prevG.name);
      $gameNext.setAttribute('aria-label', 'Next game: ' + nextG.name);
      $gamePos.textContent = (idx + 1) + ' / ' + list.length;
    } else {
      $gamePos.textContent = '';
    }
  }

  function formatPropsAlt(g) {
    if (!g.props || !g.props.length) return 'You need: No props needed.';
    return 'You need: ' + g.props.map(p =>
      p.item + (p.qty ? ' (' + p.qty + ')' : '') + (p.need === false ? ', optional' : '')
    ).join(', ');
  }

  function renderSlidesHTML(g) {
    const colors = tileColors(g.id);
    const propsHtml = g.props && g.props.length
      ? '<ul class="props-list">' + g.props.map(p =>
          '<li><span class="prop-item">' + esc(p.item) + '</span>' +
          (p.qty && p.qty !== '1' ? '<span class="prop-qty">(' + esc(p.qty) + ')</span>' : '') +
          (p.need === false ? '<span class="prop-opt">optional</span>' : '') +
          '</li>'
        ).join('') + '</ul>'
      : '<p class="slide-text">No props needed. Just gather your group and play.</p>';

    const steps = Array.isArray(g.steps) ? g.steps : [];
    const slideDefs = [
      {
        num: 1,
        kicker: 'You need',
        alt: formatPropsAlt(g),
        bodyHtml: propsHtml
      },
      { num: 2, step: 1, kicker: 'Step 1', alt: steps[0] || '', bodyHtml: '<p class="slide-text">' + esc(steps[0] || '') + '</p>' },
      { num: 3, step: 2, kicker: 'Step 2', alt: steps[1] || '', bodyHtml: '<p class="slide-text">' + esc(steps[1] || '') + '</p>' },
      { num: 4, step: 3, kicker: 'Step 3', alt: steps[2] || '', bodyHtml: '<p class="slide-text">' + esc(steps[2] || '') + '</p>' },
      { num: 5, step: 4, kicker: 'Step 4', alt: steps[3] || '', bodyHtml: '<p class="slide-text">' + esc(steps[3] || '') + '</p>' },
      { num: 6, kicker: 'Who wins', alt: g.win || '', bodyHtml: '<p class="slide-text">' + esc(g.win || '') + '</p>' }
    ];

    const slidesHtml = slideDefs.map(s => {
      const kickerHtml = s.step
        ? '<span class="slide-kicker"><span class="slide-step-num" aria-hidden="true">' + s.step + '</span>Step ' + s.step + ' of 4</span>'
        : '<span class="slide-kicker">' + esc(s.kicker) + '</span>';

      return '<article class="slide" data-slide-idx="' + (s.num - 1) + '">' +
        '<div class="slide-art" style="--tile-bg:' + colors.bg + ';--tile-ink:' + colors.ink + '">' +
          '<img src="art/steps/' + encodeURIComponent(g.id) + '-' + s.num + '.webp?v=' + VERSION + '" alt="' + esc(s.alt) + '"' + (s.num > 2 ? ' loading="lazy"' : '') + ' decoding="async">' +
          '<div class="art-fallback" aria-hidden="true"><span class="art-fallback-title">' + esc(g.name) + '</span><span class="art-fallback-sub">' + esc(s.kicker) + '</span></div>' +
        '</div>' +
        '<div class="slide-cap">' + kickerHtml + s.bodyHtml + '</div>' +
      '</article>';
    }).join('');

    const dotsHtml = slideDefs.map((s, i) =>
      '<button type="button" class="dot-btn" role="tab" data-dot="' + i + '" aria-selected="' + (i === 0 ? 'true' : 'false') + '" aria-label="Slide ' + (i + 1) + ': ' + esc(s.kicker) + '"><i></i></button>'
    ).join('');

    return '<section class="how-section" id="view-slides" aria-label="How it works, picture by picture" hidden>' +
      '<div class="slides-stage">' +
        '<div class="slides-track" id="slides-track" tabindex="0" aria-label="Step-by-step illustrations">' + slidesHtml + '</div>' +
      '</div>' +
      '<div class="slides-controls">' +
        '<button type="button" class="icon-btn slide-arrow prev" id="slide-prev" aria-label="Previous slide" disabled>' + ICONS.prev + '</button>' +
        '<div class="slide-dots" role="tablist" aria-label="Choose slide">' + dotsHtml + '</div>' +
        '<button type="button" class="icon-btn slide-arrow next" id="slide-next" aria-label="Next slide">' + ICONS.next + '</button>' +
        '<button type="button" class="btn-play" id="slide-play" aria-label="Play slideshow">' + ICONS.play + '<span>Play</span></button>' +
      '</div>' +
    '</section>';
  }

  function renderVideoHTML(g) {
    const vid = videos[g.id];
    if (!vid || !vid.id || !YT_ID.test(vid.id)) return '';
    const thumb = 'https://i.ytimg.com/vi/' + encodeURIComponent(vid.id) + '/hqdefault.jpg';
    const watchUrl = 'https://www.youtube.com/watch?v=' + encodeURIComponent(vid.id) +
      (vid.start ? '&t=' + Number(vid.start) + 's' : '');
    const channel = String(vid.by || 'YouTube').trim();

    return '<section class="detail-section" aria-labelledby="sec-video">' +
      '<h3 class="section-heading" id="sec-video">Video</h3>' +
      '<div class="video-wrap">' +
        '<div class="video-frame' + (vid.short ? ' is-short' : '') + (vid.bars ? ' bars' : '') + '" id="video-frame">' +
          '<button type="button" class="video-tile" id="video-load" aria-label="Watch ' + esc(g.name) + ' played on YouTube">' +
            '<img src="' + thumb + '" alt="" loading="lazy" decoding="async">' +
            '<span class="video-play-pill">' + ICONS.play + '<span>Watch it played</span></span>' +
          '</button>' +
        '</div>' +
        '<a class="video-credit" href="' + watchUrl + '" target="_blank" rel="noopener noreferrer">' +
          '<span>by ' + esc(channel) + ' on YouTube</span>' + ICONS.ext +
        '</a>' +
      '</div>' +
    '</section>';
  }

  function renderNotesHTML(g) {
    const notes = [];
    if (g.tip) {
      notes.push(
        '<div class="note-card">' + ICONS.tip +
          '<div class="note-body"><span class="note-label">Host tip</span><p class="note-text">' + esc(g.tip) + '</p></div>' +
        '</div>'
      );
    }
    if (g.kidsVersion) {
      notes.push(
        '<div class="note-card">' + ICONS.kids +
          '<div class="note-body"><span class="note-label">' + (g.age >= 18 ? 'With children / without alcohol' : 'With young children') + '</span><p class="note-text">' + esc(g.kidsVersion) + '</p></div>' +
        '</div>'
      );
    }
    if (g.safety) {
      notes.push(
        '<div class="note-card is-safety" role="note">' + ICONS.warn +
          '<div class="note-body"><span class="note-label">Safety</span><p class="note-text">' + esc(g.safety) + '</p></div>' +
        '</div>'
      );
    }
    if (g.from && g.from.place) {
      const originLine = 'Played in ' + g.from.place + (g.from.local ? ' as ' + g.from.local : '') + '.' +
        (g.from.note ? ' ' + g.from.note : '');
      notes.push(
        '<div class="note-card">' + ICONS.globe +
          '<div class="note-body"><span class="note-label">Where it comes from</span><p class="note-text">' + esc(originLine) + '</p></div>' +
        '</div>'
      );
    }
    if (!notes.length) return '';
    return '<section class="detail-section" aria-labelledby="sec-notes">' +
      '<h3 class="section-heading" id="sec-notes">Host notes</h3>' +
      '<div class="notes-list">' + notes.join('') + '</div>' +
    '</section>';
  }

  function renderRulesHTML(g) {
    return '<section class="detail-section" aria-label="More">' +
      (g.table ? '<div class="rules-box rules-table"><h4>' + esc(g.table.title) + '</h4><dl>' + g.table.rows.map(r => '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd>').join('') + '</dl></div>' : '') +
      '<div class="share-row">' +
        '<button type="button" class="btn-share" id="share-btn">' + ICONS.share + '<span>Share</span></button>' +
        '<p class="share-status" id="share-status" role="status" aria-live="polite"></p>' +
      '</div>' +
    '</section>';
  }

  /* ---------------- Comic page ---------------- */
  const WIDE = window.matchMedia('(min-width: 860px)');
  function comicHTML(g) {
    const st = g.steps || [], img = n => 'art/steps/' + encodeURIComponent(g.id) + '-' + n + '.webp?v=' + VERSION;
    const props = g.props && g.props.length
      ? '<span class="cm-props">' + g.props.map(p => '<span>' + esc(p.item) + ' <i>' + esc([p.qty === '1' ? '' : p.qty, p.need === false ? 'if you like' : ''].filter(Boolean).join(', ')) + '</i>' + '</span>').join('') + '</span>'
      : '<span class="cm-text">Nothing. Just your friends.</span>';
    const text = t => '<span class="cm-text">' + esc(t || '') + '</span>';
    return window.PartyComic.html({ id: g.id, panels: [{ img: img(1), alt: '', tag: 'You need', body: props }]
      .concat([0, 1, 2, 3].map(i => ({ img: img(i + 2), alt: '', num: i + 1, body: text(st[i]) })))
      .concat([{ img: img(6), alt: '', tag: 'Who wins', body: text(g.win) }]) }, WIDE.matches);
  }
  function renderComicHTML(g) {
    return '<p class="goal-line"><strong>Goal:</strong> ' + esc(g.goal) + '</p>' +
      '<div class="view-switch" role="group" aria-label="How to show the rules">' +
        '<button type="button" data-view="comic" aria-pressed="true">Comic</button>' +
        '<button type="button" data-view="slides" aria-pressed="false">Slide show</button>' +
      '</div>' +
      '<section id="view-comic" aria-label="How it works">' + comicHTML(g) + '</section>';
  }
  function showView(view, panel) {
    const slides = view === 'slides';
    stopAutoplay();
    document.getElementById('view-comic').hidden = slides;
    document.getElementById('view-slides').hidden = !slides;
    $gameBody.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
    if (slides) {
      goToSlide(panel || 0, true);
      const sw = $gameBody.querySelector('.view-switch'); // keep the whole slide on screen after a tap far down the page
      if (sw.getBoundingClientRect().top < $gameBody.getBoundingClientRect().top) sw.scrollIntoView({ block: 'start' });
    }
  }
  function bindComic() {
    const box = document.getElementById('view-comic');
    $gameBody.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => showView(b.dataset.view, currentSlide)));
    box.addEventListener('click', e => { const p = e.target.closest('[data-panel]'); if (p) showView('slides', Number(p.dataset.panel)); });
    box.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.closest('.cm-pic').classList.add('none'); }, true);
  }
  WIDE.addEventListener('change', () => { // phone page <-> wide page
    const g = openGameId && games.find(x => x.id === openGameId), box = document.getElementById('view-comic');
    if (g && box) box.innerHTML = comicHTML(g);
  });

  function renderGameDetail(g) {
    const playersStr = formatPlayers(g.players) + ' players' + (g.best ? ' (best ' + g.best + ')' : '');
    const metaParts = [
      playersStr,
      g.minutes + ' min',
      g.age + '+',
      formatWhere(g.where)
    ].filter(Boolean);

    $gameBody.innerHTML =
      '<div class="game-head">' +
        '<h2 class="game-title" id="game-title">' + esc(g.name) + '</h2>' +
        '<p class="game-line">' + esc(g.line) + '</p>' +
        '<p class="game-meta">' + esc(metaParts.join(' \u00b7 ')) + '</p>' +
      '</div>' +
      renderComicHTML(g) +
      renderSlidesHTML(g) +
      (g.whatif && g.whatif.length ? '<section class="whatif" aria-label="What if"><h3>What if\u2026</h3><dl>' + g.whatif.map(w => '<div><dt>' + esc(w.q) + '</dt><dd>' + esc(w.a) + '</dd></div>').join('') + '</dl></section>' : '') +
      renderVideoHTML(g) +
      renderNotesHTML(g) +
      renderRulesHTML(g);

    $gameBody.scrollTop = 0;
    currentSlide = 0;
    bindComic();
    bindGameDetailEvents(g);
    preloadStepImage(g.id, 1);
    preloadStepImage(g.id, 2);
  }

  function stopAutoplay() {
    if (autoplayTimer) {
      clearInterval(autoplayTimer);
      autoplayTimer = null;
    }
    const btn = document.getElementById('slide-play');
    if (btn) {
      btn.classList.remove('playing');
      btn.setAttribute('aria-label', 'Play slideshow');
      btn.innerHTML = ICONS.play + '<span>Play</span>';
    }
  }

  function startAutoplay() {
    if (autoplayTimer) return;
    if (currentSlide >= 5) goToSlide(0, false);
    const btn = document.getElementById('slide-play');
    if (btn) {
      btn.classList.add('playing');
      btn.setAttribute('aria-label', 'Pause slideshow');
      btn.innerHTML = ICONS.pause + '<span>Pause</span>';
    }
    autoplayTimer = setInterval(() => {
      if (currentSlide >= 5) {
        stopAutoplay();
        return;
      }
      goToSlide(currentSlide + 1, false);
      if (currentSlide >= 5) stopAutoplay();
    }, 4000);
  }

  function updateSlideUI(idx) {
    currentSlide = Math.max(0, Math.min(5, idx));
    const prev = document.getElementById('slide-prev');
    const next = document.getElementById('slide-next');
    if (prev) prev.disabled = currentSlide <= 0;
    if (next) next.disabled = currentSlide >= 5;
    $gameBody.querySelectorAll('.dot-btn').forEach(dot => {
      dot.setAttribute('aria-selected', String(Number(dot.dataset.dot) === currentSlide));
    });
    if (openGameId) preloadStepImage(openGameId, currentSlide + 2);
  }

  function goToSlide(idx, instant) {
    const clamped = Math.max(0, Math.min(5, idx));
    const track = document.getElementById('slides-track');
    updateSlideUI(clamped);
    if (!track) return;
    const useInstant = instant || prefersReducedMotion();
    scrollLockUntil = useInstant ? 0 : Date.now() + 500;
    const x = clamped * track.clientWidth;
    track.scrollTo({
      left: x,
      behavior: useInstant ? 'auto' : 'smooth'
    });
  }

  function bindGameDetailEvents(g) {
    const track = document.getElementById('slides-track');
    const prevBtn = document.getElementById('slide-prev');
    const nextBtn = document.getElementById('slide-next');
    const playBtn = document.getElementById('slide-play');

    if (track) {
      let rafId = 0;
      track.addEventListener('scroll', () => {
        if (rafId) return;
        rafId = requestAnimationFrame(() => {
          rafId = 0;
          if (!track.clientWidth) return;
          const idx = Math.round(track.scrollLeft / track.clientWidth);
          if (idx === currentSlide) {
            scrollLockUntil = 0;
            return;
          }
          if (Date.now() < scrollLockUntil) return;
          updateSlideUI(idx);
        });
      }, { passive: true });

      const stopOnTouch = () => {
        scrollLockUntil = 0;
        stopAutoplay();
      };
      track.addEventListener('pointerdown', stopOnTouch, { passive: true });
      track.addEventListener('touchstart', stopOnTouch, { passive: true });
      track.addEventListener('wheel', stopOnTouch, { passive: true });
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        stopAutoplay();
        goToSlide(currentSlide - 1, false);
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        stopAutoplay();
        goToSlide(currentSlide + 1, false);
      });
    }

    $gameBody.querySelectorAll('.dot-btn').forEach(dot => {
      dot.addEventListener('click', () => {
        stopAutoplay();
        goToSlide(Number(dot.dataset.dot), false);
      });
    });

    if (playBtn) {
      playBtn.addEventListener('click', () => {
        if (autoplayTimer) stopAutoplay();
        else startAutoplay();
      });
    }

    // Video lazy-load iframe
    const videoBtn = document.getElementById('video-load');
    const videoFrame = document.getElementById('video-frame');
    const vid = videos[g.id];
    if (videoBtn && videoFrame && vid && YT_ID.test(vid.id)) {
      videoBtn.addEventListener('click', () => {
        stopAutoplay();
        let src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(vid.id) + '?autoplay=1&rel=0';
        if (vid.start) src += '&start=' + Number(vid.start);
        if (vid.end) src += '&end=' + Number(vid.end);
        const iframe = document.createElement('iframe');
        iframe.src = src;
        iframe.title = (vid.title || g.name) + ' video';
        iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
        iframe.allowFullscreen = true;
        iframe.referrerPolicy = 'strict-origin-when-cross-origin';
        videoFrame.innerHTML = '';
        videoFrame.appendChild(iframe);
      });
    }

    // Share button
    const shareBtn = document.getElementById('share-btn');
    const shareStatus = document.getElementById('share-status');
    if (shareBtn && shareStatus) {
      shareBtn.addEventListener('click', () => {
        const shareUrl = location.origin + location.pathname + '#' + encodeURIComponent(g.id);
        const showCopied = () => {
          shareStatus.textContent = 'Link copied';
          clearTimeout(shareClearTimer);
          shareClearTimer = setTimeout(() => { shareStatus.textContent = ''; }, 2600);
        };
        const copyFallback = () => {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(shareUrl).then(showCopied, () => legacyCopy(shareUrl, showCopied));
          } else {
            legacyCopy(shareUrl, showCopied);
          }
        };
        if (navigator.share) {
          navigator.share({
            title: g.name + ' \u00b7 Bubble Arena',
            text: g.line,
            url: shareUrl
          }).catch(err => {
            if (err && err.name === 'AbortError') return;
            copyFallback();
          });
        } else {
          copyFallback();
        }
      });
    }
  }

  function legacyCopy(text, onDone) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      if (document.execCommand('copy')) onDone();
    } catch (e) { /* ignore */ }
    ta.remove();
  }

  function openGame(id, opts) {
    opts = opts || {};
    const g = gamesById.get(id);
    if (!g) return;

    clearTimeout(closeGameTimer);
    stopAutoplay();
    clearTimeout(shareClearTimer);

    const wasClosed = !openGameId;
    if (wasClosed) {
      savedScrollY = window.scrollY;
      returnFocusEl = document.activeElement;
      openedFromLibrary = !!opts.fromLibrary;
      $gameBackdrop.hidden = false;
      document.documentElement.classList.add('sheet-open');
      $shell.inert = true;
      $shell.setAttribute('aria-hidden', 'true');
      void $gameBackdrop.offsetWidth;
      $gameBackdrop.classList.add('open');
    }

    openGameId = id;
    renderGameDetail(g);
    updateGameNavButtons();
    document.title = g.name + ' \u00b7 Party games \u00b7 Bubble Arena';

    if (opts.sync) syncUrl(opts.sync);
    if (wasClosed) $gameSheet.focus();
  }

  function closeGame(viaHistory) {
    if (!openGameId) return;
    const closedId = openGameId;
    stopAutoplay();
    clearTimeout(shareClearTimer);

    // Unmount iframe immediately so video audio stops
    $gameBody.querySelectorAll('iframe').forEach(f => f.remove());

    openGameId = null;
    $gameSheet.style.transform = '';
    $gameBackdrop.style.background = '';
    $gameBackdrop.classList.remove('open');

    if (!filterSheetOpen) {
      document.documentElement.classList.remove('sheet-open');
      $shell.inert = false;
      $shell.removeAttribute('aria-hidden');
    }

    document.title = 'Party games \u00b7 Bubble Arena';

    const finish = () => {
      if (!openGameId) {
        $gameBackdrop.hidden = true;
        $gameBody.innerHTML = '';
      }
    };
    if (prefersReducedMotion()) finish();
    else closeGameTimer = setTimeout(finish, 210);

    if (Math.abs(window.scrollY - savedScrollY) > 2) {
      window.scrollTo(0, savedScrollY);
    }

    const closedItem = items.find(it => it.game.id === closedId);
    const focusTarget = (returnFocusEl && returnFocusEl.isConnected && !returnFocusEl.hidden)
      ? returnFocusEl
      : (closedItem ? closedItem.el : null);
    if (focusTarget && typeof focusTarget.focus === 'function') {
      focusTarget.focus({ preventScroll: true });
    }

    if (!viaHistory) {
      if (openedFromLibrary) {
        openedFromLibrary = false;
        history.back();
      } else {
        syncUrl('replace');
      }
    } else {
      openedFromLibrary = false;
    }
  }

  function stepGame(delta) {
    if (!openGameId) return;
    const list = getNavList();
    if (list.length <= 1) return;
    const idx = list.findIndex(g => g.id === openGameId);
    if (idx < 0) return;
    const next = list[(idx + delta + list.length) % list.length];
    openGame(next.id, { sync: 'replace', fromLibrary: openedFromLibrary });
  }

  /* ---------------- Swipe Down to Close (Phone Sheet) ---------------- */
  function attachSwipeClose() {
    let startY = 0;
    let startX = 0;
    let dy = 0;
    let dragging = false;
    let eligible = false, onGrab = false;

    const isMobile = () => window.innerWidth < 768;

    $gameSheet.addEventListener('touchstart', e => {
      if (!isMobile() || e.touches.length !== 1) return;
      const t = e.touches[0];
      const onHandle = !!e.target.closest('#game-grab, #game-topbar');
      const atTop = $gameBody.scrollTop <= 0;
      onGrab = onHandle;
      eligible = onHandle || atTop;
      dragging = false;
      dy = 0;
      startY = t.clientY;
      startX = t.clientX;
    }, { passive: true });

    $gameSheet.addEventListener('touchmove', e => {
      if (!eligible || !isMobile() || e.touches.length !== 1) return;
      const t = e.touches[0];
      const deltaY = t.clientY - startY;
      const deltaX = t.clientX - startX;

      if (!dragging) {
        if (deltaY > 12 && Math.abs(deltaY) > Math.abs(deltaX) * 1.4 && (onGrab || $gameBody.scrollTop <= 0)) {
          dragging = true;
          $gameSheet.classList.add('dragging');
        } else if (Math.abs(deltaX) > 12 || deltaY < -10) {
          eligible = false;
          return;
        }
      }

      if (dragging) {
        dy = Math.max(0, deltaY);
        $gameSheet.style.transform = 'translateY(' + dy + 'px)';
        const alpha = Math.max(0.08, 0.52 * (1 - dy / 420));
        $gameBackdrop.style.background = 'rgba(20, 33, 61, ' + alpha.toFixed(3) + ')';
        if (e.cancelable) e.preventDefault();
      }
    }, { passive: false });

    const endDrag = () => {
      if (!dragging) {
        eligible = false;
        return;
      }
      $gameSheet.classList.remove('dragging');
      const shouldClose = dy > 96;
      dragging = false;
      eligible = false;
      dy = 0;
      if (shouldClose) {
        closeGame(false);
      } else {
        $gameSheet.style.transform = '';
        $gameBackdrop.style.background = '';
      }
    };

    $gameSheet.addEventListener('touchend', endDrag, { passive: true });
    $gameSheet.addEventListener('touchcancel', endDrag, { passive: true });
  }

  /* ---------------- Focus Trap & Keyboard ---------------- */
  function trapFocus(container, e) {
    const focusables = Array.from(container.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])'
    )).filter(el => !el.hidden && el.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first || document.activeElement === container || !container.contains(document.activeElement)) {
        e.preventDefault();
        last.focus();
      }
    } else if (document.activeElement === last || !container.contains(document.activeElement)) {
      e.preventDefault();
      first.focus();
    }
  }

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (filterSheetOpen) {
        e.preventDefault();
        closeFilterSheet();
      } else if (openGameId) {
        e.preventDefault();
        closeGame(false);
      }
      return;
    }

    if (e.key === 'Tab') {
      if (filterSheetOpen) trapFocus($filterSheet, e);
      else if (openGameId) trapFocus($gameSheet, e);
      return;
    }

    if (openGameId && !filterSheetOpen && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const slides = document.getElementById('view-slides'); if (!slides || slides.hidden) return; // the comic has no current slide
      e.preventDefault();
      stopAutoplay();
      goToSlide(currentSlide + (e.key === 'ArrowRight' ? 1 : -1), false);
    }
  });

  /* ---------------- UI Event Wiring ---------------- */
  function handleFilterClick(e) {
    const grpBtn = e.target.closest('[data-fgroup]');
    if (grpBtn) {
      const k = grpBtn.dataset.fgroup;
      const v = grpBtn.dataset.fval;
      const arr = filters[k];
      const idx = arr.indexOf(v);
      if (idx >= 0) arr.splice(idx, 1);
      else arr.push(v);
      updateLibrary();
      syncUrl('replace');
      return;
    }
    const togBtn = e.target.closest('[data-ftoggle]');
    if (togBtn) {
      const k = togBtn.dataset.ftoggle;
      filters[k] = !filters[k];
      updateLibrary();
      syncUrl('replace');
    }
  }

  $desktopFilters.addEventListener('click', handleFilterClick);
  $mobileFilters.addEventListener('click', handleFilterClick);

  function clearAllFilters(includeSearch) {
    const hadAny = includeSearch ? hasAnyFilterOrQuery(filters) : activeFilterCount(filters) > 0;
    const prevQ = filters.q;
    filters = emptyFilters();
    if (!includeSearch) filters.q = prevQ;
    updateLibrary();
    if (hadAny) syncUrl('replace');
  }

  $clearInline.addEventListener('click', () => clearAllFilters(true));
  $emptyClear.addEventListener('click', () => {
    clearAllFilters(true);
    $search.focus();
  });
  $mobileClear.addEventListener('click', () => clearAllFilters(false));

  $search.addEventListener('input', () => {
    filters.q = $search.value;
    updateLibrary();
    syncUrl('replace');
  });

  $openFilters.addEventListener('click', openFilterSheet);
  $closeFilters.addEventListener('click', closeFilterSheet);
  $mobileApply.addEventListener('click', closeFilterSheet);
  $filterBackdrop.addEventListener('click', e => {
    if (e.target === $filterBackdrop) closeFilterSheet();
  });

  $pickBtn.addEventListener('click', () => {
    if (!filtered.length) return;
    let pool = filtered;
    if (pool.length > 1 && lastPickedId) {
      pool = pool.filter(g => g.id !== lastPickedId);
    }
    const pick = pool[Math.floor(Math.random() * pool.length)];
    lastPickedId = pick.id;
    openGame(pick.id, { sync: 'push', fromLibrary: true });
  });

  $grid.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const card = e.target.closest('.g-card');
    if (!card) return;
    e.preventDefault();
    openGame(card.dataset.gameId, { sync: 'push', fromLibrary: true });
  });

  $gamePrev.addEventListener('click', () => stepGame(-1));
  $gameNext.addEventListener('click', () => stepGame(1));
  $gameClose.addEventListener('click', () => closeGame(false));
  $gameBackdrop.addEventListener('click', e => {
    if (e.target === $gameBackdrop) closeGame(false);
  });

  /* ---------------- Hash / Back Navigation ---------------- */
  function applyFromHash() {
    const parsed = parseHash(location.hash);
    filters = parsed.filters;
    updateLibrary();

    const lost = !!parsed.gameId && !gamesById.has(parsed.gameId); // old or mistyped link: say so, show the library
    if (lost || parsed.gameId) document.getElementById('lost-game').hidden = !lost; // a hash change fires two events: the second must not hide it
    if (parsed.gameId && !lost) {
      if (filterSheetOpen) closeFilterSheet();
      if (openGameId !== parsed.gameId) {
        openGame(parsed.gameId, { fromLibrary: false });
      }
    } else if (openGameId) {
      closeGame(true);
    }
    if (lost) syncUrl('replace');
  }
  document.addEventListener('click', () => { document.getElementById('lost-game').hidden = true; });

  window.addEventListener('popstate', applyFromHash);
  window.addEventListener('hashchange', applyFromHash);
  window.addEventListener('resize', () => {
    if (openGameId) goToSlide(currentSlide, true);
  });

  /* ---------------- Boot ---------------- */
  renderFilterControls();
  attachSwipeClose();

  // party wifi drops requests: try again before giving up
  const load = (file, tries) => fetch(file + '?v=' + VERSION).then(r => {
    if (!r.ok) throw new Error(file + ' ' + r.status);
    return r.json();
  }).catch(e => { if (tries < 2) throw e; return new Promise(r => setTimeout(r, 700)).then(() => load(file, tries - 1)); });

  Promise.all([
    load('games.json', 3),
    fetch('videos.json?v=' + VERSION).then(r => (r.ok ? r.json() : {})).catch(() => ({}))
  ]).then(([gamesData, videosData]) => {
    games = Array.isArray(gamesData) ? gamesData : [];
    gamesById = new Map(games.map(g => [g.id, g]));
    videos = videosData && typeof videosData === 'object' ? videosData : {};
    buildLibraryCards();
    applyFromHash();
  }).catch(() => {
    $resultCount.textContent = '';
    $pickBtn.disabled = true;
    $loadError.hidden = false;
  });
})();
