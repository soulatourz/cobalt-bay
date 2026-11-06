// ---------- V44: parking, meters, tickets, the tow truck and the impound lot ----------
export async function parking({ ev, shot, step, press, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const done = () => console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 13; cb.Time.speed = 0; cb.Save.d.day = 1; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.Save.d.cash = 0; cb.Save.d.bank = 5000; cb.Save.d.impound = []; });
  await step(0.5);
  // ----- where the zones are -----
  const Z = await ev(() => {
    const cb = window.__cb, P = 80, HR = 7, PK = cb.Parking;
    // a point in the curb lane beside a thing on the sidewalk, lined up with the road
    const curbBy = s => {
      const i = Math.round(s.x / P), j = Math.round(s.z / P), dx = s.x - i * P, dz = s.z - j * P;
      if (Math.abs(dx) < Math.abs(dz)) return { x: i * P + Math.sign(dx) * (HR - 1.1), z: s.z, h: 0 };
      return { x: s.x, z: j * P + Math.sign(dz) * (HR - 1.1), h: Math.PI / 2 };
    };
    const zone = q => q && PK.zoneAt(q.x, q.z, q.h);
    const find = (kind, want) => { for (const s of cb.City.small) if (s.kind === kind && s.alive !== false) { const q = curbBy(s); if (zone(q) === want) return Object.assign(q, { sx: s.x, sz: s.z }); } return null; };
    const hyd = find('hydrant', 'hydrant'), met = find('meter', 'meter'), bus = find('bench', 'bus');
    const free = cb.City.parking.find(s => s.kind === 'curb' && zone({ x: s.x, z: s.z, h: s.h }) === 'curb');
    const i = 4, j = 4;
    const out = {
      hydrant: hyd, meter: met, bus, free: free && { x: free.x, z: free.z, h: free.h },
      corner: zone({ x: i * P + 5.4, z: j * P + 10, h: 0 }), inter: zone({ x: i * P + 1, z: j * P + 1, h: 0 }),
      lane: zone({ x: i * P + 1.6, z: j * P + 40, h: 0 }), sidewalk: zone({ x: i * P + HR + 2, z: j * P + 40, h: 0 }),
      lot: cb.IMPOUND.lot ? zone({ x: (cb.IMPOUND.lot.x0 + cb.IMPOUND.lot.x1) / 2, z: cb.IMPOUND.lot.row, h: 0 }) : 'no lot',
      impound: cb.IMPOUND.lot ? { gate: cb.IMPOUND.lot.gate, win: cb.IMPOUND.lot.window, spots: cb.IMPOUND.lot.spots.length } : null,
    };
    return out;
  });
  ok('the zones: a hydrant, a meter, a bus stop, a corner, the lane, the sidewalk, a free curb, and off the street', Z.hydrant && Z.meter && Z.bus && Z.free && Z.corner === 'corner' && Z.inter === 'corner' && Z.lane === 'lane' && Z.sidewalk === 'sidewalk' && Z.lot === null && Z.impound && Z.impound.spots > 10, Z);
  if (!Z.hydrant || !Z.meter || !Z.impound) { done(); return; }
  // park a car of ours (spawned at the spot), and walk off
  const park = (q, type = 'sedan') => ev(([q, type]) => {
    const cb = window.__cb, P0 = cb.Player;
    if (P0.vehicle) { const o = P0.vehicle; cb.Game.exitVehicle(true); o.remove(); }
    for (const o of [...cb.Vehicles.list]) if (!o.isPlayer && Math.hypot(o.cx - q.x, o.cz - q.z) < 9) o.remove();
    const T = cb.VTYPES[type], v = cb.Vehicles.spawn(type, q.x - Math.sin(q.h) * T.mo, q.z - Math.cos(q.h) * T.mo, q.h, { color: '#24344f' });
    cb.Game.enterVehicle(v); v.vx = v.vz = 0;
    return v.id;
  }, [q, type]);
  const walkOff = (dx, dz) => ev(([dx, dz]) => { const cb = window.__cb, P0 = cb.Player, v = P0.vehicle; cb.Game.exitVehicle(true); P0.place(v.cx + dx, v.cz + dz, 0); }, [dx, dz]);
  // ----- the meter: feed it, and no ticket while there's time on it -----
  await park(Z.meter);
  await step(0.3);
  await walkOff(0, 0);
  await ev(([q]) => { const cb = window.__cb; cb.Player.place(q.sx + 0.6, q.sz + 0.2, 0); }, [Z.meter]);
  await step(0.6);
  const mp = await ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  const bank0 = await ev(() => window.__cb.Save.d.bank);
  await press('KeyE'); await step(0.2);
  const fed = await ev(() => { const cb = window.__cb, v = cb.Parking.last; return { till: +((v.meterTill || 0) - cb.Parking.hours()).toFixed(2), bank: cb.Save.d.bank }; });
  await ev(() => { const cb = window.__cb, v = cb.Parking.last; cb.Player.place(v.cx + 10, v.cz + 10, 0); });
  await step(0.6);
  const left0 = await ev(() => { const L = window.__cb.Parking.left; if (L) L.ticketAt = L.t + 2; return L && { zone: L.zone }; });
  await step(6);
  const noTicket = await ev(() => { const v = window.__cb.Parking.last; return !(v.tickets && v.tickets.length); });
  ok('a meter: "feed the meter" there, $4 for two hours, and no ticket with time on it', left0 && left0.zone === 'meter' && /Feed the meter/.test(mp) && Math.abs(fed.till - 2) < 0.01 && bank0 - fed.bank === 4 && noTicket, { left0, mp, fed, noTicket });
  // ----- a hydrant: the officer walks up and writes it; it's under the wiper; paid when you get back -----
  await park(Z.hydrant);
  await step(2.6);
  const np = await ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  await walkOff(9, 9);
  await step(0.5);
  const L1 = await ev(() => { const L = window.__cb.Parking.left; if (L) { L.ticketAt = L.t + 1; L.towAt = 1e9; } return L && { zone: L.zone }; });
  let off = null;
  for (let t = 0; t < 50; t += 1) {
    await step(1);
    off = await ev(() => { const cb = window.__cb, O = cb.Parking.officers[0], v = cb.Parking.last; return { n: cb.Parking.officers.length, ph: O && O.ph, tickets: v.tickets ? v.tickets.length : 0, d: O ? +Math.hypot(O.p.x - v.cx, O.p.z - v.cz).toFixed(1) : null }; });
    if (off.ph === 'write') { await ev(([q]) => { const cb = window.__cb, O = cb.Parking.officers[0], c = cb.camera; c.position.set(O.p.x + 3.2, 1.8, O.p.z + 3.2); c.lookAt(O.p.x, 1.0, O.p.z); }, [Z.hydrant]); await shot('officer-writing'); }
    if (off.tickets) break;
  }
  const tk = await ev(() => { const cb = window.__cb, v = cb.Parking.last; return { tickets: v.tickets, mesh: !!(v.ticketMesh && v.ticketMesh.visible) }; });
  ok('at a hydrant ("no parking at the hydrant" when you stop there): a parking officer walks up and writes a ticket, and it\'s under the wiper', /No parking at the hydrant/.test(np) && L1 && L1.zone === 'hydrant' && tk.tickets && tk.tickets.length === 1 && tk.tickets[0].fine === 90 && tk.mesh, { np, L1, off, tk });
  await ev(() => { const cb = window.__cb, v = cb.Parking.last, c = cb.camera, [x, z] = v.local(0.3, v.t.L / 2 + 2.6); c.position.set(x, 2.0, z); c.lookAt(v.cx, 1.1, v.cz); });
  await shot('ticket');
  const bank1 = await ev(() => window.__cb.Save.d.bank);
  await ev(() => { const cb = window.__cb, v = cb.Parking.last; cb.Player.place(v.cx + 1.6, v.cz + 1.6, 0); });
  await step(0.4);
  const paid = await ev(() => { const cb = window.__cb, v = cb.Parking.last; return { tickets: v.tickets, mesh: !!(v.ticketMesh && v.ticketMesh.visible), bank: cb.Save.d.bank, fines: cb.Save.d.stats.fines }; });
  ok('back at the car: the ticket\'s paid out of the account, the paper gone', !paid.tickets && !paid.mesh && bank1 - paid.bank === 90, { bank1, paid });
  // ----- the tow: the wrecker comes, pulls in, lifts it, tows it off -----
  await park(Z.hydrant, 'compact');
  await step(0.3);
  await walkOff(14, 14);
  await step(0.5);
  await ev(() => { const L = window.__cb.Parking.left; L.ticketAt = 1e9; L.towAt = L.t + 1; });
  // (the call goes out in a second; the truck's on its way)
  for (let t = 0; t < 40; t += 0.5) { await step(0.5); if (await ev(() => window.__cb.Tow.jobs.some(j => !j.cruise))) break; }
  let J = null, seen = {};
  for (let t = 0; t < 120; t += 0.5) {
    await step(0.5);
    J = await ev(() => { const cb = window.__cb, J = cb.Tow.jobs.find(j => !j.cruise); if (!J) return null; const tr = J.truck, c = J.car; return { ph: J.ph, t: +J.t.toFixed(1), d: +Math.hypot(tr.cx - c.cx, tr.cz - c.cz).toFixed(1), dh: +Math.abs(Math.atan2(Math.sin(tr.h - c.h), Math.cos(tr.h - c.h))).toFixed(2), ext: tr.tow ? +tr.tow.ext.toFixed(2) : null, lift: tr.tow ? +tr.tow.lift.toFixed(2) : null, slope: +(c.slope || 0).toFixed(3), cy: +(c.y).toFixed(2), towed: !!c.towed, ped: !!J.ped }; });
    if (!J) break;
    if (!seen[J.ph]) {
      seen[J.ph] = J;
      if (J.ph === 'pull' || J.ph === 'lift' || J.ph === 'tow') {
        await ev(() => { const cb = window.__cb, J = cb.Tow.jobs.find(j => !j.cruise), c = J.car, cam = cb.camera, sd = cb.onRoad(...c.local(c.t.Wd / 2 + 4.5, 1.5)) ? 1 : -1, [x, z] = c.local(sd * (c.t.Wd / 2 + 4.5), 1.5); cam.position.set(x, 2.3, z); cam.lookAt((c.cx + J.truck.cx) / 2, 0.9, (c.cz + J.truck.cz) / 2); });
        await shot('tow-' + J.ph);
      }
    }
    if (J.ph === 'back' && !seen.lifted) { seen.lifted = J; await ev(() => { const cb = window.__cb, J = cb.Tow.jobs.find(j => !j.cruise), c = J.car, cam = cb.camera, sd = cb.onRoad(...c.local(c.t.Wd / 2 + 4.2, -1.5)) ? 1 : -1, [x, z] = c.local(sd * (c.t.Wd / 2 + 4.2), -1.5); cam.position.set(x, 1.6, z); cam.lookAt((c.cx + J.truck.cx) / 2, 0.8, (c.cz + J.truck.cz) / 2); }); await shot('tow-lifted'); }
    if (J.ph === 'tow' && J.t > 4) { await ev(() => { const cb = window.__cb, J = cb.Tow.jobs.find(j => !j.cruise), tr = J.truck, cam = cb.camera, [x, z] = tr.local(-6, -2); cam.position.set(x, 3.2, z); cam.lookAt(tr.cx, 0.8, tr.cz); }); await shot('towing-away'); break; }
  }
  ok('the wrecker comes, pulls up square in front of it, the driver works the wheel-lift under the front wheels', seen.drive && seen.pull && seen.out && seen.lift && seen.lifted && seen.lifted.ext === 1 && seen.lifted.lift > 0.95 && seen.lifted.dh < 0.05 && seen.lifted.towed, seen);
  ok('and off it goes with the car rolling behind on its back wheels, nose up', J && J.ph === 'tow' && J.towed && J.slope < -0.05 && J.d > 3 && J.d < 7.5, J);
  // far off: it's on the impound's books
  await ev(() => { const cb = window.__cb, P0 = cb.Player; P0.place(P0.x + 400, P0.z, 0); });
  await step(1.5);
  const rec = await ev(() => { const cb = window.__cb, L = cb.Save.d.impound || []; return { n: L.length, rec: L[0], jobs: cb.Tow.jobs.filter(j => !j.cruise).length, towed: cb.Save.d.stats.towed }; });
  ok('out of sight, the car\'s at the impound: on its books, the truck gone', rec.n === 1 && rec.rec.type === 'compact' && rec.rec.why === 'parking at a hydrant' && rec.jobs === 0 && rec.towed >= 1, rec);
  // ----- the impound lot: the car there, the window, pay, keys -----
  const win = Z.impound.win;
  await ev(([w]) => { const cb = window.__cb; cb.Player.place(w.x, w.z, w.h); cb.CameraRig.yaw = w.h + Math.PI; }, [win]);
  await step(1.2);
  const lot = await ev(() => { const cb = window.__cb, L = cb.IMPOUND.lot, s = L.spots.find(q => q.v); return { car: s && s.v && { type: s.v.type, impound: s.v.impound }, prompt: document.getElementById('prompt').hidden ? '' : document.getElementById('prompt').textContent }; });
  await ev(([w]) => { const cb = window.__cb, L = cb.IMPOUND.lot, c = cb.camera; c.position.set(w.x + 6, 3.2, w.z + L.gate.out * 8); c.lookAt((L.x0 + L.x1) / 2, 1, L.row); }, [win]);
  await shot('impound-lot');
  const att = await ev(([w]) => { const cb = window.__cb, L = cb.IMPOUND.lot, a = cb.Tow.att, c = cb.camera; c.position.set(w.x + 1.8, 1.75, w.z + L.gate.out * 2.6); c.lookAt(w.x, 1.35, w.z - L.gate.out * 1.2); return a && { x: +a.x.toFixed(2), z: +a.z.toFixed(2), st: a.state }; }, [win]);
  await shot('impound-attendant');
  const b0 = await ev(() => window.__cb.Save.d.bank);
  await press('KeyE'); await step(0.2);
  const panel = await ev(() => { const cb = window.__cb; return { open: cb.HUD.shopOpen, items: (cb.HUD.shopItems || []).map(i => [i.name, i.price]) }; });
  await shot('impound-window');
  await press('Digit1'); await step(0.3);
  if (await ev(() => !!window.__cb.HUD.shopOpen)) { await press('Escape'); await step(0.2); }
  const rel = await ev(() => { const cb = window.__cb, L = cb.IMPOUND.lot, s = L.spots.find(q => q.v && q.v.type === 'compact'); return { left: (cb.Save.d.impound || []).length, bank: cb.Save.d.bank, car: s && { impound: s.v.impound } }; });
  ok('at the lot: the car in a space, the attendant at the window; $185 for the tow, and the keys are yours', lot.car && lot.car.type === 'compact' && lot.car.impound && /impound: get your car back/.test(lot.prompt) && att && att.st === 'idle' && panel.open && panel.items.length === 1 && panel.items[0][1] === 185 && rel.left === 0 && b0 - rel.bank === 185 && rel.car && !rel.car.impound, { lot, att, panel, b0, rel });
  // ----- back in before it's lifted: the driver lets it go -----
  await ev(([w]) => { const cb = window.__cb; cb.Player.place(w.x, w.z + 300, 0); }, [win]);
  await step(1);
  await park(Z.hydrant, 'sedan');
  await step(0.3);
  await walkOff(12, 12);
  await step(0.5);
  const L2 = await ev(() => { const cb = window.__cb, L = cb.Parking.left; if (!L) return { none: true, last: cb.Parking.last && cb.Parking.last.type, inCar: !!cb.Player.vehicle, paused: !!cb.Game.paused }; L.ticketAt = 1e9; L.towAt = L.t + 1; return { zone: L.zone }; });
  let J2 = null;
  if (!L2.none) for (let t = 0; t < 100; t += 0.5) { await step(0.5); J2 = await ev(() => { const J = window.__cb.Tow.jobs.find(j => !j.cruise); return J && { ph: J.ph }; }); if (J2 && J2.ph === 'out') break; }
  if (!J2) console.log('no tow job', JSON.stringify(L2));
  await ev(() => { const cb = window.__cb, v = cb.Parking.last; cb.Player.place(v.cx + 2, v.cz + 2, 0); cb.Game.enterVehicle(v); });
  await step(1);
  const lg = await ev(() => { const cb = window.__cb, v = cb.Player.vehicle, J = cb.Tow.jobs.find(j => !j.cruise); return { jobs: cb.Tow.jobs.filter(j => !j.cruise && j.ph !== 'giveup').length, ph: J && J.ph, inCar: !!v, towed: !!(v && v.towed), recs: (cb.Save.d.impound || []).length }; });
  await step(9);
  const lg2 = await ev(() => { const cb = window.__cb, T = cb.Vehicles.list.find(o => o.type === 'tow' && !o.removed); return { jobs: cb.Tow.jobs.filter(j => !j.cruise).length, truck: T && { ai: T.ai && T.ai.mode, ped: cb.Peds.list.some(p => p.tag === 'tow' && !p.removed), hide: T.hideDriver, ext: T.tow.ext } }; });
  ok('get back in before it\'s lifted and the driver walks back to his cab and drives off without it', J2 && J2.ph === 'out' && lg.jobs === 0 && lg.inCar && !lg.towed && lg.recs === 0 && lg2.jobs === 0 && lg2.truck && lg2.truck.ai === 'traffic' && !lg2.truck.ped && !lg2.truck.hide && lg2.truck.ext === 0, { J2, lg, lg2 });
  // ----- driving one out of the lot without paying -----
  await ev(([w]) => { const cb = window.__cb; cb.Police.reset(); cb.Save.d.impound = [{ id: 99, type: 'coupe', color: '#8c1c1f', mods: null, owned: null, at: cb.Parking.hours() - 30, why: 'double parking', tickets: 120, dirt: 0.3 }]; const v = cb.Player.vehicle; if (v) { cb.Game.exitVehicle(true); v.remove(); } cb.Player.place(w.x, w.z, w.h); }, [win]);
  await step(1.5);
  const cost = await ev(() => { const cb = window.__cb; return cb.Tow.cost(cb.Save.d.impound[0]); });
  await ev(() => { const cb = window.__cb, L = cb.IMPOUND.lot, s = L.spots.find(q => q.v && q.v.impound === 99); if (s) { cb.Player.place(s.v.cx + 2, s.v.cz + 2, 0); cb.Game.enterVehicle(s.v); } });
  await step(0.5);
  const steal = await ev(() => { const cb = window.__cb; return { heat: cb.Police.heatLevel, recs: (cb.Save.d.impound || []).length, inCar: !!cb.Player.vehicle }; });
  ok('a day\'s storage and the tickets on the bill; drive one out without paying and the police are called', cost.total === 185 + 25 + 120 && cost.days === 1 && steal.inCar && steal.heat >= 2 && steal.recs === 0, { cost, steal });
  // ----- a wrecker in traffic with somebody's car behind it -----
  await ev(() => { const cb = window.__cb; cb.Police.reset(); const v = cb.Player.vehicle; if (v) { cb.Game.exitVehicle(true); v.remove(); } cb.Player.place(4 * 80 + 10, 4 * 80 + 30, 0); });
  await step(0.5);
  const cr = await ev(() => {
    const cb = window.__cb, n0 = cb.nearestNode(4 * 80, 6 * 80), n1 = [n0[0], n0[1] + 1];
    const t = cb.Vehicles.spawn('tow', n0[0] * 80 + 3.2, n0[1] * 80 + 12, 0);
    cb.Traffic.makeTrafficAI(t, [n0, n1]); t.traffic = true;
    cb.Tow.trafficTick(true);
    return { id: t.id };
  });
  await step(3);
  const cz = await ev(() => { const cb = window.__cb, J = cb.Tow.jobs.find(j => j.cruise); return J && { car: J.car.type, d: +Math.hypot(J.truck.cx - J.car.cx, J.truck.cz - J.car.cz).toFixed(1), slope: +J.car.slope.toFixed(3), moving: +J.truck.speed.toFixed(1) }; });
  if (cz) { await ev(() => { const cb = window.__cb, J = cb.Tow.jobs.find(j => j.cruise), tr = J.truck, cam = cb.camera, [x, z] = tr.local(-5.5, -1); cam.position.set(x, 2.6, z); cam.lookAt(tr.cx, 0.9, tr.cz); }); await shot('wrecker-traffic'); }
  ok('and wreckers about town, some with a car behind them', cz && cz.d > 3 && cz.d < 7.5 && cz.slope < -0.05, cz);
  // ----- coming on it late, the wrecker stops past it and backs in -----
  await park(Z.hydrant, 'sedan');
  await step(0.3);
  await walkOff(12, 12);
  await step(0.5);
  const bk0 = await ev(() => {
    const cb = window.__cb, L = cb.Parking.left; if (!L) return { fail: 'no left' };
    L.ticketAt = 1e9; L.towAt = 1e9;
    if (!cb.Tow.dispatch(L.v, L)) return { fail: 'dispatch' };
    const J = cb.Tow.jobs.find(j => j.car === L.v), tr = J.truck, c = L.v, P0 = cb.Tow.pose(J), fx = Math.sin(c.h), fz = Math.cos(c.h), rx = -fz, rz = fx;
    // (in the lane, a few metres past its spot, rolling along)
    let x = P0.cx + fx * 4, z = P0.cz + fz * 4;
    if (Math.abs(fx) > Math.abs(fz)) z = Math.round(P0.cz / 80) * 80 + rz * 3.2; else x = Math.round(P0.cx / 80) * 80 + rx * 3.2;
    tr.h = c.h; tr.x = x - fx * tr.t.mo; tr.z = z - fz * tr.t.mo; tr.vx = fx * 6; tr.vz = fz * 6;
    cb.Traffic.makeRouteAI(tr, [J.from, J.to], 6.5, J.look);
    J.t = 0;
    return { ph: J.ph };
  });
  const bseen = {};
  let bk = null;
  for (let t = 0; t < 30; t += 0.25) {
    await step(0.25);
    bk = await ev(() => { const cb = window.__cb, J = cb.Tow.jobs.find(j => !j.cruise); if (!J) return null; const tr = J.truck, c = J.car, P0 = cb.Tow.pose(J); return { ph: J.ph, rev: !!(J.glide && J.glide.rev), off: +Math.hypot(tr.cx - P0.cx, tr.cz - P0.cz).toFixed(2), dh: +Math.abs(Math.atan2(Math.sin(tr.h - c.h), Math.cos(tr.h - c.h))).toFixed(3) }; });
    if (!bk) break;
    if (!bseen[bk.ph]) bseen[bk.ph] = bk;
    if (bk.ph === 'pull' && !bseen.mid && bk.off < 6) {
      bseen.mid = bk;
      await ev(() => { const cb = window.__cb, J = cb.Tow.jobs.find(j => !j.cruise), c = J.car, cam = cb.camera, sd = cb.onRoad(...c.local(c.t.Wd / 2 + 7, 2)) ? 1 : -1, [x, z] = c.local(sd * (c.t.Wd / 2 + 7), 2); cam.position.set(x, 3, z); cam.lookAt((c.cx + J.truck.cx) / 2, 0.9, (c.cz + J.truck.cz) / 2); });
      await shot('backing-in');
    }
    if (bk.ph === 'out') break;
  }
  ok('coming on it late, the wrecker stops past it and backs in, square in front of it', bk0 && !bk0.fail && bseen.stop && bseen.pull && bseen.pull.rev && bk && bk.ph === 'out' && bk.off < 0.3 && bk.dh < 0.05, { bk0, bseen, bk });
  done();
}
