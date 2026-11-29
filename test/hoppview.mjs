// ---------- V202: Hopp, the rideshare app ----------
// node test/play.mjs hoppview
export async function hoppview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; window.__says = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = (w, l) => window.__says.push(w + ': ' + l); cb.Save.d.settings.tips = false; cb.Time.hour = 15; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999; cb.Hitch.t = 1e9; cb.IceCream.t = 1e9; cb.Save.d.cash = 1000;
    const n = cb.nearestNode(600, 600), x = n[0] * 80 + 30, z = n[1] * 80 + 3.2;
    cb.Player.place(x, z, Math.PI / 2); const v = cb.Vehicles.spawn('sedan', x, z, Math.PI / 2); cb.Game.enterVehicle(v); window.__hv = v;
  });
  await step(1);
  // the phone: go online
  const a = await ev(() => { const cb = window.__cb, H = cb.Hopp, rows = []; H.phoneRow({ closePhone() {} }, {}, (o, d) => rows.push([o.text, !!o.dis, d])); const row = rows.find(r => /Hopp/.test(r[0])); H.start(); return { row, on: H.on, toast: window.__toasts.slice(-1)[0] }; });
  ok('in a car, the phone has Hopp: go online', a.row && /go online/.test(a.row[0]) && !a.row[1] && a.on && /online/.test(a.toast || ''), a);
  // a request, and taking it
  await ev(() => { window.__cb.Hopp.reqT = 0; });
  await step(0.5);
  const b = await ev(() => { const cb = window.__cb, H = cb.Hopp, r = H.req; const pr = H.prompt(k => k); const ok1 = H.tryT(); const R = H.ride; return { req: r && { name: r.name, fare: r.fare, dist: Math.round(r.dist) }, pr, ok1, stage: R && R.stage, ped: !!(R && R.p && !R.p.removed), wp: !!(cb.Game.waypoint && cb.Game.waypoint.hopp), blips: H.blips().length }; });
  ok('a request comes in (name, rating, distance, fare): T takes it, and they\'re waiting on the map', b.req && b.req.fare > 5 && /Hopp: take/.test(b.pr || '') && b.ok1 && b.stage === 'pickup' && b.ped && b.wp && b.blips === 1, b);
  // pull up beside them: they walk over and get in
  const pull = async () => ev(() => {
    const cb = window.__cb, R = cb.Hopp.ride, p = R.p, v = window.__hv;
    let best = null;
    for (let r = 3; r < 9 && !best; r += 0.5) for (let k = 0; k < 24; k++) { const an = k / 24 * Math.PI * 2, x = p.x + Math.cos(an) * r, z = p.z + Math.sin(an) * r; if (cb.onRoad(x, z) && cb.pointFree(x, z, 2.5)) { best = { x, z }; break; } }
    v.x = best.x; v.z = best.z; v.h = Math.atan2(p.x - best.x, p.z - best.z) + Math.PI / 2; v.y = cb.groundHeight(best.x, best.z); v.vx = v.vz = 0; v.w = 0;
  });
  await pull();
  let c = null;
  for (let k = 0; k < 30; k++) { await step(0.5); c = await ev(() => { const cb = window.__cb, R = cb.Hopp.ride; return { stage: R && R.stage, pax: !!window.__hv.paxLook, say: window.__says.slice(-1)[0] }; }); if (c.stage === 'ride') break; }
  ok('pull up beside them: they walk to the passenger door and get in, hello', c.stage === 'ride' && c.pax && /: /.test(c.say || ''), c);
  // a picture of it
  await ev(() => { const cb = window.__cb, v = window.__hv; cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const C = cb.camera, fx = Math.sin(v.h), fz = Math.cos(v.h); C.position.set(v.x + fx * 4.2 + fz * 3.2, v.y + 1.7, v.z + fz * 4.2 - fx * 3.2); C.lookAt(v.x, v.y + 1.0, v.z); C.updateMatrixWorld(); }; });
  await step(0.05); await shot('hopp-ride');
  await ev(() => { const cb = window.__cb; if (cb.CameraRig._u) cb.CameraRig.update = cb.CameraRig._u; });
  // a smooth ride: there and stopped
  const drop = async () => ev(() => { const cb = window.__cb, R = cb.Hopp.ride, d = R.r.dest, v = window.__hv; let best = null; for (let r = 2; r < 9 && !best; r += 0.5) for (let k = 0; k < 24; k++) { const an = k / 24 * Math.PI * 2, x = d.x + Math.cos(an) * r, z = d.z + Math.sin(an) * r; if (cb.onRoad(x, z) && cb.pointFree(x, z, 2.5)) { best = { x, z }; break; } } v.x = best.x; v.z = best.z; v.y = cb.groundHeight(best.x, best.z); v.vx = v.vz = 0; v.w = 0; window.__cash0 = cb.Save.d.cash; });
  await step(3);
  await drop();
  await step(1);
  const d = await ev(() => { const cb = window.__cb, H = cb.Hopp, S = H.S(); return { ride: !!H.ride, stars: H.lastStars, paid: cb.Save.d.cash - window.__cash0, ratings: S.ratings.slice(), rides: S.rides, pax: !!window.__hv.paxLook, toast: window.__toasts.slice(-1)[0] }; });
  ok('drop them off smoothly: five stars, the fare and a tip', !d.ride && d.stars === 5 && d.paid > 6 && /★★★★★/.test(d.toast || '') && /tip/.test(d.toast || '') && d.rides === 1 && !d.pax, d);
  // a rough one: two crashes on the way
  await ev(() => { const cb = window.__cb, H = cb.Hopp; H.reqT = 0; });
  await step(0.5);
  await ev(() => { window.__cb.Hopp.tryT(); });
  await pull();
  for (let k = 0; k < 30; k++) { await step(0.5); if (await ev(() => window.__cb.Hopp.ride && window.__cb.Hopp.ride.stage === 'ride')) break; }
  await ev(() => { window.__hv.health -= 70; });
  await step(0.3);
  await ev(() => { window.__hv.health -= 30; });
  await step(0.3);
  await drop();
  await step(1);
  const e = await ev(() => { const cb = window.__cb, H = cb.Hopp; return { stars: H.lastStars, paid: cb.Save.d.cash - window.__cash0, toast: window.__toasts.slice(-1)[0], says: window.__says.slice(-4) }; });
  ok('crash on the way and they notice: fewer stars, no tip', e.stars === 3 && e.paid > 0 && !/tip/.test(e.toast || '') && e.says.some(s => /What was that|okay|Watch where|my God/.test(s)), e);
  // the police after you: they want out
  await ev(() => { const cb = window.__cb, H = cb.Hopp; H.reqT = 0; });
  await step(0.5);
  await ev(() => { window.__cb.Hopp.tryT(); });
  await pull();
  for (let k = 0; k < 30; k++) { await step(0.5); if (await ev(() => window.__cb.Hopp.ride && window.__cb.Hopp.ride.stage === 'ride')) break; }
  await ev(() => { const cb = window.__cb; window.__cash0 = cb.Save.d.cash; cb.Hopp.S().ratings = [3, 3, 3, 4, 4, 3]; cb.Police.setHeat(1); });
  await step(0.5);
  const f = await ev(() => { const cb = window.__cb, H = cb.Hopp, rows = []; H.phoneRow({ closePhone() {} }, {}, (o, d) => rows.push([o.text, !!o.dis, d])); return { ride: !!H.ride, stars: H.lastStars, paid: cb.Save.d.cash - window.__cash0, on: H.on, banned: H.banned(), rating: +H.rating().toFixed(2), row: rows.find(r => /Hopp/.test(r[0])), toasts: window.__toasts.slice(-2) }; });
  ok('the police after you: they get out, one star, nothing paid; under 4.2 and you\'re off the app till tomorrow', !f.ride && f.stars === 1 && f.paid === 0 && !f.on && f.banned && f.rating < 4.2 && f.row && f.row[1] && /tomorrow/.test(f.row[2]), f);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
