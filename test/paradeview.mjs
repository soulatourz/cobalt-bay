// ---------- V226: the Cobalt Bay Day parade ----------
// node test/play.mjs paradeview
export async function paradeview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); cb.Save.d.settings.tips = false; cb.Save.d.day = 6; cb.Time.hour = 13; });
  const a = await ev(() => {
    const cb = window.__cb, Pa = cb.Parade, R = Pa.route; if (!R) return null;
    // (a couple of hundred metres off, so it starts out of sight)
    cb.Player.place((R.a + R.b) / 2 * 80, R.j * 80 + 200, 0);
    return { a: R.a, b: R.b, j: R.j, L: R.L, on: Pa.on(), day: cb.Time.weekday() };
  });
  await step(1);
  const b = await ev(() => {
    const cb = window.__cb, Pa = cb.Parade, run = Pa.run; if (!run) return { run: false };
    const U = run.U.filter(u => !u.banner);
    return { run: true, units: U.length, cars: U.filter(u => u.v).length, floats: U.filter(u => u.float && u.v && u.v.paradeDeco).length, band: U.filter(u => u.band).length, low: U.filter(u => u.low).length, crowd: run.crowd.length, film: run.crowd.filter(p => p.state === 'film').length, banner: !!Pa.bannerMesh, bar: !!Pa.bar, closed: !!Pa.closed };
  });
  ok('Sunday afternoon: the parade forms up on the beach boulevard: patrol cars, the banner, the band, three floats, lowriders, dancers; a crowd along both curbs; barriers across the side streets', a && a.on && a.day === 'Sunday' && a.L >= 240 && b.run && b.units >= 25 && b.cars >= 8 && b.floats === 3 && b.band === 12 && b.low === 3 && b.crowd >= 25 && b.film >= 2 && b.banner && b.bar && b.closed, { a, b });
  // the traffic kept off it
  const c = await ev(() => {
    const cb = window.__cb, Pa = cb.Parade, R = Pa.route, P = 80; let bad = 0, n = 0;
    for (let i = R.a + 1; i < R.b; i++) for (const sd of [-1, 1]) { if (!cb.nodeValid(i, R.j + sd)) continue; for (let k = 0; k < 40; k++) { const nx = cb.chooseNext([i, R.j + sd * 2], [i, R.j + sd]); n++; if (nx && nx[1] === R.j) bad++; } }
    const run = Pa.run, x1 = Pa.at(run.head + 10).x, x0 = Pa.at(Math.max(0, run.head - run.len - 10)).x;
    const onV = cb.Vehicles.list.filter(v => !v.isPlayer && !v.paradeCar && Math.abs(v.z - R.j * P) < 8 && v.x > Math.min(x0, x1) && v.x < Math.max(x0, x1)), onIt = onV.length, what = onV.map(v => [v.type, Math.round(v.x), Math.round(v.z), !!v.missionCar, !!v.owned, !!v.parkedSpot, v.ai && v.ai.mode, !!v.staffCar]);
    return { tries: n, bad, onIt, what, edge: Pa.closedEdge([R.a + 1, R.j + 1], [R.a + 1, R.j]), along: Pa.closedEdge([R.a + 1, R.j], [R.a + 2, R.j]) };
  });
  ok('the boulevard\'s closed: no traffic turns onto it, none in among the parade', c.edge && c.along && c.onIt === 0 && c.bad === 0, c);
  // down the boulevard at a walk
  const d0 = await ev(() => window.__cb.Parade.run.head);
  await step(8);
  const d = await ev(() => {
    const cb = window.__cb, Pa = cb.Parade, run = Pa.run;
    const off = run.U.filter(u => u.p && !u.p.removed && !u.gone && u.p.state === 'goto').map(u => { const q = Pa.at(Math.max(0, run.head - u.off), u.lat); return Math.hypot(u.p.x - q.x, u.p.z - q.z); });
    const cars = run.U.filter(u => u.v && !u.v.removed && !u.gone).map(u => { const q = Pa.at(Math.max(0, run.head - u.off), u.lat); return Math.hypot(u.v.x - q.x, u.v.z - q.z); });
    return { head: run.head, walkers: off.length, lag: +(off.reduce((a, b) => a + b, 0) / Math.max(1, off.length)).toFixed(2), carLag: +Math.max(...cars).toFixed(2), walking: run.U.filter(u => u.p && u.p.state === 'goto').length };
  });
  ok('it moves down the boulevard at a walk, everyone in their places', Math.abs(d.head - d0 - 10) < 1.5 && d.walkers >= 17 && d.lag < 3 && d.carLag < 0.5 && d.walking >= 15, { d0, d });
  // a look at it from the curb
  await ev(() => { const cb = window.__cb, Pa = cb.Parade, run = Pa.run, R = Pa.route, q = Pa.at(Math.max(0, run.head - Pa.bandOff)), x = q.x - 14, z = R.j * 80 + 10; cb.Player.place(x, z, 0); const yaw = Math.atan2(-(q.x - x), -(q.z - z)); cb.CameraRig.yaw = yaw; cb.CameraRig.pitch = 0.1; cb.Player.h = yaw + Math.PI; });
  await step(1.5);
  await shot('parade-band');
  await ev(() => { const cb = window.__cb, Pa = cb.Parade, run = Pa.run, R = Pa.route, u = run.U.find(u => u.float === 'flamingo'), x = u.v.x - 16, z = R.j * 80 - 10; cb.Player.place(x, z, 0); const yaw = Math.atan2(-(u.v.x - x), -(u.v.z - z)); cb.CameraRig.yaw = yaw; cb.CameraRig.pitch = 0.12; cb.Player.h = yaw + Math.PI; });
  await step(1.5);
  await shot('parade-float');
  // to the end: the road reopens, the crowd drifts off, and not again today
  await ev(() => { const Pa = window.__cb.Parade; Pa.run.head = Pa.route.L + 400; });
  await step(1);
  const e = await ev(() => { const cb = window.__cb, Pa = cb.Parade; const r = { run: !!Pa.run, closed: !!Pa.closed, bar: !!Pa.bar, banner: !!Pa.bannerMesh, done: Pa.doneDay, left: cb.Vehicles.list.filter(v => v.paradeCar && !v.removed).length }; Pa.update(0.1); r.again = !!Pa.run; return r; });
  ok('off the end of the boulevard: the road reopens, the barriers go, and it isn\'t on again today', !e.run && !e.closed && !e.bar && !e.banner && e.done === 6 && e.left === 0 && !e.again, e);
  const f = await ev(() => { const cb = window.__cb, Pa = cb.Parade, r = {}; cb.Save.d.day = 5; cb.Time.hour = 13; r.saturday = Pa.on(); cb.Save.d.day = 13; r.sunday = Pa.on(); cb.Time.hour = 18; r.evening = Pa.on(); return r; });
  ok('Sunday afternoons only', !f.saturday && f.sunday && !f.evening, f);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
