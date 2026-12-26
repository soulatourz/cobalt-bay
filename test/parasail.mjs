// ---------- V90: parasailing off Sandline beach ----------
// node test/play.mjs parasail
export async function parasail({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.hour = 13; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false; cb.Save.d.cash = 5000; cb.Save.d.parasail = 0;
    const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true);
    const A = cb.Parasail.askAt; P.place(A.x, A.z, 0); cb.CameraRig.yaw = Math.PI + 0.3; cb.CameraRig.pitch = 0.12;
  });
  await step(4);
  const s0 = await ev(() => document.getElementById('prompt').textContent);
  ok('the parasail booth on the sand, the boat in the shallows', /Parasailing/.test(s0), s0);
  await shot('parasail-booth');
  await ev(() => window.__cb.Parasail.interact());
  await step(3);
  const s1 = await ev(() => { const cb = window.__cb; return { act: cb.Acts.cur && cb.Acts.cur.def.name, cash: cb.Save.d.cash }; });
  ok('$90: on the boat, strapped in', s1.act === 'Parasailing' && s1.cash === 4910, s1);
  await step(25);
  const s2 = await ev(() => { const cb = window.__cb, S = cb.Parasail.seat(); return { y: Math.round(S.y), L: Math.round(cb.Parasail.ride.L), v: +cb.Parasail.ride.v.toFixed(1) }; });
  ok('up on the line, high over the water behind the boat', s2.y > 35 && s2.v > 8, s2);
  await shot('parasail-up');
  await ev(() => { window.__cb.Parasail.ride.yaw = 2.6; window.__cb.Parasail.ride.pitch = 0.3; });
  await step(1.5);
  await shot('parasail-view');
  await ev(() => window.__cb.Acts.skip());
  await step(2);
  const s3 = await ev(() => { const cb = window.__cb; return { act: !!cb.Acts.cur, n: cb.Save.d.parasail, d: Math.round(Math.hypot(cb.Player.x - cb.Parasail.askAt.x, cb.Player.z - cb.Parasail.askAt.z)), canopy: cb.Parasail.canopy.visible }; });
  ok('back on the beach', !s3.act && s3.n === 1 && s3.d < 4 && !s3.canopy, s3);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
