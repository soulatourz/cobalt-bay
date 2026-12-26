// ---------- V144: steam from the manholes downtown (night and morning), none in the residential streets ----------
// node test/play.mjs steamview
export async function steamview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.say = () => {}; cb.HUD.toast = () => {}; cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  // downtown: find a steaming cover near the middle of town and look at it from the sidewalk
  const look = async (name, hour) => {
    const m = await ev((hour) => {
      const cb = window.__cb; cb.Time.hour = hour;
      const S = cb.Steam; let best = null;
      for (const [x, z] of [[600, 400], [700, 330], [520, 300], [800, 420]]) { const L = S.find(x, z); if (L.length) { best = L[0]; break; } }
      if (!best) return null;
      const g = cb.groundHeight(best.x, best.z);
      cb.Player.place(best.x + 6, best.z + 7, 0);
      cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update;
      cb.CameraRig.update = () => { const c = cb.camera; c.position.set(best.x + 7, g + 1.7, best.z + 6); c.lookAt(best.x, g + 1.2, best.z); };
      S.t = 0;
      return { x: +best.x.toFixed(1), z: +best.z.toFixed(1), d: cb.districtAt(best.x, best.z) };
    }, hour);
    await step(3);
    const n = await ev(() => window.__cb.Steam.near.length);
    await shot(name);
    return { m, n };
  };
  const a = await look('night', 23);
  ok('steam from a manhole downtown at night', a.m && a.n > 0, a);
  const b = await look('morning', 7.5);
  ok('and in the early morning', b.m && b.n > 0, b);
  // the quiet residential streets: none
  const r = await ev(() => { const cb = window.__cb; let any = 0, tried = 0; for (let x = 100; x < 2800; x += 150) for (let z = 100; z < 2000; z += 150) { const d = cb.districtAt(x, z), g = cb.DIST && cb.DIST[d] ? cb.DIST[d].ground : -1; if (g === 1 || g === 8) { tried++; any += cb.Steam.find(x, z).filter(m => { const dd = cb.districtAt(m.x, m.z); const gg = cb.DIST[dd].ground; return gg === 1 || gg === 8; }).length; } } return { tried, any }; });
  ok('none in the residential streets', r.tried > 0 && r.any === 0, r);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
