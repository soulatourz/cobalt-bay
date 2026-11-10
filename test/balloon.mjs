// ---------- V79: a balloon flight from Mirador Park ----------
// node test/play.mjs balloon
export async function balloon({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.hour = 6.6; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false; cb.Save.d.cash = 5000; cb.Save.d.balloon = 0;
    const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true);
    const A = cb.Balloon.askAt; P.place(A.x - 6, A.z + 8, Math.PI * 0.8); cb.CameraRig.yaw = -0.6; cb.CameraRig.pitch = -0.35;
  });
  await step(2);
  const b0 = await ev(() => { const B = window.__cb.Balloon; return { built: B.built, pilot: !!B.pilot, vis: B.g.visible }; });
  ok('at sunrise: the balloon up on the plaza by the fountain, tethered, the pilot by the basket', b0.built && b0.vis && b0.pilot, b0);
  await shot('balloon-plaza');
  await ev(() => { const cb = window.__cb, A = cb.Balloon.askAt; cb.Player.place(A.x, A.z, 0); });
  await step(0.5);
  const p0 = await ev(() => ({ prompt: document.getElementById('prompt').textContent, cash: window.__cb.Save.d.cash, h: window.__cb.Time.hour }));
  await ev(() => window.__cb.Balloon.interact());
  await step(45);
  const f0 = await ev(() => { const cb = window.__cb, B = cb.Balloon; return { act: cb.Acts.cur && cb.Acts.cur.def.name, up: Math.round(cb.Player.y - B.y0), moved: Math.round(Math.hypot(B.g.position.x - B.S.x, B.g.position.z - B.S.z)), cash: cb.Save.d.cash }; });
  ok('$150: up into the sky, 300 m over the city and drifting', /balloon flight/.test(p0.prompt) && f0.act === 'Balloon' && f0.up > 250 && f0.moved > 100 && f0.cash === p0.cash - 150, [p0.prompt, f0]);
  await ev(() => { const cb = window.__cb; cb.CameraRig.yaw = 0.4; cb.CameraRig.pitch = 0.45; });
  await step(0.5);
  await shot('balloon-flight');
  await ev(() => window.__cb.Acts.skip());
  await step(2.5);
  const l0 = await ev(() => { const cb = window.__cb, B = cb.Balloon; return { act: !!cb.Acts.cur, state: cb.Player.state, onPlaza: Math.hypot(cb.Player.x - B.S.x, cb.Player.z - B.S.z) < 6, n: cb.Save.d.balloon, hour: cb.Time.hour }; });
  ok('E skips to the landing: down on the plaza, half an hour later', !l0.act && l0.state === 'foot' && l0.onPlaza && l0.n === 1 && l0.hour - p0.h > 0.4, l0);
  await ev(() => { window.__cb.Time.hour = 13; });
  await step(1);
  const n0 = await ev(() => ({ built: window.__cb.Balloon.built }));
  ok('at midday: no balloon (too much wind and heat)', !n0.built, n0);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
