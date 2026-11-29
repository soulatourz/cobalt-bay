// ---------- V167: dirt bikes and the Ridge Run ----------
// node test/play.mjs dirtview
export async function dirtview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 15.5; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; cb.CameraRig._u = cb.CameraRig.update; cb.Save.d.cash = 1000; });
  // Ridge Riders: the trailer, three bikes, someone at the desk
  const s = await ev(() => { const cb = window.__cb, D = cb.Riders, s = D.site; cb.Player.place(s.x + s.rx * 2.2, s.z + s.rz * 2.2, s.h + Math.PI); return { s, cps: D.cps.length, medals: D.medals }; });
  await step(1.5);
  await ev(() => { const cb = window.__cb, s = cb.Riders.site; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(s.x + s.rx * 12 - s.fx * 6, cb.Player.y + 4.5, s.z + s.rz * 12 - s.fz * 6); C.lookAt(s.x + s.fx * 3, cb.Player.y + 0.8, s.z + s.fz * 3); }; });
  await step(1); await shot('trailer');
  const h = await ev(() => { const cb = window.__cb, D = cb.Riders, pr = D.prompt(k => k), c0 = cb.Save.d.cash, r = D.interact(), v = cb.Player.vehicle; return { bikes: D.bikes.length, staff: !!D.staff, pr, r, paid: c0 - cb.Save.d.cash, dirt: !!(v && v.t.dirt), name: v && v.t.name }; });
  ok('Ridge Riders: three bikes and someone at the desk; E hires a dirt bike for $60', h.bikes === 3 && h.staff && /Hire a dirt bike/.test(h.pr || '') && h.r && h.paid === 60 && h.dirt, { s: { cps: s.cps, medals: s.medals }, h });
  // on the grass it grips: ride it up the hill
  await ev(() => { const cb = window.__cb; cb.CameraRig.update = cb.CameraRig._u; });
  await step(2, ['KeyW']);
  const g = await ev(() => { const v = window.__cb.Player.vehicle; return { mu: +v.surfMu.toFixed(2), surf: v.surf && v.surf.mu, sp: +v.speed.toFixed(1), y: +v.y.toFixed(1) }; });
  await shot('riding');
  ok('knobblies: off the road it grips a third better than a road bike would', g.surf < 0.9 && g.mu > g.surf * 1.3 && g.sp > 4, g);
  // the Ridge Run: through the gate heading up, the checkpoints, the lookout: a time and a medal
  await ev(() => { const cb = window.__cb, D = cb.Riders, v = cb.Player.vehicle, st = D.start, s = D.site; v.x = st.x - s.fx * 3; v.z = st.z - s.fz * 3; v.h = Math.atan2(s.fx, s.fz); v.vx = s.fx * 8; v.vz = s.fz * 8; v.y = cb.groundHeight(v.x, v.z) + 0.3; });
  await step(0.8, ['KeyW']);
  const r0 = await ev(() => { const D = window.__cb.Riders; return { run: !!D.run, i: D.run && D.run.i }; });
  await ev(() => { const cb = window.__cb, s = cb.Riders.site; cb.CameraRig.update = () => { const C = cb.camera, v = cb.Player.vehicle; C.position.set(v.x - s.fx * 7 + s.rx * 3, v.y + 3.2, v.z - s.fz * 7 + s.rz * 3); C.lookAt(v.x + s.fx * 10, v.y + 1, v.z + s.fz * 10); }; });
  await step(0.6); await shot('gate');
  const c0 = await ev(() => window.__cb.Save.d.cash);
  for (let k = 0; k < 40; k++) {
    const left = await ev(() => { const cb = window.__cb, D = cb.Riders, R = D.run; if (!R) return -1; const cp = D.cps[R.i], v = cb.Player.vehicle; v.x = cp.x; v.z = cp.z; v.y = cb.groundHeight(cp.x, cp.z) + 0.3; v.vx = v.vz = 0; return D.cps.length - R.i; });
    if (left < 0) break;
    await step(0.2);
  }
  const fin = await ev(() => { const cb = window.__cb, D = cb.Riders, S = D.S(); return { run: !!D.run, best: S.best, medal: S.medal, runs: S.runs }; });
  const c1 = await ev(() => window.__cb.Save.d.cash);
  ok('the Ridge Run: through the gate and you\'re on the clock; checkpoints to the lookout; a gold time pays', r0.run && !fin.run && fin.runs === 1 && fin.medal === 3 && fin.best > 0 && c1 - c0 === 600, { r0, fin, got: c1 - c0 });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
