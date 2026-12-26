// debug: someone else's traffic stop under the metro viaduct: where the officer walks and why he doesn't get to the window
export async function tstopdbg({ ev, shot, step }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 13; cb.Time.speed = 0; });
  await ev(() => {
    const cb = window.__cb, T = cb.TrafficStops;
    cb.Police.reset(); T.reset();
    if (cb.Player.vehicle) cb.Game.exitVehicle(true);
    const x = 720 - 3.2, z0 = 560;
    for (const v of [...cb.Vehicles.list]) if (Math.abs(v.x - x) < 30 && Math.abs(v.z - z0) < 120) v.remove();
    cb.Player.place(x - 9, z0 + 30, 0);
    const u = cb.Vehicles.spawn('police', x, z0 - 20, 0);
    cb.Traffic.makeTrafficAI(u, [cb.nearestNode(u.x, u.z), [8, 8]]); cb.Traffic.reroute(u); u.ai.mode = 'patrol'; u.policeUnit = true; u.traffic = true; u.ai.look = cb.fillLook(cb.LOOK_COP_ref);
    const v = cb.Vehicles.spawn('sedan', x, z0, 0);
    cb.Traffic.makeTrafficAI(v, [cb.nearestNode(v.x, v.z), [8, 8]]); cb.Traffic.reroute(v); v.traffic = true;
    u.vz = 9; v.vz = 9;
    T.npcT = 0;
    window.__u = u; window.__nv = v;
  });
  for (let i = 0; i < 50; i++) {
    await step(0.5);
    const r = await ev(() => {
      const cb = window.__cb, s = cb.TrafficStops.npc; if (!s) return null;
      const c = s.cop, w = cb.TrafficStops.window(s.v);
      return { ph: s.ph, t: +s.t.toFixed(1), v: [+s.v.x.toFixed(2), +s.v.z.toFixed(2), +s.v.h.toFixed(2), +s.v.speed.toFixed(1)], u: [+s.u.x.toFixed(2), +s.u.z.toFixed(2), +s.u.speed.toFixed(1)], off: s.v.ai && +((s.v.ai.off || 0)).toFixed(2),
        cop: c ? [+c.x.toFixed(2), +c.z.toFixed(2), c.state, +(c.stuckT || 0).toFixed(2), +Math.hypot(c.x - w.x, c.z - w.z).toFixed(2)] : null, win: [+w.x.toFixed(2), +w.z.toFixed(2)] };
    });
    console.log(JSON.stringify(r));
    if (r && r.ph === 'talk') break;
  }
  await ev(() => { const cb = window.__cb, s = cb.TrafficStops.npc; if (s) { cb.camera.position.set(s.v.x + 6, 6, s.v.z + 3); cb.camera.lookAt(s.v.x, 0.5, s.v.z); cb.camera.updateMatrixWorld(); } });
  await shot('above');
}
