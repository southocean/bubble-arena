/* Cướp Quà harness rigs. Nam = c0 (the phone). */
window.MORE_SCENES.push(rig => {
  const { S, Gm, claimAll, seeded, later } = rig, N = ['Nam', 'Mít', 'Erik', 'Linh', 'Huy', 'Thu', 'Khang'];
  const g = () => S.gq, hold = () => { S.events = []; if (g().deadline) g().deadline = later(30000); };
  const go = () => { const n = Gm.needed(S); if (n.length) Gm.act(S, n[0], Gm.botMove(S, n[0]), Date.now()); else { g().deadline = Date.now(); Gm.tick(S, Date.now()); } };
  const start = () => { Math.random = seeded(5); S.gameId = 'cuopqua'; claimAll(N); Gm.start(S); };
  const until = f => { for (let i = 0; i < 400 && !f(); i++) go(); };
  const hints = () => ['Dùng được trong nhà bếp mỗi buổi sáng nha', 'Ăn được', 'Mềm mềm', 'Đắt hơn bạn nghĩ', 'Hơi vô tri', '', 'Lắc thử là biết'].forEach((h, i) => { g().hints[N[i]] = h; });
  return {
    gqwrap: () => { start(); ['Mít', 'Erik'].forEach(n => Gm.act(S, n, { type: 'hint', text: 'x' }, Date.now())); hold(); },
    gqturn: () => { start(); hints(); go(); g().order = ['Mít', 'Erik', 'Linh', 'Nam', 'Huy', 'Thu', 'Khang']; g().cur = 'Mít'; until(() => g().stage === 'turn' && g().cur === 'Nam'); hold(); },
    gqopen: () => { start(); hints(); until(() => g().last && g().last.kind === 'open'); hold(); },
    gqsteal: () => { start(); hints(); until(() => g().last && g().last.kind === 'steal'); hold(); },
    gqend: () => { start(); hints(); until(() => S.phase === 'over'); S.events = []; }
  };
});
