// ---------- V86: Palm Key ----------
// node test/play.mjs palmkey
export async function palmkey({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.hour = 10; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false; cb.Save.d.cash = 5000; cb.Save.d.palmkey = null;
    const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true);
    const A = cb.PKAIR.marina.ask; P.place(A.x, A.z, -Math.PI / 2); cb.CameraRig.yaw = Math.PI / 2 - 0.5; cb.CameraRig.pitch = 0.2;
  });
  await step(3);
  const p0 = await ev(() => ({ prompt: document.getElementById('prompt').textContent, h: window.__cb.palmKeyHeight(window.__cb.PK.x, window.__cb.PK.z) }));
  ok('at the marina: Palm Key Air, the seaplane tied up by the long pier; the island out at sea', /Palm Key Air/.test(p0.prompt) && p0.h > 5, p0);
  await shot('seaplane-marina');
  await ev(() => window.__cb.PalmKey.interact());
  await step(8);
  const p1 = await ev(() => { const cb = window.__cb, F = cb.PalmKey.flight; return { act: cb.Acts.cur && cb.Acts.cur.def.name, s: F && Math.round(F.s), v: F && +F.v.toFixed(1), cash: cb.Save.d.cash }; });
  ok('$180 and aboard: taxiing out from the marina', p1.act === 'Seaplane' && p1.s > 20 && p1.cash === 4820, p1);
  await shot('seaplane-taxi');
  let maxY = 0, sAir = false, sIsle = false, ended = false;
  for (let i = 0; i < 220; i++) {
    await step(0.5);
    const s = await ev(() => { const cb = window.__cb, F = cb.PalmKey.flight; return F ? { y: F.y, s: F.s, L: F.L, act: !!cb.Acts.cur } : { act: !!cb.Acts.cur }; });
    if (s.y !== undefined) maxY = Math.max(maxY, s.y);
    if (!sAir && s.y > 200) { sAir = true; await shot('seaplane-air'); }
    if (!sIsle && s.y !== undefined && s.y < 120 && s.s > s.L * 0.6) { sIsle = true; await shot('seaplane-approach'); }
    if (!s.act) { ended = true; break; }
  }
  const p2 = await ev(() => { const cb = window.__cb, PK = cb.PK; return { d: Math.round(Math.hypot(cb.Player.x - PK.jetty.x, cb.Player.z - PK.float.z0)), y: +cb.Player.y.toFixed(2), trips: cb.Save.d.palmkey && cb.Save.d.palmkey.trips, built: cb.PalmKey.built, peds: cb.PalmKey.peds.length }; });
  ok('up over the sea and down in the lagoon, out on the jetty; guests about', ended && maxY > 150 && p2.d < 8 && p2.trips === 1 && p2.built && p2.peds > 10, { maxY: Math.round(maxY), ...p2 });
  await ev(() => { const cb = window.__cb; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.CameraRig.yaw = Math.PI - 0.1 + Math.PI; cb.CameraRig.pitch = 0.08; });
  await step(1);
  await shot('island-jetty');
  // the bar
  await ev(() => { const cb = window.__cb, A = cb.PalmKey.barAsk; cb.Player.place(A.x, A.z + 3, Math.PI); cb.CameraRig.yaw = 0.2; cb.CameraRig.pitch = 0.15; });
  await step(1.5);
  await shot('island-lodge');
  await ev(() => { const cb = window.__cb, A = cb.PalmKey.barAsk; cb.Player.place(A.x, A.z, Math.PI); });
  await step(1);
  const p3 = await ev(() => document.getElementById('prompt').textContent);
  ok('at the lodge: the bar', /bar/.test(p3), p3);
  // a lounger
  await ev(() => { const cb = window.__cb, L = cb.PalmKey.loungers.find(l => l.k % 3 === cb.PKAIR.mine % 3); cb.Player.place(L.x, L.z, L.h); });
  await step(1);
  const p4 = await ev(() => document.getElementById('prompt').textContent);
  await ev(() => window.__cb.PalmKey.interact());
  await step(4);
  const p5 = await ev(() => { const cb = window.__cb; return { act: cb.Acts.cur && cb.Acts.cur.def.name, h: +cb.Time.hour.toFixed(2) }; });
  ok('a lounger on the beach: lying in the sun, the afternoon going by', /Lie in the sun/.test(p4) && p5.act === 'Lying in the sun' && p5.h > 10.2, { p4, ...p5 });
  await shot('island-lounger');
  await ev(() => window.__cb.Acts.skip());
  await step(1);
  // the bungalow
  await ev(() => { const cb = window.__cb, b = cb.PK.bungalows[cb.PKAIR.mine]; cb.Player.place(b.door.x + 0.3, b.door.z, -Math.PI / 2); cb.Time.hour = 20.5; cb.CameraRig.yaw = Math.PI / 2 + 0.5; cb.CameraRig.pitch = 0.2; });
  await step(2);
  const p6 = await ev(() => document.getElementById('prompt').textContent);
  await shot('island-bungalows-night');
  await ev(() => window.__cb.PalmKey.interact());
  await step(6);
  const p7 = await ev(() => { const cb = window.__cb; return { h: +cb.Time.hour.toFixed(2), nights: cb.Save.d.palmkey && cb.Save.d.palmkey.nights, act: !!cb.Acts.cur, cash: cb.Save.d.cash }; });
  ok('an over-water bungalow for the night ($600): morning on the lagoon', /bungalow/.test(p6) && p7.nights === 1 && !p7.act && p7.h > 8 && p7.h < 9, { p6, ...p7 });
  await ev(() => { const cb = window.__cb; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.CameraRig.yaw = Math.PI / 2 - 0.6; cb.CameraRig.pitch = 0.15; });
  await step(1);
  await shot('island-morning');
  // back home
  await ev(() => { const cb = window.__cb, PK = cb.PK; cb.Time.hour = 11; cb.Player.place(PK.jetty.x - 1, (PK.float.z0 + PK.float.z1) / 2, Math.PI); });
  await step(1);
  const p8 = await ev(() => document.getElementById('prompt').textContent);
  await ev(() => window.__cb.PalmKey.interact());
  await step(3);
  await ev(() => window.__cb.Acts.skip());
  await step(3);
  const p9 = await ev(() => { const cb = window.__cb, A = cb.PKAIR.marina.ask; return { act: !!cb.Acts.cur, d: Math.round(Math.hypot(cb.Player.x - A.x, cb.Player.z - A.z)), built: cb.PalmKey.built }; });
  ok('the seaplane back from the jetty: home at the marina', /back to Lighthouse Marina/.test(p8) && !p9.act && p9.d < 5 && !p9.built, { p8, ...p9 });
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
