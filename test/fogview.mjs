// ---------- V150: the marine layer: a foggy morning downtown (the towers' tops above it), from the beach, at night under the lamps; burning off ----------
// node test/play.mjs fogview
export async function fogview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.HUD.say = () => {}; cb.HUD.toast = () => {}; cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  const view = async (name, hour, cam, look) => {
    await ev(([hour, cam, look]) => { const cb = window.__cb; cb.Time.hour = hour; cb.Weather.force('fog'); cb.Player.place(cam[0], cam[2] + 6, 0); cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const c = cb.camera; c.position.set(cam[0], cam[1], cam[2]); c.lookAt(look[0], look[1], look[2]); }; }, [hour, cam, look]);
    await step(2);
    const f = await ev(() => { const cb = window.__cb; return { fog: +cb.Weather.fog.toFixed(2), dens: +cb.Atmos.U.uFogP.value.x.toFixed(4) }; });
    await shot(name);
    return f;
  };
  const a = await view('street', 7.5, [3 * 80 + 30, 1.7, 4 * 80 + 2.2], [3 * 80 + 140, 3, 4 * 80 + 1]);
  ok('a foggy morning: thick fog down the street', a.fog > 0.9 && a.dens > 0.008, a);
  await view('towers', 7.5, [520, 60, 760], [700, 120, 420]);
  await view('beach', 8, [430, 3, 1000], [430, 2, 1400]);
  await view('night', 23, [3 * 80 + 30, 1.7, 4 * 80 + 2.2], [3 * 80 + 140, 3, 4 * 80 + 1]);
  // late morning in live weather: it burns off
  const b = await ev(() => { const cb = window.__cb; cb.Save.d.settings.weather = 'live'; cb.Weather.set('fog'); cb.Weather.fog = 1; cb.Time.hour = 12.5; return true; });
  await step(4);
  const c = await ev(() => +window.__cb.Weather.fog.toFixed(2));
  ok('by midday the fog is going', b && c < 0.95, c);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
