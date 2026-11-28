// ---------- V140: litter and leaves: lying about near you, the wind takes them, a car throws them up, the rain pins them ----------
// node test/play.mjs litterview
export async function litterview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Time.hour = 16; cb.Weather.force('clear'); cb.HUD.say = () => {}; cb.HUD.toast = () => {}; cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  const x = 3 * 80 + 30, z = 4 * 80 + 2.2;
  await ev(([x, z]) => { const cb = window.__cb; cb.Player.place(x, z + 9.5, 0); cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const c = cb.camera; c.position.set(x, 1.6, z + 9); c.lookAt(x + 6, 0, z + 9); }; }, [x, z]);
  await step(1.5);
  const a = await ev(() => { const L = window.__cb.Litter; return { live: L.list.filter(i => i.live).length, drawn: L.im.count }; });
  ok('lying about near you', a.live > 50 && a.drawn === a.live, a);
  await shot('lying');
  // a strong gust
  const pos = () => ev(() => window.__cb.Litter.list.map(i => [i.x, i.z, i.y]));
  let p0 = await pos();
  await ev(() => { const cb = window.__cb, L = cb.Litter; cb.Weather.wind = 0.9; L.gustTo = 1; L.gust = 1; L.gustT = 30; });
  await step(1.2);
  await shot('gust');
  let p1 = await pos();
  const moved = p0.filter((p, i) => Math.hypot(p1[i][0] - p[0], p1[i][1] - p[1]) > 0.4 && Math.hypot(p1[i][0] - p[0], p1[i][1] - p[1]) < 20).length;
  ok('a gust: they skitter off downwind', moved > 15, moved);
  // the rain: wet, they stay put
  await ev(() => { const cb = window.__cb; cb.Weather.force('rain'); cb.Weather.wind = 0.9; const L = cb.Litter; L.gustTo = 1; L.gust = 1; L.gustT = 30; for (const i of L.list) { i.vx = i.vz = i.vy = 0; } });
  await step(0.3);
  p0 = await pos(); await step(1.5); p1 = await pos();
  const moved2 = p0.filter((p, i) => Math.hypot(p1[i][0] - p[0], p1[i][1] - p[1]) > 0.2 && Math.hypot(p1[i][0] - p[0], p1[i][1] - p[1]) < 20).length;
  ok('in the rain they lie wet and stay put', moved2 <= 2, moved2);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
