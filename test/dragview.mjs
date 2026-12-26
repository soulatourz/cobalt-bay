// ---------- V177: drags on the causeway ----------
// node test/play.mjs dragview
export async function dragview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; window.__bigs = []; cb.HUD.toast = (t) => window.__toasts.push(t); const ob = cb.HUD.big.bind(cb.HUD); cb.HUD.big = (a, b, c) => { window.__bigs.push(a + ' | ' + b); ob(a, b, c); }; cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 23; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; cb.CameraRig._u = cb.CameraRig.update; if (cb.Bikers) cb.Bikers.t = 9999; cb.Save.d.cash = 10000; const L = cb.Drags.L(), v = cb.Vehicles.spawn('sports', L.me, L.z - 3, 0, { y: cb.CW.top }); cb.Player.place(L.me - 2, L.z - 3, 0, cb.CW.top); cb.Game.enterVehicle(v); window.__dv = v; });
  await step(2);
  const a = await ev(() => { const cb = window.__cb, D = cb.Drags, v = window.__dv; v.vx = v.vz = 0; return { built: D.built, crowd: D.crowd.filter(p => !p.removed).length, starter: !!D.starter, lines: D.lineM.every(m => m.visible), near: D.near, pr: D.prompt(k => k), y: +v.y.toFixed(2), blip: D.blips()[0] && D.blips()[0].name }; });
  ok('late at night at the top of the causeway\'s ramp: the crowd along the rails, the starter, the lines across the deck; stopped on the line, T offers a drag', a.built && a.crowd >= 7 && a.starter && a.lines && a.near && /Drag race/.test(a.pr || '') && a.y > 5, a);
  const b = await ev(() => { const cb = window.__cb, D = cb.Drags, c0 = cb.Save.d.cash, r = D.tryT(), R = D.race, pw = t => t.tq / t.mass; return { r, paid: c0 - cb.Save.d.cash, rival: R && R.r.t.key, lane: R && +(R.r.x - D.L().them).toFixed(2), pwMe: +pw(window.__dv.t).toFixed(3), pwThem: R && +pw(R.r.t).toFixed(3) }; });
  ok('T: $1,000 in, a rival pulls up alongside in the other lane in something about as quick', b.r && b.paid === 1000 && b.rival && Math.abs(b.lane) < 0.3 && Math.abs(b.pwThem - b.pwMe) / b.pwMe < 0.35, b);
  await ev(() => { const cb = window.__cb, v = window.__dv, L = cb.Drags.L(); cb.CameraRig.update = () => { const C = cb.camera; C.position.set(L.x + 9, cb.CW.top + 3.2, v.z + 16); C.lookAt(L.x, cb.CW.top + 0.8, v.z); }; });
  await step(1.2); await shot('lineup');
  await ev(() => { const cb = window.__cb; cb.CameraRig.update = cb.CameraRig._u; cb.CameraRig.yaw = Math.PI; cb.CameraRig.pitch = 0.18; });
  // wait for GO, then floor it
  await step(1.85);
  const c = await ev(() => { const R = window.__cb.Drags.race; return { t: +R.t.toFixed(2), moved: +(window.__dv.z - R.z0).toFixed(2) }; });
  let res = null;
  for (let k = 0; k < 40; k++) {
    await step(0.5, ['KeyW']);
    if (k === 3) await shot('launch');
    const r = await ev(() => { const cb = window.__cb, R = cb.Drags.race, v = window.__dv; return R ? { t: +R.t.toFixed(2), done: R.done, my: R.myT, their: R.theirT, rt: R.rt, z: +(v.z - R.z0).toFixed(0), rz: +(R.r.z - R.z0).toFixed(0), rx: +(R.r.x - cb.Drags.L().them).toFixed(2), x: +(v.x - cb.Drags.L().me).toFixed(2) } : { gone: true }; });
    if (r.done || r.gone) { res = r; break; }
  }
  await step(0.3); await shot('finish');
  const d = await ev(() => { const cb = window.__cb; return { S: cb.Drags.S(), bigs: window.__bigs.slice(-2), cash: cb.Save.d.cash }; });
  console.log('race', JSON.stringify({ c, res, d }));
  ok('GO on the count; flat out to the line: the result with your reaction, time and speed, the rival in its lane the whole way, paid if you won', c.t < 0.2 && Math.abs(c.moved) < 0.5 && res && res.done && res.my > 5 && res.my < 16 && res.rt !== null && res.rt < 0.6 && Math.abs(res.rx) < 1.3 && d.S.races === 1 && d.bigs.some(x => /Reaction \d\.\d\d s · \d+\.\d\d s/.test(x)) && (d.S.wins ? d.cash === 11000 : d.cash === 9000), { c, res, d });
  await step(4.5);
  // again, and jump it: the money's theirs
  await ev(() => { const cb = window.__cb, v = window.__dv, L = cb.Drags.L(); v.x = L.me; v.z = L.z - 3; v.h = 0; v.vx = v.vz = 0; v.y = cb.CW.top; v.w = 0; });
  await step(1);
  const e0 = await ev(() => { const cb = window.__cb; window.__dv.vx = window.__dv.vz = 0; return { near: cb.Drags.near, race: !!cb.Drags.race, cash: cb.Save.d.cash }; });
  await ev(() => window.__cb.Drags.tryT());
  await step(1.5, ['KeyW']);
  const e = await ev(() => { const cb = window.__cb; return { race: !!cb.Drags.race, bigs: window.__bigs.slice(-1), streak: cb.Drags.S().streak, races: cb.Drags.S().races, cash: cb.Save.d.cash }; });
  ok('on the gas before GO: jumped the start, the stake gone', e0.near && !e0.race && !e.race && /Jumped the start/.test(e.bigs[0] || '') && e.streak === 0 && e.races === 2, { e0, e });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
