/* Nhà Ma harness rigs. Every state is the real engine: a seeded game played by the bots until a moment is reached, then held
   still (clocks pushed far out). nhrec is the recording (record.mjs GEN_AUTO): a fresh game, Nam + 3 bots. */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig, NH = () => window.NhaMa, g = () => S.nh;
  const N4 = ['Nam', 'Mít', 'Erik', 'Linh'], N6 = N4.concat('Huy', 'Thu'), ui = o => { if (window.NhaMaUI) window.NhaMaUI._set(o); else document.addEventListener('DOMContentLoaded', () => { window.NhaMaUI._set(o); setTimeout(() => F.broadcast(), 250); }); };
  function start(o) { Math.random = seeded(o.seed || 7); S.gameId = 'nhama'; claimAll(o.names || N4); S.nhOpts = { turnSec: 60 }; const e = Gm.start(S); if (e) console.error(e); if (o.story) g().force = o.story; }
  function hold(o) { const G = g(); if (G.deadline) { G.stageAt = Date.now() - 700; G.deadline = later(o && o.ms || 45000); } S.events = []; }
  // play until ok(G) is true, trying other seeds when a game ends first
  function until(o, ok) {
    for (let seed = o.seed || 7, tries = 0; tries < 60; tries++, seed++) {
      S.phase = 'lobby'; S.nh = null; start(Object.assign({}, o, { seed })); let t = Date.now(), k = 0;
      while (S.phase === 'play' && k++ < 5000) {
        if (o.setup && g().haunt && !g()._set) { g()._set = 1; o.setup(g()); }
        if (ok(g())) { if (o.after) o.after(g()); hold(o); return; }
        const n = Gm.needed(S)[0], m = n && NH().botMove(S, n); t += 700; if (!m || Gm.act(S, n, m, t)) { t = Gm.due(S)[0] || t; Gm.tick(S, t); }
      }
      if (o.end && S.phase === 'over' && (!o.lost || (g().haunt && g().winners.indexOf('Nam') < 0))) { S.events = []; return; }
    }
    console.error('nhama scene not reached');
  }
  const mine = G => G.stage === 'turn' && G.cur === 'h:Nam' && !G.heroes.Nam.dead, H = G => G.haunt && mine(G), room = G => G.tiles[G.heroes.Nam.pos].r, sheet = (t, n) => ui({ sheet: { t, n } });
  const acts = () => NH().can(S, 'Nam').acts, reading = side => G => G.stage === 'read' && (!side || (side === 'F') === (G.traitor === 'Nam'));
  window.MORE_ROWS_HOOK = null;
  return window.NhaMaScenes = {
    nhlobby: () => { claimAll(N4); S.gameId = 'nhama'; S.events = []; }, nhstart: () => { start({}); until({}, mine); }, nhmid: () => until({}, G => mine(G) && !G.haunt && G.round >= 5 && G.heroes.Nam.items.length),
    nhsel: () => until({ after: G => { const d = NH().can(S, 'Nam').go.find(x => x.dark); ui({ sel: d.c, floor: NH().floorOf(d.c), fkey: 'Nam|' + G.round + '|' + G.hround + '|h:Nam' }); } }, G => mine(G) && G.round === 3 && NH().can(S, 'Nam').go.some(x => x.dark)),
    nhroom: () => until({}, G => G.stage === 'beat' && G.mo.type === 'room' && G.mo.who === 'Nam' && G.mo.card), nhitem: () => until({}, G => G.stage === 'beat' && G.mo.kind === 'item'), nhomen: () => until({}, G => G.stage === 'beat' && G.mo.kind === 'omen'), nhevent: () => until({}, G => G.stage === 'beat' && G.mo.kind === 'event' && G.mo.who === 'Nam'),
    nhroll: () => until({ after: G => { Gm.act(S, 'Nam', { type: 'throw' }, Date.now()); G.roll.help = ['adrenaline', 'idol']; } }, G => G.stage === 'roll' && G.roll.who === 'Nam' && G.roll.ev && G.roll.n > 3 && G.roll.bands), nhrolled: () => until({}, G => G.stage === 'rolled' && G.roll.who === 'Nam' && G.roll.ev && G.roll.bands), nhlisten: () => until({}, G => G.stage === 'rolled' && G.roll.listen),
    nhresult: () => until({}, G => G.stage === 'beat' && G.mo.type === 'result' && G.mo.fx.length > 1),
    nhread: () => until({ story: 5 }, reading('H')), nhreadlong: () => until({ story: 20 }, reading('H')), nhreadfoe: () => until({ story: 20, seed: 20 }, reading('F')), nhreadcoop: () => until({ story: 12 }, reading()), nhreadhid: () => until({ story: 34 }, reading('H')), nhreadfree: () => until({ story: 31 }, reading()), nhreadexo: () => until({ story: 22 }, reading('H')),
    nhturn: () => until({ story: 1 }, G => H(G) && G.traitor !== 'Nam' && G.hround >= 3), nhfight: () => until({ story: 10 }, G => H(G) && G.traitor !== 'Nam' && acts().some(a => a.id === 'fight' && a.mon)), nhduel: () => until({ story: 1 }, G => G.haunt && G.stage === 'beat' && G.mo.type === 'fight' && G.mo.fx.some(f => f.stun)), nhdef: () => until({ story: 1 }, G => G.haunt && G.stage === 'roll' && G.roll.fight === 2 && G.roll.who === 'Nam'),
    nhstun: () => until({ story: 10 }, G => H(G) && G.traitor !== 'Nam' && G.mons.some(m => m.stun && m.pos === G.heroes.Nam.pos)), nhwhy: () => until({ story: 1, setup: G => { G.traitor === 'Nam' || (G.goal.H.i = 1); } }, G => H(G) && G.traitor !== 'Nam' && G.heroes.Nam.items.indexOf('book') < 0 && NH().view(S, 'Nam').block.length),
    nhacts: () => until({ story: 1, after: () => sheet('acts') }, G => H(G) && G.traitor !== 'Nam' && acts().length > 3), nhfoe: () => until({ story: 28 }, G => G.haunt && G.stage === 'turn' && G.cur === 'h:Nam' && G.traitor === 'Nam'), nhmonturn: () => until({ story: 28 }, G => G.haunt && G.stage === 'turn' && G.cur[0] === 'm' && G.traitor === 'Nam'),
    nhdead: () => until({ story: 1 }, G => G.stage === 'beat' && G.mo.type === 'dead'), nhghost: () => until({ story: 1 }, G => G.haunt && G.stage === 'turn' && G.cur === 'h:Nam' && G.heroes.Nam.dead), nhstep: () => until({ story: 3 }, G => G.stage === 'beat' && G.mo.type === 'step' && G.traitor !== 'Nam'), nhround: () => until({ story: 22 }, G => G.stage === 'beat' && G.mo.type === 'round' && G.mo.say.length), nhflood: () => until({ story: 36 }, G => H(G) && G.hround >= 3), nhgoo: () => until({ story: 27 }, G => H(G) && G.hround >= 4), nhsnake: () => until({ story: 47 }, G => H(G) && G.hround >= 4),
    nh6: () => until({ names: N6, story: 21 }, G => H(G) && G.hround >= 2), nhother: () => until({ names: N6 }, G => G.stage === 'turn' && G.cur === 'h:Erik' && G.round >= 4),
    nhslog: () => until({ story: 1, after: () => sheet('log') }, G => H(G) && G.hround >= 2), nhsgoal: () => until({ story: 20, after: () => sheet('goal') }, G => H(G) && G.traitor !== 'Nam' && G.hround >= 2), nhshero: () => until({ story: 1, after: () => sheet('hero', 'Nam') }, G => H(G) && G.heroes.Nam.items.length > 2), nhsmon: () => until({ story: 10, after: G => sheet('mon', G.mons.find(m => m.stun).id) }, G => H(G) && G.mons.some(m => m.stun)), nhsroom: () => until({ after: G => sheet('room', '' + G.heroes.Nam.pos) }, G => mine(G) && window.NhaMaData.ROOMS[room(G)].act), nhsomen: () => until({ after: () => sheet('omens') }, G => mine(G) && G.omens.length >= 3), nhsguide: () => { start({}); hold(); sheet('guide'); },
    nhshift: () => until({ story: 10 }, G => G.stage === 'beat' && NH().view(S, 'Nam').shift.length > 0), nhdefend: () => until({ story: 1 }, G => G.stage === 'roll' && G.roll.who === 'Nam' && G.roll.fight === 2 && G.cur !== 'h:Nam'),
    nhflip: () => until({ story: 43, after: () => sheet('flip') }, G => H(G) && G.traitor !== 'Nam' && G.turned.Nam), nhuse: () => until({ story: 1 }, G => mine(G) && !NH().can(S, 'Nam').go.length && acts().length > 0 && acts().every(a => a.id === 'use' || a.id === 'give')),
    nhend: () => until({ story: 1, end: 1 }, () => false), nhendlost: () => until({ story: 1, end: 1, lost: 1 }, () => false), nhendfree: () => until({ story: 50, end: 1 }, () => false), nhend6: () => until({ names: N6, story: 34, end: 1 }, () => false),
    nhrec: () => { start({ seed: 23 }); S.events = []; }
  };
});
