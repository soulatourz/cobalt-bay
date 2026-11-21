// ---------- V126: two of you - Cass at your side, switching (side by side, in the car, apart), tyres in a chase, the hold-up, down ----------
// node test/play.mjs duo
export async function duo({ ev, shot, step, press, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 13; cb.Time.speed = 0; cb.Weather.force('clear'); delete cb.Save.d.duo; cb.Duo.reset(); cb.Save.d.cash = 500; cb.Save.d.marked = 0; cb.Arsenal.give('pistol', 120); });
  const P0 = [3 * 80 + 40, 4 * 80 + 9.2];
  await tp(P0[0], P0[1], Math.PI / 2); await step(0.5);
  const st = () => ev(() => { const cb = window.__cb, D = cb.Duo, P = cb.Player, g = D.p, v = P.vehicle;
    return { me: D.me(), mode: D.S().mode, fem: !!P.look.fem, cash: cb.Save.d.cash, g: g && !g.removed ? { d: +Math.hypot(g.x - P.x, g.z - P.z).toFixed(1), fem: !!g.look.fem, gun: !!g.gunType } : null, pax: v ? v.paxLook === D.other().look : null, gunner: v && v.gunner ? { mine: !!v.gunner.mine, aim: +v.gunner.aimW.toFixed(2) } : null, P: [+P.x.toFixed(1), +P.z.toFixed(1)] }; });

  // 1. call Cass: they walk up and stay at your side
  await ev(() => window.__cb.Duo.call());
  for (let i = 0; i < 8; i++) { await step(1); const s = await st(); if (s.g && s.g.d < 3) break; }
  let s = await st();
  ok('called: Cass walks up to you (the other sex to you at first)', s.g && s.g.d < 3.2 && s.g.fem !== s.fem && s.mode === 'follow', s);
  await step(2.5, ['KeyW']);
  s = await st();
  ok('walk on: Cass keeps up at your side', s.g && s.g.d < 3.5, s);
  await shot('side-by-side');

  // 2. O side by side: you're Cass, Ash is beside you; each with their own cash
  const before = s;
  await press('KeyO'); await step(1);
  s = await st();
  ok('O: you\'re Cass now (their look, their cash), Ash at your side', s.me === 'Cass' && s.fem !== before.fem && s.cash === 150 && s.g && s.g.fem === before.fem && s.g.d < 3.5, { before, s });
  await press('KeyO'); await step(1);
  s = await st();
  ok('O again: back to Ash, the $500 still in their pocket', s.me === 'Ash' && s.fem === before.fem && s.cash === 500, s);

  // 3. a car: Cass gets in beside you; O hands over the wheel
  await ev(() => { const cb = window.__cb, P = cb.Player; const v = cb.Vehicles.spawn('sedan', P.x + 4, P.z, Math.PI / 2, { exactType: true }); v.sec = 'modern'; v.locked = false; window.__dv = v; cb.Game.enterVehicle(v); });
  await step(1.5);
  s = await st();
  ok('in a car: Cass in the seat beside you', s.pax === true && !s.g, s);
  await press('KeyO'); await step(0.5);
  s = await st();
  ok('O in the car: Cass takes the wheel, Ash beside them', s.me === 'Cass' && s.pax === true, s);
  await press('KeyO'); await step(0.3);

  // 4. a chase: Cass leans out and goes for the pursuers' tyres
  await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; const u = cb.Vehicles.spawn('police', v.x - Math.sin(v.h) * 14, v.z - Math.cos(v.h) * 14, v.h, { exactType: true }); cb.Police.makePursuit(u); u.ai.hold = 60; u.throttle = 0; window.__pu = u; cb.Police.addHeat(2, 2); });
  let best = null;
  for (let i = 0; i < 8; i++) { await step(0.5); const g = (await st()).gunner; if (g && (!best || g.aim > best.aim)) best = g; }
  await shot('tyres');
  const flats = await ev(() => { const u = window.__pu, W = u.wear; return W ? W.leak.filter((l, i) => l > 0 || W.pr[i] < 0.9).length : 0; });
  ok('a chase: Cass leans out of the window at the police car', best && best.mine && best.aim > 0.6, best);
  ok('and gets a tyre (or more)', flats >= 1, { flats, crim: await ev(() => window.__cb.Save.d.crim) });
  await ev(() => { const cb = window.__cb; cb.Police.reset(); if (window.__pu) window.__pu.remove(); });
  await ev(() => window.__cb.Game.exitVehicle(true)); await step(2);
  s = await st();
  ok('out of the car: out with you', s.g && s.g.d < 6 && s.pax === null, s);

  // 5. wait here; walk off; O cuts across to them (and the one you were waits)
  await ev(() => window.__cb.Duo.wait()); await step(0.3);
  const waitAt = await ev(() => { const w = window.__cb.Duo.S().wait; return [w.x, w.z]; });
  await tp(P0[0] + 90, P0[1], Math.PI / 2); await step(1);
  await press('KeyO'); await step(1.6);
  s = await st();
  const w2 = await ev(() => { const S = window.__cb.Duo.S(); return S.wait ? [+S.wait.x.toFixed(0), +S.wait.z.toFixed(0)] : null; });
  ok('apart: O cuts across to Cass where they waited; Ash waits where you left them', s.me === 'Cass' && Math.hypot(s.P[0] - waitAt[0], s.P[1] - waitAt[1]) < 3 && w2 && Math.abs(w2[0] - (P0[0] + 90)) < 3, { s, waitAt, w2 });
  await press('KeyO'); await step(1.6);
  s = await st();
  ok('and back to Ash', s.me === 'Ash', s);

  // 6. a hold-up with Cass: nobody calls, and the safe opens faster
  await ev(() => window.__cb.Duo.call()); await step(1);
  const sh = await ev(() => { const cb = window.__cb, P = cb.Player; const s = cb.Shops.list.filter(s => s.kind === 'store' && s.D > 6 && (s.ru1 - s.ru0) > 4.6 && cb.Shops.open(s, 13) && !/PAWN|HARDWARE|LAUNDROMAT/.test(s.name || '')).sort((a, b) => Math.hypot(a.door.x - P.x, a.door.z - P.z) - Math.hypot(b.door.x - P.x, b.door.z - P.z))[0]; return { id: s.id, x: s.out.x, z: s.out.z, face: s.face }; });
  await tp(sh.x, sh.z, sh.face); await step(1.5); await step(1.3, ['KeyW']); await step(0.6);
  const ready = await ev((id) => {
    const cb = window.__cb, rec = cb.Interiors.built.get(id), P = cb.Player;
    for (const p of cb.Peds.list.slice()) if (p.cop) p.remove();
    const c = rec && rec.peds.find(p => p.staff && p.staff !== 'guard' && !p.dead);
    if (!c) return null;
    // (between them and the door, inside the shop)
    { const s = cb.Shops.list[id] || cb.Interiors.inside, ex = s.door.x - c.x, ez = s.door.z - c.z, el = Math.hypot(ex, ez) || 1, k = Math.min(2.6, el * 0.55); P.x = c.x + ex / el * k; P.z = c.z + ez / el * k; }
    let yaw = Math.atan2(-(c.x - P.x), -(c.z - P.z));
    for (let k = 0; k < 4; k++) { const ox = P.x + Math.cos(yaw) * 0.68, oz = P.z - Math.sin(yaw) * 0.68; yaw = Math.atan2(-(c.x - ox), -(c.z - oz)); }
    cb.CameraRig.yaw = yaw; cb.CameraRig.pitch = 0.08; P.h = yaw + Math.PI;
    cb.Brain.calls.length = 0; cb.Mask.set(true, true);
    return { staff: c.staff, crew: cb.Duo.withYou() };
  }, sh.id);
  await step(3, ['KeyK']);
  await ev(() => { const J = window.__cb.StoreRob.job; if (J) J.alarm = 40; });
  await step(3, ['KeyK']);
  const hold = await ev(() => { const cb = window.__cb, J = cb.StoreRob.job, g = cb.Duo.p; return { ready: null, job: !!J, safe: J ? +J.safe.toFixed(1) : null, calls: cb.Brain.calls.filter(C => C.crime === 'holdup').length, other: cb.Brain.calls.map(C => C.crime), heat: cb.Police.heatLevel, gGun: !!(g && g.gunType) }; });
  hold.ready = ready;
  await shot('hold-up-crew');
  ok('a hold-up with Cass: they hold the room (gun out), nobody calls, the safe goes quicker', ready && ready.crew && hold.job && hold.gGun && hold.calls === 0 && hold.heat === 0 && hold.safe > 3.6, hold);
  await ev(() => { const cb = window.__cb; cb.StoreRob.job = null; cb.Police.reset(); cb.Mask.set(false, true); });
  await step(1, ['KeyS']);

  // 7. down: to the hospital for six hours, and no switching to them
  await ev(() => { const g = window.__cb.Duo.p; if (g) g.dead = true; });
  await step(0.5);
  const dn = await ev(() => { const cb = window.__cb, D = cb.Duo; return { mode: D.S().mode, down: D.down(), why: D.canSwitch() }; });
  ok('down: the ambulance takes Cass; no switching till they\'re out', dn.mode === 'home' && dn.down && /hospital/.test(dn.why || ''), dn);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
