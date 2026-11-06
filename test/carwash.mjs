// ---------- V43: cars that get dirty, and the car wash at the gas stations ----------
export async function carwash({ ev, shot, step, press, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const done = () => console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 13; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.Save.d.cash = 5000; });
  await step(1);
  // ----- the city's cars come dirty, some more than others -----
  const city = await ev(() => {
    const cb = window.__cb, L = cb.Vehicles.list.filter(v => !v.dead && !v.t.air && !v.t.boat && v.dirt !== undefined);
    const dirty = L.filter(v => v.dirt >= 0.4).length, clean = L.filter(v => v.dirt < 0.1).length;
    const hooked = L.filter(v => v.dirt > 0 && v.paintMesh.material._dirtU && v.paintMesh.material._dirtU.value.x > 0).length;
    const wrong = L.filter(v => v.dirt > 0 && v.paintMesh.material !== cb.Vehicles.list[0].paintMesh.material && !v.paintMesh.material._dirtU && v.paintMesh.material.userData.carPaint).length;
    const cops = L.filter(v => v.t.police).map(v => v.dirt);
    return { n: L.length, dirty, clean, hooked, withDirt: L.filter(v => v.dirt > 0).length, wrong, cops };
  });
  ok('the city\'s cars come dirty: some clean, some filthy, each in a dirty copy of its paint', city.n > 10 && city.dirty > 0 && city.clean > 0 && city.hooked >= city.withDirt * 0.9 && city.cops.every(d => d <= 0.2), city);
  // ----- a station with its car wash -----
  const st = await ev(() => { const cb = window.__cb, s = cb.City.stations.find(s => s.wash && s.washGfx); return s && { id: s.id, W: { x0: s.wash.x0, x1: s.wash.x1, z: s.wash.z, stop: s.wash.stop, pay: s.wash.pay }, cx: s.cx, cz: s.cz, lanes: s.lanes }; });
  ok('a car wash at the gas station', !!st, st);
  if (!st) { done(); return; }
  // ----- a sedan, ours, on the forecourt: clean, then filthy, close up -----
  const look = async (name, cpos, at) => { await ev(([p, a]) => { const cam = window.__cb.camera; cam.position.set(p[0], p[1], p[2]); cam.lookAt(a[0], a[1], a[2]); }, [cpos, at]); await shot(name); };
  await ev(([x, z]) => {
    const cb = window.__cb; if (cb.Player.vehicle) cb.Game.exitVehicle(true);
    for (const o of [...cb.Vehicles.list]) if (!o.isPlayer && Math.hypot(o.x - x, o.z - z) < 14) o.remove();
    const v = cb.Vehicles.spawn('sedan', x, z, Math.PI / 2, { color: '#24344f' });
    cb.Game.enterVehicle(v); v.dirt = 0; v.mud = 0;
  }, [st.cx, st.lanes[2]]);
  await step(0.6);
  const Y = 0.15, cz = st.lanes[2];
  await look('clean-side', [st.cx + 0.4, Y + 1.25, cz + 5.2], [st.cx, Y + 0.7, cz]);
  await ev(() => { const v = window.__cb.Player.vehicle; v.dirt = 0.9; v.mud = 0.7; });
  await step(0.2);
  const m1 = await ev(() => { const v = window.__cb.Player.vehicle, m = v.paintMesh.material, t = v.trimMesh.material, g = v.glassMesh.material; return { paint: m._dirtU && [m._dirtU.value.x, m._dirtU.value.y], trim: !!t._dirtU, glass: !!(g._dirtU), ws: !!v.model.ws, rimQ: v._rimQ }; });
  ok('a filthy car: its paint, trim and glass swapped for the dirty copies, the rims repainted', m1.paint && m1.paint[0] === 0.9 && m1.paint[1] === 0.8 && m1.trim && m1.glass && m1.ws && m1.rimQ === 9 * 16 + 4, m1);
  await look('filthy-side', [st.cx + 0.4, Y + 1.25, cz + 5.2], [st.cx, Y + 0.7, cz]);
  await look('filthy-front', [st.cx + 5.2, Y + 1.9, cz + 1.6], [st.cx, Y + 0.95, cz]);
  await look('filthy-rear', [st.cx - 5.0, Y + 1.6, cz - 2.2], [st.cx, Y + 0.8, cz]);
  await ev(() => { const v = window.__cb.Player.vehicle; v.dirt = 0.4; v.mud = 0; });
  await step(0.2);
  await look('dusty-side', [st.cx + 0.4, Y + 1.25, cz + 5.2], [st.cx, Y + 0.7, cz]);
  // ----- driving: the road's grime, the mud off the grass -----
  const road = await ev(() => {
    const cb = window.__cb, v = cb.Player.vehicle;
    // a long straight avenue, nobody on it
    let x = 0, z = 0;
    for (let i = 1; i < 17 && !x; i++) for (let j = 1; j < 9 && !x; j++) { const xx = i * 80 - 2.5, zz = j * 80 + 10; let okR = true; for (let d = 0; d < 240 && okR; d += 4) okR = cb.onRoad(xx, zz + d); if (okR) { x = xx; z = zz; } }
    for (const o of [...cb.Vehicles.list]) if (!o.isPlayer && Math.abs(o.x - x) < 8 && o.z > z - 20 && o.z < z + 260) o.remove();
    v.x = x; v.z = z; v.h = 0; v.vx = 0; v.vz = 16; v.dirt = 0; v.mud = 0; v.fuel = 1;
    return { x, z, km: cb.Save.d.stats.km, road: cb.surfaceAt(x, z + 30) === cb.SURF.road };
  });
  await step(5, ['KeyW']);
  const r1 = await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; return { dirt: v.dirt, mud: v.mud, km: cb.Save.d.stats.km }; });
  const dkm = r1.km - road.km, want = dkm / 55;
  ok('on the road the grime builds slowly: about 1/55 of the way to filthy per km', dkm > 0.05 && Math.abs(r1.dirt - want) < want * 0.35 + 0.0005 && r1.mud === 0, { dkm, want, r1 });
  const grass = await ev(() => {
    const cb = window.__cb, v = cb.Player.vehicle;
    // the grass out past the west edge of town
    v.x = -60; v.z = 300; v.h = Math.PI; v.vx = 0; v.vz = -9; v.dirt = 0; v.mud = 0;
    return { km: cb.Save.d.stats.km };
  });
  await step(4, ['KeyW']);
  const g1 = await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; return { dirt: v.dirt, mud: v.mud, km: cb.Save.d.stats.km, grass: v.surf === cb.SURF.grass }; });
  ok('off the road on the grass, the mud piles on fast', g1.mud > 0.03 && g1.mud > (g1.km - grass.km) / 0.7 * 0.6, { grass, g1 });
  // ----- the rain rinses some of it off, never the last of it -----
  await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; v.vx = v.vz = 0; v.dirt = 0.6; v.mud = 0.3; cb.Weather.force('rain'); });
  await step(12);
  const rain = await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; const r = { dirt: v.dirt, mud: v.mud, rain: cb.Weather.rain }; v.dirt = 0.19; return r; });
  await step(10);
  const rain2 = await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; const r = v.dirt; cb.Weather.force('clear'); return r; });
  ok('a downpour rinses it a little (down to a film it can\'t shift)', rain.dirt < 0.59 && rain.mud < 0.3 && rain2 >= 0.18 - 1e-6 && rain2 < 0.19, { rain, rain2 });
  // ----- to the car wash -----
  // (a fresh car at the pay station; whatever the last one ran into driving out, the police aren't after this one)
  const toPay = (type, color) => ev(([W, type, color]) => {
    const cb = window.__cb, P = cb.Player;
    cb.Police.reset();
    if (P.vehicle) { const o = P.vehicle; cb.Game.exitVehicle(true); o.remove(); }
    for (const o of [...cb.Vehicles.list]) if (!o.isPlayer && o.cx > W.x0 - 3 && o.cx < W.x1 + 14 && Math.abs(o.cz - W.z) < 6) o.remove();
    const T = cb.VTYPES[type], cx = W.x1 + 4, h = -Math.PI / 2;
    const v = cb.Vehicles.spawn(type, cx - Math.sin(h) * T.mo, W.z, h, { color });
    cb.Game.enterVehicle(v); v.vx = v.vz = 0;
    return v.id;
  }, [st.W, type, color]);
  const prompt = () => ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  await toPay('bus', '#f0c020'); await step(0.4);
  const pBus = await prompt();
  await toPay('moto', '#c0392b'); await step(0.4);
  const pMoto = await prompt();
  await toPay('sedan', '#8c1c1f');
  await ev(() => { const v = window.__cb.Player.vehicle; v.dirt = 0.85; v.mud = 0.6; });
  await step(0.5);
  const pCar = await prompt();
  ok('at the pay station: "T Car wash"; a bus is too big, a bike\'s not a car', /Car wash · from \$10/.test(pCar) && /too big/.test(pBus) && /cars only/.test(pMoto), { pCar, pBus, pMoto });
  await shot('paystation');
  await press('KeyT'); await step(0.2);
  const menu = await ev(() => { const cb = window.__cb; return { open: cb.HUD.shopOpen, items: (cb.HUD.shopItems || []).map(i => [i.name, i.price]), sub: document.getElementById('shopSub').textContent }; });
  ok('the menu: basic $10, deluxe $15, ultimate $22, and what state the car\'s in', menu.open && menu.items.length === 3 && menu.items[0][1] === 10 && menu.items[1][1] === 15 && menu.items[2][1] === 22 && /filthy/.test(menu.sub), menu);
  await shot('menu');
  const cash0 = await ev(() => window.__cb.Save.d.cash);
  await press('Digit3'); await step(0.3);
  const r0 = await ev(() => { const cb = window.__cb, R = cb.Wash.run; return R && { ph: R.ph, pkg: R.pkg.id, cash: cb.Save.d.cash, shop: cb.HUD.shopOpen, live: !!R.v.washLive }; });
  ok('the ultimate: paid for, and the car\'s taken in', r0 && r0.ph === 'in' && r0.pkg === 'ultimate' && cash0 - r0.cash === 22 && !r0.shop && r0.live, { cash0, r0 });
  await step(1.6, ['KeyW', 'KeyA']);
  await shot('pulling-in');
  await step(2.2, ['KeyW']);
  const inBay = await ev(([W]) => { const cb = window.__cb, R = cb.Wash.run, v = cb.Player.vehicle; return R && { ph: R.ph, i: R.i, cx: +v.cx.toFixed(2), cz: +v.cz.toFixed(2), h: +v.h.toFixed(3), stop: W.stop, z: W.z, msg: cb.City.stations.find(s => s.wash && s.wash.stop === W.stop).washGfx.state }; }, [st.W]);
  ok('in the bay on the mark, square to it, the controls the wash\'s (holding the gas does nothing)', inBay && inBay.ph === 'wash' && Math.abs(inBay.cx - inBay.stop) < 0.05 && Math.abs(inBay.cz - inBay.z) < 0.05 && Math.abs(inBay.h + Math.PI / 2) < 0.01 && inBay.msg === 2, inBay);
  // pass by pass, with a look at each
  const passAt = (kind, frac) => ev(([kind, frac]) => { const R = window.__cb.Wash.run; return !!(R && R.pass && R.pass.kind === kind && R.pass.t >= R.pass.dur * frac); }, [kind, frac]);
  const until = async (kind, frac, max = 12) => { for (let t = 0; t < max; t += 0.2) { if (await passAt(kind, frac)) return true; await step(0.2); } return false; };
  const snap = () => ev(() => { const cb = window.__cb, R = cb.Wash.run, F = R && R.st.washGfx, L = R && R.v.washLive; return R && { kind: R.pass && R.pass.kind, i: R.i, gx: +F.gx.toFixed(2), zl: +F.zl.toFixed(2), yt: +F.yt.toFixed(2), spin: +F.spin.toFixed(2), uD: L && L.uD.toArray().map(n => +n.toFixed(2)), uW: L && L.uW.toArray().map(n => +n.toFixed(2)), cam: cb.camera.position.toArray().map(n => +n.toFixed(1)) }; });
  await until('tri', 0.45);
  const s1 = await snap();
  await shot('triple-foam');
  await until('tri', 0.85);
  await shot('triple-foam-2');
  await until('brush', 0.4);
  const s2 = await snap();
  await shot('brushes');
  await until('brush', 0.75);
  const s2b = await snap();
  await shot('brushes-2');
  await until('rinse', 0.5);
  const s3 = await snap();
  await shot('rinse');
  await until('wax', 0.5);
  await shot('wax');
  await until('dry', 0.55);
  const s5 = await snap();
  await shot('dryer');
  const T = await ev(() => { const v = window.__cb.Player.vehicle; return { wd: v.t.Wd, top: v.model.top[12] }; });
  ok('the foam goes on behind the arch, the car wet under it', s1 && s1.uD[2] === 1 && s1.uD[3] === 1 && s1.uW[0] > -3 && s1.uW[0] < 3 && s1.uW[3] === 1, s1);
  ok('the brushes press in on the flanks and the top one rides over the car, spinning', s2 && s2.spin > 4 && Math.abs(s2.zl - (T.wd / 2 + 0.42)) < 0.12 && s2.yt > 0.9 && s2.yt < 2.2 && s2b.gx < s2.gx, { s2, s2b, T });
  ok('the rinse takes the foam off behind it, and the grime and the mud are gone underneath', s3 && s3.uW[0] === -99 && s3.uW[1] > -3 && s3.uW[1] < 3 && s3.uD[0] === 0 && s3.uD[1] < 0.2, s3);
  ok('the dryer blows it off behind it', s5 && s5.uW[2] > -3 && s5.uW[2] < 3, s5);
  // ----- done: clean, waxed, wet; drive out -----
  for (let t = 0; t < 8; t += 0.25) { if (await ev(() => !window.__cb.Wash.run)) break; await step(0.25); }
  const fin = await ev((W) => { const cb = window.__cb, v = cb.Player.vehicle, L = v.washLive, st = cb.City.stations.find(s => s.wash && s.wash.stop === W.stop); return { run: !!cb.Wash.run, dirt: v.dirt, mud: v.mud, waxed: cb.Dirt.waxed(v), wet: L ? +L.uD.w.toFixed(2) : null, msg: st && st.washGfx.state, washes: cb.Save.d.stats.washes }; }, st.W);
  ok('out the other side: spotless, waxed for two days, wet, the board says drive out', !fin.run && fin.dirt === 0 && fin.mud === 0 && fin.waxed && fin.wet > 0.2 && fin.msg === 3 && fin.washes >= 1, fin);
  await look('clean-wet', [st.W.x0 + 0.6, 0.15 + 1.2, st.W.z - 2.0], [st.W.stop - 0.6, 0.15 + 0.9, st.W.z + 0.3]);
  const x0 = await ev(() => window.__cb.Player.vehicle.cx);
  await step(3.5, ['KeyW']);
  const out = await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; return { cx: v.cx, asleep: v.asleep, speed: v.speed }; });
  ok('and the controls are yours: it drives out of the exit', x0 - out.cx > 4 && !out.asleep, { x0, out });
  await shot('driving-out');
  // ----- a basic wash on a muddy car: the grime goes, most of the mud stays -----
  await toPay('suv', '#c6c9cd');
  await ev(() => { const v = window.__cb.Player.vehicle; v.dirt = 0.7; v.mud = 0.6; });
  await step(0.4);
  await press('KeyT'); await step(0.1); await press('Digit1'); await step(0.3);
  for (let t = 0; t < 30; t += 0.5) { if (await ev(() => !window.__cb.Wash.run)) break; await step(0.5); }
  const basic = await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; return { run: !!cb.Wash.run, dirt: v.dirt, mud: +v.mud.toFixed(3), waxed: cb.Dirt.waxed(v) }; });
  ok('the basic: the grime\'s gone, the caked mud mostly isn\'t (that\'s the underbody blast), no wax', !basic.run && basic.dirt <= 0.04 && Math.abs(basic.mud - 0.18) < 0.01 && !basic.waxed, basic);
  // ----- E skips -----
  await toPay('compact', '#2f4a3a');
  await ev(() => { const v = window.__cb.Player.vehicle; v.dirt = 0.5; v.mud = 0.4; });
  await step(0.4);
  await press('KeyT'); await step(0.1); await press('Digit2'); await step(4.2);
  await press('KeyE'); await step(1.2);
  const sk = await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; return { run: !!cb.Wash.run, dirt: v.dirt, mud: v.mud, inCar: cb.Player.state === 'car', fade: document.getElementById('fade').style.opacity }; });
  ok('E skips to the end of it (and you stay in the car)', !sk.run && sk.dirt === 0 && sk.mud === 0 && sk.inCar && +sk.fade < 0.5, sk);
  // ----- a respray, and the save -----
  const rs = await ev(() => {
    const cb = window.__cb, v = cb.Player.vehicle; v.dirt = 0.6; v.mud = 0.3; v.respray();
    const a = { dirt: v.dirt, mud: v.mud };
    v.dirt = 0.55; v.mud = 0.25; v.waxTill = cb.Dirt.hours() + 10;
    const c = {}; cb.Dirt.store(v, c);
    const v2 = cb.Vehicles.spawn('sedan', v.x + 30, v.z, 0); cb.Dirt.load(v2, c);
    const b = { dirt: v2.dirt, mud: v2.mud, waxed: cb.Dirt.waxed(v2) }; v2.remove();
    return { a, c, b };
  });
  ok('a respray goes on a clean car; your own cars keep their dirt in the save', rs.a.dirt === 0 && rs.a.mud === 0 && rs.b.dirt === 0.55 && rs.b.mud === 0.25 && rs.b.waxed, rs);
  // ----- traffic, as it comes -----
  // ----- traffic, as it comes: the dirtiest cars near you, side by side -----
  const near = await ev(() => {
    const cb = window.__cb; const v = cb.Player.vehicle; cb.Game.exitVehicle(true); v.remove();
    const L = cb.Vehicles.list.filter(o => !o.dead && !o.t.air && !o.t.boat && !o.isPlayer && o.dirt >= 0.4 && !o.t.police).slice(0, 1);
    const o = L[0]; if (!o) return null;
    cb.Player.place(o.x + 5, o.z + 5, 0);
    return { x: o.cx, z: o.cz, h: o.h, dirt: o.dirt, mud: o.mud, type: o.type };
  });
  if (near) {
    await step(0.3);
    await ev(() => { const cb = window.__cb; for (const o of cb.Vehicles.list) if (o.ai) o.asleep = true; });
    await look('traffic-dirty', [near.x + Math.sin(near.h + 1.2) * 5.5, 0.15 + 1.6, near.z + Math.cos(near.h + 1.2) * 5.5], [near.x, 0.15 + 0.8, near.z]);
    console.log('traffic car', JSON.stringify(near));
  }
  done();
}
