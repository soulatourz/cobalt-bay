// ---------- V173: dolphins and manatees ----------
// node test/play.mjs sealifeview
export async function sealifeview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 10; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; cb.CameraRig._u = cb.CameraRig.update; cb.Bikers.t = 9999; const v = cb.Vehicles.spawn('speedboat', 1700, 2500, 0, {}); cb.Player.place(1700, 2498, 0); cb.Game.enterVehicle(v); v.y = cb.WATER_Y; });
  await step(1);
  // a pod out there; run past at speed and they come and ride the bow, leaping
  await ev(() => { const cb = window.__cb, v = cb.Player.vehicle, m = []; for (let j = 0; j < 5; j++) m.push({ dx: (j - 2) * 2.5, dz: (j % 2) * 3, ph: j, leap: 0, x: v.x + 20, z: v.z + 30, y: -1.4, h: 0 }); cb.SeaLife.pods = [{ x: v.x + 20, z: v.z + 30, h: 0, sp: 2.5, m, turnT: 3, follow: false }]; });
  let top = -9, follow = false;
  for (let k = 0; k < 20; k++) {
    await ev(() => { const v = window.__cb.Player.vehicle; v.vx = 0; v.vz = 11; v.h = 0; });
    await step(0.3, ['KeyW']);
    const s = await ev(() => { const p = window.__cb.SeaLife.pods[0]; return p ? { f: p.follow, top: Math.max(...p.m.map(d => d.y)), n: window.__cb.SeaLife.dM.count } : null; });
    if (s) { top = Math.max(top, s.top); follow = follow || s.f; }
    if (k === 12) { await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(v.x + 14, 3.5, v.z - 4); C.lookAt(v.x, -0.4, v.z + 10); }; }); await step(0.2); await shot('dolphins'); }
  }
  ok('a pod of dolphins: run past at speed and they ride your bow, leaping clear of the water', follow && top > -0.3, { follow, top });
  // manatees in the Glades' channels: grey backs at the surface
  await ev(() => { const cb = window.__cb; cb.CameraRig.update = cb.CameraRig._u; cb.Game.exitVehicle && cb.Game.exitVehicle(true); const v = cb.Vehicles.spawn('airboat', -620, 1760, 0, {}); cb.Player.place(-620, 1758, 0); cb.Game.enterVehicle(v); });
  for (let k = 0; k < 12; k++) await step(0.5);
  const m = await ev(() => { const L = window.__cb.SeaLife.manatees; return { n: L.length, ys: L.map(q => +q.y.toFixed(2)) }; });
  ok('manatees in the Glades: big grey backs just under the surface', m.n >= 1 && m.ys.every(y => y < -0.8 && y > -2.5), m);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
