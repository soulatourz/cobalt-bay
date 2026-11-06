export async function orafodbg({ ev, step }) {
  await ev(() => { const cb = window.__cb; cb.Police.reset(); cb.Time.speed = 0; });
  for (const k of ['orafo', 'ombra', 'hyper']) {
    await ev(([k]) => {
      const cb = window.__cb, P = cb.Player;
      if (P.vehicle) cb.Game.exitVehicle(true);
      for (const o of [...cb.Vehicles.list]) if (Math.abs(o.x - 716.8) < 6 && o.z > 400 && o.z < 640) o.remove();
      const T = cb.VTYPES[k], v = cb.Vehicles.spawn(k, 716.8, 440 - T.mo, 0, { parked: true });
      cb.Game.enterVehicle(v); window.__dv = v;
    }, [k]);
    for (let i = 0; i < 4; i++) {
      await step(0.5, ['KeyW']);
      const r = await ev(() => { const cb = window.__cb, v = window.__dv; return { st: cb.Player.state, thr: v.throttle, gas: +(v.gas || 0).toFixed(2), gear: v.gear, rpm: Math.round(v.rpm || 0), sp: +v.speed.toFixed(2), asleep: v.asleep, dead: cb.Fuel.dead(v), fuel: +(v.fuel || 0).toFixed(2), y: +v.y.toFixed(2), onG: v.onGround, slip: +(v.slip || 0).toFixed(2), hold: cb.Game.holdControls, wr: v.t.wr, tq: v.t.tq, tqMul: v.tqMul }; });
      console.log(k, JSON.stringify(r));
    }
  }
}
