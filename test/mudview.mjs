// ---------- V208: the Mud Pit ----------
// node test/play.mjs mudview
export async function mudview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; window.__bigs = []; cb.HUD.toast = (t) => window.__toasts.push(t); const ob = cb.HUD.big.bind(cb.HUD); cb.HUD.big = (a, b, c) => { window.__bigs.push(a + ' | ' + b); ob(a, b, c); }; cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 12; cb.Save.d.day = 2; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999; cb.Hitch.t = 1e9; cb.IceCream.t = 1e9; cb.RoadRage.ambT = 1e9; cb.Save.d.cash = 5000;
  });
  const a = await ev(() => { const cb = window.__cb, M = cb.MudPit, s = M.site; return { site: s && [s.x, s.z], dist: s && cb.districtName(s.x, s.z), mud: s && cb.surfaceAt(s.x, s.z) === cb.SURF.mud, edge: s && cb.surfaceAt(s.x + 40, s.z) !== cb.SURF.mud, blip: M.blips().length, medals: M.medals, club: M.clubOn() }; });
  ok('out west, an oval of deep mud with four flags round it, on the map', a.site && a.mud && a.edge && a.blip === 1 && a.medals[3] > 5 && !a.club, a);
  // in the mud: a road car crawls and spins, a lifted truck on big tyres goes through
  const drive = async (type, mods) => {
    await ev(([type, mods]) => {
      const cb = window.__cb, s = cb.MudPit.site;
      if (cb.Player.vehicle) { const o = cb.Player.vehicle; cb.Game.exitVehicle(true); o.remove(); }
      const x = s.x - 18, z = s.z; cb.Player.place(x, z + 3, 0);
      const v = cb.Vehicles.spawn(type, x, z, Math.PI / 2); if (mods) cb.Mods.apply(v, mods); cb.Game.enterVehicle(v); v.mud = 0; window.__mv = v; window.__x0 = x;
    }, [type, mods]);
    await step(0.6);
    await ev(() => { const v = window.__mv; v.x = window.__x0; v.vx = v.vz = 0; v.h = Math.PI / 2; });
    let spin = 0;
    for (let k = 0; k < 8; k++) { await step(0.5, ['KeyW']); spin += await ev(() => window.__mv.wheelspin ? 1 : 0); }
    return ev(([spin]) => { const v = window.__mv; return { d: +(v.x - window.__x0).toFixed(1), sp: +v.speed.toFixed(1), spin, mud: +(v.mud || 0).toFixed(2), surf: v.surf && v.surf.mud }; }, [spin]);
  };
  const road = await drive('sedan', null);
  const lift = await drive('pickup', { tyre: 'offroad', stance: 5, rim: 'beadlock' });
  ok('in the mud a road car crawls and spins its wheels; a lifted truck on big tyres gets through; both come out muddy', road.surf && lift.surf && lift.d > road.d * 1.4 && road.mud > 0.04 && lift.mud > 0.04, { road, lift });
  // the club on a Saturday
  await ev(() => { const cb = window.__cb, s = cb.MudPit.site; cb.Save.d.day = 5; if (cb.Player.vehicle) { const o = cb.Player.vehicle; cb.Game.exitVehicle(true); o.remove(); } cb.Player.place(s.x - 50, s.z, 0); });
  await step(1);
  for (let k = 0; k < 10; k++) await step(0.5);
  const c = await ev(() => { const cb = window.__cb, M = cb.MudPit; return { club: M.clubOn(), built: M.built, crowd: M.crowd.filter(p => !p.removed).length, trucks: M.trucks.length, lifted: M.trucks.every(v => v.mods && v.mods.stance >= 4), moving: M.trucks.filter(v => v.speed > 2).length, inMud: M.trucks.filter(v => M.at(v.x, v.z)).length }; });
  ok('Saturday: the Mud Club, a crowd up on the banks and lifted trucks churning round the pit', c.club && c.built && c.crowd >= 12 && c.trucks === 3 && c.lifted && c.moving >= 2 && c.inMud >= 2, c);
  await ev(() => { const cb = window.__cb, s = cb.MudPit.site; cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(s.x - 30, cb.groundHeight(s.x - 30, s.z + 17) + 3.2, s.z + 17); C.lookAt(s.x + 4, cb.groundHeight(s.x, s.z) + 0.8, s.z - 2); C.updateMatrixWorld(); }; });
  await step(0.05); await shot('mud-club');
  await ev(() => { const cb = window.__cb; if (cb.CameraRig._u) cb.CameraRig.update = cb.CameraRig._u; });
  // a run: two laps round the flags
  await ev(() => { const cb = window.__cb, s = cb.MudPit.site, q = s.cps[0]; const x = q.px + Math.cos(q.a) * 4, z = q.pz + Math.sin(q.a) * 4; cb.Player.place(x, z + 2, 0); const v = cb.Vehicles.spawn('pickup', x, z, Math.atan2(s.x - x, s.z - z)); cb.Mods.apply(v, { tyre: 'offroad', stance: 5 }); cb.Game.enterVehicle(v); window.__rv = v; });
  await step(1);
  const d0 = await ev(() => { const cb = window.__cb, M = cb.MudPit, c0 = cb.Save.d.cash, pr = M.prompt(k => k), r = M.tryT(); return { pr, r, paid: c0 - cb.Save.d.cash, run: !!M.run }; });
  await step(3.5);
  const put = async (i) => ev(([i]) => { const cb = window.__cb, s = cb.MudPit.site, q = s.cps[i % 4], v = window.__rv, x = s.x + Math.cos(q.a) * 30 * 0.62, z = s.z + Math.sin(q.a) * 19 * 0.62; v.x = x; v.z = z; v.y = cb.groundHeight(x, z); v.vx = v.vz = 0; }, [i]);
  for (let i = 1; i <= 8; i++) { await put(i); await step(0.4); }
  const d = await ev(() => { const cb = window.__cb, M = cb.MudPit; return { run: !!M.run, big: window.__bigs.slice(-1)[0], S: JSON.parse(JSON.stringify(M.S())), cash: cb.Save.d.cash }; });
  ok('T at the chequered flag: $50, a countdown, two laps round the four flags against the clock: gold, paid, your best kept', /Mud run/.test(d0.pr || '') && d0.r && d0.paid === 50 && !d.run && /Gold/.test(d.big || '') && d.S.medals === 3 && d.S.best > 0, { d0, d });
  // bogged down
  await ev(() => { const cb = window.__cb, s = cb.MudPit.site, q = s.cps[0], v = window.__rv, x = q.px + Math.cos(q.a) * 4, z = q.pz + Math.sin(q.a) * 4; v.x = x; v.z = z; v.vx = v.vz = 0; cb.MudPit.near = true; cb.MudPit.tryT(); });
  await step(3.5);
  await ev(() => { const cb = window.__cb, s = cb.MudPit.site, v = window.__rv; v.x = s.x; v.z = s.z; v.y = cb.groundHeight(s.x, s.z); v.vx = v.vz = 0; });
  for (let k = 0; k < 14; k++) await step(0.5);
  const e = await ev(() => { const cb = window.__cb, M = cb.MudPit, v = window.__rv; return { run: !!M.run, toast: window.__toasts.slice(-1)[0], out: !M.at(v.x, v.z) }; });
  ok('sit still in the mud and you\'re bogged down: the run\'s over and they drag you out', !e.run && /Bogged down/.test(e.toast || '') && e.out, e);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
