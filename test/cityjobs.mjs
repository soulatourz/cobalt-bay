// ---------- city jobs: paramedic calls, fire calls, the garbage round ----------
export async function cityjobs({ ev, shot, step, tp, state }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 10; });
  const dep = await ev(() => window.__cb.CityJobs.depots.map(D => ({ type: D.type, n: D.spots.length, x: Math.round(D.x), z: Math.round(D.z) })));
  ok('three depots laid out', dep.length === 3 && dep.every(d => d.n >= 1), dep);
  const blips = await ev(() => window.__cb.CityJobs.blips().map(b => b.glyph).join(''));
  ok('depots on the map', blips.length === 3, blips);

  // a depot's vehicle turns up once you're near but not looking at the spot
  const D0 = dep[0];
  await tp(D0.x - 70, D0.z, -Math.PI / 2);
  for (let i = 0; i < 8; i++) await step(0.5);
  const parked = await ev(() => { const cb = window.__cb, D = cb.CityJobs.depots[0]; const c = D.spots[0].car; return c && c !== 'skip' ? { type: c.type, d: Math.round(Math.hypot(c.x - D.spots[0].x, c.z - D.spots[0].z)) } : null; });
  ok('a vehicle waits at the depot', parked && parked.type === dep[0].type, parked);

  const into = (type, x, z, h) => ev(([type, x, z, h]) => { const cb = window.__cb, P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true); P.place(x, z, h); const v = cb.Vehicles.spawn(type, x, z, h); cb.Game.enterVehicle(v); v.health = 1000; return v.id; }, [type, x, z, h]);
  const job = () => ev(() => { const cb = window.__cb, j = cb.Missions.job; return j ? { kind: j.kind, stage: j.stage, n: j.n, earned: j.earned, obj: j.obj && [Math.round(j.obj.x), Math.round(j.obj.z)], bi: j.bi, fire: j.fire && Math.round(j.fire), cond: j.cond && Math.round(j.cond), aboard: j.aboard } : null; });
  const stopAt = (x, z, h = 0) => ev(([x, z, h]) => { const v = window.__cb.Player.vehicle; v.x = x; v.z = z; v.h = h; v.vx = v.vz = 0; v.speed = 0; v.throttle = 0; }, [x, z, h]);

  // ----- paramedic calls -----
  await into('ambulance', 640, 404, 0);
  await step(0.3);
  const pr = await ev(() => document.getElementById('prompt').textContent);
  ok('prompt offers paramedic calls', /paramedic/i.test(pr), pr);
  await ev(() => window.__cb.Game.toggleTaxi());
  await step(0.5);
  let J = await job();
  ok('paramedic calls start', J && J.kind === 'ems' && J.stage === 'to' && J.obj, J);
  const cash0 = await ev(() => window.__cb.Save.d.cash);
  // there: pulled up beside the patient (on the road next to them)
  if (J && J.obj) {
    const p = await ev(() => { const j = window.__cb.Missions.job; return j.pat ? { x: j.pat.x, z: j.pat.z } : null; });
    const rx = Math.round(p.x / 80) * 80, rz = Math.round(p.z / 80) * 80;
    const alongZ = Math.abs(p.x - rx) < Math.abs(p.z - rz);
    const vx = alongZ ? rx + Math.sign(p.x - rx || 1) * 4.6 : p.x, vz = alongZ ? p.z : rz + Math.sign(p.z - rz || 1) * 4.6;
    await stopAt(vx, vz, alongZ ? 0 : Math.PI / 2);
    for (let i = 0; i < 40; i++) { await step(0.5); J = await job(); if (J && J.stage === 'ride') break; }
    ok('the patient gets aboard', J && J.stage === 'ride' && J.aboard, J);
    if (!(J && J.stage === 'ride')) console.log('log', JSON.stringify(await ev(() => window.__cb.HUD.logList.slice(-8).map(l => l.text))), JSON.stringify(p), JSON.stringify([vx, vz]));
    await shot('ems-aboard');
    // to the hospital, a knock on the way
    const H = await ev(() => window.__cb.City.places.hospital);
    await stopAt(H.x - 9, H.z, 0);
    await ev(() => { window.__cb.Player.vehicle.health -= 40; });
    for (let i = 0; i < 6; i++) { await step(0.5); J = await job(); if (J && J.n >= 1) break; }
    const cash1 = await ev(() => window.__cb.Save.d.cash);
    ok('patient delivered and paid', J && J.n >= 1 && cash1 > cash0, { J, paid: cash1 - cash0 });
  }
  await ev(() => window.__cb.Game.toggleTaxi());
  await step(0.3);
  ok('paramedic shift ends with T', !(await job()));

  // ----- fire calls -----
  await into('firetruck', 640, 404, 0);
  await step(0.3);
  await ev(() => window.__cb.Game.toggleTaxi());
  await step(0.5);
  J = await job();
  ok('fire calls start', J && J.kind === 'fire' && J.obj, J);
  if (J && J.obj) {
    const car = await ev(() => { const c = window.__cb.Missions.job.car; return { x: c.x, z: c.z, h: c.h, burning: c.wreckFire > 0, dead: c.dead }; });
    ok('a car is burning there', car.burning && car.dead, car);
    await stopAt(car.x - Math.sin(car.h) * 13, car.z - Math.cos(car.h) * 13, car.h);
    await step(0.5);
    const cashF0 = await ev(() => window.__cb.Save.d.cash);
    await step(2, ['KeyE']);
    await shot('fire-spray');
    for (let i = 0; i < 8; i++) { await step(1, ['KeyE']); J = await job(); if (J && J.n >= 1) break; }
    const cashF1 = await ev(() => window.__cb.Save.d.cash);
    const out = await ev(() => { const c = window.__cb.Vehicles.list.find(v => v.dead && Math.abs(v.wreckFire) < 1); return !!c; });
    ok('fire put out and paid', J && J.n >= 1 && cashF1 > cashF0 && out, { J, paid: cashF1 - cashF0 });
  }
  await ev(() => window.__cb.Game.toggleTaxi());
  await step(0.3);

  // ----- the garbage round -----
  await into('garbage', 640, 404, 0);
  await step(0.3);
  await ev(() => window.__cb.Game.toggleTaxi());
  await step(0.5);
  J = await job();
  const nb = await ev(() => { const j = window.__cb.Missions.job; return j && j.bins ? j.bins.length : 0; });
  ok('the round starts with bins to empty', J && J.kind === 'garbage' && nb >= 3, { J, nb });
  const cashG0 = await ev(() => window.__cb.Save.d.cash);
  for (let b = 0; b < 2 && J; b++) {
    const bin = await ev(() => { const j = window.__cb.Missions.job; const s = j.bins[j.bi]; return { x: s.x, z: s.z }; });
    const rx = Math.round(bin.x / 80) * 80, rz = Math.round(bin.z / 80) * 80;
    const alongZ = Math.abs(bin.x - rx) < Math.abs(bin.z - rz);
    const vx = alongZ ? rx + Math.sign(bin.x - rx || 1) * 4.4 : bin.x, vz = alongZ ? bin.z : rz + Math.sign(bin.z - rz || 1) * 4.4;
    await stopAt(vx, vz, alongZ ? 0 : Math.PI / 2);
    for (let i = 0; i < 60; i++) { await step(0.5); J = await job(); if (!J || J.bi > b) break; }
    if (b === 0) await shot('garbage-bin');
  }
  const cashG1 = await ev(() => window.__cb.Save.d.cash);
  ok('two bins emptied and paid', J && J.bi >= 2 && cashG1 > cashG0, { J, paid: cashG1 - cashG0 });
  await ev(() => window.__cb.Game.toggleTaxi());
  await step(0.5);
  ok('round ends with T, crewmate off the truck', !(await job()));
  const errs = await ev(() => window.__cbErrors || 0);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}

export async function emsdbg({ ev, shot, step }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 10; });
  await ev(() => { const cb = window.__cb, P = cb.Player; P.place(640, 404, 0); const v = cb.Vehicles.spawn('ambulance', 640, 404, 0); cb.Game.enterVehicle(v); v.health = 1000; });
  await step(0.3);
  await ev(() => window.__cb.Game.toggleTaxi());
  await step(0.2);
  const p = await ev(() => { const j = window.__cb.Missions.job; return { x: j.pat.x, z: j.pat.z, pose: j.pat.campPose }; });
  console.log('patient', JSON.stringify(p));
  const rx = Math.round(p.x / 80) * 80, rz = Math.round(p.z / 80) * 80;
  const alongZ = Math.abs(p.x - rx) < Math.abs(p.z - rz);
  const vx = alongZ ? rx + Math.sign(p.x - rx || 1) * 4.6 : p.x, vz = alongZ ? p.z : rz + Math.sign(p.z - rz || 1) * 4.6;
  console.log('road guess', JSON.stringify({ rx, rz, alongZ, vx, vz, onRoad: await ev(([x, z]) => window.__cb.Game && window.onRoad(x, z), [vx, vz]) }));
  await ev(([x, z, h]) => { const v = window.__cb.Player.vehicle; v.x = x; v.z = z; v.h = h; v.vx = v.vz = 0; v.speed = 0; v.throttle = 0; }, [vx, vz, alongZ ? 0 : Math.PI / 2]);
  for (let i = 0; i < 44; i++) {
    await step(0.5);
    const s = await ev(() => { const cb = window.__cb, j = cb.Missions.job, v = cb.Player.vehicle, pt = j && j.pat; const ds = v ? cb.doorSpot(v, -1) : null; return j ? { st: j.stage, pat: pt ? { state: pt.state, x: +pt.x.toFixed(1), z: +pt.z.toFixed(1), rem: pt.removed, dead: pt.dead, dDoor: ds ? +Math.hypot(pt.x - ds[0], pt.z - ds[1]).toFixed(2) : null } : null, help: j.helpT && +j.helpT.toFixed(1), v: [+v.x.toFixed(1), +v.z.toFixed(1), +v.speed.toFixed(2)], log: cb.HUD.logLines ? cb.HUD.logLines.slice(-1) : null } : null; });
    console.log(i, JSON.stringify(s));
    if (!s || s.st === 'ride' || !s.pat) break;
  }
  await shot('emsdbg');
}
