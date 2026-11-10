// ---------- V93: bonfire nights on Sandline beach ----------
// node test/play.mjs bonfire
export async function bonfire({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.hour = 21; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false; cb.Save.d.day = 4; cb.Save.d.bonfire = 0;
    const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true);
    const L = cb.Bonfire.logs[1]; P.place(L.x - 3, L.z - 4, 0.6); cb.CameraRig.yaw = Math.PI + 0.6; cb.CameraRig.pitch = 0.12;
  });
  await step(4);
  const b0 = await ev(() => { const B = window.__cb.Bonfire; return { built: B.built, peds: B.peds.length }; });
  ok('Friday night: the fire on the sand, people round it on the logs', b0.built && b0.peds >= 5, b0);
  await shot('bonfire');
  await ev(() => { const cb = window.__cb, L = cb.Bonfire.logs[1]; cb.Player.place(L.x, L.z, L.h); });
  await step(1);
  const pr = await ev(() => document.getElementById('prompt').textContent);
  await ev(() => window.__cb.Bonfire.interact());
  await step(6);
  const b1 = await ev(() => { const cb = window.__cb; return { act: cb.Acts.cur && cb.Acts.cur.def.name, h: +cb.Time.hour.toFixed(2) }; });
  ok('sit down by the fire: the evening goes by', /Sit down by the fire/.test(pr) && b1.act === 'By the fire' && b1.h > 21.2, { pr, ...b1 });
  await shot('bonfire-sitting');
  await ev(() => window.__cb.Acts.skip());
  await step(1);
  const b2 = await ev(() => ({ act: !!window.__cb.Acts.cur, n: window.__cb.Save.d.bonfire }));
  ok('up again', !b2.act && b2.n === 1, b2);
  await ev(() => { window.__cb.Save.d.day = 2; });
  await step(1);
  const b3 = await ev(() => ({ built: window.__cb.Bonfire.built }));
  ok('not on a Wednesday', !b3.built, b3);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
