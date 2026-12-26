// ---------- V171: the superyacht job ----------
// node test/play.mjs yachtview
export async function yachtview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 19.6; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; cb.CameraRig._u = cb.CameraRig.update; cb.Bikers.t = 9999; cb.Save.d.cash = 0; });
  // the yacht: its platform at the water, the deck, the sun deck
  const L = await ev(() => { const cb = window.__cb, Y = cb.YACHT; return { plat: +cb.groundHeight(25.5, Y.z).toFixed(2), deck: +cb.groundHeight(-10, Y.z).toFixed(2), bowOut: cb.yachtHeight(Y.x0 + 2, Y.z + 4), top: +cb.floorAt(-10, Y.z + 2, 6.4).toFixed(2), sea: +cb.groundHeight(40, Y.z).toFixed(1) }; });
  await ev(() => { const cb = window.__cb, Y = cb.YACHT; cb.Player.place(70, Y.z - 30, 0); cb.CameraRig.update = () => { const C = cb.camera; C.position.set(Y.steps[1] + 40, 14, Y.z - 38); C.lookAt(Y.x0 + 24, 3, Y.z); }; });
  await step(2); await shot('yacht');
  ok('the Serenity at anchor: a swim platform at the water, the deck at 3.2 m, a pointed bow, the sun deck at 6.3 m', Math.abs(L.plat + 0.58) < 0.05 && L.deck === 3.2 && L.bowOut === undefined && L.top === 6.3 && L.sea < -5, L);
  // Shay offers it once you've done a night run
  await ev(() => { const cb = window.__cb; cb.Time.hour = 22.5; cb.Smuggle.S().runs = 1; const s = cb.Smuggle.spot(); cb.Player.place(s.x - 1.2, s.z, Math.PI / 2); cb.CameraRig.update = cb.CameraRig._u; });
  await step(1.2);
  const o = await ev(() => { const cb = window.__cb, pr = cb.Smuggle.prompt(k => k), r = cb.Smuggle.interact(); return { pr, r, job: !!cb.Yacht.job }; });
  ok('after a night run, Shay has a bigger job: the yacht', /bigger job: a safe on a superyacht/.test(o.pr || '') && o.r && o.job, o);
  // aboard: up the swim platform's steps onto the deck, the guards about
  await ev(() => { const cb = window.__cb, Y = cb.YACHT; cb.Player.place(25.8, Y.z - 2.5, -Math.PI / 2); cb.CameraRig.yaw = -Math.PI / 2 + Math.PI; cb.CameraRig.init = false; });
  await step(1);
  await step(3, ['KeyW']);
  const a = await ev(() => { const cb = window.__cb, P = cb.Player, Y = cb.Yacht; return { y: +P.y.toFixed(2), x: +P.x.toFixed(1), guards: Y.guards.length, ys: Y.guards.map(g => +g.y.toFixed(1)), alarm: Y.job.alarm }; });
  ok('aboard: up the steps from the swim platform onto the deck; five guards about', a.y > 2.6 && a.guards === 5 && a.ys.filter(y => y > 6).length === 2 && a.ys.filter(y => Math.abs(y - 3.2) < 0.3).length === 3, a);
  // the safe in the salon: hold E; the money, and the alarm
  await ev(() => { const cb = window.__cb, Y = cb.YACHT; cb.Player.place(Y.safe.x + 0.9, Y.z + Y.safe.dz, -Math.PI / 2, Y.deck); cb.CameraRig.update = () => { const C = cb.camera; C.position.set(Y.safe.x + 5, Y.deck + 2.2, Y.z + 2.5); C.lookAt(Y.safe.x, Y.deck + 0.9, Y.z); }; });
  await step(0.5);
  const s0 = await ev(() => window.__cb.Yacht.prompt(k => k));
  // (the alarm: every guard comes; then, so the safe's test is the safe's, they're stood down)
  const al = await ev(() => { const cb = window.__cb; cb.Yacht.alarm(); const n = cb.Yacht.guards.filter(g => g.hostile && g.gunType).length; for (const g of cb.Yacht.guards) g.remove(); return n; });
  await step(4.5, ['KeyE']); await shot('safe'); await step(4.5, ['KeyE']);
  const s = await ev(() => { const cb = window.__cb, J = cb.Yacht.job; return { cracked: J.cracked, alarm: J.alarm, cash: cb.Save.d.cash }; });
  ok('the alarm brings every armed guard; the safe in the salon: hold E and it opens: $30,000', /Crack the safe/.test(s0 || '') && al === 5 && s.cracked && s.cash === 30000 && s.alarm, { s0, al, s });
  // away: 500 m out by boat, and it's done
  await ev(() => { const cb = window.__cb, Y = cb.YACHT, v = cb.Vehicles.spawn('speedboat', Y.steps[1] + 520, Y.z, Math.PI / 2, {}); cb.Game.enterVehicle(v); v.y = cb.WATER_Y; cb.CameraRig.update = cb.CameraRig._u; });
  await step(1);
  const f = await ev(() => { const cb = window.__cb; return { job: !!cb.Yacht.job, done: cb.Yacht.S().done, guards: cb.Yacht.guards.length }; });
  ok('500 m out: clean away, the job done', !f.job && f.done === 1, f);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
