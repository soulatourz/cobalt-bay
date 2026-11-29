// ---------- V170: smuggling ----------
// node test/play.mjs smuggleview
export async function smuggleview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 22.2; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; cb.CameraRig._u = cb.CameraRig.update; cb.Bikers.t = 9999; const s = cb.Smuggle.spot(); cb.Player.place(s.x - 1.2, s.z, Math.PI / 2); });
  await step(1.5);
  const a = await ev(() => { const cb = window.__cb, S = cb.Smuggle, pr = S.prompt(k => k), r = S.interact(), J = S.job, m = cb.Missions ? null : null; const mk = [...Array(4).keys()].map(k => { const g = window.__cb.Smuggle.job.crates[k]; return g ? +g.m.position.y.toFixed(2) : null; }); return { shay: !!(S.shay && !S.shay.removed), pr, r, n: J && J.crates.length, mk }; });
  ok('after dark at The Salty Pelican: Shay has work; E takes the night run, four packages floating out south of Palm Key', a.shay && /Shay has work/.test(a.pr || '') && a.r && a.n === 4 && a.mk.every(y => y > -1.2), a);
  // a fast boat, out to them: alongside each and it's aboard; the second brings the harbor patrol
  await ev(() => { const cb = window.__cb, c = cb.Smuggle.job.crates[0], v = cb.Vehicles.spawn('speedboat', c.x - 18, c.z, Math.PI / 2, {}); cb.Player.place(c.x - 18, c.z - 2, 0); cb.Game.enterVehicle(v); v.y = cb.WATER_Y; });
  await step(1);
  await ev(() => { const cb = window.__cb, v = cb.Player.vehicle, c = cb.Smuggle.job.crates[0]; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(v.x - 6, 4, v.z - 10); C.lookAt(c.x, -0.5, c.z); }; });
  await step(0.6); await shot('package');
  for (let k = 0; k < 2; k++) { await ev((k) => { const cb = window.__cb, c = cb.Smuggle.job.crates[k], v = cb.Player.vehicle; v.x = c.x; v.z = c.z; v.vx = v.vz = 0; }, k); await step(0.4); }
  const b = await ev(() => { const cb = window.__cb, S = cb.Smuggle, p = S.patrol, v = cb.Player.vehicle; return { got: S.job.got, patrol: !!p && p.t.key, siren: !!(p && p.siren), d: p ? Math.round(Math.hypot(p.x - v.x, p.z - v.z)) : null }; });
  await step(4);
  const b2 = await ev(() => { const cb = window.__cb, p = cb.Smuggle.patrol, v = cb.Player.vehicle; return { d: p ? Math.round(Math.hypot(p.x - v.x, p.z - v.z)) : null, sp: p ? +p.speed.toFixed(1) : 0 }; });
  ok('alongside a package and it\'s aboard; at the second, the harbor patrol comes for you, lights going', b.got === 2 && b.patrol === 'pboat' && b.siren && b2.d < b.d && b2.sp > 4, { b, b2 });
  // let them come alongside and stay: boarded, cuffed, the load gone
  await ev(() => { const cb = window.__cb, p = cb.Smuggle.patrol, v = cb.Player.vehicle; p.x = v.x + 9; p.z = v.z; p.vx = p.vz = 0; v.vx = v.vz = 0; });
  for (let k = 0; k < 14; k++) { await ev(() => { const cb = window.__cb, p = cb.Smuggle.patrol, v = cb.Player.vehicle; if (p && v) { p.x = v.x + 9; p.z = v.z; p.vx = p.vz = 0; v.vx = v.vz = 0; } }); await step(0.5); if (await ev(() => !window.__cb.Smuggle.job)) break; }
  await wait(3500); await step(0.3);
  const c = await ev(() => { const cb = window.__cb; return { job: !!cb.Smuggle.job, jail: cb.Jail.on && cb.Jail.on.bail, lost: cb.Smuggle.S().lost }; });
  ok('the patrol alongside for five seconds: boarded, the packages gone, booked at three stars', !c.job && c.jail === 1800 && c.lost === 1, c);
  // another night: all four into Gator Hole Camp, paid
  await ev(() => { const cb = window.__cb; cb.Jail.on = null; cb.HUD.mission(null); const s = cb.Smuggle.spot(); cb.Player.place(s.x - 1.2, s.z, Math.PI / 2); });
  await step(0.5);
  await ev(() => { const cb = window.__cb; cb.Smuggle.interact(); const c = cb.Smuggle.job.crates[0], v = cb.Vehicles.spawn('speedboat', c.x - 18, c.z, Math.PI / 2, {}); cb.Game.enterVehicle(v); v.y = cb.WATER_Y; });
  await step(0.5);
  for (let k = 0; k < 4; k++) { await ev((k) => { const cb = window.__cb, c = cb.Smuggle.job.crates[k], v = cb.Player.vehicle; v.x = c.x; v.z = c.z; v.vx = v.vz = 0; }, k); await step(0.4); }
  const c0 = await ev(() => { const cb = window.__cb, v = cb.Player.vehicle, G = cb.GL.camp; const p = cb.Smuggle.patrol; if (p) { p.remove(); } cb.Smuggle.patrol = null; cb.Smuggle.job.patrol = false; v.x = G.x + 6; v.z = G.z + 24; v.vx = v.vz = 0; return cb.Save.d.cash; });
  await step(1);
  const d = await ev(() => { const cb = window.__cb; return { job: !!cb.Smuggle.job, runs: cb.Smuggle.S().runs, earned: cb.Smuggle.S().earned, cash: cb.Save.d.cash }; });
  ok('all four packages into Gator Hole Camp: $6,000', !d.job && d.runs === 1 && d.cash - c0 === 6000, { c0, d });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
