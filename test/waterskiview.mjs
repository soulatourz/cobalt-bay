// ---------- V188: water skiing off Sandline beach ----------
// node test/play.mjs waterskiview
export async function waterskiview({ ev, shot, step, press }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; window.__bigs = []; cb.HUD.toast = (t) => window.__toasts.push(t); const ob = cb.HUD.big.bind(cb.HUD); cb.HUD.big = (a, b, c) => { window.__bigs.push(a + ' | ' + b); ob(a, b, c); }; cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 12; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999; cb.Save.d.cash = 1000;
    const A = cb.Parasail.askAt; cb.Player.place(A.x, A.z + 0.3, Math.PI);
  });
  await step(1);
  const a = await ev(() => { const cb = window.__cb; return { pr: cb.Parasail.prompt(k => k) }; });
  ok('at the parasail booth by day: T to water-ski behind the boat ($60)', /T Water-ski behind the boat \(\$60\)/.test(a.pr || ''), a);
  const b0 = await ev(() => { const cb = window.__cb, c0 = cb.Save.d.cash; const t = cb.WaterSki.tryT(); return { t, paid: c0 - cb.Save.d.cash }; });
  await step(5);
  const b = await ev(() => {
    const cb = window.__cb, R = cb.WaterSki.ride, P = cb.Player, bt = cb.Parasail.boat.position;
    return { on: !!R, act: !!cb.Acts.cur, v: R && +R.v.toFixed(1), rope: +Math.hypot(P.x - bt.x, P.z - bt.z).toFixed(1), y: +(P.y - cb.WATER_Y).toFixed(2), skis: cb.WaterSki.skis.visible };
  });
  await shot('waterski-up');
  ok('T: $60, up on the skis on the line behind the boat as it gets going', b0.t && b0.paid === 60 && b.on && b.act && b.v > 8 && b.rope > 18 && b.rope < 23 && Math.abs(b.y) < 0.3 && b.skis, { b0, b });
  // D: out across the wake, hard, and up off it
  let air = false, s1 = null;
  for (let k = 0; k < 10 && !air; k++) {
    await step(0.3, ['KeyD']);
    const st = await ev(() => { const R = window.__cb.WaterSki.ride; return { s: +R.s.toFixed(1), vs: +R.vs.toFixed(1), air: R.air, jumps: R.jumps, ya: +R.ya.toFixed(2) }; });
    if (st.air || st.jumps) { air = true; s1 = st; }
  }
  if (air) await shot('waterski-air');
  await step(1.2);
  const c = await ev(() => { const R = window.__cb.WaterSki.ride; return { s: +R.s.toFixed(1), jumps: R.jumps, score: R.score, fall: R.fall, toast: window.__toasts.slice(-1)[0] }; });
  ok('D cuts you out across the wake; hit it hard and it throws you up: a wake jump, points', air && c.jumps >= 1 && c.score > 0 && !c.fall && /Wake jump/.test(c.toast || ''), { s1, c });
  // back across with A, and spin in the air (Space)
  let spun = false, d = null;
  for (let k = 0; k < 90 && !spun; k++) {
    await step(0.05, ['KeyA']);
    const st = await ev(() => { const R = window.__cb.WaterSki.ride; return { air: R.air, s: +R.s.toFixed(1) }; });
    if (st.air) { await press('Space'); await step(1.4); spun = true; }
  }
  d = await ev(() => { const R = window.__cb.WaterSki.ride; return R ? { jumps: R.jumps, spins: R.spins, score: R.score, fall: R.fall, combo: R.combo, toast: window.__toasts.slice(-2) } : null; });
  ok('back across with A, Space in the air: a full spin, landed, worth more', spun && d && d.spins >= 1 && !d.fall && d.toast.some(t => /Spin!/.test(t)), d);
  // lean far too hard: you catch an edge and you're in; the run ends
  await ev(() => { const R = window.__cb.WaterSki.ride; R.air = false; R.ya = 0; R.vs = 14; });
  await step(0.2);
  const e = await ev(() => ({ fall: window.__cb.WaterSki.ride && window.__cb.WaterSki.ride.fall > 0, toast: window.__toasts.slice(-1)[0] }));
  await step(0.8); await shot('waterski-wipeout');
  await step(3);
  const f = await ev(() => { const cb = window.__cb; return { ride: !!cb.WaterSki.ride, act: !!cb.Acts.cur, S: cb.Save.d.waterski, big: window.__bigs.slice(-1)[0], back: +Math.hypot(cb.Player.x - cb.Parasail.askAt.x, cb.Player.z - cb.Parasail.askAt.z).toFixed(1), boat: +Math.abs(cb.Parasail.boat.position.x - cb.PARASAIL.x).toFixed(1) }; });
  ok('lean too hard and you catch an edge: a wipeout, the run over, back on the beach with your score (best kept)', e.fall && /Caught an edge/.test(e.toast || '') && !f.ride && !f.act && f.S.runs === 1 && f.S.best > 0 && f.S.jumps >= 2 && /^Wipeout/.test(f.big || '') && f.back < 3 && f.boat < 1, { e, f });
  // a whole run, start to end, let go at nothing: back in after the oval
  await ev(() => { const cb = window.__cb, A = cb.Parasail.askAt; cb.Player.place(A.x, A.z + 0.3, Math.PI); });
  await step(0.5);
  await ev(() => window.__cb.WaterSki.tryT());
  for (let k = 0; k < 10; k++) await step(9);
  const g = await ev(() => { const cb = window.__cb; return { ride: !!cb.WaterSki.ride, S: cb.Save.d.waterski, big: window.__bigs.slice(-1)[0] }; });
  ok('a whole run round the oval and back to the beach', !g.ride && g.S.runs === 2 && /Back to the beach/.test(g.big || ''), g);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
