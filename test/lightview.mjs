// ---------- V132: wet-street reflections and sun shafts, each view with the new light pass off and on (for looking at) ----------
// node test/play.mjs lightview
export async function lightview({ ev, shot, step }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.HUD.say = () => {}; cb.HUD.toast = () => {}; cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  const pair = async (name) => {
    await ev(() => { window.__cb.Post.lightForceOff = true; }); await shot(name + '-off');
    await ev(() => { window.__cb.Post.lightForceOff = false; }); await shot(name + '-on');
  };
  // the camera held where we put it, standing in the street looking down it
  const view = async (cx, cz, tx, tz, hour, wx, wet) => {
    await ev(([cx, cz, hour, wx, wet]) => { const cb = window.__cb, P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true); cb.Time.hour = hour; cb.Weather.force(wx); cb.Weather.wet = wet; P.place(cx, cz + 9.5, 0); }, [cx, cz, hour, wx, wet]);
    await step(2.5);
    await ev(([cx, cz, tx, tz, wet]) => { const cb = window.__cb; cb.Weather.wet = wet; cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const c = cb.camera; c.position.set(cx, 1.65, cz); c.lookAt(tx, 0.9, tz); }; cb.CameraRig.update(); }, [cx, cz, tx, tz, wet]);
    await step(0.4);
  };
  // 1. a downtown street in the rain at night: the lights in the puddles
  await view(3 * 80 + 30, 4 * 80 + 2.2, 3 * 80 + 140, 4 * 80 + 1, 21.5, 'rain', 1);
  await pair('rain-night');
  // 2. the same street the morning after: wet, clear
  await view(3 * 80 + 30, 4 * 80 + 2.2, 3 * 80 + 140, 4 * 80 + 1, 8.5, 'clear', 0.85);
  await pair('wet-morning');
  // 3. low sun, looking toward it
  await ev(() => { window.__cb.Time.hour = 18.4; }); await step(0.2);
  const d = await ev(() => { const s = window.__cb.Time.sunDir; return [s.x, s.z]; });
  const l = Math.hypot(d[0], d[1]) || 1;
  await view(5 * 80 + 40, 6 * 80 + 2.2, 5 * 80 + 40 + d[0] / l * 100, 6 * 80 + 2.2 + d[1] / l * 100, 18.4, 'clear', 0);
  console.log('SHAFT', await ev(() => window.__cb.Post.shaftK()));
  await pair('sunset-shafts');
  console.log('CHECKS done');
}
