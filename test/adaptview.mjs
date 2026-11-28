// ---------- V141: the eyes adjusting: what the picture measures in a range of places and times, and the shop's dark ----------
// node test/play.mjs adaptview
export async function adaptview({ ev, shot, step, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.HUD.say = () => {}; cb.HUD.toast = () => {}; cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  const x = 3 * 80 + 30, z = 4 * 80 + 2.2, R = {};
  const at = async (name, hour, wx, ty) => {
    await ev(([x, z, hour, wx, ty]) => { const cb = window.__cb; cb.Time.hour = hour; cb.Weather.force(wx); cb.Player.place(x, z + 9.5, 0); cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const c = cb.camera; c.position.set(x, 1.7, z); c.lookAt(x + 100, ty, z); }; }, [x, z, hour, wx, ty]);
    await step(4);
    R[name] = await ev(() => window.__cb.Post.adaptRead());
    console.log('LUM', name, JSON.stringify(R[name]));
    await shot(name);
  };
  await at('noon', 12, 'clear', 2);
  await at('noon-sky', 12, 'clear', 40);
  await at('dusk', 18.2, 'clear', 2);
  await at('night', 22, 'clear', 2);
  await at('night-rain', 22, 'rain', 2);
  await at('cloudy-day', 13, 'cloudy', 2);
  ok('outdoors the eyes stay near where they were (the look of the day and the night kept)', ['noon', 'dusk', 'night', 'night-rain', 'cloudy-day'].every(k => R[k].k > 0.8 && R[k].k < 1.3), R);
  // into a shop at midday: a moment later it opens up
  await ev(() => { const cb = window.__cb; cb.CameraRig.update = cb.CameraRig._u; cb.Time.hour = 13; cb.Weather.force('clear'); });
  const s = await ev(() => { const cb = window.__cb; const sh = cb.Shops.list.filter(s => s.kind === 'store' && s.D > 6 && (s.ru1 - s.ru0) > 4.6 && cb.Shops.open(s, 13)).sort((a, b) => Math.hypot(a.door.x - 600, a.door.z - 600) - Math.hypot(b.door.x - 600, b.door.z - 600))[0]; return { x: sh.out.x, z: sh.out.z, face: sh.face }; });
  await tp(s.x, s.z, s.face); await step(2);
  const out = await ev(() => window.__cb.Post.adaptRead());
  await step(1.3, ['KeyW']);
  const in0 = await ev(() => window.__cb.Post.adaptRead());
  await shot('shop-just-in');
  await step(3);
  const in1 = await ev(() => window.__cb.Post.adaptRead());
  await shot('shop-after');
  console.log('LUM shop', JSON.stringify({ out, in0, in1 }));
  ok('in a shop the eyes open up after a moment', in1.k >= in0.k && in1.k > 1.02, { out, in0, in1 });
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
