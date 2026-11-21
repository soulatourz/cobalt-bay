// debug: Cass's tyre shots
export async function dbgtyre({ ev, shot, step, press, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 13; cb.Time.speed = 0; delete cb.Save.d.duo; cb.Duo.reset(); });
  const P0 = [3 * 80 + 40, 4 * 80 + 9.2];
  await tp(P0[0], P0[1], Math.PI / 2); await step(0.5);
  await ev(() => window.__cb.Duo.call());
  for (let i = 0; i < 6; i++) await step(1);
  await ev(() => { const cb = window.__cb, P = cb.Player; const v = cb.Vehicles.spawn('sedan', P.x + 4, P.z, Math.PI / 2, { exactType: true }); v.sec = 'modern'; v.locked = false; window.__dv = v; cb.Game.enterVehicle(v); });
  await step(1.5);
  await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; const u = cb.Vehicles.spawn('police', v.x - Math.sin(v.h) * 14, v.z - Math.cos(v.h) * 14, v.h, { exactType: true }); cb.Police.makePursuit(u); u.ai.hold = 60; u.throttle = 0; window.__pu = u; cb.Police.addHeat(2, 2); });
  for (let i = 0; i < 6; i++) {
    await step(0.5);
    console.log('DBG', JSON.stringify(await ev(() => {
      const cb = window.__cb, D = cb.Duo, v = cb.Player.vehicle, u = window.__pu, G = v && v.gunner, W = cb.Wear;
      const out = { inCar: !!v, pax: v && v.paxLook === D.other().look, gCar: D.gCar === v, tgt: D.tgt === u, units: cb.Police.units().length, gunner: G ? { aim: +G.aimW.toFixed(2), mine: G.mine, tx: +G.tx.toFixed(1), tz: +G.tz.toFixed(1), ty: +G.ty.toFixed(2), muzzle: !!G.muzzle } : null, fireT: +D.fireT.toFixed(2), uses: W.uses(u), rf: W.runFlat(u), wb: u.wheelBase, leak: u.wear ? u.wear.leak : null, pr: u.wear ? u.wear.pr : null, u: [+u.x.toFixed(1), +u.z.toFixed(1), +u.y.toFixed(2)], v: [+v.x.toFixed(1), +v.z.toFixed(1)], type: u.type };
      if (G) {
        // a test ray from the window to that wheel
        const m = v.local(-(v.t.Wd / 2 + 0.3), v.model.seat[2] + 0.3), mx = m[0], my = v.y + 1.2, mz = m[1];
        let dx = G.tx - mx, dy = G.ty - my, dz = G.tz - mz; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
        const R = cb.Shots.cast(mx, my, mz, dx, dy, dz, 90, null, v);
        out.ray = { kind: R.kind, car: R.car === u ? 'police' : R.car ? R.car.type : null, tyre: R.tyre, t: +R.t.toFixed(2), l: +l.toFixed(2), who: R.who ? 'someone' : null };
      }
      return out;
    })));
  }
}
