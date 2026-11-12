// ---------- who's on the street and what's on the road, up close (for looking at): portraits of passers-by
// downtown, then each of the good cars from the front three-quarter ----------
// node test/play.mjs streetfaces
export async function streetfaces({ ev, shot, step, tp }) {
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.hour = 15.5; cb.Time.speed = 0; cb.Weather.force('clear'); cb.Weather.wet = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false; cb.HUD.say = () => {}; cb.HUD.toast = () => {};
  });
  await tp(649, 430, 0);
  for (let i = 0; i < 10; i++) await step(0.5);
  const hud = (on) => ev((on) => { const h = document.getElementById('hud'); if (h) h.style.display = on ? '' : 'none'; }, on);
  await hud(false);
  // portraits: the nearest grown-ups on foot, from in front of them, at head height
  const n = await ev(() => { const cb = window.__cb, P = cb.Player; const L = cb.Peds.list.filter(p => !p.dead && !p.vehicle && p.look && !p.child).map(p => [Math.hypot(p.x - P.x, p.z - P.z), p]).sort((a, b) => a[0] - b[0]).slice(0, 12).map(a => a[1]); window.__sl = L; return L.length; });
  for (let i = 0; i < n; i++) {
    const info = await ev((i) => {
      const cb = window.__cb, p = window.__sl[i]; if (!p) return null;
      cb.CameraRig.update = () => {};
      const h = p.h, d = 2.0, c = cb.camera;
      c.position.set(p.x + Math.sin(h) * d + Math.cos(h) * 0.4, 1.55, p.z + Math.cos(h) * d - Math.sin(h) * 0.4); c.lookAt(p.x, 1.15, p.z); c.updateMatrixWorld();
      const l = p.look; return { fem: !!l.fem, skin: l.skin, hair: l.cut || l.style, tat: l.tat || l.tattoos || null, top: l.topKind, jacket: !!l.jacket };
    }, i);
    if (!info) continue;
    await step(0.05);
    await ev((i) => { const cb = window.__cb, p = window.__sl[i], h = p.h, d = 2.0, c = cb.camera; c.position.set(p.x + Math.sin(h) * d + Math.cos(h) * 0.4, 1.55, p.z + Math.cos(h) * d - Math.sin(h) * 0.4); c.lookAt(p.x, 1.15, p.z); c.updateMatrixWorld(); }, i);
    console.log('PED', i, JSON.stringify(info));
    await shot('ped-' + i);
  }
  // the street itself, at eye level
  await ev(() => { const cb = window.__cb, P = cb.Player, c = cb.camera; c.position.set(P.x, 1.7, P.z); c.lookAt(P.x, 1.4, P.z + 40); c.updateMatrixWorld(); });
  await step(0.05); await ev(() => { const cb = window.__cb, P = cb.Player, c = cb.camera; c.position.set(P.x, 1.7, P.z); c.lookAt(P.x, 1.4, P.z + 40); c.updateMatrixWorld(); });
  await shot('street');
  // the cars
  const x0 = 716.8, z0 = 480, kinds = ['hyper', 'super', 'ombra', 'orafo', 'coupe', 'ssedan', 'suv', 'sports', 'muscle', 'sedan', 'compact', 'pickup'];
  await ev(([x0, z0, kinds]) => {
    const cb = window.__cb, P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true);
    for (const v of [...cb.Vehicles.list]) if (Math.abs(v.x - x0) < 40 && Math.abs(v.z - z0) < 40) v.remove();
    P.place(x0 - 14, z0, Math.PI / 2);
    window.__sc = {};
  }, [x0, z0, kinds]);
  for (const k of kinds) {
    const ok = await ev(([k, x0, z0]) => {
      const cb = window.__cb; if (!cb.VTYPES[k]) return false;
      for (const o of Object.values(window.__sc)) o.remove(); window.__sc = {};
      const T = cb.VTYPES[k], v = cb.Vehicles.spawn(k, x0, z0 - T.mo, 0, { parked: true }); window.__sc[k] = v; return true;
    }, [k, x0, z0]);
    if (!ok) continue;
    await step(0.3);
    for (const [nm, yaw, y, d] of [['f', 0.75, 1.25, 5.8], ['r', Math.PI - 0.7, 1.3, 5.8]]) {
      await ev(([k, yaw, y, d]) => { const cb = window.__cb, v = window.__sc[k], h = v.h + yaw, c = cb.camera; c.position.set(v.cx + Math.sin(h) * d, y, v.cz + Math.cos(h) * d); c.lookAt(v.cx, 0.6, v.cz); c.updateMatrixWorld(); }, [k, yaw, y, d]);
      await shot(`car-${k}-${nm}`);
    }
  }
  await hud(true);
  console.log('CHECKS 0/0');
}
