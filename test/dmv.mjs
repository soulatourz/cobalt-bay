// ---------- V75: the driving test ----------
// node test/play.mjs dmv
// The booth and the test car, the written test (a fail, then a pass), the road test (in the car with the examiner,
// the route, the directions, a fault for speeding, the checkpoints, back to the booth), the licence, and a ticket
// costing more without one.
export async function dmv({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.hour = 11; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false; cb.Save.d.cash = 5000; cb.Save.d.day = 8; cb.Save.d.licence = null;
    const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true);
    const S = cb.DrivingTest.site; P.place(S.ask.x - S.nz * 3, S.ask.z + S.nx * 3, 0); cb.CameraRig.yaw = Math.atan2(S.nx, S.nz) + 0.6; cb.CameraRig.pitch = 0.15;
  });
  await step(3);
  const b0 = await ev(() => { const D = window.__cb.DrivingTest; return { site: !!D.site, staff: !!D.staff, car: !!(D.car && !D.car.removed), type: D.car && D.car.type }; });
  ok('the test centre: the booth, the examiner, the test car at the curb', b0.site && b0.staff && b0.car && b0.type === 'compact', b0);
  await shot('booth');
  await ev(() => { const cb = window.__cb, S = cb.DrivingTest.site; cb.Player.place(S.ask.x, S.ask.z, Math.atan2(S.nx, S.nz)); });
  await step(0.5);
  const p0 = await ev(() => ({ prompt: document.getElementById('prompt').textContent, cash: window.__cb.Save.d.cash }));
  // the written test: all wrong
  await ev(() => window.__cb.DrivingTest.interact());
  const w0 = await ev(() => ({ open: window.__cb.HUD.shopOpen, sub: document.getElementById('shopSub').textContent, rows: window.__cb.HUD.shopItems.length }));
  for (let k = 0; k < 5; k++) await ev(() => { const cb = window.__cb, D = cb.DrivingTest, q = D.paper.qs[D.paper.i], H = cb.HUD; H.buy(H.shopItems[(q[2] + 1) % 3]); });
  const w1 = await ev(() => ({ open: window.__cb.HUD.shopOpen, right: window.__cb.DrivingTest.paper.right, run: !!window.__cb.DrivingTest.run, cash: window.__cb.Save.d.cash }));
  ok('"Take your driving test" ($45): the written test, five questions; all wrong and that\'s it', /driving test/.test(p0.prompt) && w0.open && /Question 1 of 5/.test(w0.sub) && w0.rows === 3 && !w1.open && w1.right === 0 && !w1.run && w1.cash === p0.cash - 45, [p0, w0, w1]);
  // again: all right
  await ev(() => window.__cb.DrivingTest.interact());
  for (let k = 0; k < 5; k++) await ev(() => { const cb = window.__cb, D = cb.DrivingTest, q = D.paper.qs[D.paper.i], H = cb.HUD; H.buy(H.shopItems[q[2]]); });
  await step(2.5);
  const r0 = await ev(() => { const cb = window.__cb, D = cb.DrivingTest, R = D.run, P = cb.Player; return { run: !!R, inCar: !!(R && P.vehicle === R.v), pax: !!(R && R.v.paxLook), cps: R ? R.cps.length : 0, mission: document.getElementById('mTitle').textContent, wp: !!cb.Game.waypoint }; });
  ok('five right: the road test, in the test car with the examiner beside you, the route on the map', r0.run && r0.inCar && r0.pax && r0.cps >= 3 && /road test/.test(r0.mission) && r0.wp, r0);
  await shot('road-test');
  // speeding: a fault
  await ev(() => { const v = window.__cb.Player.vehicle; v.vx = Math.sin(v.h) * 19; v.vz = Math.cos(v.h) * 19; });
  for (let k = 0; k < 6; k++) { await ev(() => { const v = window.__cb.Player.vehicle; v.vx = Math.sin(v.h) * 19; v.vz = Math.cos(v.h) * 19; }); await step(0.3); }
  const f0 = await ev(() => { const R = window.__cb.DrivingTest.run; return R ? { faults: R.faults.slice() } : { over: true }; });
  ok('over the limit for a moment: marked for speeding', f0.faults && f0.faults.some(f => /Speeding/.test(f)), f0);
  // round the route (put at each checkpoint in turn) and back to the booth
  const r1 = await ev(async () => {
    const cb = window.__cb, D = cb.DrivingTest, R = D.run, v = R.v;
    for (let k = 0; k < 40 && D.run; k++) {
      const c = R.cps[R.i]; if (!c) break;
      v.x = c.x; v.z = c.z; v.vx = v.vz = 0; v.speed = 0; R.inX = c.end ? null : (Math.round(c.x / 80) + ',' + Math.round(c.z / 80));
      for (let f = 0; f < 6; f++) cb.Game.frame(1 / 30);
    }
    return { done: !D.run, licence: cb.Save.d.licence, big: document.getElementById('bigTitle') ? document.getElementById('bigTitle').textContent : '' };
  });
  ok('round the route and back to the booth: passed, the licence is yours', r1.done && !!r1.licence, r1);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
