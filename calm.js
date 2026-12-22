/* Phones hold still. Endless CSS animations look jerky on many phones and eat the battery (Nam, 22 Dec 2026), so on a
   phone every "infinite" animation plays through once when it starts and then rests:
     - a glow (it animates a shadow, outline, stroke or filter) rests at its brightest, so what you can tap stays lit;
     - a movement (bob, spin, sway, blink) rests at the element's own drawn position.
   Nothing to do per game: write the animation for the big screen, and design the resting look so it is clear on its own.
   ON_PURPOSE lists the few that must keep going because they last a second or two and ARE the event (shaking the bowl).
   Everything on a phone is decided here, never with a media query per game (docs/NAM-NGU.md, motion). */
(function () {
  'use strict';
  const GLOW = ['boxShadow', 'outlineColor', 'outlineWidth', 'stroke', 'strokeWidth', 'strokeOpacity', 'filter', 'textShadow', 'borderColor', 'backgroundColor', 'fillOpacity'];
  const ON_PURPOSE = /^(bcShake|bcPlate|bcDust|rfSway|fall|shuf|chatBlink|chatListen|tkWake)$/;
  const onPhone = () => document.body.classList.contains('phone-body') || matchMedia('(pointer: coarse)').matches || innerWidth < 700;
  function rest(a) {
    if (!(a instanceof CSSAnimation) || ON_PURPOSE.test(a.animationName)) return;
    const fx = a.effect; if (!fx) return;
    const t = fx.getTiming(); if (t.iterations !== Infinity) return;
    if (a.animationName === 'dvBob') { fx.updateTiming({ iterations: 8 }); return; } // the walk into the mine: a few steps, then still
    const alt = /alternate/.test(t.direction), glow = fx.getKeyframes().some(k => GLOW.some(p => k[p] !== undefined && k[p] !== 'none'));
    // alternate: half way = the end of the first run. Not alternate: the bright keyframe sits in the middle of a run.
    if (glow) fx.updateTiming({ iterations: alt ? 1 : 0.5, fill: 'both' });
    else fx.updateTiming({ iterations: alt ? 2 : 1 });
  }
  let booked = false;
  function sweep() { booked = false; if (onPhone()) document.getAnimations().forEach(rest); }
  document.addEventListener('animationstart', () => { if (!booked) { booked = true; Promise.resolve().then(sweep); } }, true);
  window.Calm = { onPhone, sweep };
})();
