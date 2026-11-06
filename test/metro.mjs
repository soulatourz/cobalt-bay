// ---------- V35: the Bay Line: the viaduct, the stations, the trains, waiting, riding ----------
export async function metro({ ev, shot, step, press }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const prompt = () => ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  const cam = async (name, c, l) => {
    await ev(([c, l]) => { const cb = window.__cb; cb.camera.position.set(c[0], c[1], c[2]); cb.camera.lookAt(l[0], l[1], l[2]); cb.camera.updateMatrixWorld(); }, [c, l]);
    await shot(name);
  };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 13; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; });
  const L = await ev(() => { const cb = window.__cb, M = cb.Metro; return { len: +M.len.toFixed(0), stops: M.stops.map(s => ({ name: s.name, i: s.i, s: +s.s.toFixed(1), x: s.x, z: s.z, sides: s.sides, stairR: s.stairR, stairL: s.stairL })), piers: M.piers.length, trains: cb.MetroRun.trains.length, rt: +cb.MetroRun.rt.toFixed(0), low: cb.City.lamps.filter(l => l.low).length }; });
  ok('the line: seven stations, piers, four trains, the lamps under it cut down', L.stops.length === 7 && L.piers > 30 && L.trains === 4 && L.len > 1000 && L.low > 10, { len: L.len, piers: L.piers, rt: L.rt, low: L.low, stops: L.stops.map(s => s.name + '@' + s.s + ':' + s.sides.join('/')) });
  const st = L.stops[3];   // Cobalt Tower
  // ----- from the street -----
  await ev(([st]) => { window.__cb.Player.place(st.x + 9, st.z + 30, Math.PI); }, [st]);
  for (let i = 0; i < 4; i++) await step(0.5);
  await cam('street-under', [st.x + 5, 1.7, st.z + 40], [st.x, 6, st.z]);
  await cam('station-side', [st.x + 9.5, 1.7, st.z + 34], [st.x, 8.5, st.z]);
  // ----- up the stairs to the platform -----
  const up = await ev(([st]) => {
    const cb = window.__cb, P = cb.Player, S = st.stairR;
    P.place(S.bottom[0], S.bottom[1], Math.atan2(S.top[0] - S.bottom[0], S.top[1] - S.bottom[1]));
    cb.CameraRig.yaw = P.h + Math.PI;
    return { y0: +P.y.toFixed(2) };
  }, [st]);
  let upY = null;
  for (let i = 0; i < 30; i++) { await step(0.5, ['KeyW']); upY = await ev(() => +window.__cb.Player.y.toFixed(2)); if (upY > 8.5) break; }
  await step(0.8, ['KeyW']);
  const onPlat = await ev(() => { const cb = window.__cb, P = cb.Player, pl = cb.MetroRun.platformAt(P.x, P.z, P.y); return { y: +P.y.toFixed(2), x: +P.x.toFixed(1), z: +P.z.toFixed(1), pl: pl ? pl.st.name + ':' + pl.side : null }; });
  ok('up the stairs onto the platform', upY > 8.5 && onPlat.pl && onPlat.pl.startsWith('Cobalt Tower'), { up, upY, onPlat });
  await shot('on-platform');
  // ----- a car parked right under you can't be got into from up here -----
  const under = await ev(() => {
    const cb = window.__cb, P = cb.Player;
    const v = cb.Vehicles.spawn('compact', P.x - 1.2, P.z, 0, { parked: true });
    const n = cb.Vehicles.nearestEnterable(P.x, P.z, 3.2);
    const r = { got: n === v };
    v.remove ? v.remove() : (v.removed = true);
    return r;
  });
  ok("a car parked below the platform isn't offered from up on it", !under.got, under);
  // ----- the board: when the next train is due; E waits for it -----
  for (let i = 0; i < 2; i++) await step(0.5);
  let wp = await prompt();
  const h0 = await ev(() => window.__cb.Time.hour);
  let waited = false;
  // (the clock runs while you wait: it's held still for the rest of the test)
  if (/Wait for it/.test(wp)) { await ev(() => { window.__cb.Time.speed = 1 / 60; }); await press('KeyE'); waited = true; for (let i = 0; i < 4; i++) await step(0.5); await ev(() => { window.__cb.Time.speed = 0; }); }
  let bp = await prompt();
  for (let i = 0; i < 60 && !/Board the train/.test(bp); i++) { await step(0.5); bp = await prompt(); }
  const h1 = await ev(() => window.__cb.Time.hour);
  await shot('train-in');
  ok('the next train is shown, E waits for it, and it pulls in on your side', (!waited || /next train/.test(wp)) && /Board the train to (Eastgate Stadium|Beach)/.test(bp) && (!waited || h1 !== h0), { wp, bp, waited, h0, h1 });
  const sdo = await ev(([st]) => { const cb = window.__cb, P = cb.Player, pl = cb.MetroRun.platformAt(P.x, P.z, P.y); const D = cb.Metro.stops[st.i].sdoors[pl.side]; return { open: D.open.visible, shut: D.shut.visible }; }, [st]);
  ok("the platform's glass doors open with the train's", sdo.open && !sdo.shut, sdo);
  const t0 = await ev(() => ({ cash: window.__cb.Save.d.cash, bank: window.__cb.Save.d.bank }));
  await press('KeyE');
  for (let i = 0; i < 4; i++) await step(0.5);
  const r0 = await ev(() => { const cb = window.__cb, R = cb.MetroRun.ride; return { ride: !!R, act: cb.Acts.cur ? cb.Acts.cur.def.name : null, y: +cb.Player.y.toFixed(2), cash: cb.Save.d.cash, bank: cb.Save.d.bank, dest: R ? cb.Metro.stops[cb.MetroRun.destOf(R.T)].name : null }; });
  ok('board: in the car, the fare paid', r0.ride && r0.act === 'Bay Line' && r0.y > 8.5 && Math.abs((t0.cash - r0.cash) + ((t0.bank || 0) - (r0.bank || 0)) - 2.5) < 0.01, { t0, r0 });
  // ----- away: E between stops does nothing; slow round the corner; off at the next station -----
  let r1 = null, vCurve = 0;
  for (let i = 0; i < 40; i++) { await step(0.5); r1 = await ev(() => { const cb = window.__cb, R = cb.MetroRun.ride; return R ? { ph: R.T.ph, v: +R.T.v.toFixed(1), s: +R.T.s.toFixed(1), at: R.T.at } : null; }); if (r1 && r1.ph === 'run' && r1.v > 3) break; }
  await press('KeyE'); await step(0.6);
  const still = await ev(() => !!window.__cb.MetroRun.ride);
  await shot('riding');
  let r2 = null, shotCurve = false;
  for (let i = 0; i < 240; i++) {
    await step(0.5);
    r2 = await ev(() => { const cb = window.__cb, R = cb.MetroRun.ride, M = cb.Metro, C = M.curveS, h = cb.METRO.cars * (cb.METRO.carL + 0.4) / 2; let vc = 0; for (const T of cb.MetroRun.trains) if (T.s > C[0] - h + 1 && T.s < C[1] + h - 1) vc = Math.max(vc, T.v); return R ? { ph: R.T.ph, at: R.T.at, doors: +R.T.doors.toFixed(2), t: +R.T.t.toFixed(1), s: +R.T.s.toFixed(1), vc: +vc.toFixed(2) } : null; });
    if (r2) vCurve = Math.max(vCurve, r2.vc);
    if (r2 && !shotCurve && r2.s > 450 && r2.s < 480) { shotCurve = true; await shot('round-the-corner'); }
    if (r2 && r2.ph === 'dwell' && r2.doors > 0.8 && r2.t < 13 && r2.at !== st.i) break;
  }
  const gp = await prompt();
  await press('KeyE');
  for (let i = 0; i < 4; i++) await step(0.5);
  const off = await ev(() => { const cb = window.__cb, P = cb.Player, pl = cb.MetroRun.platformAt(P.x, P.z, P.y); return { ride: !!cb.MetroRun.ride, act: !!cb.Acts.cur, y: +P.y.toFixed(2), pl: pl ? pl.st.name : null }; });
  ok('ride on (E between stops does nothing), round the corner at a crawl, off at the next station', still && r2 && r2.ph === 'dwell' && /Get off/.test(gp) && !off.ride && !off.act && off.pl && off.pl !== 'Cobalt Tower' && vCurve > 0 && vCurve < 4.6, { r1, still, r2, vCurve, gp, off });
  await shot('off-at-next');
  // ----- people waiting on the platform -----
  for (let i = 0; i < 24; i++) await step(0.5);
  const ppl = await ev(() => { const cb = window.__cb; return cb.Peds.list.filter(p => p.tag === 'metro' && !p.removed && p.y > cb.METRO.floor - 0.5).length; });
  ok('people wait on the platform', ppl >= 1, { ppl });
  // ----- the street under it still flows -----
  const tr = await ev(() => { const cb = window.__cb, P = cb.Player; return cb.Vehicles.list.filter(v => v.ai && v.ai.mode === 'traffic' && !v.removed && Math.hypot(v.x - P.x, v.z - P.z) < 260 && (Math.abs(v.z - 400) < 8 || Math.abs(v.x - 640) < 8)).map(v => +v.speed.toFixed(1)); });
  ok('traffic still runs under the viaduct', tr.length >= 1, { tr });
  // ----- at night -----
  await ev(() => { window.__cb.Time.hour = 22; });
  for (let i = 0; i < 6; i++) await step(0.5);
  await cam('night-station', [st.x + 9.5, 1.7, st.z + 34], [st.x, 8.5, st.z]);
  // (from up on the line, in front of a train that's running)
  const T = await ev(() => { const cb = window.__cb, M = cb.Metro, R = cb.MetroRun, T = R.trains.find(t => t.ph === 'run') || R.trains[1]; const lead = T.dir > 0 ? T.cars[0] : T.cars[T.cars.length - 1], g = lead.position; const p = M.at(T.s + T.dir * 34); return { x: g.x, z: g.z, cx: p.x + p.rx * 2, cz: p.z + p.rz * 2 }; });
  await cam('night-train', [T.cx, 11.5, T.cz], [T.x, 10, T.z]);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
