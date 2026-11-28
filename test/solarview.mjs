// ---------- V145: solar panels on the houses' sunny slopes and across warehouse roofs ----------
// node test/play.mjs solarview
export async function solarview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Time.hour = 11; cb.Weather.force('clear'); cb.HUD.say = () => {}; cb.HUD.toast = () => {}; cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  // a street of houses from above and the south (from the front of the panels)
  const hs = await ev(() => {
    const cb = window.__cb, H = cb.City.houses.filter(h => h.x1 - h.x0 >= h.z1 - h.z0).sort((a, b) => Math.hypot(a.x0 - 700, a.z0 - 300) - Math.hypot(b.x0 - 700, b.z0 - 300))[5];
    const cx = (H.x0 + H.x1) / 2, cz = (H.z0 + H.z1) / 2;
    cb.Player.place(cx, cz + 22, 0);
    cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update;
    cb.CameraRig.update = () => { const c = cb.camera; c.position.set(cx + 10, 26, cz + 40); c.lookAt(cx, 3, cz); };
    return { cx: +cx.toFixed(1), cz: +cz.toFixed(1), n: cb.City.houses.length };
  });
  await step(1.5); await shot('houses');
  const wh = await ev(() => {
    const cb = window.__cb, B = cb.City.bldg.filter(b => b.mat === 'ware' && b.x1 - b.x0 > 20 && b.z1 - b.z0 > 20)[4];
    const cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2;
    cb.Player.place(cx, B.z1 + 20, 0);
    cb.CameraRig.update = () => { const c = cb.camera; c.position.set(cx + 15, B.h + 30, B.z1 + 35); c.lookAt(cx, B.h, cz); };
    return { cx: +cx.toFixed(1), cz: +cz.toFixed(1), h: B.h };
  });
  await step(1.5); await shot('warehouses');
  ok('looked at: houses and warehouses from above', !!hs && !!wh, { hs, wh });
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
