// ---------- V85: the Ironworks Thrill Park ----------
// node test/play.mjs thrill
export async function thrill({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.hour = 14; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false; cb.Save.d.cash = 5000; cb.Save.d.thrill = null;
    const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true);
    const A = cb.Thrill.cAsk; P.place(A.x - 8, A.z + 5, Math.PI); cb.CameraRig.yaw = 0.25; cb.CameraRig.pitch = -0.15;
  });
  await step(4);
  const t0 = await ev(() => { const T = window.__cb.Thrill; return { site: !!T.site, len: Math.round(T.T.L), top: Math.round(Math.max(...T.T.P.map(p => p.y)) - T.y0), cars: T.cars.length, train: T.train.ph }; });
  ok('the park: a 218 m coaster up to 22 m, its train, the drop tower', t0.site && t0.len > 200 && t0.top > 20 && t0.cars === 3, t0);
  await shot('park-street');
  await ev(() => { const cb = window.__cb, A = cb.Thrill.cAsk; cb.Player.place(A.x, A.z, Math.PI); });
  await step(1);
  const pr = await ev(() => document.getElementById('prompt').textContent);
  ok('at the station booth: the Ironclad ($15)', /Ironclad/.test(pr), pr);
  await ev(() => window.__cb.Thrill.interact());
  await step(6);
  const t1 = await ev(() => { const cb = window.__cb, T = cb.Thrill; return { act: cb.Acts.cur && cb.Acts.cur.def.name, ph: T.train.ph, v: +T.train.v.toFixed(1), s: +T.train.s.toFixed(1), cash: cb.Save.d.cash }; });
  ok('in the front seat, the lap bar down, out of the station and onto the chain', t1.act === 'The Ironclad' && t1.ph === 'run' && t1.v > 2 && t1.cash === 4985, t1);
  await shot('coaster-lift');
  let maxV = 0, inverted = false, shots = 0, ended = false;
  for (let i = 0; i < 160; i++) {
    await step(0.5);
    const s = await ev(() => { const cb = window.__cb, T = cb.Thrill, o = T.at(T.train.s); return { v: T.train.v, uy: o.u.y, fy: o.f.y, y: o.p.y - T.y0, act: !!cb.Acts.cur, s: T.train.s }; });
    maxV = Math.max(maxV, s.v);
    if (s.uy < -0.5) inverted = true;
    if (shots === 0 && s.y > 19) { shots++; await shot('coaster-top'); }
    else if (shots === 1 && s.fy < -0.5 && s.v > 8) { shots++; await shot('coaster-drop'); }
    else if (shots === 2 && s.uy < -0.3) { shots++; await shot('coaster-loop'); }
    if (!s.act) { ended = true; break; }
  }
  const t2 = await ev(() => { const cb = window.__cb, T = cb.Thrill; return { act: !!cb.Acts.cur, n: cb.Save.d.thrill && cb.Save.d.thrill.coaster, d: Math.round(Math.hypot(cb.Player.x - T.cAsk.x, cb.Player.z - T.cAsk.z)), up: cb.camera.up.y }; });
  ok('the drop and the loop: fast, and upside down', maxV > 15 && inverted, { maxV: +maxV.toFixed(1), inverted });
  ok('back in the station and off, by the booth', ended && !t2.act && t2.n === 1 && t2.d < 4 && t2.up === 1, t2);
  // the drop tower
  await ev(() => { const cb = window.__cb, A = cb.Thrill.tAsk; cb.Player.place(A.x, A.z, 0); });
  await step(1);
  const pr2 = await ev(() => document.getElementById('prompt').textContent);
  ok('at the drop tower booth: the Anvil ($12)', /Anvil/.test(pr2), pr2);
  await ev(() => window.__cb.Thrill.interact());
  let topY = 0, maxF = 0, shotTop = false, shotFall = false, ended2 = false;
  for (let i = 0; i < 120; i++) {
    await step(0.5);
    const s = await ev(() => { const cb = window.__cb, tw = cb.Thrill.tower; return { y: tw.y, v: tw.v || 0, ph: tw.ph, act: !!cb.Acts.cur }; });
    topY = Math.max(topY, s.y);
    if (s.ph === 'fall' || s.ph === 'brake') maxF = Math.max(maxF, s.v);
    if (!shotTop && s.ph === 'hold') { shotTop = true; await shot('tower-top'); }
    if (!shotFall && s.ph === 'fall' && s.v > 10) { shotFall = true; await shot('tower-fall'); }
    if (!s.act) { ended2 = true; break; }
  }
  const t3 = await ev(() => { const cb = window.__cb; return { n: cb.Save.d.thrill && cb.Save.d.thrill.tower, act: !!cb.Acts.cur }; });
  ok('up to the top, a wait, the drop: a free fall and the brakes, and back down', topY > 50 && maxF > 18 && ended2 && t3.n === 1, { topY: +topY.toFixed(1), maxF: +maxF.toFixed(1), ...t3 });
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
