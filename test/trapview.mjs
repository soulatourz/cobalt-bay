// ---------- V198: speed traps ----------
// node test/play.mjs trapview
export async function trapview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; window.__bigs = []; cb.HUD.toast = (t) => window.__toasts.push(t); const ob = cb.HUD.big.bind(cb.HUD); cb.HUD.big = (a, b, c) => { window.__bigs.push(a + ' | ' + b); ob(a, b, c); }; cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 13; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999; cb.Hitch.t = 1e9; cb.Save.d.cash = 1000; });
  const a = await ev(() => { const cb = window.__cb, T = cb.SpeedTraps; return { n: T.spots.length, road: T.spots.filter(s => !s.deck).every(s => cb.onRoad(s.x, s.z)), poles: T.spots.filter(s => !s.deck).every(s => !cb.onRoad(s.pole.x, s.pole.z)), cw: T.spots.some(s => s.deck), names: T.spots.map(s => s.name), blips: T.blips().length }; });
  ok('eight speed-trap cameras on the long straights (one out on the causeway), poles at the roadside', a.n === 8 && a.road && a.poles && a.cw, a);
  // through one at speed
  const run = async (k, sp) => {
    await ev(([k, sp]) => {
      const cb = window.__cb, s = cb.SpeedTraps.spots[k], h = Math.atan2(s.dx, s.dz), lane = s.deck ? 1.9 : 3.2;
      const back = Math.min(22, sp * 0.35 + 2), x = s.x - s.dx * back - s.dz * lane, z = s.z - s.dz * back + s.dx * lane;
      let v = cb.Player.vehicle; if (!v) { cb.Player.place(x, z, h); v = cb.Vehicles.spawn('super', x, z, h); cb.Game.enterVehicle(v); v.health = 9000; window.__tv = v; }
      for (const o of [...cb.Vehicles.list]) if (o !== v && !o.isPlayer && Math.hypot(o.x - s.x, o.z - s.z) < 40) o.remove();
      v.x = x; v.z = z; v.h = h; v.y = s.deck ? cb.CW.top : cb.groundHeight(x, z); v.vx = Math.sin(h) * sp; v.vz = Math.cos(h) * sp; cb.SpeedTraps.last = null;
    }, [k, sp]);
    await step(0.2, ['KeyW']);
    await step(0.6, ['KeyW']);
    return ev(() => ({ toast: window.__toasts.slice(-1)[0], S: JSON.parse(JSON.stringify(window.__cb.Save.d.traps)), cash: window.__cb.Save.d.cash }));
  };
  const r1 = await run(0, 46);
  await shot('speedtrap');
  ok('through one flat out: it flashes, your speed on it, gold, paid', /Speed trap/.test(r1.toast || '') && /gold/.test(r1.toast) && r1.S.medals.t0 === 3 && r1.cash === 1600, r1);
  const r2 = await run(1, 18);
  ok('slowly: just your speed, and what bronze is', /bronze is/.test(r2.toast || '') && !r2.S.medals.t1 && r2.cash === 1600 && r2.S.best.t1 > 0, r2);
  const r3 = await run(1, 31);
  ok('quicker the next time: a new best, bronze, paid', /bronze/.test(r3.toast || '') && /new best/.test(r3.toast) && r3.S.medals.t1 === 1 && r3.cash === 1750, r3);
  // the causeway one
  const k = a.names.findIndex(n => /Causeway/.test(n));
  const r4 = await run(k, 46);
  ok('the one out on the causeway works too', /Causeway/.test(r4.toast || '') && r4.S.medals.cw === 3, r4);
  // gold on all of them
  await ev(() => { const cb = window.__cb, S = cb.Save.d.traps; cb.SpeedTraps.spots.forEach((s, i) => { if (i !== 2) S.medals[s.id] = 3; }); });
  const c0 = await ev(() => window.__cb.Save.d.cash);
  const r5 = await run(2, 46);
  const big = await ev(() => window.__bigs.slice(-1)[0]);
  ok('gold on every one: $2,500 and the feed', r5.S.all && r5.cash - c0 === 600 + 2500 && /Every speed trap/.test(big || ''), { r5, big });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
