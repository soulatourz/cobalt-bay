// ---------- V204: repo work ----------
// node test/play.mjs repoview
export async function repoview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; window.__says = []; window.__bigs = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = (w, l) => window.__says.push(w + ': ' + l); const ob = cb.HUD.big.bind(cb.HUD); cb.HUD.big = (a, b, c) => { window.__bigs.push(a + ' | ' + b); ob(a, b, c); }; cb.Save.d.settings.tips = false; cb.Time.hour = 11; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999; cb.Hitch.t = 1e9; cb.IceCream.t = 1e9; cb.Save.d.cash = 1000;
    cb.REPO.chase = 0; cb.REPO.angry = 1;
  });
  await step(0.5);
  const a = await ev(() => { const cb = window.__cb, R = cb.Repo, rows = []; R.phoneRow({ closePhone() {} }, {}, (o, d) => rows.push([o.text, !!o.dis, d])); const row = rows.find(r => /Bayline/.test(r[0])); R.start(); const J = R.job; return { row, job: !!J, desc: J && J.desc, d: J && Math.round(Math.hypot(J.spot.x - cb.Player.x, J.spot.z - cb.Player.z)), area: !!R.area(), wp: !!(cb.Game.waypoint && cb.Game.waypoint.repo), say: window.__says.slice(-1)[0] }; });
  ok('the phone: Bayline Recovery has a car to repo (what, the plate, the owner, a circle on the map)', a.row && !a.row[1] && a.job && /plate/.test(a.desc || '') && a.d > 300 && a.area && a.wp && /Vic/.test(a.say || ''), a);
  // near enough: it's in its driveway
  const goNear = async () => ev(() => { const cb = window.__cb, sp = cb.Repo.job.spot; const fx = Math.sin(sp.h), fz = Math.cos(sp.h); cb.Player.place(sp.x + fx * 9, sp.z + fz * 9, Math.atan2(-fx, -fz)); });
  await goNear();
  await step(1.5);
  const b = await ev(() => { const cb = window.__cb, J = cb.Repo.job, v = J.v; return { car: !!v, type: v && v.type, plate: v && v.mods && v.mods.plateText, want: J.plate, mission: v && v.missionCar, seen: J.seen, area: !!cb.Repo.area(), toast: window.__toasts.join(' | ') }; });
  ok('get near: the car\'s there in its driveway, the right plate, and you spot it', b.car && b.plate === b.want && b.mission && b.seen && !b.area && /That's it/.test(b.toast || ''), b);
  // in: the owner comes out
  await ev(() => { const cb = window.__cb, v = cb.Repo.job.v; cb.Player.place(v.x + 2.5, v.z, 0); cb.Game.enterVehicle(v); });
  await step(1);
  const c0 = await ev(() => { const cb = window.__cb, J = cb.Repo.job; return { stage: J.stage, mood: J.mood, owner: !!(J.p && !J.p.removed), hp: J.v.health, wp: cb.Game.waypoint && cb.Game.waypoint.name }; });
  for (let k = 0; k < 12; k++) await step(0.5);
  const c = await ev(() => { const cb = window.__cb, J = cb.Repo.job, p = J.p; return { d: p ? +Math.hypot(p.x - J.v.x, p.z - J.v.z).toFixed(1) : null, hp: J.v.health, barks: cb.Brain.barkLog.slice(-4).map(b => b.text) }; });
  ok('get in (no breaking in): the owner runs out shouting and bangs on the car', c0.stage === 'drive' && c0.mood === 'angry' && c0.owner && /impound/.test(c0.wp || '') && c.d !== null && c.d < 4 && c.hp < c0.hp && c.barks.length > 0, { c0, c });
  // a picture of it
  await ev(() => { const cb = window.__cb, J = cb.Repo.job, v = J.v, p = J.p; const mx = (v.x + p.x) / 2, mz = (v.z + p.z) / 2, dx = p.x - v.x, dz = p.z - v.z, l = Math.hypot(dx, dz) || 1; cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(mx - dz / l * 6, v.y + 2.2, mz + dx / l * 6); C.lookAt(mx, v.y + 1, mz); C.updateMatrixWorld(); }; });
  await step(0.05); await shot('repo-owner');
  await ev(() => { const cb = window.__cb; if (cb.CameraRig._u) cb.CameraRig.update = cb.CameraRig._u; });
  // to the impound lot
  await ev(() => { const cb = window.__cb, L = cb.IMPOUND.lot, v = cb.Repo.job.v, x = (L.x0 + L.x1) / 2, z = L.row; v.x = x; v.z = z; v.y = cb.groundHeight(x, z); v.vx = v.vz = 0; v.w = 0; window.__c0 = cb.Save.d.cash; });
  await step(1);
  const d = await ev(() => { const cb = window.__cb; return { job: !!cb.Repo.job, paid: cb.Save.d.cash - window.__c0, big: window.__bigs.slice(-1)[0], done: cb.Repo.S().done }; });
  ok('drive it into the impound lot: delivered, paid on what it\'s worth, less the damage', !d.job && d.paid >= 200 && /Repo delivered/.test(d.big || '') && /off for the damage/.test(d.big || '') && d.done === 1, d);
  // one who comes after you
  await ev(() => { const cb = window.__cb; cb.Game.exitVehicle(true); cb.REPO.chase = 1; cb.REPO.angry = 0; cb.Repo.start(); });
  await step(0.5);
  await goNear();
  await step(1.5);
  await ev(() => { const cb = window.__cb, v = cb.Repo.job.v; cb.Player.place(v.x + 2.5, v.z, 0); cb.Game.enterVehicle(v); });
  await step(1);
  for (let k = 0; k < 8; k++) await step(0.5);
  const e = await ev(() => { const cb = window.__cb, J = cb.Repo.job; return { mood: J.mood, car: !!(J.car && !J.car.removed), mode: J.car && J.car.ai && J.car.ai.mode, toast: window.__toasts.slice(-2) }; });
  await ev(() => { const cb = window.__cb, v = cb.Repo.job.v, L = cb.IMPOUND.lot, x = (L.x0 + L.x1) / 2, z = L.row + 40; v.x = x; v.z = z; v.y = cb.groundHeight(x, z); v.vx = v.vz = 0; });
  for (let k = 0; k < 14; k++) await step(0.5);
  const e2 = await ev(() => ({ car: !!(window.__cb.Repo.job && window.__cb.Repo.job.car), toast: window.__toasts.slice(-1)[0] }));
  ok('now and then the owner jumps in their other car and comes after you, and gives up if you get well away', e.mood === 'chase' && e.car && e.mode === 'hunt' && /coming after you/.test(e.toast.join(' ')) && !e2.car && /gave up/.test(e2.toast || ''), { e, e2 });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
