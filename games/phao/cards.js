/* Pháo Nổ — card definitions and original SVG illustrations. */
(function () {
  'use strict';
  const L = window.Engine.LABEL;

  function durian() {
    let pts = '';
    const N = 22;
    for (let i = 0; i < N * 2; i++) {
      const r = i % 2 ? 26 : 33, a = Math.PI * i / N;
      pts += (50 + r * Math.cos(a)).toFixed(1) + ',' + (44 + r * Math.sin(a) * 0.95).toFixed(1) + ' ';
    }
    return '<polygon points="' + pts + '" fill="#2d6a4f"/>' +
      '<ellipse cx="50" cy="44" rx="27" ry="25" fill="#70a83b"/>' +
      '<path d="M50 44 L76 34 A27 25 0 0 1 75 56 Z" fill="#ffe066" stroke="#e9c46a" stroke-width="1.5"/>' +
      '<ellipse cx="66" cy="44" rx="4" ry="3" fill="#f6bd60"/>' +
      '<path d="M40 30 l3 4 M33 42 l4 2 M42 54 l2 4 M52 32 l1 4" stroke="#40916c" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M22 14 q4 -4 0 -8 M30 10 q4 -4 0 -8" stroke="#95d5b2" stroke-width="2.5" fill="none" stroke-linecap="round"/>' +
      '<rect x="47" y="12" width="5" height="9" rx="2" fill="#6b4226"/>';
  }

  const ART = {
    bomb:
      '<g class="spark"><polygon points="52,-4 54.5,2 61,4 54.5,6.5 52,13 49.5,6.5 43,4 49.5,2" fill="#ffd60a"/><circle cx="52" cy="4.5" r="2.4" fill="#fff"/>' +
      '<circle cx="62" cy="12" r="1.5" fill="#ffd60a"/><circle cx="42" cy="10" r="1.2" fill="#ff9f1c"/></g>' +
      '<g transform="rotate(-12 50 45)">' +
      '<path d="M50 22 C50 14 56 11 60 6" stroke="#5c3d2e" stroke-width="2.5" fill="none"/>' +
      '<rect x="35" y="22" width="30" height="52" rx="5" fill="#d90429"/>' +
      '<rect x="37" y="24" width="7" height="48" rx="3.5" fill="#ff6b78" opacity=".6"/>' +
      '<rect x="33" y="20" width="34" height="7" rx="3" fill="#ffb703"/>' +
      '<rect x="33" y="68" width="34" height="7" rx="3" fill="#ffb703"/>' +
      '<circle cx="50" cy="47" r="9" fill="#ffb703"/><text x="50" y="52.5" font-size="15" font-weight="900" text-anchor="middle" fill="#d90429" font-family="Arial">!</text>' +
      '</g>',
    defuse:
      '<path d="M40 22 q4 -12 10 -5 q6 -9 11 5 z" fill="#a2d2ff"/>' +
      '<path d="M30 28 Q50 -2 70 28" stroke="#8d99ae" stroke-width="3" fill="none"/>' +
      '<path d="M28 30 L72 30 L66 74 L34 74 Z" fill="#4895ef"/>' +
      '<path d="M31 30 L38 30 L36 74 L34 74 Z" fill="#a2d2ff" opacity=".5"/>' +
      '<rect x="26" y="26" width="48" height="7" rx="3" fill="#3a0ca3"/>' +
      '<path d="M32 50 H68" stroke="#3f37c9" stroke-width="3"/>' +
      '<path d="M82 38 q5 7 0 10 q-5 -3 0 -10z M14 44 q4 6 0 9 q-4 -3 0 -9z M86 58 q3 5 0 7 q-3 -2 0 -7z" fill="#4cc9f0"/>',
    nope:
      '<polygon points="36,6 64,6 84,26 84,54 64,74 36,74 16,54 16,26" fill="#e63946" stroke="#fff" stroke-width="3"/>' +
      '<rect x="38" y="20" width="5.5" height="22" rx="2.7" fill="#fff"/><rect x="44.5" y="16" width="5.5" height="26" rx="2.7" fill="#fff"/>' +
      '<rect x="51" y="17" width="5.5" height="25" rx="2.7" fill="#fff"/><rect x="57.5" y="21" width="5.5" height="21" rx="2.7" fill="#fff"/>' +
      '<rect x="38" y="34" width="25" height="24" rx="8" fill="#fff"/>' +
      '<rect x="27" y="38" width="16" height="6" rx="3" fill="#fff" transform="rotate(35 35 41)"/>',
    attack:
      '<path d="M4 30 h10 M2 40 h12 M4 50 h10" stroke="#ffd8a8" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M18 32 H54 V18 L86 40 L54 62 V48 H18 Z" fill="#fb8500" stroke="#c75000" stroke-width="2" stroke-linejoin="round"/>' +
      '<circle cx="34" cy="16" r="13" fill="#fff3e0" stroke="#fb8500" stroke-width="3"/>' +
      '<text x="34" y="21" font-size="14" font-weight="900" text-anchor="middle" fill="#d62828" font-family="Arial">×2</text>',
    skip:
      '<path d="M20 6 a11 11 0 1 0 11 16 a9 9 0 1 1 -11 -16z" fill="#ffd166"/>' +
      '<rect x="14" y="48" width="72" height="20" rx="10" fill="#e0d7ff"/>' +
      '<circle cx="42" cy="46" r="15" fill="#ffd6a5"/>' +
      '<path d="M33 45 q4 3 8 0 M45 45 q4 3 8 0" stroke="#333" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="44" cy="53" rx="2.5" ry="1.8" fill="#c9184a"/>' +
      '<path d="M14 58 h72 v10 a8 8 0 0 1 -8 8 h-56 a8 8 0 0 1 -8 -8z" fill="#8338ec"/>' +
      '<path d="M22 64 h56" stroke="#a06cd5" stroke-width="2"/>' +
      '<text x="62" y="34" font-size="11" font-weight="900" fill="#c8b6ff" font-family="Arial">Z</text>' +
      '<text x="70" y="24" font-size="14" font-weight="900" fill="#c8b6ff" font-family="Arial">Z</text>' +
      '<text x="80" y="12" font-size="17" font-weight="900" fill="#c8b6ff" font-family="Arial">Z</text>',
    future:
      '<rect x="32" y="64" width="36" height="10" rx="3" fill="#7b2cbf"/>' +
      '<path d="M37 64 L42 57 H58 L63 64 Z" fill="#5a189a"/>' +
      '<circle cx="50" cy="35" r="23" fill="#c77dff"/>' +
      '<circle cx="50" cy="35" r="23" fill="none" stroke="#e0aaff" stroke-width="2"/>' +
      '<ellipse cx="50" cy="37" rx="11" ry="6.5" fill="#fff"/><circle cx="50" cy="37" r="4" fill="#3c096c"/><circle cx="51.5" cy="35.5" r="1.2" fill="#fff"/>' +
      '<ellipse cx="41" cy="24" rx="6" ry="3.5" fill="#fff" opacity=".55"/>' +
      '<polygon points="68,14 69.5,18 73.5,19 69.5,20.5 68,24.5 66.5,20.5 62.5,19 66.5,18" fill="#fff"/>' +
      '<polygon points="30,48 31,50.5 33.5,51 31,52 30,54.5 29,52 26.5,51 29,50.5" fill="#fff" opacity=".8"/>',
    shuffle:
      '<path d="M12 24 H32 C46 24 50 56 64 56 H76" stroke="#06d6a0" stroke-width="7" fill="none" stroke-linecap="round"/>' +
      '<path d="M12 56 H32 C46 56 50 24 64 24 H76" stroke="#118ab2" stroke-width="7" fill="none" stroke-linecap="round"/>' +
      '<path d="M74 13 L90 24 L74 35 Z" fill="#118ab2"/><path d="M74 45 L90 56 L74 67 Z" fill="#06d6a0"/>',
    favor:
      '<rect x="30" y="10" width="40" height="62" rx="4" fill="#d00000"/>' +
      '<path d="M30 14 a4 4 0 0 1 4 -4 h32 a4 4 0 0 1 4 4 v10 L50 38 L30 24 z" fill="#9d0208"/>' +
      '<circle cx="50" cy="38" r="8.5" fill="#ffba08"/><rect x="47" y="35" width="6" height="6" fill="#d00000"/>' +
      '<path d="M37 56 h26 M37 63 h26" stroke="#ffba08" stroke-width="2"/>' +
      '<polygon points="80,18 81.5,22 85.5,23 81.5,24.5 80,28.5 78.5,24.5 74.5,23 78.5,22" fill="#ffba08"/>' +
      '<polygon points="20,50 21,52.5 23.5,53 21,54 20,56.5 19,54 16.5,53 19,52.5" fill="#ffba08"/>',
    banhmi:
      '<g transform="rotate(-14 50 42)">' +
      '<ellipse cx="50" cy="46" rx="40" ry="14" fill="#c97c2b"/>' +
      '<path d="M16 50 Q50 64 84 50" stroke="#6a994e" stroke-width="6" fill="none" stroke-linecap="round"/>' +
      '<path d="M20 51 Q50 63 80 51" stroke="#e76f51" stroke-width="3" fill="none"/>' +
      '<ellipse cx="50" cy="40" rx="38" ry="11" fill="#f4c27a"/>' +
      '<path d="M28 35 l6 6 M43 33 l6 6 M58 33 l6 6" stroke="#b5651d" stroke-width="2.5" stroke-linecap="round"/>' +
      '</g><path d="M80 66 q4 -6 8 0 q-4 4 -8 0z" fill="#80b918"/>',
    pho:
      '<path d="M36 24 q-5 -5 0 -10 q5 -5 0 -10 M50 22 q-5 -5 0 -10 q5 -5 0 -10 M64 24 q-5 -5 0 -10 q5 -5 0 -10" stroke="#ced4da" stroke-width="2.5" fill="none" stroke-linecap="round"/>' +
      '<path d="M62 6 L84 44" stroke="#8d5524" stroke-width="3" stroke-linecap="round"/><path d="M68 4 L89 42" stroke="#a0673a" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M14 40 H86 A36 32 0 0 1 14 40 Z" fill="#fefae0" stroke="#264653" stroke-width="2"/>' +
      '<path d="M24 56 H76" stroke="#2a9d8f" stroke-width="3"/>' +
      '<ellipse cx="50" cy="40" rx="36" ry="8" fill="#e9c46a"/>' +
      '<path d="M26 40 q6 -4 12 0 t12 0 t12 0 t12 0" stroke="#fff" stroke-width="2" fill="none"/>' +
      '<ellipse cx="36" cy="38" rx="6" ry="2.5" fill="#9c6644"/><ellipse cx="60" cy="41" rx="6" ry="2.5" fill="#9c6644"/>' +
      '<ellipse cx="48" cy="37" rx="3" ry="1.6" fill="#52b788"/><ellipse cx="70" cy="38" rx="3" ry="1.6" fill="#52b788"/>',
    trasua:
      '<rect x="53" y="0" width="6" height="30" rx="2" fill="#ef476f" transform="rotate(10 56 15)"/>' +
      '<path d="M30 24 a20 13 0 0 1 40 0 z" fill="#fff" opacity=".9" stroke="#ccc"/>' +
      '<path d="M31 27 H69 L64 76 H36 Z" fill="#d4a373"/>' +
      '<rect x="28" y="22" width="44" height="5" rx="2" fill="#e9ecef"/>' +
      '<path d="M33 30 H40 L38 74 H37 Z" fill="#fff" opacity=".25"/>' +
      '<circle cx="50" cy="44" r="7" fill="#fff" opacity=".8"/><path d="M47 43 a2 2 0 0 1 3 -1.5 a2 2 0 0 1 3 1.5 q0 2.5 -3 4.5 q-3 -2 -3 -4.5z" fill="#ef476f"/>' +
      '<g fill="#3d2b1f"><circle cx="40" cy="70" r="3"/><circle cx="47" cy="72" r="3"/><circle cx="54" cy="70" r="3"/><circle cx="60" cy="72" r="2.6"/><circle cx="43" cy="64" r="3"/><circle cx="51" cy="64" r="3"/><circle cx="58" cy="65" r="3"/></g>',
    chagio:
      '<ellipse cx="46" cy="62" rx="40" ry="12" fill="#52b788"/><path d="M10 62 Q46 54 82 62" stroke="#2d6a4f" stroke-width="1.5" fill="none"/>' +
      '<g transform="rotate(-10 44 40)"><rect x="14" y="44" width="58" height="13" rx="6.5" fill="#d98b2b"/><rect x="18" y="31" width="58" height="13" rx="6.5" fill="#e9a03b"/><rect x="22" y="18" width="54" height="13" rx="6.5" fill="#f2b84b"/>' +
      '<path d="M30 22 l2 4 M44 21 l2 4 M58 22 l2 4 M28 35 l2 4 M44 34 l2 4 M60 35 l2 4 M26 48 l2 4 M42 47 l2 4 M58 48 l2 4" stroke="#b5651d" stroke-width="1.6" stroke-linecap="round"/></g>' +
      '<circle cx="84" cy="30" r="10" fill="#fff" stroke="#adb5bd"/><circle cx="84" cy="30" r="7" fill="#f4a261"/><circle cx="82" cy="28" r="1.2" fill="#d00000"/>',
    saurieng: durian(),
    mega:
      '<g stroke-linecap="round">' +
      [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a, i) => {
        const r = a * Math.PI / 180, c = ['#ffd60a', '#ff4d6d', '#c77dff', '#4cc9f0'][i % 4];
        return '<line x1="' + (50 + 9 * Math.cos(r)).toFixed(1) + '" y1="' + (30 + 9 * Math.sin(r)).toFixed(1) + '" x2="' + (50 + 26 * Math.cos(r)).toFixed(1) + '" y2="' + (30 + 26 * Math.sin(r)).toFixed(1) + '" stroke="' + c + '" stroke-width="3"/>' +
          '<circle cx="' + (50 + 30 * Math.cos(r)).toFixed(1) + '" cy="' + (30 + 30 * Math.sin(r)).toFixed(1) + '" r="2.2" fill="' + c + '"/>';
      }).join('') + '</g>' +
      '<circle cx="50" cy="30" r="8" fill="#fff3b0"/>' +
      '<rect x="44" y="52" width="12" height="24" rx="3" fill="#7209b7"/><rect x="44" y="58" width="12" height="4" fill="#ffd60a"/>' +
      '<text x="66" y="76" font-size="11" font-weight="900" fill="#7209b7" font-family="Arial">MEGA</text>',
    reverse:
      '<path d="M26 30 A24 24 0 0 1 72 26" stroke="#ef476f" stroke-width="8" fill="none" stroke-linecap="round"/>' +
      '<polygon points="64,12 84,26 64,38" fill="#ef476f"/>' +
      '<path d="M74 50 A24 24 0 0 1 28 54" stroke="#118ab2" stroke-width="8" fill="none" stroke-linecap="round"/>' +
      '<polygon points="36,42 16,54 36,68" fill="#118ab2"/>',
    bottom:
      '<rect x="30" y="8" width="40" height="12" rx="3" fill="#c1121f" stroke="#ffc94a" stroke-width="2"/>' +
      '<rect x="30" y="20" width="40" height="12" rx="3" fill="#c1121f" stroke="#ffc94a" stroke-width="2"/>' +
      '<rect x="30" y="32" width="40" height="12" rx="3" fill="#c1121f" stroke="#ffc94a" stroke-width="2"/>' +
      '<rect x="40" y="52" width="40" height="14" rx="3" fill="#fffaf0" stroke="#2a9d8f" stroke-width="2.5" transform="rotate(8 60 59)"/>' +
      '<path d="M16 38 V66 M8 58 L16 68 L24 58" stroke="#2a9d8f" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    nuocmam:
      '<rect x="40" y="4" width="12" height="10" rx="2" fill="#d00000"/>' +
      '<path d="M42 14 h8 v8 q12 6 12 18 v32 a4 4 0 0 1 -4 4 h-24 a4 4 0 0 1 -4 -4 v-32 q0 -12 12 -18z" fill="#b5651d" opacity=".9"/>' +
      '<path d="M36 40 h20 v22 h-20z" fill="#fffaf0"/>' +
      '<path d="M39 51 q7 -7 13 0 q-6 7 -13 0z M52 51 l4 -4 v8z" fill="#118ab2"/>' +
      '<circle cx="42.5" cy="50" r="1" fill="#fff"/>' +
      '<polygon points="78,14 81,22 89,23 83,28 85,36 78,31 71,36 73,28 67,23 75,22" fill="#ffd60a" stroke="#b5651d"/>' +
      '<text x="12" y="62" font-size="13" font-weight="900" fill="#b5651d" font-family="Arial">ANY</text>',
    alter:
      '<rect x="12" y="22" width="22" height="32" rx="3" fill="#fffaf0" stroke="#9d4edd" stroke-width="2.5"/>' +
      '<rect x="39" y="22" width="22" height="32" rx="3" fill="#fffaf0" stroke="#9d4edd" stroke-width="2.5"/>' +
      '<rect x="66" y="22" width="22" height="32" rx="3" fill="#fffaf0" stroke="#9d4edd" stroke-width="2.5"/>' +
      '<text x="23" y="44" font-size="14" font-weight="900" text-anchor="middle" fill="#9d4edd" font-family="Arial">3</text>' +
      '<text x="50" y="44" font-size="14" font-weight="900" text-anchor="middle" fill="#9d4edd" font-family="Arial">1</text>' +
      '<text x="77" y="44" font-size="14" font-weight="900" text-anchor="middle" fill="#9d4edd" font-family="Arial">2</text>' +
      '<path d="M23 18 Q50 0 77 18" stroke="#ffd60a" stroke-width="3.5" fill="none"/><polygon points="72,12 82,20 70,22" fill="#ffd60a"/>' +
      '<path d="M77 58 Q50 76 23 58" stroke="#ffd60a" stroke-width="3.5" fill="none"/><polygon points="28,64 18,56 30,54" fill="#ffd60a"/>',
    targeted:
      '<circle cx="66" cy="40" r="22" fill="#fff" stroke="#e63946" stroke-width="5"/><circle cx="66" cy="40" r="13" fill="none" stroke="#e63946" stroke-width="5"/><circle cx="66" cy="40" r="4" fill="#e63946"/>' +
      '<path d="M6 46 h22 q4 0 4 -4 v-2 h14 a3 3 0 0 1 0 6 h-10 v10 q0 6 -6 6 h-24z" fill="#ffd6a5" stroke="#c97c2b" stroke-width="1.5"/>' +
      '<text x="20" y="28" font-size="14" font-weight="900" text-anchor="middle" fill="#d62828" font-family="Arial">×2</text>'
  };

  const emo = (e, c) => '<circle cx="50" cy="40" r="30" fill="' + c + '" opacity=".18"/><circle cx="50" cy="40" r="30" fill="none" stroke="' + c + '" stroke-width="2.5" stroke-dasharray="4 4"/>' +
    '<text x="50" y="54" font-size="38" text-anchor="middle">' + e + '</text>';
  Object.assign(ART, {
    charm: emo('🧿', '#f4a261'), superskip: emo('🏖️', '#6a4c93'), future5: emo('🔮', '#7b2cbf'), alter5: emo('🌀', '#7b2cbf'),
    swap: emo('🔃', '#0077b6'), garbage: emo('🗑️', '#6c757d'), catomic: emo('🏠', '#9d0208'), mark: emo('👁️', '#e76f51'), blind: emo('🙈', '#343a40'),
    hidden: '<text x="50" y="56" font-size="44" text-anchor="middle">❓</text>'
  });

  const DEFS = {
    bomb:     { sub: 'Firecracker', color: '#d90429', desc: "Draw this and you EXPLODE — you're out! Unless you have a Xô Nước (water bucket)." },
    defuse:   { sub: 'Water Bucket · Defuse', color: '#3a86ff', desc: 'Saves you from a Pháo you drew. Then secretly hide it back in the deck.' },
    nope:     { sub: 'Nope · Block', color: '#e63946', desc: 'Block any action (not Pháo or Xô Nước). Play it anytime — even on another Đéo!' },
    attack:   { sub: 'Attack', color: '#fb8500', desc: 'End your turn without drawing. The next player must take 2 turns.' },
    skip:     { sub: 'Skip Class · Skip', color: '#8338ec', desc: 'End your turn without drawing a card.' },
    favor:    { sub: 'Lucky Money · Favor', color: '#c1121f', desc: 'Pick a player. They must give you a card of their choice.' },
    shuffle:  { sub: 'Shake Up · Shuffle', color: '#06a77d', desc: 'Shuffle the deck. Nobody knows where the Pháo are now!' },
    future:   { sub: 'Fortune Teller · See the Future', color: '#9d4edd', desc: 'Secretly peek at the top 3 cards of the deck.' },
    banhmi:   { sub: 'Vietnamese Sandwich · Combo', color: '#bc6c25', combo: true },
    pho:      { sub: 'Noodle Soup · Combo', color: '#2a9d8f', combo: true },
    trasua:   { sub: 'Bubble Tea · Combo', color: '#9c6644', combo: true },
    chagio:   { sub: 'Spring Roll · Combo', color: '#e09f3e', combo: true },
    saurieng: { sub: 'Durian · Combo', color: '#55a630', combo: true },
    mega:     { sub: 'Mega Firecracker · Expansion', color: '#7209b7', exp: true, desc: '1st draw: put it back FACE-UP anywhere (everyone sees). Draw it face-up = out. No Xô Nước saves you!' },
    reverse:  { sub: 'U-Turn · Reverse', color: '#d6336c', exp: true, desc: 'Reverse the turn order and end your turn without drawing.' },
    bottom:   { sub: 'Scrape the Bottom · Draw from the Bottom', color: '#2a9d8f', exp: true, desc: 'End your turn by drawing from the BOTTOM of the deck.' },
    nuocmam:  { sub: 'Fish Sauce · Wild Combo', color: '#b5651d', exp: true, desc: 'Counts as ANY food card in a pair or three-of-a-kind. No power alone.' },
    alter:    { sub: 'Change Fate · Alter the Future', color: '#9d4edd', exp: true, desc: 'Look at the top 3 cards and put them back in any order you like.' },
    targeted: { sub: 'Ambush · Targeted Attack', color: '#e63946', exp: true, desc: 'End your turn without drawing. Pick ANY player — they take 2 turns.' },
    charm:    { sub: 'Lucky Charm · Hold a Pháo', color: '#f4a261', bua: true, desc: 'Keep it in your hand. Draw a Pháo and it stays safely in your hand instead of exploding. But if you lose the charm, the Pháo goes off!' },
    superskip:{ sub: 'Skip the Whole Week · Super Skip', color: '#6a4c93', bua: true, desc: 'End your turn without drawing — and cancel EVERY turn you still owe from Tấn Công / Úp Sọt.' },
    future5:  { sub: 'Big Fortune · See the Future ×5', color: '#7b2cbf', bua: true, desc: 'Secretly peek at the top 5 cards of the deck.' },
    alter5:   { sub: 'Big Change of Fate · Alter ×5', color: '#7b2cbf', bua: true, desc: 'Look at the top 5 cards and put them back in any order you like.' },
    swap:     { sub: 'Heads or Tails · Swap Top & Bottom', color: '#0077b6', bua: true, desc: 'Swap the top card of the deck with the bottom card. Doesn’t end your turn.' },
    garbage:  { sub: 'Garbage Collection', color: '#6c757d', bua: true, desc: 'Every player chooses a card from their hand to throw into the deck. Then it is shuffled.' },
    catomic:  { sub: 'Firecrackers on the Roof · All Pháo to the Top', color: '#9d0208', bua: true, desc: 'Put every Pháo on TOP of the deck (everyone knows how many). Shuffle the rest. Your turn ends without drawing.' },
    mark:     { sub: 'Snitch · Mark', color: '#e76f51', bua: true, desc: 'Pick a player: one random card in their hand is shown to everyone until it leaves their hand.' },
    blind:    { sub: 'Blindfold · Play Blind', color: '#343a40', bua: true, desc: 'Pick a player: on their next turn they can’t see their own cards (shuffled, face-down).' },
    hidden:   { sub: 'You can’t see it', color: '#555', desc: 'You are blindfolded — tap a card to try playing it.' }
  };
  const COMBO_DESC = 'No power alone. Pair: steal a card. Three: name one. 5 different: take one from the discard.';
  Object.keys(DEFS).forEach(k => { DEFS[k].name = L[k] || '???'; if (DEFS[k].combo) DEFS[k].desc = COMBO_DESC; });

  const ORDER = ['defuse', 'charm', 'nope', 'attack', 'targeted', 'skip', 'superskip', 'reverse', 'bottom', 'catomic', 'favor', 'shuffle', 'swap', 'garbage',
    'future', 'future5', 'alter', 'alter5', 'mark', 'blind', 'nuocmam', 'banhmi', 'pho', 'trasua', 'chagio', 'saurieng', 'bomb', 'mega', 'hidden'];
  const BASE_ORDER = ['bomb', 'defuse', 'nope', 'attack', 'skip', 'favor', 'shuffle', 'future', 'banhmi', 'pho', 'trasua', 'chagio', 'saurieng'];
  const EXP_ORDER = ['mega', 'targeted', 'reverse', 'bottom', 'alter', 'nuocmam'];
  const BUA_ORDER = ['charm', 'catomic', 'superskip', 'future5', 'alter5', 'swap', 'garbage', 'mark', 'blind'];
  // Which cards are in a game with these packs switched on.
  const inGame = packs => BASE_ORDER.concat(packs && packs.mega ? EXP_ORDER : [], packs && packs.bua ? BUA_ORDER : []);

  // Painted art (art/cards/*.webp, cut from the ChatGPT sheets by art/cut.py); the old SVGs are the fallback.
  const PAINTED = ['bomb', 'mega', 'defuse', 'nope', 'charm', 'catomic', 'attack', 'targeted', 'skip', 'superskip', 'reverse', 'bottom',
    'favor', 'shuffle', 'future', 'future5', 'alter', 'alter5', 'swap', 'garbage', 'mark', 'blind', 'nuocmam', 'banhmi',
    'pho', 'trasua', 'chagio', 'saurieng', 'ghost'];
  const V = '?v=3';
  const img = t => '<img class="art-img" src="art/cards/' + t + '.webp' + V + '" alt="" draggable="false" loading="lazy">';
  function art(t) { return PAINTED.indexOf(t) >= 0 ? img(t) : '<svg viewBox="0 0 100 80" aria-hidden="true">' + ART[t] + '</svg>'; }

  /* opts: id, sel, cls, noDesc */
  function card(t, opts) {
    opts = opts || {};
    const d = DEFS[t];
    return '<div class="card ' + (opts.cls || '') + (opts.sel ? ' sel' : '') + '" style="--c:' + d.color + ';' + (opts.style || '') + '"' +
      (opts.id != null ? ' data-act="sel" data-id="' + opts.id + '"' : '') + (opts.attrs || '') + '>' +
      '<div class="corner"><span class="ci">' + art(t) + '</span><span class="cv">' + d.name + '</span></div>' +
      '<div class="ct">' + d.name + '<small>' + d.sub + '</small></div>' +
      '<div class="ca">' + art(t) + '</div>' +
      (opts.noDesc ? '' : '<div class="cd">' + d.desc + '</div>') +
      '</div>';
  }

  function back(cls) {
    // Neutral back (a mystery lantern) — must never hint at what the card is.
    const emblem = '<rect x="44" y="4" width="12" height="6" rx="2" fill="#ffc94a"/>' +
      '<ellipse cx="50" cy="38" rx="26" ry="28" fill="#ffc94a"/><ellipse cx="50" cy="38" rx="21" ry="23" fill="#c1121f"/>' +
      '<path d="M50 15 V61 M36 19 Q28 38 36 57 M64 19 Q72 38 64 57" stroke="#ffc94a" stroke-width="1.5" fill="none" opacity=".5"/>' +
      '<text x="50" y="48" font-size="30" font-weight="900" text-anchor="middle" fill="#ffc94a" font-family="Arial">?</text>' +
      '<rect x="44" y="64" width="12" height="5" rx="2" fill="#ffc94a"/><path d="M47 69 V78 M50 69 V79 M53 69 V78" stroke="#ffc94a" stroke-width="1.5"/>';
    return '<div class="card back ' + (cls || '') + '"><div class="bk"><img class="bk-img" src="art/cards/back.webp' + V + '" alt="" draggable="false"><b>PHÁO<br>NỔ</b></div></div>';
  }

  /* Compact always-on reference for the TV (combo cards grouped into one tile). */
  function reference(expOnly) {
    if (expOnly) {
      const list = Array.isArray(expOnly) ? expOnly : EXP_ORDER;
      return list.map(t => '<div class="ref" style="--c:' + DEFS[t].color + '"><div class="ref-art">' + art(t) + '</div>' +
        '<div class="ref-txt"><b>' + DEFS[t].name + '</b><small>' + DEFS[t].sub + '</small><span>' + DEFS[t].desc + '</span></div></div>').join('');
    }
    const tile = (arts, name, sub, desc, color) => '<div class="ref" style="--c:' + color + '"><div class="ref-art">' + arts + '</div>' +
      '<div class="ref-txt"><b>' + name + '</b><small>' + sub + '</small><span>' + desc + '</span></div></div>';
    const singles = ['bomb', 'defuse', 'nope', 'attack', 'skip', 'favor', 'shuffle', 'future']
      .map(t => tile(art(t), DEFS[t].name, DEFS[t].sub, DEFS[t].desc, DEFS[t].color)).join('');
    const combos = ['banhmi', 'pho', 'trasua', 'chagio', 'saurieng'];
    return singles + tile('<div class="ref-combo">' + combos.map(art).join('') + '</div>', 'Combo cards',
      combos.map(t => DEFS[t].name).join(' · '), 'Pair = steal a card. Three = name the card you want. 5 different = take one from the discard pile.', '#bc6c25');
  }

  window.Cards = { DEFS, ORDER, BASE_ORDER, EXP_ORDER, BUA_ORDER, inGame, art, img, card, back, reference };
})();
