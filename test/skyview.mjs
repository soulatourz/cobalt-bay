// ---------- V143: the sky over the city: the warning lights on the towers at night, an airliner coming in, a contrail by day ----------
// node test/play.mjs skyview
export async function skyview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.say = () => {}; cb.HUD.toast = () => {}; cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  const info = await ev(() => { const S = window.__cb.SkyLife; return { beacons: S.beaconN, planes: S.planes.length }; });
  ok('warning lights on the tall buildings', info.beacons > 40, info);
  // downtown at night, looking up at the towers
  await ev(() => { const cb = window.__cb; cb.Time.hour = 22; const T = cb.City.bldg.filter(b => b.tiers && b.tiers[b.tiers.length - 1].y1 > 90).sort((a, b) => b.h - a.h)[0]; const cx = (T.x0 + T.x1) / 2, cz = (T.z0 + T.z1) / 2; cb.Player.place(cx - 160, cz + 140, 0); cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const c = cb.camera; c.position.set(cx - 220, 30, cz + 200); c.lookAt(cx, T.h * 0.7, cz); }; });
  await step(1.5); await shot('towers-night'); await step(1.1); await shot('towers-night-b');
  // an airliner: put the first one in front of the camera, a couple of km off
  const pl = async (name, hour, high) => {
    const r = await ev(([hour, high]) => {
      const cb = window.__cb, S = cb.SkyLife; cb.Time.hour = hour;
      const p = S.planes.find(p => p.high === high); p.wait = 0;
      const c = cb.camera.position;
      p.x = c.x + (high ? 900 : 500); p.z = c.z - (high ? 2500 : 700); p.h = -Math.PI / 2 - 0.3; if (high) p.y = 6600; else p.y = 1100;
      cb.CameraRig.update = () => { const cc = cb.camera; cc.lookAt(p.x, p.y, p.z); };
      return { y: p.y };
    }, [hour, high]);
    await step(1.5);
    const drawn = await ev(() => ({ planes: window.__cb.SkyLife.im.count, trails: window.__cb.SkyLife.trails.count }));
    await shot(name);
    return { r, drawn };
  };
  const a = await pl('airliner-night', 22, false);
  ok('an airliner coming in, lights on', a.drawn.planes >= 1, a);
  const b = await pl('airliner-day', 14, false);
  const c = await pl('contrail', 13, true);
  ok('a jet high up drawing a contrail by day', c.drawn.trails >= 1, c);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
