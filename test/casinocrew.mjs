// ---------- V130: the casino job with Cass: the guards covered, both windows, three bars not four ----------
// node test/play.mjs casinocrew
export async function casinocrew({ ev, shot, step, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 22; cb.Time.speed = 0; cb.Save.d.cash = 1000; cb.Save.d.marked = 0; cb.Save.d.chips = 0; cb.Save.d.casinoBar = 0; cb.Homes.wear(1, true); delete cb.Save.d.duo; cb.Duo.reset(); });
  const s = await ev(() => { const cb = window.__cb, C = cb.Casino, sp = cb.Resort.cageSpots[0]; return { x: sp.x, z: sp.z + 0.6, cx: sp.x, cz: cb.RES.cage.z1 - 0.75, inn: C.s.inn, nx: C.s.W.nx, nz: C.s.W.nz }; });
  await tp(s.inn.x - s.nx * 2, s.inn.z - s.nz * 2, Math.atan2(-s.nx, -s.nz));
  await ev(() => window.__cb.Duo.call());
  for (let i = 0; i < 6; i++) await step(0.5);
  await tp(s.x, s.z, Math.atan2(s.cx - s.x, s.cz - s.z));
  await ev(() => { const cb = window.__cb; cb.Arsenal.give('pistol', 60); cb.Arsenal.select('pistol'); });
  for (let i = 0; i < 8; i++) { await step(0.5); if (await ev(() => window.__cb.Duo.withYou())) break; }
  const with0 = await ev(() => { const D = window.__cb.Duo, P = window.__cb.Player; return { withYou: D.withYou(), d: D.p ? +Math.hypot(D.p.x - P.x, D.p.z - P.z).toFixed(1) : null }; });
  const cash0 = await ev(() => window.__cb.Save.d.cash + (window.__cb.Save.d.marked || 0));
  for (let i = 0; i < 6; i++) await step(0.5, ['KeyK']);
  const r1 = await ev(() => { const cb = window.__cb, C = cb.Casino, g = cb.Duo.p; return { job: !!C.job, crew: C.job && C.job.crew, guards: cb.ResortLife.people.filter(p => p.staff === 'guard').map(p => p.state), gGun: !!(g && g.gunType) }; });
  await shot('casino-crew');
  ok('the casino job with Cass beside you: the guards put their hands up, no gunfight, Cass has a gun on them', with0.withYou && r1.job && r1.crew && r1.guards.length && !r1.guards.includes('gunfight') && r1.gGun, { with0, r1 });
  for (let i = 0; i < 8; i++) await step(0.5, ['KeyK']);
  const r2 = await ev(() => ({ got: window.__cb.Save.d.cash + (window.__cb.Save.d.marked || 0), heat: window.__cb.Police.heatLevel }));
  ok('both windows: more than any one alone could take; three bars, not four', r2.got - cash0 >= 18900 && r2.heat === 3, { got: r2.got - cash0, heat: r2.heat });
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
