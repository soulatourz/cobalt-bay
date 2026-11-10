// ---------- V92: Coconut Cove Mini Golf ----------
// node test/play.mjs minigolf
export async function minigolf({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.hour = 16; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false; cb.Save.d.cash = 5000; cb.Save.d.minigolf = null;
    const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true);
    const A = cb.MiniGolf.askAt; P.place(A.x, A.z, Math.PI); cb.CameraRig.yaw = 0.4; cb.CameraRig.pitch = 0.2;
  });
  await step(4);
  const g0 = await ev(() => ({ prompt: document.getElementById('prompt').textContent, holes: window.__cb.MiniGolf.holes.length }));
  ok('the course in the Ironworks: nine holes, the hut on the street', /mini golf/.test(g0.prompt) && g0.holes === 9, g0);
  await shot('minigolf-street');
  await ev(() => window.__cb.MiniGolf.interact());
  await step(2.5);
  const g1 = await ev(() => { const cb = window.__cb, R = cb.MiniGolf.round; return { act: cb.Acts.cur && cb.Acts.cur.def.name, hole: R.hole, cash: cb.Save.d.cash }; });
  ok('a round ($12): on the first tee', g1.act === 'Mini golf' && g1.hole === 0 && g1.cash === 4988, g1);
  await shot('minigolf-tee');
  // putt the first: aim at the cup, a firm-ish putt
  const putt = async (pw) => {
    await ev(() => { const cb = window.__cb, M = cb.MiniGolf, R = M.round, H = M.holes[R.hole], b = R.ball; cb.CameraRig.yaw = Math.atan2(H.cup.x - b.x, H.cup.z - b.z) + Math.PI; });
    // hold E until the meter's near the strength we want, then let go
    const hold = pw / 0.8;
    await step(Math.max(0.12, hold), ['KeyE']);
    await step(5);
  };
  let holed = false;
  for (let i = 0; i < 7 && !holed; i++) {
    const d = await ev(() => { const M = window.__cb.MiniGolf, R = M.round, H = M.holes[R.hole], b = R.ball; return { d: Math.hypot(H.cup.x - b.x, H.cup.z - b.z), hole: R.hole }; });
    if (d.hole > 0) { holed = true; break; }
    await putt(clampN(Math.sqrt(Math.max(0, (Math.sqrt(2 * 1.15 * (d.d + 0.35)) - 0.5) / 6.2))));
    const s = await ev(() => ({ hole: window.__cb.MiniGolf.round && window.__cb.MiniGolf.round.hole, cards: window.__cb.MiniGolf.round && window.__cb.MiniGolf.round.cards.slice() }));
    if (s.cards && s.cards.length) holed = true;
  }
  function clampN(v) { return Math.max(0.05, Math.min(1, v)); }
  const g2 = await ev(() => { const R = window.__cb.MiniGolf.round; return { cards: R.cards.slice(), hole: R.hole }; });
  ok('putting: the ball rolls and drops in the cup', holed && g2.cards.length >= 1 && g2.cards[0] <= 4, g2);
  await step(2.5);
  // the windmill's blades turn
  const r0 = await ev(() => window.__cb.MiniGolf.blades.rotation.z);
  await step(1);
  const r1 = await ev(() => window.__cb.MiniGolf.blades.rotation.z);
  ok('the windmill turning', r1 > r0, { r0: +r0.toFixed(2), r1: +r1.toFixed(2) });
  await ev(() => { const cb = window.__cb, M = cb.MiniGolf, H = M.holes[3]; cb.Player.x = H.tee.x; cb.CameraRig.yaw = Math.atan2(H.cup.x - H.tee.x, H.cup.z - H.tee.z) + Math.PI + 0.6; });
  // the rest, quickly: hole them out
  await ev(() => { const M = window.__cb.MiniGolf, R = M.round; while (R.cards.length < 8) R.cards.push(3); R.hole = 8; M.teeUp(); R.wait = false; });
  await step(1);
  await shot('minigolf-volcano');
  await ev(() => { const M = window.__cb.MiniGolf, R = M.round, H = M.holes[8]; R.ball.x = H.cup.x; R.ball.z = H.cup.z + 0.02; R.ball.vx = 0; R.ball.vz = -0.3; R.ball.moving = true; R.strokes = 2; });
  await step(5);
  const g3 = await ev(() => { const cb = window.__cb; return { act: !!cb.Acts.cur, S: cb.Save.d.minigolf }; });
  ok('the last hole: the card, the best round kept', !g3.act && g3.S && g3.S.rounds === 1 && g3.S.best > 0, g3);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
