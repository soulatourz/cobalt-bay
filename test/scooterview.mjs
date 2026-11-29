// ---------- V192: Zipp e-scooters ----------
// node test/play.mjs scooterview
export async function scooterview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 13; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999; cb.Save.d.cash = 100; });
  const a = await ev(() => { const cb = window.__cb, D = cb.Scooters.docks; return { n: D.length, ok: D.every(d => cb.landAt(d.x, d.z) && !cb.onRoad(d.x, d.z)), names: D.map(d => d.name) }; });
  ok('Zipp docks on street corners round the city, on the sidewalk', a.n >= 5 && a.ok, a);
  await ev(() => { const cb = window.__cb, d = cb.Scooters.docks[0]; cb.Player.place(d.x + 2.2, d.z - 3.5, 0); });
  await step(2.5);
  const b = await ev(() => { const cb = window.__cb, d = cb.Scooters.docks[0], v = d.bikes[0], P = cb.Player; if (v) P.place(v.x + 0.9, v.z, -Math.PI / 2); return { n: d.bikes.length, type: v && v.type, rental: v && v.rental, parked: v && v.parked, blip: cb.Scooters.blips().length > 0 }; });
  await step(0.4);
  const pr = await ev(() => { const cb = window.__cb; return document.getElementById('prompt') ? document.getElementById('prompt').textContent : null; });
  await shot('scooter-dock');
  ok('three lime-green scooters at the dock; F on one: $1 to unlock, then a dollar a minute', b.n === 3 && b.type === 'escooter' && b.rental && b.parked && b.blip && /Ride the Zipp E-Scooter: \$1 to unlock, then \$1 a minute/.test(pr || ''), { b, pr });
  // on: the meter starts, no crime
  const c = await ev(() => { const cb = window.__cb, d = cb.Scooters.docks[0], v = d.bikes[0], P0 = cb.Police.crime; let n = 0; cb.Police.crime = (...x) => { n++; return P0.apply(cb.Police, x); }; window.__sv = v; cb.Game.enterVehicle(v); cb.Police.crime = P0; window.__crimes = n; return { cash: cb.Save.d.cash }; });
  await step(0.5);
  const c2 = await ev(() => { const cb = window.__cb; return { ride: !!cb.Scooters.ride, crimes: window.__crimes, toast: window.__toasts.slice(-1)[0], cash: cb.Save.d.cash, heat: cb.Police.heatLevel, fuelUse: cb.Fuel.uses(window.__sv) }; });
  ok('on it: unlocked for $1, the meter running; not a theft, no fuel', c2.ride && c2.crimes === 0 && c2.heat === 0 && /Zipp unlocked/.test(c2.toast || '') && c2.cash === 99 && !c2.fuelUse, { c, c2 });
  // ride it: about 25 km/h flat out
  const p0 = await ev(() => ({ x: window.__cb.Player.vehicle.x, z: window.__cb.Player.vehicle.z }));
  await step(5, ['KeyW']);
  await shot('scooter-ride');
  await step(3, ['KeyW']);
  const d = await ev((p0) => { const cb = window.__cb, v = cb.Player.vehicle; return { sp: v ? +(v.speed * 3.6).toFixed(1) : null, moved: v ? +Math.hypot(v.x - p0.x, v.z - p0.z).toFixed(1) : null, on: !!v && v === window.__sv, dead: v && v.dead }; }, p0);
  ok('ride it: up to about 25 km/h and no faster, standing on the deck', d.on && d.sp > 18 && d.sp < 30 && d.moved > 30, d);
  // step off: the ride ends, it's charged, the scooter stays where you left it
  await ev(() => window.__cb.Game.exitVehicle());
  await step(1.5);
  const e = await ev(() => { const cb = window.__cb, v = window.__sv; return { ride: !!cb.Scooters.ride, cash: cb.Save.d.cash, toast: window.__toasts.slice(-1)[0], left: !v.removed && !v.dock, rides: cb.Save.d.scoot.rides }; });
  ok('step off: the ride ends and it\'s charged by the minute; the scooter stays where you left it', !e.ride && e.cash === 98 && /Ride ended: 1 min, \$2/.test(e.toast || '') && e.left && e.rides === 1, e);
  // the dock fills back up
  await ev(() => { const cb = window.__cb, d = cb.Scooters.docks[0]; cb.Player.place(d.x + 2.2, d.z - 3.5, 0); });
  await step(28);
  const f = await ev(() => window.__cb.Scooters.docks[0].bikes.length);
  ok('after a while there\'s another at the dock', f === 3, f);
  // no money: it won't unlock
  const g = await ev(() => { const cb = window.__cb, d = cb.Scooters.docks[0], v = d.bikes[0]; cb.Save.d.cash = 0; cb.Save.d.bank = 0; cb.Player.place(v.x + 0.9, v.z, 0); cb.Game.enterVehicle(v); return true; });
  await step(0.5);
  const g2 = await ev(() => { const cb = window.__cb; return { veh: !!cb.Player.vehicle, toast: window.__toasts.slice(-1)[0] }; });
  ok('no money on you: it won\'t unlock', g && !g2.veh && /to unlock: you don't have it/.test(g2.toast || ''), g2);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
