// ---------- a tour of the city as you'd see it playing (for looking at): in each district, on foot on a sidewalk
// among the people, then driving a car down the road, by day; a few at night ----------
// node test/play.mjs citytour            (DIST=3 to stop after three districts)
export async function citytour({ ev, shot, step }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT); cb.Missions.autoT = true; cb.Police.reset(); cb.Weather.force('clear'); cb.Time.speed = 0; cb.HUD.say = () => {}; cb.HUD.toast = () => {}; cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  // one spot per district: the middle of where it was found on a coarse sweep
  const spots = await ev(() => {
    const cb = window.__cb, by = {};
    for (let x = 0; x <= 3200; x += 80) for (let z = 0; z <= 3000; z += 80) {
      let n = ''; try { n = cb.districtName(x, z) || ''; } catch (e) { /* */ }
      if (!n || /bay|sea|water|ocean/i.test(n)) continue;
      (by[n] = by[n] || []).push([x, z]);
    }
    return Object.entries(by).filter(([, a]) => a.length > 6).map(([n, a]) => { a.sort((p, q) => p[0] - q[0]); const m = a[a.length >> 1]; return [n, m[0], m[1]]; });
  });
  console.log('DISTRICTS', JSON.stringify(spots.map(s => s[0])));
  const max = +(process.env.DIST || 9);
  let k = 0;
  for (const [name, x, z] of spots.slice(0, max)) {
    const tag = name.toLowerCase().replace(/[^a-z]+/g, '-');
    const hour = k === 2 || k === 5 ? 21.3 : k === 7 ? 7.4 : 14.8; k++;
    // on foot: next to someone already walking there, looking along the sidewalk the way they're going
    await ev(([x, z, hour]) => { const cb = window.__cb, P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true); cb.Time.hour = hour; P.place(x, z, 0); }, [x, z, hour]);
    await step(2.5);
    const foot = await ev(() => {
      const cb = window.__cb, P = cb.Player;
      const near = cb.Peds.list.filter(p => !p.dead && !p.vehicle && p.state !== 'inside').map(p => [Math.hypot(p.x - P.x, p.z - P.z), p]).sort((a, b) => a[0] - b[0]);
      if (!near.length) return null;
      const p = near[0][1]; P.place(p.x + Math.cos(p.h) * 0.9, p.z - Math.sin(p.h) * 0.9, p.h); cb.CameraRig.yaw = p.h + Math.PI;
      return [+p.x.toFixed(0), +p.z.toFixed(0)];
    });
    await step(1.2);
    if (foot) await shot(`${tag}-foot`);
    // driving: in a car of the street's own kind, where traffic runs, a few seconds down the lane
    const car = await ev(() => {
      const cb = window.__cb, P = cb.Player;
      const near = cb.Vehicles.list.filter(v => !v.isPlayer && v.driver && !v.dead && !v.t.bus && !v.t.moto && !v.t.boat && !v.t.air).map(v => [Math.hypot(v.x - P.x, v.z - P.z), v]).sort((a, b) => a[0] - b[0]);
      if (!near.length) return null;
      const o = near[0][1], T = cb.VTYPES[o.type];
      const v = cb.Vehicles.spawn(o.type, o.x, o.z, o.h, { parked: true, color: o.color });
      o.remove(); cb.Game.enterVehicle(v); cb.CameraRig.yaw = v.h + Math.PI;
      return o.type;
    });
    if (car) {
      for (let i = 0; i < 4; i++) await step(0.5, ['KeyW']);
      await step(0.3);
      await shot(`${tag}-drive`);
      console.log('VIEW', name, 'car', car, 'foot', JSON.stringify(foot));
    }
  }
  await ev(() => { const h = document.getElementById('hud'); if (h) h.style.display = ''; });
  console.log('CHECKS 0/0');
}
