// ---------- V172: drifting ----------
// node test/play.mjs driftview
export async function driftview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 22.5; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; cb.CameraRig._u = cb.CameraRig.update; cb.Bikers.t = 9999; cb.Save.d.cash = 0; const M = cb.DRIFT.meet, v = cb.Vehicles.spawn('sports', M.x - 50, M.z, Math.PI / 2, {}); cb.Player.place(M.x - 50, M.z - 2, 0); cb.Game.enterVehicle(v); });
  await step(1.5);
  // a slide: sideways at speed, held; then straight: banked
  const slide = async (secs, ang) => {
    const n = Math.round(secs / 0.1);
    for (let k = 0; k < n; k++) { const gone = await ev(() => { const cb = window.__cb; return cb.Player.vehicle ? null : { state: cb.Player.state, over: cb.Game.over, hp: cb.Player.health, wanted: cb.Police.level, toasts: window.__toasts.slice(-5) }; }); if (gone) { console.log('NO CAR', JSON.stringify(gone)); return; } await ev((a) => { const cb = window.__cb, v = cb.Player.vehicle, M = cb.DRIFT.meet, h = v.h, sp = 20, d = h + a; v.x = M.x - 20; v.z = M.z; v.vx = Math.sin(d) * sp; v.vz = Math.cos(d) * sp; }, ang); await step(0.1); }
  };
  await slide(3, 0.6);
  const mid = await ev(() => { const D = window.__cb.Drift; return { on: D.on, mult: D.mult, shown: D.el.style.display, txt: D.el.textContent }; });
  await shot('drift');
  await ev(() => { const cb = window.__cb, v = cb.Player.vehicle, M = cb.DRIFT.meet; v.x = M.x - 20; v.z = M.z; v.vx = Math.sin(v.h) * 12; v.vz = Math.cos(v.h) * 12; });
  for (let k = 0; k < 15; k++) { await ev(() => { const cb = window.__cb, v = cb.Player.vehicle, M = cb.DRIFT.meet; v.x = M.x - 20; v.z = M.z; v.vx = Math.sin(v.h) * 12; v.vz = Math.cos(v.h) * 12; }); await step(0.1); }
  const b = await ev(() => { const cb = window.__cb; return { on: cb.Drift.on, best: cb.Drift.S().best, toast: window.__toasts.filter(t => /Drift:/.test(t)).slice(-1)[0], all: window.__toasts.slice(-4), hp: cb.Player.vehicle.health, chain: cb.Drift.chain }; });
  ok('sideways at speed: the drift counter and its multiplier; straighten up and it\'s banked', mid.on && mid.mult >= 2 && mid.shown === 'block' && !b.on && b.best > 300 && /Drift: [\d,]+/.test(b.toast || ''), { mid, b });
  // a crash mid-chain: gone
  await slide(3, 0.6);
  const before = await ev(() => window.__cb.Drift.S().best);
  await ev(() => { const v = window.__cb.Player.vehicle; v.damage(90, null); });
  await step(0.2);
  const c = await ev(() => ({ best: window.__cb.Drift.S().best, crashed: window.__toasts.some(t => /Crashed: the chain/.test(t)) }));
  ok('hit something mid-chain and it\'s gone', c.crashed && c.best === before, c);
  // the meet at night: the crowd on the quay; a big chain in front of them wins the pot
  const crowd = await ev(() => { const cb = window.__cb, old = cb.Player.vehicle; if (old) { cb.Game.exitVehicle(true); old.remove(); } const M = cb.DRIFT.meet, v = cb.Vehicles.spawn('sports', M.x - 20, M.z, Math.PI / 2, {}); cb.Game.enterVehicle(v); return cb.Drift.crowd.length; });
  await step(0.5);
  await slide(20, 0.6);
  for (let k = 0; k < 15; k++) { await ev(() => { const cb = window.__cb, v = cb.Player.vehicle, M = cb.DRIFT.meet; v.x = M.x - 20; v.z = M.z; v.vx = Math.sin(v.h) * 12; v.vz = Math.cos(v.h) * 12; }); await step(0.1); }
  const m = await ev(() => { const cb = window.__cb; return { cash: cb.Save.d.cash, meets: cb.Drift.S().meets, best: cb.Drift.S().best, x: Math.round(cb.Player.vehicle.x), z: Math.round(cb.Player.vehicle.z) }; });
  ok('the drift meet on the quay at night: the crowd there; a 5,000-point chain wins the pot', crowd >= 12 && m.meets === 1 && m.cash === 2500 && m.best >= 5000, { crowd, m });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
