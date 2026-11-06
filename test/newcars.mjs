// ---------- V37: the two new exotics, the Ombra Taglio and the Orafo Filigrana: how they look from every side, by day and night, and a drive ----------
export async function newcars({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 15.5; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; });
  const x0 = 716.8, z0 = 480;
  const cars = await ev(([x0, z0]) => {
    const cb = window.__cb, P = cb.Player, out = [];
    if (P.vehicle) cb.Game.exitVehicle(true);
    for (const v of [...cb.Vehicles.list]) if (Math.abs(v.x - x0) < 40 && Math.abs(v.z - z0 - 20) < 60) v.remove();
    window.__nc = {};
    [['ombra', '#e8b21e'], ['orafo', '#0e4a4a'], ['hyper', '#121315'], ['super', '#b0161a']].forEach(([k, col], i) => {
      const T = cb.VTYPES[k], v = cb.Vehicles.spawn(k, x0, z0 + i * 9 - T.mo, 0, { parked: true, color: col });
      window.__nc[k] = v;
      out.push({ k, name: T.name, L: T.L, top: +T.top.toFixed(1), parts: v.body.children.length });
    });
    P.place(x0 - 14, z0 + 14, Math.PI / 2);
    return out;
  }, [x0, z0]);
  ok('the two new cars build and spawn', cars.length === 4 && cars.every(c => c.parts > 0), cars);
  await step(1);
  const views = [['front34', 0.75, 1.3, 5.6], ['side', Math.PI / 2, 1.0, 6.2], ['rear34', Math.PI - 0.7, 1.3, 5.8], ['front', 0.05, 0.9, 5.4], ['rear', Math.PI, 1.0, 5.4], ['top', 0.5, 4.2, 4.4]];
  for (const k of ['ombra', 'orafo']) {
    for (const [name, yaw, y, d] of views) {
      await ev(([k, yaw, y, d]) => { const cb = window.__cb, v = window.__nc[k], h = v.h + yaw; cb.camera.position.set(v.cx + Math.sin(h) * d, y, v.cz + Math.cos(h) * d); cb.camera.lookAt(v.cx, 0.6, v.cz); cb.camera.updateMatrixWorld(); }, [k, yaw, y, d]);
      await shot(`${k}-${name}`);
    }
  }
  // the four together
  await ev(([x0, z0]) => { const cb = window.__cb; cb.camera.position.set(x0 - 10, 2.2, z0 + 13.5); cb.camera.lookAt(x0, 0.7, z0 + 13.5); cb.camera.updateMatrixWorld(); }, [x0, z0]);
  await shot('lineup');
  // at night, lights on
  await ev(() => { const cb = window.__cb; cb.Time.hour = 21.5; for (const k in window.__nc) { const v = window.__nc[k]; v.driver = 'npc'; v.hideDriver = true; v.handbrake = true; v.updateLights(true); } });
  await step(1);
  for (const k of ['ombra', 'orafo']) {
    await ev(([k]) => { const cb = window.__cb, v = window.__nc[k], h = v.h + 0.6; cb.camera.position.set(v.cx + Math.sin(h) * 6, 1.3, v.cz + Math.cos(h) * 6); cb.camera.lookAt(v.cx, 0.6, v.cz); cb.camera.updateMatrixWorld(); }, [k]);
    await shot(`${k}-night`);
  }
  await ev(() => { window.__cb.Time.hour = 15.5; });
  // a drive in each
  for (const k of ['ombra', 'orafo']) {
    // (the road ahead cleared, and the car put back at the start of the block)
    await ev(([k]) => {
      const cb = window.__cb, P = cb.Player;
      if (P.vehicle) cb.Game.exitVehicle(true);
      // (no traffic police: the last run's speeding would have them on you)
      cb.TrafficStops.reset(); cb.Police.reset(); cb.Game.holdControls = false;
      for (const o of [...cb.Vehicles.list]) if ((o.policeUnit && !o.isPlayer) || (Math.abs(o.x - 716.8) < 6 && o.z > 400 && o.z < 640)) o.remove();
      const T = cb.VTYPES[k], v = cb.Vehicles.spawn(k, 716.8, 440 - T.mo, 0, { parked: true });
      cb.Game.enterVehicle(v); cb.CameraRig.yaw = v.h + Math.PI;
    }, [k]);
    let top = 0;
    for (let i = 0; i < 12; i++) { await step(0.5, ['KeyW']); const sp = await ev(() => window.__cb.Player.vehicle.speed); top = Math.max(top, sp); }
    await shot(`${k}-driving`);
    const r = await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; return { sp: +v.speed.toFixed(1), y: +v.y.toFixed(2), hp: Math.round(v.health), x: +v.x.toFixed(1), z: +v.z.toFixed(1) }; });
    for (let i = 0; i < 8; i++) await step(0.5, ['KeyS']);
    ok(`${k}: drives (6 s of throttle) and stays on its wheels`, top > 20 && r.y < 1, { top: +top.toFixed(1), r });
  }
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
