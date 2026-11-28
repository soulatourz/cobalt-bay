// ---------- V145: solar panels on the houses' sunny slopes and across warehouse roofs ----------
// node test/play.mjs solarview
export async function solarview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Time.hour = 11; cb.Weather.force('clear'); cb.HUD.say = () => {}; cb.HUD.toast = () => {}; cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  // a street of houses from above and the south (from the front of the panels)
  const hs = await ev(() => {
    const cb = window.__cb, L = cb.SolarStats.houses.slice().sort((a, b) => Math.hypot(a[0] - 700, a[1] - 300) - Math.hypot(b[0] - 700, b[1] - 300)), H = L[2];
    if (!H) return null;
    const cx = H[0], cz = H[1];
    cb.Player.place(cx, cz + 22, 0);
    cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update;
    cb.CameraRig.update = () => { const c = cb.camera; c.position.set(cx + 6, 14, cz + 20); c.lookAt(cx, 5, cz); };
    return { cx: +cx.toFixed(1), cz: +cz.toFixed(1), withPanels: cb.SolarStats.houses.length, of: cb.City.houses.length, flat: cb.SolarStats.flat.length };
  });
  await step(1.5); await shot('houses');
  const wh = await ev(() => {
    const cb = window.__cb, F = cb.SolarStats.flat[3]; if (!F) return null; const B = cb.City.bldg.find(b => Math.abs((b.x0 + b.x1) / 2 - F[0]) < 1 && Math.abs((b.z0 + b.z1) / 2 - F[1]) < 1) || { x0: F[0] - 10, x1: F[0] + 10, z0: F[1] - 10, z1: F[1] + 10, h: F[2] };
    const cx = F[0], cz = F[1];
    cb.Player.place(cx, B.z1 + 20, 0);
    cb.CameraRig.update = () => { const c = cb.camera; c.position.set(cx + 15, B.h + 30, B.z1 + 35); c.lookAt(cx, B.h, cz); };
    return { cx: +cx.toFixed(1), cz: +cz.toFixed(1), h: B.h };
  });
  await step(1.5); await shot('warehouses');
  ok('panels on some of the houses and the flat roofs', hs && hs.withPanels > 100 && hs.flat > 30 && !!wh, { hs, wh });
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
