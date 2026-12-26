// ---------- V89: horseback riding on Sandline beach ----------
// node test/play.mjs horses
export async function horses({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.hour = 17.6; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false; cb.Save.d.cash = 5000; cb.Save.d.horses = 0;
    const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true);
    const G = cb.Horses.gate; P.place(G.x + 4, G.z + 2, -Math.PI / 2); cb.CameraRig.yaw = Math.PI / 2 + 0.3; cb.CameraRig.pitch = 0.12;
  });
  await step(4);
  await shot('stables');
  // up close: a horse side-on, and one from the front three-quarters
  await ev(() => { const cb = window.__cb, H = cb.Horses.herd[1]; cb.Player.place(H.x + 3.2, H.z + 0.3, -Math.PI / 2); cb.CameraRig.yaw = Math.PI / 2 - 0.15; cb.CameraRig.pitch = 0.05; });
  await step(1.5);
  await shot('horse-close');
  await ev(() => { const cb = window.__cb, H = cb.Horses.herd[0]; cb.Player.place(H.x - 2.2, H.z - 3.2, 0.6); cb.CameraRig.yaw = Math.PI + 0.6; cb.CameraRig.pitch = 0.05; });
  await step(1.5);
  await shot('horse-front');
  await ev(() => { const cb = window.__cb, G = cb.Horses.gate; cb.Player.place(G.x, G.z, -Math.PI / 2); });
  await step(1);
  const h0 = await ev(() => ({ prompt: document.getElementById('prompt').textContent, herd: window.__cb.Horses.herd.length, rosa: !!window.__cb.Horses.rosa }));
  ok('the stables at the beach\'s west end: three horses at the rail, Rosa at the gate', /ride on the beach/.test(h0.prompt) && h0.herd === 3 && h0.rosa, h0);
  await ev(() => window.__cb.Horses.interact());
  await step(2);
  const x0 = await ev(() => { const R = window.__cb.Horses.ride; return { x: R.me.x, z: R.me.z, cash: window.__cb.Save.d.cash, act: window.__cb.Acts.cur && window.__cb.Acts.cur.def.name }; });
  await step(5, ['KeyW']);
  const h1 = await ev(() => { const R = window.__cb.Horses.ride; return { gait: R.gait, v: +R.me.v.toFixed(2), x: R.me.x, rosaD: +Math.hypot(R.guide.x - R.me.x, R.guide.z - R.me.z).toFixed(1) }; });
  ok('up in the saddle ($60): W walks on, Rosa alongside', x0.act === 'Horse riding' && x0.cash === 4940 && h1.gait === 1 && h1.v > 1.2 && h1.x - x0.x > 3 && h1.rosaD < 5, { ...x0, ...h1 });
  await ev(() => { const cb = window.__cb, R = cb.Horses.ride; R.yaw = -0.8; R.pitch = 0.2; });
  await step(0.5, ['KeyW']);
  await shot('riding-walk');
  await step(4, ['KeyW', 'ShiftLeft']);
  const h2 = await ev(() => { const R = window.__cb.Horses.ride; return { gait: R.gait, v: +R.me.v.toFixed(2), z: R.me.z }; });
  ok('Shift: a trot, then a canter along the sand', h2.gait === 3 && h2.v > 7, h2);
  // into the shallows
  for (let i = 0; i < 8; i++) await step(0.25, ['KeyW', 'ShiftLeft', 'KeyD']);
  await step(2, ['KeyW', 'ShiftLeft']);
  await ev(() => { const cb = window.__cb, R = cb.Horses.ride; R.yaw = 1.2; R.pitch = 0.15; });
  await step(0.6, ['KeyW', 'ShiftLeft']);
  await shot('riding-canter');
  const h3 = await ev(() => { const R = window.__cb.Horses.ride; return { onBeach: R.me.z > window.__cb.Horses.pad.z0 - 1, rosaD: +Math.hypot(R.guide.x - R.me.x, R.guide.z - R.me.z).toFixed(1) }; });
  ok('the beach is yours, Rosa keeping up', h3.onBeach && h3.rosaD < 8, h3);
  // back to the paddock and down
  await ev(() => { const cb = window.__cb, R = cb.Horses.ride, G = cb.Horses.gate; R.me.x = G.x + 4; R.me.z = G.z + 1; R.me.v = 0; R.gait = 0; });
  await step(1);
  const h4 = await ev(() => document.getElementById('prompt').textContent);
  await ev(() => window.__cb.Acts.skip());
  await step(1.5);
  const h5 = await ev(() => { const cb = window.__cb; return { act: !!cb.Acts.cur, ride: !!cb.Horses.ride, n: cb.Save.d.horses, state: cb.Player.state }; });
  ok('back at the paddock: get down', /Get down/.test(h4) && !h5.act && !h5.ride && h5.n === 1 && h5.state === 'foot', { h4, ...h5 });
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
