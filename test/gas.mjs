// ---------- V33: gas stations and fuel: the stations, the tank draining, running dry, filling up at a pump, a gas
// can, the mini mart, another driver filling up, the driveways ----------
export async function gas({ ev, shot, step, press }) {
  // (the pumps, the tank and the drivers filling up, at the old traffic numbers: with the busier streets of V55 a
  // car rejoining the avenue can just as well be sitting in a queue, and a driver turning in can find the lane taken)
  await ev(() => { window.__cb.Save.d.settings.crowds = 'normal'; });
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const prompt = () => ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  const cam = async (name, c, l) => {
    await ev(([c, l]) => { const cb = window.__cb; cb.camera.position.set(c[0], c[1], c[2]); cb.camera.lookAt(l[0], l[1], l[2]); cb.camera.updateMatrixWorld(); }, [c, l]);
    await shot(name);
  };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 13; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; });
  // ----- the stations -----
  const S = await ev(() => {
    const cb = window.__cb, C = cb.City;
    return C.stations.map(st => ({ key: st.key, brand: st.brand, cx: st.cx, cz: st.cz, lanes: st.lanes, pumps: st.pumps.map(p => [p.x, p.z]), shop: st.shop ? st.shop.name : null, shopOpen: st.shop ? cb.Shops.open(st.shop) : null, ground: C.blockGround[st.bj * cb.NX + st.bi], mart: st.mart, canopy: st.canopy, bi: st.bi, bj: st.bj, drives: st.drives, sign: st.sign }));
  });
  ok('seven stations (three more in V66\'s neighbourhoods), each with a canopy, four pumps and a mini mart open all hours', S.length === 7 && S.every(s => s.pumps.length === 4 && s.shop === 'MINI MART' && s.shopOpen && s.ground === 9), S.map(s => ({ key: s.key, brand: s.brand, shop: s.shop, g: s.ground })));
  const st = S.find(s => s.key === '8,3') || S[0];
  // the driveways: up from the gutter to the sidewalk
  const ramp = await ev(([st]) => { const cb = window.__cb, d = st.drives[1], z = st.cz; return [d.x1 + 0.5, d.x1 - 0.02, d.x1 - 0.7, d.x1 - 1.39, d.x1 - 3].map(x => +cb.groundHeight(x, z).toFixed(3)); }, [st]);
  ok('the driveways ramp up from the gutter to the sidewalk', ramp[0] === 0 && ramp[1] < 0.01 && ramp[2] > 0.05 && ramp[2] < 0.1 && ramp[3] > 0.14 && ramp[4] === 0.15, ramp);
  // ----- the station by day -----
  await ev(([st]) => { const cb = window.__cb; cb.Player.place(st.canopy.x1 + 16, st.canopy.z1 + 20, -2.3); }, [st]);
  for (let i = 0; i < 6; i++) await step(0.5);
  await cam('station-day', [st.canopy.x1 + 30, 11, st.canopy.z1 + 30], [st.cx, 2.5, st.cz]);
  await cam('station-canopy', [st.cx - 6, 3.2, st.canopy.z1 + 20], [st.cx, 4.5, st.cz]);
  await cam('station-sign', [st.sign.x + 12, 3.5, st.sign.z + 12], [st.sign.x, 6.5, st.sign.z]);
  await cam('station-mart', [st.mart.x0 + 2, 2.2, st.mart.zf + 13], [st.mart.x0 + 7, 2, st.mart.zf]);
  // ----- a car, half a tank: drive it and it drains -----
  const setCar = async (x, z, h, fuel) => ev(([x, z, h, fuel]) => {
    const cb = window.__cb;
    if (cb.Player.vehicle) cb.Game.exitVehicle(true);
    for (const v of [...cb.Vehicles.list]) if (Math.hypot(v.x - x, v.z - z) < 14 && !v.isPlayer) v.remove();
    const v = cb.Vehicles.spawn('sedan', x, z, h);
    cb.Player.place(x - 3, z, h);
    cb.Game.enterVehicle(v);
    v.fuel = fuel;
    window.__v = v;
    return true;
  }, [x, z, h, fuel]);
  // (south down an avenue with nothing in the way)
  const ax = 6 * 80 - 3.2, az = 100;
  await ev(([ax]) => { const cb = window.__cb; for (const v of [...cb.Vehicles.list]) if (Math.abs(v.x - ax) < 8) v.remove(); }, [ax]);
  await setCar(ax, az, 0, 0.5);
  await step(0.5);
  const f0 = await ev(() => +window.__v.fuel.toFixed(5));
  for (let i = 0; i < 12; i++) await step(0.5, ['KeyW']);
  const f1 = await ev(() => { const v = window.__v; return { fuel: +v.fuel.toFixed(5), sp: +v.speed.toFixed(1), z: +v.z.toFixed(0), gauge: document.getElementById('fuelBar').style.width, shown: !document.getElementById('fuelWrap').hidden }; });
  ok('the tank drains as you drive, and the gauge shows it', f1.fuel < f0 && f0 - f1.fuel < 0.05 && f1.shown && f1.gauge === Math.round(f1.fuel * 100) + '%', { f0, f1 });
  await shot('gauge');
  // ----- running dry: it coughs, then dies; the gas pedal does nothing, the brakes still work -----
  await ev(() => { window.__v.fuel = 0.0012; });
  let dead = null, sawBig = false;
  for (let i = 0; i < 12; i++) { await step(0.25, ['KeyW']); dead = await ev(() => { const cb = window.__cb, v = window.__v; return { fuel: v.fuel, sp: +v.speed.toFixed(1), big: cb.HUD.el.big.hidden ? '' : cb.HUD.el.big.textContent }; }); if (/out of gas/i.test(dead.big)) sawBig = true; if (dead.fuel <= 0) break; }
  const s0 = dead.sp;
  for (let i = 0; i < 8; i++) { await step(0.25, ['KeyW']); const b = await ev(() => { const cb = window.__cb; return cb.HUD.el.big.hidden ? '' : cb.HUD.el.big.textContent; }); if (/out of gas/i.test(b)) sawBig = true; }
  const s1 = await ev(() => +window.__v.speed.toFixed(1));
  for (let i = 0; i < 20; i++) await step(0.25, ['KeyS']);
  const s2 = await ev(() => { const v = window.__v; return { sp: +v.speed.toFixed(1), crit: document.getElementById('fuelWrap').classList.contains('crit') }; });
  ok('out of gas: the engine dies, the gas pedal does nothing, the brakes still stop it', dead.fuel <= 0 && sawBig && (s1 < s0 - 0.5 || s0 < 1) && s2.sp < 1 && s2.crit, { dead, s0, s1, s2, sawBig });
  await shot('out-of-gas');
  // ----- a gas can gets it going -----
  await ev(() => { const cb = window.__cb; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.Save.d.gasCans = 1; window.__v.vx = window.__v.vz = 0; });
  await step(0.6);
  const pc = await prompt();
  await press('KeyT');
  for (let i = 0; i < 26; i++) { await step(0.5); const a = await ev(() => !!window.__cb.Acts.cur); if (i > 3 && !a) break; }
  const can = await ev(() => { const cb = window.__cb, v = window.__v; return { fuel: +v.fuel.toFixed(3), cans: cb.Save.d.gasCans, inCar: cb.Player.vehicle === v }; });
  ok('a gas can: poured in, a couple of gallons, back behind the wheel', /gas can/i.test(pc) && can.fuel > 0.1 && can.cans === 0 && can.inCar, { pc, can });
  // ----- at the pump: stop beside it, T, the act, paid, a full tank -----
  const bay = { x: st.pumps[1][0] - 1.4, z: st.lanes[0] };
  await setCar(bay.x, bay.z, -Math.PI / 2, 0.25);
  for (let i = 0; i < 3; i++) await step(0.4);
  const pp = await prompt();
  const cash0 = await ev(() => window.__cb.Save.d.cash);
  await press('KeyT');
  for (let i = 0; i < 4; i++) await step(0.4);
  const mid = await ev(() => { const cb = window.__cb, P = cb.Player, A = cb.Acts.cur; return { act: A ? A.def.name : null, inCar: !!P.vehicle, fuel: +window.__v.fuel.toFixed(3), hose: cb.Fuel.hoses.some(h => h.busy && h.grp.visible), prompt: document.getElementById('prompt').textContent }; });
  await shot('filling-up');
  await ev(() => { const cb = window.__cb, P = cb.Player, v = window.__v; cb.camera.position.set(P.x + Math.cos(v.h) * 3.2 - Math.sin(v.h) * 2.2, 1.8, P.z - Math.sin(v.h) * 3.2 - Math.cos(v.h) * 2.2); cb.camera.lookAt(P.x, 1.0, P.z); cb.camera.updateMatrixWorld(); });
  await shot('filling-close');
  let fin = null;
  for (let i = 0; i < 30; i++) { await step(0.5); fin = await ev(() => { const cb = window.__cb; return { act: !!cb.Acts.cur, inCar: cb.Player.vehicle === window.__v, fuel: +window.__v.fuel.toFixed(3), cash: cb.Save.d.cash }; }); if (!fin.act && fin.inCar) break; }
  const paid = cash0 - fin.cash;
  ok('fill up at a pump: out with the nozzle in, the numbers run, paid, back in with a full tank', /fill up/i.test(pp) && mid.act === 'Filling up' && !mid.inCar && mid.hose && fin.inCar && fin.fuel > 0.98 && paid > 20 && paid < 80, { pp, mid, fin, paid });
  const pf = await prompt();
  ok('a full tank: the pump says so', /full/i.test(pf), { pf });
  // drive off from the pump through the forecourt and out over the driveway
  const out0 = await ev(() => { const v = window.__v; return { x: v.x, y: v.y }; });
  let maxVy = 0;
  for (let i = 0; i < 14; i++) { await step(0.3, ['KeyW']); const s = await ev(() => { const v = window.__v; return { vy: Math.abs(v.vy || 0), x: v.x, y: v.y, hp: v.health }; }); maxVy = Math.max(maxVy, s.vy); }
  const out1 = await ev(() => { const v = window.__v; return { x: +v.x.toFixed(1), y: +v.y.toFixed(2), hp: v.health }; });
  ok('out over the driveway without a jolt', out1.x < out0.x - 20 && maxVy < 2.5, { out0, out1, maxVy: +maxVy.toFixed(2) });
  // ----- the mini mart: in through the door, the coffee bar, the snacks, the gas cans -----
  await ev(([st]) => { const cb = window.__cb; if (cb.Player.vehicle) cb.Game.exitVehicle(true); const s = cb.City.stations.find(x => x.key === st.key).shop; cb.Player.place(s.out.x, s.out.z + 1.2, Math.PI); }, [st]);
  for (let i = 0; i < 6; i++) await step(0.5);
  await ev(([st]) => { const cb = window.__cb, s = cb.City.stations.find(x => x.key === st.key).shop; cb.Player.place(s.inn.x - 0.5, s.inn.z - 1.5, Math.PI); }, [st]);
  for (let i = 0; i < 6; i++) await step(0.5);
  const mart = await ev(([st]) => {
    const cb = window.__cb, s = cb.City.stations.find(x => x.key === st.key).shop, rec = cb.Interiors.built.get(s.id);
    return { inside: cb.Interiors.inside === s, built: !!rec, spots: rec ? rec.spots.map(p => typeof p.text === 'function' ? p.text() : p.text) : [], staff: rec ? rec.peds.filter(p => p.staff).length : 0, standIn: cb.StationsGfx.list.find(L => L.st.key === st.key).standIn.visible };
  }, [st]);
  ok('the mini mart: a real room with a cashier, coffee, snacks and gas cans', mart.inside && mart.built && mart.staff >= 1 && mart.spots.some(t => /coffee/i.test(t)) && mart.spots.some(t => /snack/i.test(t)) && mart.spots.some(t => /gas can/i.test(t)) && !mart.standIn, mart);
  await shot('mart-inside');
  // buy a coffee at the coffee bar
  const coffee = await ev(([st]) => { const cb = window.__cb, s = cb.City.stations.find(x => x.key === st.key).shop, rec = cb.Interiors.built.get(s.id); const sp = rec.spots.find(p => /coffee/i.test(typeof p.text === 'function' ? p.text() : p.text)); cb.Player.place(sp.x, sp.z, 0); return { x: sp.x, z: sp.z, cash: cb.Save.d.cash }; }, [st]);
  await step(0.4);
  const cp = await prompt();
  await press('KeyE'); await step(0.4);
  const cash2 = await ev(() => window.__cb.Save.d.cash);
  ok('buy a coffee', /coffee/i.test(cp) && coffee.cash - cash2 === 2, { cp, paid: coffee.cash - cash2 });
  // ----- another driver fills up -----
  const npc = await ev(([st]) => {
    const cb = window.__cb, S0 = cb.City.stations.find(x => x.key === st.key), ex = (S0.bi + 1) * 80 - 3.2;
    cb.Player.place(S0.canopy.x1 + 9, S0.canopy.z1 + 9, -2.3);
    for (const v of [...cb.Vehicles.list]) if (!v.isPlayer && Math.hypot(v.x - S0.cx, v.z - S0.cz) < 70) v.remove();
    const v = cb.Vehicles.spawn('sedan', ex, S0.cz - 45, 0);
    cb.Traffic.makeTrafficAI(v, [cb.nearestNode(v.x, v.z - 30), cb.nearestNode(v.x, v.z + 40)]); cb.Traffic.reroute(v); v.traffic = true; v.vz = 8;
    cb.Fuel.startNpc(v, S0);
    window.__nv = v;
    return { mode: v.ai && v.ai.mode, n: cb.Fuel.npcs.length };
  }, [st]);
  let n1 = null;
  for (let i = 0; i < 60; i++) { await step(0.5); n1 = await ev(() => { const cb = window.__cb, v = window.__nv, N = v.fuelNpc; return N ? { ph: N.ph, hose: !!N.hose, ped: !!(N.ped && !N.ped.removed), x: +v.x.toFixed(1), z: +v.z.toFixed(1), sp: +v.speed.toFixed(1) } : { ph: null, mode: v.ai && v.ai.mode }; }); if (n1.ph === 'fill' && n1.hose) break; }
  ok('a driver pulls in, stops at a pump, gets out and fills up', n1 && n1.ph === 'fill' && n1.hose && n1.ped, { npc, n1 });
  await ev(() => { const cb = window.__cb, v = window.__nv; cb.camera.position.set(v.x - 7, 2.6, v.z + 8); cb.camera.lookAt(v.x, 1, v.z); cb.camera.updateMatrixWorld(); });
  await shot('npc-filling');
  await ev(() => { const N = window.__nv.fuelNpc; if (N) N.dur = 1; });
  let n2 = null;
  for (let i = 0; i < 70; i++) { await step(0.5); n2 = await ev(() => { const cb = window.__cb, v = window.__nv; return { npc: !!v.fuelNpc, mode: v.ai && v.ai.mode, sp: +v.speed.toFixed(1), x: +v.x.toFixed(1), z: +v.z.toFixed(1), hide: !!v.hideDriver }; }); if (!n2.npc) break; }
  for (let i = 0; i < 6; i++) await step(0.5);
  const n3 = await ev(() => { const v = window.__nv; return { mode: v.ai && v.ai.mode, sp: +v.speed.toFixed(1), x: +v.x.toFixed(1), z: +v.z.toFixed(1), removed: !!v.removed }; });
  ok('and drives back out into traffic', !n2.npc && n3.mode === 'traffic' && (n3.sp > 2 || n3.removed) && !n2.hide, { n2, n3, westAve: st.bi * 80 + 3.2 });
  // ----- by night: the canopy floods the forecourt -----
  await ev(() => { const cb = window.__cb; cb.Time.hour = 22.5; });
  for (let i = 0; i < 6; i++) await step(0.5);
  await cam('station-night', [st.canopy.x1 + 30, 11, st.canopy.z1 + 30], [st.cx, 2.5, st.cz]);
  await cam('station-night-low', [st.cx - 6, 3.2, st.canopy.z1 + 20], [st.cx, 3.5, st.cz]);
  await cam('station-night-mart', [st.mart.x0 + 2, 2.2, st.mart.zf + 13], [st.mart.x0 + 7, 2, st.mart.zf]);
  // ----- the map -----
  const bl = await ev(() => window.__cb.Fuel.blips().map(b => b.name + '|' + b.glyph));
  ok('the stations are on the map', bl.length === 7 && bl.every(s => /gas\|⛽/.test(s)), bl);
  // ----- the rest of the city as it was: the old city's buildings -----
  const fp = await ev(() => {
    const cb = window.__cb, C = cb.City, P = 80;
    let h = 0, n = 0;
    for (const b of C.bldg) { if (b.x0 > 14 * P) continue; n++; h = (h * 31 + Math.round(b.x0 * 10) * 7 + Math.round(b.z1 * 10) * 13 + Math.round(b.h * 10)) % 1000000007; }
    return { n, h };
  });
  console.log('FINGERPRINT', JSON.stringify(fp));
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
