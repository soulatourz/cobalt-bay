// ---------- V88: kayaks and paddleboards on Palm Key's lagoon ----------
// node test/play.mjs kayak
export async function kayak({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.hour = 15; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false; cb.Save.d.cash = 5000; cb.Save.d.palmkey = null;
    const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true);
    const A = cb.Kayak.rackAt; P.place(A.x, A.z - 1.6, Math.PI); cb.CameraRig.yaw = 0.3; cb.CameraRig.pitch = 0.15;
  });
  await step(4);
  const k0 = await ev(() => document.getElementById('prompt').textContent);
  ok('the rack by the snorkel hut: kayaks and paddleboards', /kayak or a paddleboard/.test(k0), k0);
  await shot('kayak-rack');
  await ev(() => window.__cb.Kayak.hire('kayak'));
  await step(2);
  const x0 = await ev(() => { const R = window.__cb.Kayak.ride; return { x: R.x, z: R.z, h: R.h }; });
  await step(6, ['KeyW']);
  const k1 = await ev(() => { const cb = window.__cb, R = cb.Kayak.ride; return { act: cb.Acts.cur && cb.Acts.cur.def.name, v: +R.v.toFixed(2), cash: cb.Save.d.cash }; });
  const d1 = await ev((x0) => { const R = window.__cb.Kayak.ride; return Math.hypot(R.x - x0.x, R.z - x0.z); }, x0);
  ok('in a kayak ($15): W paddles you out over the lagoon', k1.act === 'Kayaking' && d1 > 8 && k1.cash === 4985, { ...k1, d: +d1.toFixed(1) });
  await ev(() => { const cb = window.__cb, R = cb.Kayak.ride; cb.CameraRig.yaw = R.h + Math.PI - 0.6; cb.CameraRig.pitch = 0.2; });
  await step(0.6, ['KeyW']);
  await shot('kayak-paddling');
  const h0 = await ev(() => window.__cb.Kayak.ride.h);
  await step(2, ['KeyW', 'KeyA']);
  const h1 = await ev(() => window.__cb.Kayak.ride.h);
  ok('A turns you', Math.abs(Math.atan2(Math.sin(h1 - h0), Math.cos(h1 - h0))) > 0.5, { h0: +h0.toFixed(2), h1: +h1.toFixed(2) });
  // back to the beach: nose in and paddle until it grounds
  await ev(() => { const cb = window.__cb, R = cb.Kayak.ride, p = cb.pkAt(-Math.PI / 2 + 0.4, -6), q = cb.pkAt(-Math.PI / 2 + 0.4, 5); R.x = p.x; R.z = p.z; R.h = Math.atan2(q.x - p.x, q.z - p.z); R.v = 0; });
  await step(6, ['KeyW']);
  const k2 = await ev(() => ({ ashore: window.__cb.Kayak.ashore(), prompt: document.getElementById('prompt').textContent }));
  await ev(() => window.__cb.Acts.skip());
  await step(1.5);
  const k3 = await ev(() => { const cb = window.__cb, P = cb.Player; return { act: !!cb.Acts.cur, ride: !!cb.Kayak.ride, onSand: cb.palmKeyHeight(P.x, P.z) > -0.8, state: P.state }; });
  ok('run up on the sand: E and you step off', k2.ashore && /Get off/.test(k2.prompt) && !k3.act && !k3.ride && k3.onSand && k3.state === 'foot', { ...k2, ...k3 });
  // and a paddleboard
  await ev(() => window.__cb.Kayak.hire('board'));
  await step(2);
  await step(4, ['KeyW']);
  const k4 = await ev(() => { const cb = window.__cb; return { act: cb.Acts.cur && cb.Acts.cur.def.name, v: +cb.Kayak.ride.v.toFixed(2) }; });
  ok('a paddleboard: standing, paddling', k4.act === 'Paddleboarding' && k4.v > 1, k4);
  await ev(() => { const cb = window.__cb, R = cb.Kayak.ride; cb.CameraRig.yaw = R.h + Math.PI + 0.9; cb.CameraRig.pitch = 0.15; });
  await step(0.6, ['KeyW']);
  await shot('kayak-sup');
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
