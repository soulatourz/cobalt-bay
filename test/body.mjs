// ---------- V128: the body - eating puts it on, running and the gym take it off, strength shows, weight costs breath ----------
// node test/play.mjs body
export async function body({ ev, shot, step, press, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 12; cb.Time.speed = 0; cb.Weather.force('clear'); cb.Peds.clear(); });
  await tp(3 * 80 + 40, 4 * 80 + 9.2, Math.PI / 2); await step(0.5);
  const st = () => ev(() => { const cb = window.__cb, B = cb.Physique, P = cb.Player; return { fat: +B.fat().toFixed(3), shape: P.look.shape, label: B.label(), breath: +B.breath().toFixed(2), str: Math.round(cb.Skills.get('strength')) }; });
  const look = async (name) => { await ev(() => { const cb = window.__cb, P = cb.Player, c = cb.camera; cb.CameraRig.yaw = P.h + Math.PI; }); await step(0.2); await ev(() => { const cb = window.__cb, P = cb.Player, c = cb.camera; c.position.set(P.x + Math.sin(P.h) * 3.4, P.y + 1.3, P.z + Math.cos(P.h) * 3.4); c.lookAt(P.x, P.y + 1.0, P.z); }); await ev(() => window.__cb.draw()); await shot(name); };
  await ev(() => { const B = window.__cb.Physique; B.setFat(0.2); B.checkT = 0; }); await step(0.3);
  const s0 = await st();
  await look('body-fit');
  // 1. a fortnight of drive-thru: it goes on, and it shows
  await ev(() => { const B = window.__cb.Physique; for (let i = 0; i < 12; i++) B.ate('fast'); B.checkT = 0; }); await step(0.3);
  const s1 = await st();
  await look('body-heavy');
  ok('drive-thru, a dozen times: heavier, and the body shows it', s1.fat > 0.6 && s1.shape[0] > 0.8 && /Heavy/.test(s1.label), { s0, s1 });
  ok('the weight costs breath: sprinting drains faster', s1.breath > 1.3, s1.breath);
  // 2. sprinting really does run out sooner
  const drain = async (fat) => { await ev((f) => { const cb = window.__cb; cb.Physique.setFat(f); cb.Player.stamina = 100; cb.Player.sprintLock = false; }, fat); await step(2, ['KeyW', 'ShiftLeft']); return ev(() => 100 - window.__cb.Player.stamina); };
  const dHeavy = await drain(0.8), dFit = await drain(0.2);
  ok('two seconds\' sprint: heavy drains more stamina than fit', dHeavy > dFit * 1.3 && dFit > 0, { dHeavy, dFit });
  // 3. the gym: it comes off, the strength goes on
  await ev(() => { const cb = window.__cb; cb.Physique.setFat(0.4); cb.Save.d.home.lastGym = -1e9; });
  const g0 = await st();
  await ev(() => { const cb = window.__cb; for (let i = 0; i < 6; i++) { cb.Save.d.home.lastGym = -1e9; cb.Homes.trained('A test session'); } cb.Physique.checkT = 0; });
  await step(0.4);
  const g1 = await st();
  ok('six sessions in the gym: leaner, stronger, more muscle on show', g1.fat < g0.fat - 0.1 && g1.str > g0.str && g1.shape[2] > g0.shape[2], { g0, g1 });
  // 4. lean
  await ev(() => { const B = window.__cb.Physique; B.setFat(0.03); B.checkT = 0; }); await step(0.3);
  const s4 = await st();
  await look('body-lean');
  ok('lean: the slim shape', s4.shape[1] > 0.4 && s4.shape[0] === 0 && /Lean/.test(s4.label), s4);
  await ev(() => { const B = window.__cb.Physique; B.setFat(0.2); B.checkT = 0; }); await step(0.3);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
