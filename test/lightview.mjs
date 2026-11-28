// ---------- V132: wet-street reflections and sun shafts, each view with the new light pass off and on (for looking at) ----------
// node test/play.mjs lightview
export async function lightview({ ev, shot, step, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; });
  const pair = async (name) => {
    await ev(() => { window.__cb.Post.lightForceOff = true; }); await step(0.15); await shot(name + '-off');
    await ev(() => { window.__cb.Post.lightForceOff = false; }); await step(0.15); await shot(name + '-on');
  };
  const at = async (x, z, h, hour, wx, wet) => {
    await ev(([x, z, h, hour, wx, wet]) => { const cb = window.__cb, P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true); cb.Time.hour = hour; cb.Weather.force(wx); cb.Weather.wet = wet; P.place(x, z, h); cb.CameraRig.yaw = h + Math.PI; cb.CameraRig.pitch = 0.04; }, [x, z, h, hour, wx, wet]);
    await step(2.5);
    await ev(([wet]) => { window.__cb.Weather.wet = wet; }, [wet]);
    await step(0.3);
  };
  // 1. downtown in the rain at night: the lights in the puddles
  await at(3 * 80 + 40, 4 * 80 + 9.2, Math.PI / 2, 21.5, 'rain', 1);
  await pair('rain-night');
  // 2. the same street the morning after: wet, clear
  await at(3 * 80 + 40, 4 * 80 + 9.2, -Math.PI / 2, 9.5, 'clear', 0.85);
  await pair('wet-morning');
  // 3. low sun: facing it down a street at sunset
  const sun = await ev(() => { const s = window.__cb.Time; s.hour = 18.4; return null; });
  await step(0.3);
  const h = await ev(() => { const cb = window.__cb, d = cb.Time.sunDir; return Math.atan2(d.x, d.z); });
  await at(5 * 80 + 40, 6 * 80 + 9.2, h, 18.4, 'clear', 0);
  const k = await ev(() => window.__cb.Post.shaftK());
  console.log('SHAFT', k);
  await pair('sunset-shafts');
  const errs = await ev(() => window.__shaderErrors || 0);
  console.log('CHECKS done', errs);
}
