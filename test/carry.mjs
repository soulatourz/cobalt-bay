// ---------- V129: one long gun on your back (the rest in the trunk or at home, or your partner's), and the police taser ----------
// node test/play.mjs guncarry
export async function guncarry({ ev, shot, step, press, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 13; cb.Time.speed = 0; cb.Weather.force('clear'); delete cb.Save.d.duo; cb.Duo.reset(); });
  const P0 = [3 * 80 + 40, 4 * 80 + 9.2];
  await tp(P0[0], P0[1], Math.PI / 2); await step(0.5);
  await ev(([x, z]) => { const cb = window.__cb; for (const v of cb.Vehicles.list.slice()) if (!v.isPlayer && Math.hypot(v.x - x, v.z - z) < 40) v.remove(); const A = cb.Arsenal; for (const k of ['shotgun', 'rifle', 'marksman']) { cb.Save.d.arms[k].own = false; } delete cb.Save.d.carry; delete cb.Save.d.carry2; A.give('pistol', 60); A.give('shotgun', 30); A.give('rifle', 60); A.give('marksman', 20); A.select('pistol'); }, P0);
  const st = () => ev(() => { const cb = window.__cb, A = cb.Arsenal; return { cur: A.cur, carry: cb.Save.d.carry, carry2: cb.Save.d.carry2, use: ['pistol', 'smg', 'shotgun', 'rifle', 'marksman'].filter(k => A.usable(k)), stash: A.stash(), toast: [...document.querySelectorAll('#toasts > *')].slice(-1).map(e => e.textContent)[0] || '' }; });
  let s = await st();
  ok('three long guns bought: the last one\'s on your back, the others in the trunk', s.carry === 'marksman' && s.use.includes('marksman') && !s.use.includes('rifle') && !s.use.includes('shotgun') && s.use.includes('pistol'), s);
  await ev(() => window.__cb.Arsenal.select('rifle')); await step(0.2);
  s = await st();
  ok('on foot, away from your car: the rifle stays in the trunk', s.cur === 'pistol' && /trunk/.test(s.toast), s);
  // the wheel says so
  await ev(() => window.__cb.HUD.openWheel()); await step(0.1);
  const wh = await ev(() => [...document.querySelectorAll('#wheel small')].map(e => e.textContent));
  await shot('wheel-trunk');
  await ev(() => window.__cb.HUD.closeWheel(false));
  ok('the weapon wheel shows them "in the trunk"', wh.filter(t => /in the trunk/.test(t)).length === 2, wh);
  // beside your own car: anything out of the trunk
  await ev(() => { const cb = window.__cb, P = cb.Player; const v = cb.Vehicles.spawn('sedan', P.x + 3, P.z, Math.PI / 2, { parked: true, exactType: true }); v.owned = true; window.__oc = v; });
  await step(0.2);
  await ev(() => window.__cb.Arsenal.select('rifle')); await step(0.2);
  s = await st();
  ok('beside your car: the rifle out of the trunk, the marksman goes in', s.cur === 'rifle' && s.carry === 'rifle' && /trunk/.test(s.toast), s);
  await ev(() => { window.__oc.remove(); }); await step(0.2);
  s = await st();
  ok('walk away: the rifle\'s the one you carry now', s.use.includes('rifle') && !s.use.includes('marksman') && s.stash === null, s);
  // your partner carries one too, and hands it over
  await ev(() => { const cb = window.__cb; cb.Duo.call(); cb.Save.d.carry2 = 'shotgun'; });
  for (let i = 0; i < 8; i++) { await step(1); if (await ev(() => window.__cb.Duo.withYou())) break; }
  await ev(() => window.__cb.Arsenal.select('shotgun')); await step(0.2);
  s = await st();
  ok('Cass carries the shotgun: asked for, they hand it over and take your rifle', s.cur === 'shotgun' && s.carry === 'shotgun' && s.carry2 === 'rifle' && /hands you/.test(s.toast), s);
  await ev(() => { const cb = window.__cb; cb.Duo.home(); cb.Arsenal.select('pistol'); });
  // the taser: down, and cuffed
  const cuffed0 = await ev(() => window.__cb.Save.d.stats.cuffed);
  await ev(() => { const cb = window.__cb, P = cb.Player; cb.Arsenal.select('fists'); cb.Police.addHeat(1.2, 1); const c = cb.Peds.spawnAt(P.x - 3, P.z, { cop: true, look: cb.fillLook(cb.LOOK_COP), state: 'cop', h: Math.PI / 2 }); c.cop = true; window.__cop = c; const r = Math.random; Math.random = () => 0.05; cb.Police.tase(c, 3); Math.random = r; });
  await step(0.3);
  const t1 = await ev(() => { const P = window.__cb.Player; return { rag: !!P.rag, st: P.state, tased: P.tasedT > window.__cb.Game.time }; });
  await shot('tased');
  ok('tased: on the ground', t1.tased && (t1.rag || t1.st === 'fly' || t1.st === 'down'), t1);
  let cuffed = cuffed0;
  for (let i = 0; i < 10 && cuffed === cuffed0; i++) { await step(0.6); cuffed = await ev(() => window.__cb.Save.d.stats.cuffed); }
  ok('and while you\'re down, the officer cuffs you', cuffed > cuffed0, { cuffed0, cuffed });
  await step(3.5);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
