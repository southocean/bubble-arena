/* Pháo Party — a self-running tutorial for the big screen (works on phones too).
   Animated scenes built from the real cards; auto-advances, with pause / back / next and optional narration. */
(function () {
  'use strict';
  const C = window.Cards;
  const card = (t, cls) => C.card(t, { cls: 'tt-card ' + (cls || ''), noDesc: true });
  const back = cls => C.back('tt-card ' + (cls || ''));
  const who = (n, c) => '<span class="tt-av" style="background:' + c + '">' + n + '</span>';

  function scenes(packs) {
    const list = [
      { title: 'Pháo Party', sub: 'Đừng để mình nổ!', text: 'Everyone takes turns drawing from one deck. Hidden inside are Pháo — firecrackers. Draw one and you explode… unless you can put it out. The last player standing wins.',
        stage: '<div class="tt-table">' + who('H', '#ef476f') + who('N', '#118ab2') + '<div class="tt-deck">' + back('tt-stack') + back('tt-stack s2') + back('tt-stack s3') + '</div>' + who('M', '#06d6a0') + who('T', '#f77f00') + '</div>' + card('bomb', 'tt-bounce') },
      { title: 'Your turn', sub: 'Đến lượt bạn', text: 'On your turn, play as many cards as you like — or none. Then you must DRAW one card from the deck. That ends your turn. Drawing is the scary part.',
        stage: '<div class="tt-row"><div class="tt-hand">' + card('skip', 'tt-play') + card('pho') + card('favor') + '</div><div class="tt-arrow">→</div><div class="tt-discard"><span>played</span></div></div>' +
          '<div class="tt-row"><div class="tt-deck">' + back('tt-stack') + back('tt-draw') + '</div><div class="tt-arrow">→</div><div class="tt-label">your hand</div></div>' },
      { title: 'Pháo & Xô Nước', sub: 'Firecracker & Water Bucket', text: 'Drew a Pháo? If you hold a Xô Nước it is used automatically and you survive. Then you secretly hide the Pháo back in the deck — anywhere you like, even right on top for the next player. No Xô Nước? Boom, you are out. Everyone starts with one.',
        stage: '<div class="tt-row">' + card('bomb', 'tt-shake') + '<div class="tt-plus">+</div>' + card('defuse', 'tt-splash') + '<div class="tt-arrow">=</div><div class="tt-big">😮‍💨</div></div>' +
          '<div class="tt-row tt-late"><div class="tt-deck">' + back('tt-stack') + back('tt-stack s2') + '</div><div class="tt-label">🤫 hidden back… but where?</div></div>' },
      { title: 'Dodge the draw', sub: 'Né bài', text: 'Trốn Tiết ends your turn without drawing. Tấn Công ends your turn too — and the next player has to take two turns in a row.',
        stage: '<div class="tt-row">' + card('skip', 'tt-pop') + card('attack', 'tt-pop d2') + '</div>' },
      { title: 'See the future', sub: 'Mở Quẻ & Xào Bài', text: 'Mở Quẻ lets you secretly peek at the top three cards. Spotted a Pháo coming? Xào Bài shuffles the whole deck — now nobody knows where they are.',
        stage: '<div class="tt-row">' + card('future', 'tt-pop') + '<div class="tt-peek">' + card('pho', 'tt-flip') + card('bomb', 'tt-flip d2') + card('nope', 'tt-flip d3') + '</div>' + card('shuffle', 'tt-pop d3') + '</div>' },
      { title: 'Get cards from others', sub: 'Lì Xì & combo', text: 'Lì Xì: pick a player and they must choose a card to give you. Food cards do nothing alone — play a matching pair to pick a face-down card from someone’s hand, or three of a kind to name exactly the card you want.',
        stage: '<div class="tt-row">' + card('favor', 'tt-pop') + '<div class="tt-gap"></div>' + card('banhmi', 'tt-pop d2') + card('banhmi', 'tt-pop d2') + '<div class="tt-arrow">→</div><div class="tt-fan">' + back() + back('tt-lift') + back() + '</div></div>' },
      { title: 'Đéo!', sub: '“Hell no!” — block it', text: 'When anyone plays a card, everyone else gets four seconds to slam Đéo! and block it. A Đéo! can be blocked by another Đéo! Cards like Trốn Tiết work instantly — a Đéo! rewinds them. You can’t block a Pháo or a Xô Nước.',
        stage: '<div class="tt-row">' + card('attack') + '<div class="tt-stamp">ĐÉO!</div>' + card('nope', 'tt-slam') + '</div>' },
      { title: 'Phones & the big screen', sub: 'Điện thoại & TV', text: 'Your cards live on your phone: tap one to see it big, select, then play. The big screen shows whose turn it is, how many Pháo are left, and the boom risk. Watch it — it tells you when to be scared.',
        stage: '<div class="tt-row"><div class="tt-phone"><div class="tt-ph-top">👉 YOUR TURN</div><div class="tt-ph-hand">' + card('skip') + card('pho') + card('defuse') + '</div><div class="tt-ph-btn">DRAW</div></div>' +
          '<div class="tt-tv"><div class="tt-risk"><i></i></div>🧨 3 Pháo · <b>18%</b> boom risk</div></div>' },
      { title: 'Out? Become a ghost', sub: 'Bạn đã thành ma 👻', text: 'Exploded? You are not done. Your ghost gets four one-time powers: peek at the top card, sneak a Pháo to the top, shuffle the deck — all secret — and Lì Xì from beyond: gift a living player a food card, in public.',
        stage: '<div class="tt-row"><div class="tt-big tt-float">👻</div><div class="tt-powers"><span>🔮 peek</span><span>🧨 Pháo on top</span><span>🔀 shuffle</span><span>🧧 gift</span></div></div>' }
    ];
    if (packs && (packs.mega || packs.bua)) {
      if (packs.mega) list.push({ title: 'Gói Pháo Cụ 🎆', sub: 'Expansion pack', text: 'The Pháo Cụ is the great-grandpa firecracker: the first time it’s drawn it goes back face-up, and the next person to draw it is out — no Xô Nước can help. Plus Quay Xe reverses the turn order, Vét Đáy draws from the bottom, Úp Sọt gives two turns to anyone, Đổi Vận rearranges the future, and Nước Mắm is a wild food card.',
        stage: '<div class="tt-row tt-wrap">' + C.EXP_ORDER.map((t, i) => card(t, 'tt-pop d' + (i % 4))).join('') + '</div>' });
      if (packs.bua) list.push({ title: 'Gói Bùa Chú 🧿', sub: 'Charms & curses', text: 'Bùa Hộ Mệnh lets you hold a drawn Pháo safely in your hand — but lose the charm and it goes off. Pháo Lên Nóc puts every Pháo on top. Bịt Mắt blindfolds a player for a turn, Chỉ Điểm reveals one of their cards, Gom Rác makes everyone throw a card into the deck. There are big versions of Mở Quẻ and Đổi Vận, Đầu Đuôi swaps the top and bottom, and Trốn Học Cả Tuần skips every turn you owe.',
        stage: '<div class="tt-row tt-wrap">' + C.BUA_ORDER.map((t, i) => card(t, 'tt-pop d' + (i % 4))).join('') + '</div>' });
    }
    list.push({ title: 'Ready?', sub: 'Chơi thôi!', text: 'Grab your phone, scan the code, pick your name. And whatever you do… don’t be the one who goes boom.',
      stage: '<div class="tt-big tt-boom">💥</div>' });
    return list;
  }

  let el = null, i = 0, timer = null, paused = false, list = [], narrate = false, onDone = null, started = 0, left = 0;
  const dur = s => Math.max(7500, s.text.split(/\s+/).length * 360);

  function speak(s) {
    if (!narrate || !window.speechSynthesis) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(s.title.replace(/[^\w\s!?.,'’-]/g, '') + '. ' + s.text);
    u.rate = 1.02; u.lang = 'en-US';
    speechSynthesis.speak(u);
  }
  function show(k) {
    clearTimeout(timer);
    i = Math.max(0, Math.min(list.length - 1, k));
    const s = list[i];
    el.innerHTML = '<div class="tt-in">' +
      '<div class="tt-top"><div class="tt-step">' + (i + 1) + ' / ' + list.length + '</div><h1>' + s.title + '</h1><div class="tt-sub">' + s.sub + '</div></div>' +
      '<div class="tt-stage">' + s.stage + '</div>' +
      '<p class="tt-text">' + s.text + '</p>' +
      '<div class="tt-progress"><i style="animation-duration:' + dur(s) + 'ms' + (paused ? ';animation-play-state:paused' : '') + '"></i></div>' +
      '<div class="tt-ctrl"><button data-tt="prev"' + (i ? '' : ' disabled') + '>◀</button>' +
      '<button data-tt="pause">' + (paused ? '▶ Play' : '❚❚ Pause') + '</button>' +
      '<button data-tt="next">' + (i < list.length - 1 ? '▶▶' : '✓ Done') + '</button>' +
      '<button data-tt="voice" title="Read it aloud">' + (narrate ? '🔊 Voice on' : '🔈 Voice off') + '</button>' +
      '<button data-tt="close">✕ Close</button></div>' +
      '<div class="tt-dots">' + list.map((_, j) => '<i class="' + (j === i ? 'on' : j < i ? 'done' : '') + '" data-tt="go" data-i="' + j + '"></i>').join('') + '</div></div>';
    speak(s);
    started = Date.now(); left = dur(s);
    if (!paused) timer = setTimeout(next, left);
  }
  function next() { if (i < list.length - 1) show(i + 1); else close(); }
  function close() {
    clearTimeout(timer);
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (el) el.remove();
    el = null;
    document.removeEventListener('keydown', key);
    if (onDone) onDone();
  }
  function key(e) {
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') next();
    else if (e.key === 'ArrowLeft') show(i - 1);
    else if (e.key === ' ') { e.preventDefault(); togglePause(); }
  }
  function togglePause() { paused = !paused; show(i); }

  function open(packs, done) {
    if (el) close();
    list = scenes(packs); i = 0; paused = false; onDone = done || null;
    el = document.createElement('div');
    el.className = 'tutorial';
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-tt]');
      if (!b) return;
      const a = b.dataset.tt;
      if (a === 'next') next();
      else if (a === 'prev') show(i - 1);
      else if (a === 'pause') togglePause();
      else if (a === 'close') close();
      else if (a === 'go') show(+b.dataset.i);
      else if (a === 'voice') { narrate = !narrate; if (!narrate && window.speechSynthesis) speechSynthesis.cancel(); show(i); }
    });
    document.body.appendChild(el);
    document.addEventListener('keydown', key);
    show(0);
  }
  window.Tutorial = { open, close };
})();
