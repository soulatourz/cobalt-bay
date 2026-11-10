// ---------- V84: Bayside Karting ----------
// node test/play.mjs karts
export async function karts({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.hour = 14; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false; cb.Save.d.cash = 5000; cb.Save.d.karts = null;
    const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true);
    const A = cb.Karting.askAt; P.place(A.x + 2, A.z + 1.5, Math.PI); cb.CameraRig.yaw = 0.5; cb.CameraRig.pitch = 0.25;
  });
  await step(3);
  const k0 = await ev(() => { const K = window.__cb.Karting; return { site: !!K.site, len: Math.round(K.T.L), tyres: K.tyres.count, prompt: document.getElementById('prompt').textContent }; });
  ok('the track in the Ironworks: 235 m of circuit, tyre walls, the booth on the street', k0.site && k0.len > 200 && k0.tyres > 200, k0);
  await ev(() => { const cb = window.__cb, A = cb.Karting.askAt; cb.Player.place(A.x, A.z, Math.PI); cb.CameraRig.yaw = 0.4; });
  await step(1);
  const kp = await ev(() => document.getElementById('prompt').textContent);
  ok('at the booth: a race ($25)', /Bayside Karting/.test(kp), kp);
  await shot('kart-booth');
  await ev(() => window.__cb.Karting.interact());
  await step(2.5);
  const k1 = await ev(() => { const cb = window.__cb, R = cb.Karting.race; return { act: cb.Acts.cur && cb.Acts.cur.def.name, karts: R.karts.length, go: R.go, lit: R.lit, cash: cb.Save.d.cash, slow: cb.Time.slow }; });
  ok('on the grid at the back, the lights coming on, not moving yet', k1.act === 'Karting' && k1.karts === 6 && !k1.go && k1.lit >= 2 && k1.cash === 4975 && k1.slow < 0.2, k1);
  await shot('kart-grid');
  await step(2.5);
  // a lap, driven: W, and A or D toward the line ahead
  let worst = 0, n = 0;
  for (let it = 0; it < 200; it++) {
    const s = await ev(() => {
      const K = window.__cb.Karting, T = K.T, M = K.race.me, j = (M.i + 14) % T.N;
      const want = Math.atan2(T.X[j] - M.x, T.Z[j] - M.z); let e = want - M.h; e = Math.atan2(Math.sin(e), Math.cos(e));
      const q = K.nearest(M.x, M.z, M.i);
      return { e, lap: M.lap, lat: Math.abs(q.lat), v: M.v, k: T.K[M.i] };
    });
    worst = Math.max(worst, s.lat); n++;
    if (s.lap >= 2) break;
    const keys = [s.v < 9 || s.k < 0.06 ? 'KeyW' : null, s.e > 0.06 ? 'KeyA' : s.e < -0.06 ? 'KeyD' : null].filter(Boolean);
    await step(0.2, keys);
    if (it === 30) await shot('kart-racing');
  }
  const k2 = await ev(() => { const K = window.__cb.Karting, R = K.race, M = R.me; return { lap: M.lap, lap1: M.laps[0] && +M.laps[0].toFixed(2), pos: R.pos, mission: document.getElementById('mTitle').parentElement.textContent.slice(0, 80), aiLaps: R.karts.filter(k => !k.you).map(k => k.lap), inside: R.karts.every(k => Math.abs(K.nearest(k.x, k.z, k.i).lat) < 2.85) }; });
  ok('round a lap at the wheel: within the tyres, timed', k2.lap >= 2 && k2.lap1 > 12 && k2.lap1 < 60 && worst < 2.85, { ...k2, worst: +worst.toFixed(2) });
  ok('the others race round the line, all on the track', k2.aiLaps.every(l => l >= 1) && k2.inside, k2);
  await ev(() => { const cb = window.__cb, K = cb.Karting, R = K.race; R.karts.forEach(k => cb.Karting.place(k)); });
  await step(0.1);
  await shot('kart-pack');
  // the last lap: across the line to finish
  await ev(() => { const K = window.__cb.Karting, T = K.T, M = K.race.me, i = T.N - 12; M.lap = M.lapSeen = window.__cb.KART.laps; M.lapT = K.race.t - 27.4; M.i = i; M.x = T.X[i]; M.z = T.Z[i]; M.h = T.H[i]; M.v = 10; });
  await step(2, ['KeyW']);
  const k3 = await ev(() => { const cb = window.__cb, R = cb.Karting.race; return { done: R && R.done, big: document.getElementById('big') ? document.getElementById('big').textContent.slice(0, 80) : '', S: cb.Save.d.karts }; });
  ok('across the line after the last lap: your place and best lap, kept', k3.done && k3.S && k3.S.races === 1 && k3.S.best > 0, k3);
  await shot('kart-finish');
  await step(6);
  const k4 = await ev(() => { const cb = window.__cb; return { act: !!cb.Acts.cur, race: !!cb.Karting.race, slow: cb.Time.slow, d: Math.round(Math.hypot(cb.Player.x - cb.Karting.askAt.x, cb.Player.z - cb.Karting.askAt.z)) }; });
  ok('back out by the booth, the karts put away', !k4.act && !k4.race && k4.slow === 1 && k4.d < 4, k4);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
