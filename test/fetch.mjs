// ---------- V94: fetch with Rocco ----------
// node test/play.mjs dogfetch
export async function dogfetch({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.hour = 9; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false; cb.Save.d.fetch = 0; cb.Save.d.home.dogWith = true;
    const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true);
    P.place(200, cb.WEDDING.z0 + 3, Math.PI / 2); cb.CameraRig.yaw = -Math.PI / 2; cb.CameraRig.pitch = 0.2;
    cb.Dog.state = 'follow'; cb.Dog.placeNear(P.x - 1.5, P.z + 1);
  });
  await step(3);
  const f0 = await ev(() => ({ prompt: document.getElementById('prompt').textContent, dog: window.__cb.Dog.state }));
  ok('on the sand with Rocco: throw his ball', /Throw the ball for Rocco/.test(f0.prompt), f0);
  await ev(() => window.__cb.Fetch.interact());
  await step(1.4);
  await ev(() => { const cb = window.__cb; cb.CameraRig.yaw = -Math.PI / 2 + 0.5; });
  await step(0.4);
  await shot('fetch-run');
  const f1 = await ev(() => { const cb = window.__cb, B = cb.Fetch.ball; return { ph: B && B.ph, dog: cb.Dog.state, sp: +cb.Dog.speed.toFixed(1), d: B ? +Math.hypot(B.x - cb.Player.x, B.z - cb.Player.z).toFixed(1) : 0 }; });
  ok('the ball flies, he\'s off after it', f1.dog === 'fetch' && f1.d > 10 && f1.sp > 4, f1);
  await step(7);
  const f2 = await ev(() => { const cb = window.__cb; return { n: cb.Save.d.fetch, dog: cb.Dog.state, d: +Math.hypot(cb.Dog.x - cb.Player.x, cb.Dog.z - cb.Player.z).toFixed(1) }; });
  ok('back with it in his mouth, dropped at your feet', f2.n === 1 && f2.dog === 'follow' && f2.d < 3, f2);
  await shot('fetch-back');
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
