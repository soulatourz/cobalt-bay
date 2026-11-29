// ---------- V209: motel rooms ----------
// node test/play.mjs motelview
export async function motelview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; window.__bigs = []; cb.HUD.toast = (t) => window.__toasts.push(t); const ob = cb.HUD.big.bind(cb.HUD); cb.HUD.big = (a, b, c) => { window.__bigs.push(a + ' | ' + b); ob(a, b, c); }; cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 11; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999; cb.Hitch.t = 1e9; cb.IceCream.t = 1e9; cb.Save.d.cash = 2000;
    window.__writes = 0; const ow = cb.Save.write.bind(cb.Save); cb.Save.write = () => { window.__writes++; ow(); };
    // (a camera of the test's own, put back after each picture)
    window.__cam = (x, y, z, lx, ly, lz) => { cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(x, y, z); C.lookAt(lx, ly, lz); C.updateMatrixWorld(); }; };
    window.__camOff = () => { if (cb.CameraRig._u) cb.CameraRig.update = cb.CameraRig._u; };
    // (a spot in front of motel i: u along the street, v in from the sidewalk)
    window.__at = (i, u, v) => cb.Motels.W(cb.Motels.list[i], u, v);
    // (the HUD off for the pictures of the place)
    window.__hud = on => { const h = document.getElementById('hud'); if (h) h.style.display = on ? '' : 'none'; };
    // (come up on motel i from well off, so its cars are parked out of sight, then stand in front of it)
    window.__far = i => { const M = cb.Motels.list[i], [x, z] = window.__at(i, M.Wd / 2, -140); cb.Player.place(x, z, 0); };
    window.__front = i => { const M = cb.Motels.list[i], [px, pz] = window.__at(i, M.Wd / 2, -9), [cx, cz] = window.__at(i, M.Wd * 0.5 - 4, -15), [lx, lz] = window.__at(i, M.Wd * 0.5, 12); cb.Player.place(px, pz, 0); window.__cam(cx, M.y + 6.5, cz, lx, M.y + 2.6, lz); };
  });
  // ---------- where they are ----------
  const a = await ev(() => {
    const cb = window.__cb, Mo = cb.Motels, out = [];
    for (const M of Mo.list) {
      const A = M.area, pts = [];
      for (let x = A.x0 + 0.5; x < A.x1; x += 1.5) for (let z = A.z0 + 0.5; z < A.z1; z += 1.5) pts.push([x, z]);
      const road = pts.filter(([x, z]) => cb.onRoad(x, z)).length, flat = pts.every(([x, z]) => Math.abs(cb.groundHeight(x, z) - M.y) < 0.06);
      const [rx, rz] = Mo.W(M, (5.2 + M.s1) / 2, 19.7), [ox, oz] = Mo.W(M, M.of0 + 3.5, 11.1);
      const [ux, uz] = Mo.W(M, (5.2 + M.s1) / 2, 15), [sx, sz] = Mo.W(M, 2.8, 14.9);
      out.push({ id: M.id, name: M.name, n: M.n, at: [Math.round(M.x), Math.round(M.z)], d: cb.districtAt(M.x, M.z), hood: cb.districtName(M.x, M.z), road, pts: pts.length, flat,
        solidRooms: !cb.pointFree(rx, rz, 0.4), solidOffice: !cb.pointFree(ox, oz, 0.3), walkway: +(cb.floorAt(ux, uz, M.y + 3.0) - M.y).toFixed(2), stairs: +(cb.floorAt(sx, sz, M.y + 2) - M.y).toFixed(2) });
    }
    let sep = 1e9; for (let i = 0; i < Mo.list.length; i++) for (let j = i + 1; j < Mo.list.length; j++) sep = Math.min(sep, Math.hypot(Mo.list[i].x - Mo.list[j].x, Mo.list[i].z - Mo.list[j].z));
    const mb = cb.Missions.blips().filter(b => Mo.list.some(M => b.name === M.name)).length;
    return { n: Mo.list.length, cands: Mo.cands, sep: Math.round(sep), out, blips: Mo.blips().length, mb };
  });
  ok('two or three motels, each in a cheap district, far apart, on flat ground, nowhere on a road', a.n >= 2 && a.n <= 3 && a.out.every(o => /[LIK]/.test(o.d) && o.road === 0 && o.flat) && a.sep > 400, a);
  ok('solid (the rooms, the office), the walkway upstairs and the stairs walkable', a.out.every(o => o.solidRooms && o.solidOffice && Math.abs(o.walkway - 3) < 0.05 && o.stairs > 0.5 && o.stairs < 2.9), a.out.map(o => [o.id, o.solidRooms, o.solidOffice, o.walkway, o.stairs]));
  ok('on the map: each motel a blip (a bed)', a.blips === a.n && a.mb === a.n, { blips: a.blips, mb: a.mb });
  // ---------- the clerk and the cars: come from a way off ----------
  await ev(() => { const cb = window.__cb, [x, z] = window.__at(0, 12, -140); cb.Player.place(x, z, 0); });
  await step(1.2);
  await ev(() => { const cb = window.__cb, [x, z] = window.__at(0, 12, -12); cb.Player.place(x, z, 0); });
  await step(1.2);
  const b = await ev(() => { const cb = window.__cb, M = cb.Motels.list[0]; return { clerk: !!(M.clerk && !M.clerk.removed), cars: M.stalls.filter(s => s.car && !s.car.removed).length }; });
  ok('someone at the office desk, a couple of cars in the lot', b.clerk && b.cars >= 2, b);
  // ---------- by day ----------
  await ev(() => window.__hud(false));
  for (let i = 0; i < a.n; i++) {
    await ev(([i]) => window.__far(i), [i]); await step(1.2);
    await ev(([i]) => window.__front(i), [i]); await step(1.2); await shot(`motel-${i}-day`);
  }
  // the walkway by day, close up
  await ev(() => { const cb = window.__cb, M = cb.Motels.list[0], [cx, cz] = window.__at(0, 1.5, 9), [lx, lz] = window.__at(0, 9, 15.5); window.__cam(cx, M.y + 2.4, cz, lx, M.y + 1.8, lz); });
  await step(0.6); await shot('motel-walkway-day');
  await ev(() => { window.__camOff(); window.__hud(true); });
  // ---------- renting at the office window ----------
  const c = await ev(() => {
    const cb = window.__cb, Mo = cb.Motels, M = Mo.list[0], [x, z] = Mo.W(M, M.win.u, M.win.v);
    cb.Player.place(x, z, Math.atan2(-M.fx, -M.fz));
    const pr = Mo.promptE(k => k), r = Mo.interact(), items = cb.HUD.shopItems.map(i => [i.name, i.price]);
    const c0 = cb.Money.total(), w0 = window.__writes; cb.HUD.buy(cb.HUD.shopItems[0]);
    const R = cb.Save.d.motels && cb.Save.d.motels.rooms[M.id];
    return { pr, r, items, paid: Math.round(c0 - cb.Money.total()), wrote: window.__writes - w0, room: R && R.n, hrs: R && +(R.until - Mo.now()).toFixed(1), blip: Mo.blips()[0], shop: cb.HUD.shopOpen, big: window.__bigs.slice(-1)[0] };
  });
  ok('E at the office window: a night ($60) or a week ($300); a night paid for, saved, the room on the map like a safehouse', /rent a room/.test(c.pr || '') && c.r && c.items.length === 2 && c.items[0][1] === 60 && c.items[1][1] === 300 && c.paid === 60 && c.wrote >= 1 && c.room >= 1 && c.hrs > 6 && c.hrs <= 30 && c.blip.house && /room/.test(c.blip.name) && !c.shop, c);
  // ---------- sleeping ----------
  await ev(() => { const cb = window.__cb, Mo = cb.Motels, M = Mo.list[0], r = Mo.room(M), D = Mo.door(M, r.n); cb.Time.hour = 23; cb.Player.health = 35; cb.Player.place(D.ox, D.oz, Math.atan2(-M.fx, -M.fz)); window.__day0 = cb.Save.d.day || 0; window.__w0 = window.__writes; });
  await step(0.3);
  const d0 = await ev(() => {
    const cb = window.__cb, Mo = cb.Motels, pr = Mo.promptE(k => k), r = Mo.interact(), items = cb.HUD.shopItems.map(i => i.name);
    cb.HUD.buy(cb.HUD.shopItems.find(i => i.id === 'sleep'));
    return { pr, r, items, act: !!cb.Acts.cur };
  });
  await step(1.6);
  await shot('motel-inside');
  await step(4);
  const d = await ev(() => { const cb = window.__cb, P = cb.Player; return { hour: +cb.Time.hour.toFixed(2), day: (cb.Save.d.day || 0) - window.__day0, hp: P.health, max: P.maxHealth, wrote: window.__writes - window.__w0, act: !!cb.Acts.cur, st: P.state, big: window.__bigs.slice(-1)[0], nights: cb.Save.d.motels.nights }; });
  ok('E at your door, Sleep: a dip to black, the next morning, health back to full, the game saved', /Room \d/.test(d0.pr || '') && d0.r && d0.items.includes('Sleep') && d0.act && Math.abs(d.hour - 8.5) < 0.05 && d.day === 1 && d.hp === d.max && d.wrote >= 1 && !d.act && d.st === 'foot' && /Slept/.test(d.big || '') && d.nights === 1, { d0, d });
  // ---------- changing clothes ----------
  const e = await ev(() => {
    const cb = window.__cb, Mo = cb.Motels, was = cb.Save.d.home.outfit;
    Mo.interact(); cb.HUD.buy(cb.HUD.shopItems.find(i => i.id === 'clothes'));
    const items = cb.HUD.shopItems.map(i => i.name), it = cb.HUD.shopItems.find(i => i.name === 'Night out');
    cb.HUD.buy(it); const now = cb.Save.d.home.outfit, jacket = cb.Player.look.jacket; cb.HUD.closeShop();
    return { was, items, now, jacket, toast: window.__toasts.slice(-1)[0] };
  });
  ok('Change clothes: the outfits from home, and one put on', e.items.includes('Tailored suit') && e.items.includes('Night out') && e.now === 3 && e.was !== 3 && e.jacket && /Night out/.test(e.toast || ''), e);
  // ---------- lying low ----------
  const low = async (lvl, seen) => {
    await ev(([lvl, seen]) => { const cb = window.__cb, Pl = cb.Police; Pl.reset(); window.__bigs.length = 0; Pl.setHeat(lvl); if (!seen) { Pl.seen = false; Pl.saw = false; Pl.grace = 0; } }, [lvl, seen]);
    const s0 = await ev(() => { const cb = window.__cb, Mo = cb.Motels; return { pr: Mo.promptE(k => k), r: Mo.interact(), act: !!cb.Acts.cur, lbl: cb.Acts.cur && cb.Acts.cur.def.steps[0].label }; });
    await step(seen || lvl >= 3 ? 3.2 : 6.4);
    const s1 = await ev(() => { const cb = window.__cb; return { heat: cb.Police.heatLevel, big: window.__bigs.slice(-1)[0], act: !!cb.Acts.cur, st: cb.Player.state }; });
    return { s0, s1 };
  };
  const l2 = await low(2, false);
  ok('two bars, nobody saw you go in: duck in and lie low, and they lose you', /lie low/.test(l2.s0.pr || '') && l2.s0.act && l2.s0.lbl === 'Lying low' && l2.s1.heat === 0 && /Laid low/.test(l2.s1.big || '') && !l2.s1.act, l2);
  const l1 = await low(1, true);
  ok('one bar but they saw you go in: they\'re at the door', l1.s0.act && l1.s1.heat === 1 && /at the door/.test(l1.s1.big || '') && /saw you/.test(l1.s1.big || '') && !l1.s1.act, l1);
  const l3 = await low(3, false);
  ok('three bars: they\'re at the door, unseen or not', l3.s0.act && l3.s1.heat === 3 && /at the door/.test(l3.s1.big || '') && !l3.s1.act, l3);
  await ev(() => window.__cb.Police.reset());
  // ---------- checkout ----------
  const f = await ev(() => { const cb = window.__cb, Mo = cb.Motels, M = Mo.list[0], R = cb.Save.d.motels.rooms[M.id]; R.until = Mo.now() - 0.01; return true; });
  await step(1);
  const f2 = await ev(() => { const cb = window.__cb, Mo = cb.Motels, M = Mo.list[0]; return { gone: !cb.Save.d.motels.rooms[M.id], blip: Mo.blips()[0], toast: window.__toasts.slice(-1)[0], pr: Mo.promptE(k => k) }; });
  ok('checkout time: the room is gone, the blip a motel again', f && f2.gone && f2.blip.bed && !f2.blip.house && /Checkout/.test(f2.toast || '') && !/Room/.test(f2.pr || ''), f2);
  // ---------- by night: the neon ----------
  await ev(() => { const cb = window.__cb; cb.Time.hour = 22.5; });
  await step(1);
  const n = await ev(() => { const cb = window.__cb, Mt = cb.Motels.mats; return { lamp: +(cb.World.lampOn || 0).toFixed(2), neon: +Mt.neon.color.r.toFixed(2), sign: +Mt.signs[0].emissiveIntensity.toFixed(2), sprites: Mt.sprites.filter(s => s.visible && s.material.opacity > 0.2).length, all: Mt.sprites.length, pools: cb.Motels.list[0].pools.every(p => p.visible) }; });
  ok('at night the neon is on: the tubes bright, the signs lit, the glow round them and the light on the ground', n.lamp > 0.9 && n.neon > 2.2 && n.sign > 1.8 && n.sprites > n.all * 0.7 && n.pools, n);
  await ev(() => window.__hud(false));
  for (let i = a.n - 1; i >= 0; i--) {
    await ev(([i]) => window.__far(i), [i]); await step(1.2);
    await ev(([i]) => window.__front(i), [i]); await step(1.2); await shot(`motel-${i}-night`);
    // the sign by the road, from the sidewalk
    await ev(([i]) => { const cb = window.__cb, M = cb.Motels.list[i], [cx, cz] = window.__at(i, M.sign.u + 15, -2.5), [lx, lz] = window.__at(i, M.sign.u, 2.9); window.__cam(cx, M.y + 2.0, cz, lx, M.y + 6.4, lz); }, [i]);
    await step(0.4); await shot(`motel-${i}-sign-night`);
  }
  // the office window at night, close up (the clerk behind the counter)
  await ev(() => { const cb = window.__cb, M = cb.Motels.list[0], [cx, cz] = window.__at(0, M.win.u - 2.2, M.win.v - 4.8), [lx, lz] = window.__at(0, M.win.u + 0.4, 11.5); window.__cam(cx, M.y + 1.9, cz, lx, M.y + 1.4, lz); });
  await step(0.6);
  const ck = await ev(() => { const M = window.__cb.Motels.list[0]; return !!(M.clerk && !M.clerk.removed); });
  await shot('motel-office-night');
  await ev(() => { window.__camOff(); window.__hud(true); });
  ok('the office at night: the clerk still at the desk', ck, ck);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
