// ---------- V137: the light in the air under the street lamps at night: off and on, clear and rain; none by day ----------
// node test/play.mjs coneview
export async function coneview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.HUD.say = () => {}; cb.HUD.toast = () => {}; cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  const pair = async (name) => {
    await ev(() => { window.__cb.LightCones.im.visible = false; }); await shot(name + '-off');
    await ev(() => { window.__cb.LightCones.im.visible = true; }); await shot(name + '-on');
  };
  const view = async (cx, cz, tx, tz, hour, wx) => {
    await ev(([cx, cz, hour, wx]) => { const cb = window.__cb, P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true); cb.Time.hour = hour; cb.Weather.force(wx); P.place(cx, cz + 9.5, 0); }, [cx, cz, hour, wx]);
    await step(2.5);
    await ev(([cx, cz, tx, tz]) => { const cb = window.__cb; cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const c = cb.camera; c.position.set(cx, 1.65, cz); c.lookAt(tx, 2.2, tz); }; cb.CameraRig.update(); }, [cx, cz, tx, tz]);
    await step(0.8);
    return ev(() => { const L = window.__cb.LightCones; return { n: L.im.count, k: +L.k.value.toFixed(3), beams: L.beams ? L.beams.count : -1 }; });
  };
  const a = await view(3 * 80 + 30, 4 * 80 + 2.2, 3 * 80 + 140, 4 * 80 + 1, 22, 'clear');
  ok('a clear night: faint cones under the lamps near you', a.n > 4 && a.k > 0.02 && a.k < 0.08, a);
  await pair('clear-night');
  const b = await view(3 * 80 + 30, 4 * 80 + 2.2, 3 * 80 + 140, 4 * 80 + 1, 22, 'rain');
  ok('in the rain: stronger', b.n > 4 && b.k > a.k * 2, b);
  await pair('rain-night');
  // a car's headlights in the rain, from behind it
  const car = await ev(() => {
    const cb = window.__cb, P = cb.Player, x = 3 * 80 + 30, z = 4 * 80 + 2.2;
    const v = cb.Vehicles.spawn('sedan', x + 12, z, Math.PI / 2, { parked: false });
    v.driver = true; v.updateLights(true);
    cb.CameraRig.update = () => { const c = cb.camera; c.position.set(x + 4, 2.4, z + 3.5); c.lookAt(x + 30, 0.8, z); };
    return !!v;
  });
  await step(0.6);
  const bm = await ev(() => window.__cb.LightCones.beams.count);
  ok('headlight beams in the rain', car && bm >= 2, bm);
  await shot('rain-beams');
  const c = await view(6 * 80 + 30, 3 * 80 + 2.2, 6 * 80 + 140, 3 * 80 + 1, 23.5, 'cloudy');
  ok('a cloudy night elsewhere', c.n > 4, c);
  await shot('cloudy-night');
  const d = await view(3 * 80 + 30, 4 * 80 + 2.2, 3 * 80 + 140, 4 * 80 + 1, 13, 'clear');
  ok('none by day', d.n === 0 && d.k === 0, d);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
