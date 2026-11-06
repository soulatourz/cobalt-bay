// ---------- V52: the hotel ----------
const setup = (hour, speed = 0) => ({ ev }) => ev(([hour, speed]) => {
  const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = hour; cb.Time.speed = speed;
  cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
}, [hour, speed]);
const camAt = (ev, p, t, fov = 55) => ev(([p, t, fov]) => { const c = window.__cb.camera; c.position.set(p[0], p[1], p[2]); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(t[0], t[1], t[2]); }, [p, t, fov]);

// where to put it: the beachfront blocks from the water, and from above
export async function hotelsite({ ev, shot, step, tp }) {
  await setup(15)({ ev });
  await ev(() => { document.getElementById('hud').hidden = true; });
  for (const bi of [3, 4, 8, 9, 10]) {
    const cx = bi * 80 + 40;
    await tp(cx, 970, 0); await step(2.5);
    await camAt(ev, [cx + 10, 30, 1040], [cx, 10, 920], 55); await shot('sea-' + bi);
    await camAt(ev, [cx, 120, 980], [cx, 0, 918], 50); await shot('top-' + bi);
  }
}

// a first look round: does it boot, is it all there
export async function hoteldbg({ ev, shot, step, tp }) {
  await setup(15.0)({ ev });
  const I = await ev(() => { const cb = window.__cb; return { built: cb.HotelArt.built, place: cb.City.places.hotel, pool: cb.City.pools.filter(p => p.hotel).length, slabs: cb.City.slabs.filter(s => s.hotel).length, y12: cb.htFloorY(12) }; });
  console.log('INFO', JSON.stringify(I));
  await ev(() => { document.getElementById('hud').hidden = true; });
  await tp(760, 951, Math.PI); await step(3);
  const E = await ev(() => { const cb = window.__cb; try { for (let i = 0; i < 60; i++) cb.Game.frame(1 / 30); return 'ok'; } catch (e) { return e.stack; } });
  console.log('STEP', E);
  await camAt(ev, [780, 3, 975], [760, 22, 935], 58); await shot('front-beach');
  await camAt(ev, [748, 2.0, 958], [760, 6, 941], 64); await shot('canopy');
  await camAt(ev, [740, 70, 990], [760, 20, 930], 50); await shot('aerial');
  await camAt(ev, [740, 4.5, 893], [770, 2, 915], 62); await shot('pool-deck');
  await tp(760, 938, Math.PI); await step(3);
  const S = await ev(() => { const cb = window.__cb, H = cb.Hotel; return { staff: H.staff.map(s => s.role), guests: H.guests.length, floor: H.floor, near: H.near }; });
  console.log('LOBBY', JSON.stringify(S));
  await camAt(ev, [778, 2.4, 940], [750, 1.6, 930], 66); await shot('lobby-east');
  await camAt(ev, [743, 2.2, 940], [770, 1.5, 930], 66); await shot('lobby-west');
  await camAt(ev, [760, 1.8, 939.5], [760, 1.6, 931], 60); await shot('lifts');
  // upstairs: the corridor, your room
  await ev(() => { const cb = window.__cb; cb.Player.place(763, 933, Math.PI / 2, cb.htFloorY(12)); });
  await step(2);
  const U = await ev(() => { const cb = window.__cb, H = cb.Hotel, P = cb.Player; return { floor: H.floor, y: +P.y.toFixed(2), vis: cb.HotelArt.floor.visible, gy: +cb.HotelArt.floor.position.y.toFixed(2) }; });
  console.log('UP', JSON.stringify(U));
  const y = U.gy;
  await camAt(ev, [743, y + 1.7, 933], [780, y + 1.2, 933], 64); await shot('corridor');
  await ev(() => { const cb = window.__cb, H = cb.Hotel; H.stay = { room: 1206, until: 1e9, bill: [], in: 0 }; H.doorWant = 1; H.door = 1; });
  await step(0.5);
  await camAt(ev, [765.6, y + 1.7, 935.2], [769.5, y + 0.8, 940.3], 70); await shot('room-in');
  await camAt(ev, [769.8, y + 1.6, 935.6], [765.5, y + 1.0, 940.5], 70); await shot('room-window');
  await camAt(ev, [768, y + 1.7, 941.8], [780, y - 10, 1000], 70); await shot('balcony-view');
}

// ---------- the functional test: a stay from check-in to checkout ----------
export async function hotel({ ev, shot, step, press, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await setup(15.0)({ ev });
  // ----- the building -----
  const B0 = await ev(() => { const cb = window.__cb, T = cb.HT.t; return { built: cb.HotelArt.built, place: cb.City.places.hotel, pool: cb.City.pools.filter(p => p.hotel).length, boxes: cb.City.boxes.filter(b => b.x0 >= T.x0 - 0.5 && b.x1 <= T.x1 + 0.5 && b.z0 >= T.z0 - 0.5 && b.z1 <= T.z1 + 0.5).length, top: +cb.htFloorY(14).toFixed(1), blip: cb.Hotel.blips().length }; });
  ok('the Coral Crown on the beach boulevard: fourteen floors, its walls, its pool, on the map', B0.built && B0.place && B0.pool === 1 && B0.boxes > 15 && B0.top > 40 && B0.blip === 1, B0);
  // ----- the afternoon: the staff at work, guests about -----
  await tp(760, 950.5, Math.PI); await step(4);
  const N1 = await ev(() => { const H = window.__cb.Hotel; return { staff: H.staff.map(s => s.role), guests: H.guests.map(g => g.kind), cases: H.cases.length }; });
  ok('the afternoon: the doorman, two clerks, the bellhop, the bartenders, the lifeguard; guests coming and going', ['doorman', 'clerk', 'clerk2', 'bartender', 'bell', 'poolbar', 'guard'].every(r => N1.staff.includes(r)) && N1.guests.length >= 2, N1);
  // ----- in through the doors: the doorman says hello -----
  await step(1.2, ['KeyW']);
  const G1 = await ev(() => { const H = window.__cb.Hotel; return { greeted: H.greeted > 0, z: +window.__cb.Player.z.toFixed(2) }; });
  ok('in under the canopy: the doorman says hello', G1.greeted, G1);
  // ----- the lifts without a key -----
  await tp(760, 932.6, Math.PI); await step(0.4);
  const L0 = await ev(() => { const cb = window.__cb, H = cb.Hotel; const pr = H.prompt(k => k); H.interact(); return { pr, act: cb.Acts.cur ? cb.Acts.cur.def.name : null }; });
  ok('the lifts without a room key: "guest floors need a room key"', /room key/.test(L0.pr || '') && !L0.act, L0);
  // ----- the desk: check in -----
  const D = await ev(() => window.__cb.HT.places.desk);
  await tp(D.x, D.z, D.h); await step(0.5);
  const C1 = await ev(() => {
    const cb = window.__cb, H = cb.Hotel, pr = H.prompt(k => k), c0 = cb.Save.d.cash;
    H.interact();
    const items = cb.HUD.shopOpen ? cb.HUD.shopItems || [] : [];
    const it = items.find(i => i.id === 'ht1'); if (it) cb.HUD.buy(it);
    if (cb.HUD.shopOpen) cb.HUD.closeShop();
    return { pr, items: items.map(i => i.name), paid: +(c0 - cb.Save.d.cash).toFixed(2), stay: H.stay && { room: H.stay.room, until: H.stay.until, now: +H.absH().toFixed(2) } };
  });
  ok('the desk: a king room with a sea view, $185, room 1206 till noon tomorrow', /Check in/.test(C1.pr || '') && C1.paid === 185 && C1.stay && C1.stay.room === 1206 && C1.stay.until - C1.stay.now > 20 && C1.stay.until - C1.stay.now < 22, C1);
  // ----- up in the lift -----
  await tp(760, 932.6, Math.PI); await step(0.4);
  const U0 = await ev(() => { const cb = window.__cb, H = cb.Hotel; const pr = H.prompt(k => k); H.interact(); return { pr, act: cb.Acts.cur ? cb.Acts.cur.def.name : null }; });
  await step(1.6);
  await shot('lift-ride');
  await step(2.6);
  const U1 = await ev(() => { const cb = window.__cb, H = cb.Hotel, P = cb.Player; return { floor: H.floor, y: +P.y.toFixed(2), z: +P.z.toFixed(2), st: P.state, vis: cb.HotelArt.floor.visible }; });
  ok('E at the lifts: the doors, the ride, out on the twelfth floor', /lift up/.test(U0.pr || '') && U0.act === 'The lift' && U1.floor === 12 && Math.abs(U1.y - 37.36) < 0.2 && U1.st === 'foot' && U1.vis, { U0, U1 });
  await shot('corridor-12');
  // ----- your door -----
  const DR = await ev(() => { const r = window.__cb.HT.roomDoor; return { x: (r.x0 + r.x1) / 2, z: r.z }; });
  await ev(([x, z]) => { const cb = window.__cb; cb.Player.place(x, z - 0.75, 0, cb.htFloorY(12)); }, [DR.x, DR.z]);
  await step(0.4);
  const O1 = await ev(() => { const cb = window.__cb, H = cb.Hotel; const pr = H.prompt(k => k); H.interact(); return { pr }; });
  await step(1.6);
  const O2 = await ev(() => { const cb = window.__cb, H = cb.Hotel; return { door: +H.door.toFixed(2), dead: cb.HT.doorDyn.dead }; });
  ok('your door: tap the card, the light goes green, it swings open', /key card/.test(O1.pr || '') && O2.door > 0.8 && O2.dead, { O1, O2 });
  // in, the lights on
  await ev(() => { window.__cb.CameraRig.yaw = Math.PI; });
  await step(1.6, ['KeyW']);
  await step(1.0);
  const R1 = await ev(() => { const cb = window.__cb, H = cb.Hotel, P = cb.Player; return { inRoom: H.inRoom, lit: +cb.HotelArt.U.uRoom.value.toFixed(2), z: +P.z.toFixed(2), y: +P.y.toFixed(2) }; });
  ok('in your room: the card in the slot, the lights on', R1.inRoom && R1.lit > 0.5, R1);
  await ev(() => { const cb = window.__cb, P = cb.Player, c = cb.camera; c.position.set(P.x - 0.4, P.y + 1.7, P.z - 0.5); c.lookAt(P.x + 2.0, P.y + 0.9, P.z + 4.5); });
  await shot('room');
  // ----- the minibar -----
  const Dr = await ev(() => { const cb = window.__cb, d = cb.HT.rm.dresser; return { x: d.x1 + 0.6, z: (d.z0 + d.z1) / 2 }; });
  await ev(([x, z]) => { const cb = window.__cb; cb.Player.place(x, z, -Math.PI / 2, cb.htFloorY(12)); }, [Dr.x, Dr.z]);
  await step(0.3);
  const M1 = await ev(() => {
    const cb = window.__cb, H = cb.Hotel, pr = H.prompt(k => k), c0 = cb.Save.d.cash;
    H.interact();
    const items = cb.HUD.shopOpen ? cb.HUD.shopItems || [] : [];
    const it = items.find(i => i.id === 'mb3'); if (it) cb.HUD.buy(it);
    if (cb.HUD.shopOpen) cb.HUD.closeShop();
    return { pr, items: items.map(i => i.name), paid: +(c0 - cb.Save.d.cash).toFixed(2), bill: H.stay.bill.slice(), act: cb.Acts.cur && cb.Acts.cur.def.name };
  });
  ok('the minibar: a beer, on your bill, drunk at the table by the glass', /minibar/.test(M1.pr || '') && M1.paid === 0 && M1.bill.length === 1 && M1.bill[0].price === 9 && M1.act === 'Meal', M1);
  await step(2.0);
  await ev(() => { const cb = window.__cb, P = cb.Player, c = cb.camera; c.position.set(P.x - 1.6, P.y + 1.6, P.z - 1.2); c.lookAt(P.x, P.y + 0.9, P.z + 0.3); });
  await shot('minibar-beer');
  await press('KeyE'); await step(1.5);
  // ----- room service -----
  const Ph = await ev(() => { const cb = window.__cb, n = cb.HT.rm.night[0]; return { x: n.x - 0.55, z: n.z }; });
  await ev(([x, z]) => { const cb = window.__cb; cb.Player.place(x, z, Math.PI / 2, cb.htFloorY(12)); }, [Ph.x, Ph.z]);
  await step(0.3);
  const S1 = await ev(() => {
    const cb = window.__cb, H = cb.Hotel, pr = H.prompt(k => k);
    H.interact();
    const items = cb.HUD.shopOpen ? cb.HUD.shopItems || [] : [];
    const it = items.find(i => i.id === 'rs1'); if (it) cb.HUD.buy(it);
    if (cb.HUD.shopOpen) cb.HUD.closeShop();
    return { pr, items: items.length, svc: !!H.svc };
  });
  let S2 = null, waiterSeen = false, knocked = false;
  for (let t = 0; t < 90 && !(S2 && S2.tray); t += 1) {
    await step(1);
    S2 = await ev(() => { const cb = window.__cb, H = cb.Hotel; const p = H.svc && H.svc.p; return { tray: !!H.tray, ph: p && p.job ? p.job.ph : null, door: +H.door.toFixed(2), x: p ? +p.x.toFixed(1) : null, z: p ? +p.z.toFixed(1) : null }; });
    if (S2.ph) waiterSeen = true; if (S2.ph === 'in' || S2.ph === 'lay') knocked = true;
    if (S2.ph === 'lay') { await ev(() => { const cb = window.__cb, H = cb.Hotel, p = H.svc.p, c = cb.camera; c.position.set(p.x - 1.4, p.y + 1.7, p.z - 1.3); c.lookAt(p.x, p.y + 1.0, p.z + 0.3); }); await shot('room-service'); }
  }
  ok('room service: the phone, a knock, the waiter brings the tray in to the table', /room service/.test(S1.pr || '') && S1.svc && waiterSeen && knocked && S2.tray, { S1, S2 });
  await step(3);
  // eat it
  const T0 = await ev(() => { const cb = window.__cb, t = cb.HT.rm.table; return { x: t.x + 0.7, z: t.z - 0.5 }; });
  await ev(([x, z]) => { const cb = window.__cb; cb.Player.place(x, z, -Math.PI / 2, cb.htFloorY(12)); cb.Player.health = 50; }, [T0.x, T0.z]);
  await step(0.3);
  const E1 = await ev(() => { const cb = window.__cb, H = cb.Hotel, pr = H.prompt(k => k); H.interact(); return { pr, act: cb.Acts.cur && cb.Acts.cur.def.name }; });
  await step(2.5);
  await ev(() => { const cb = window.__cb, P = cb.Player, c = cb.camera; c.position.set(P.x - 1.3, P.y + 1.5, P.z - 1.4); c.lookAt(P.x, P.y + 0.8, P.z + 0.2); });
  await shot('eating');
  await press('KeyE'); await step(1.5);
  const E2 = await ev(() => { const cb = window.__cb; return { hp: Math.round(cb.Player.health), bill: cb.Hotel.stay.bill.map(b => b.price) }; });
  ok('the club sandwich at the table, on your bill', /eat/.test(E1.pr || '') && E1.act === 'Meal' && E2.hp > 60 && E2.bill.includes(24), { E1, E2 });
  // ----- the TV -----
  await ev(([x, z]) => { const cb = window.__cb; cb.Player.place(x, z, -Math.PI / 2, cb.htFloorY(12)); }, [Dr.x, Dr.z]);
  await step(0.3);
  await ev(() => { const cb = window.__cb, H = cb.Hotel; H.interact(); const items = cb.HUD.shopOpen ? cb.HUD.shopItems || [] : []; const it = items.find(i => i.id === 'tv'); if (it) cb.HUD.buy(it); if (cb.HUD.shopOpen) cb.HUD.closeShop(); });
  await step(2.0);
  const TV = await ev(() => { const cb = window.__cb; return { on: cb.Hotel.tvOn, act: cb.Acts.cur && cb.Acts.cur.def.name }; });
  await shot('tv');
  await press('KeyE'); await step(1.2);
  const TV2 = await ev(() => ({ on: window.__cb.Hotel.tvOn }));
  ok('the TV from the edge of the bed: on, then off', TV.on && TV.act === 'Watching TV' && !TV2.on, { TV, TV2 });
  // ----- the balcony -----
  const SL = await ev(() => { const s = window.__cb.HT.slider; return { x: (s.x0 + s.x1) / 2 }; });
  await ev(([x]) => { const cb = window.__cb; cb.Player.place(x, 940.2, 0, cb.htFloorY(12)); cb.CameraRig.yaw = Math.PI; }, [SL.x]);
  await step(1.5, ['KeyW']); await step(0.6);
  const BC = await ev(() => { const cb = window.__cb, P = cb.Player, H = cb.Hotel; return { z: +P.z.toFixed(2), y: +P.y.toFixed(2), floor: H.floor }; });
  ok('out through the sliding door onto your balcony, twelve floors up', BC.z > 941.1 && Math.abs(BC.y - 37.36) < 0.25 && BC.floor === 12, BC);
  await ev(() => { const cb = window.__cb, P = cb.Player, c = cb.camera; c.position.set(P.x - 1.2, P.y + 1.9, P.z - 2.4); c.lookAt(P.x + 2, P.y - 4, P.z + 30); });
  await shot('balcony');
  // ----- sleep -----
  await ev(() => { const cb = window.__cb, B = cb.HT.rm.bed; cb.Player.place(B.x0 - 0.5, (B.z0 + B.z1) / 2, Math.PI / 2, cb.htFloorY(12)); cb.Time.hour = 23.0; cb.Player.health = 40; });
  await step(0.3);
  const SP = await ev(() => { const cb = window.__cb, H = cb.Hotel, pr = H.prompt(k => k); H.interact(); return { pr, act: cb.Acts.cur && cb.Acts.cur.def.name }; });
  await step(1.5);
  await ev(() => { const cb = window.__cb, P = cb.Player, c = cb.camera; c.position.set(P.x - 2.0, P.y + 1.4, P.z - 1.6); c.lookAt(P.x, P.y + 0.2, P.z); });
  await shot('asleep');
  await step(3.0);
  const SP2 = await ev(() => { const cb = window.__cb; return { hour: +cb.Time.hour.toFixed(2), hp: Math.round(cb.Player.health), st: cb.Player.state }; });
  ok('the bed: asleep till half past eight, health full', /Sleep/.test(SP.pr || '') && SP.act === 'Sleep' && Math.abs(SP2.hour - 8.5) < 0.2 && SP2.hp >= 99 && SP2.st === 'foot', { SP, SP2 });
  // ----- down in the lift -----
  await ev(([x, z]) => { const cb = window.__cb; cb.Player.place(x, z + 0.75, Math.PI, cb.htFloorY(12)); cb.Hotel.doorWant = 1; cb.Hotel.door = 1; }, [DR.x, DR.z]);
  await step(0.5);
  await ev(() => { const cb = window.__cb; cb.Player.place(760, cb.HT.hall.z0 + 1.0, Math.PI, cb.htFloorY(12)); });
  await step(0.4);
  const DN = await ev(() => { const cb = window.__cb, H = cb.Hotel; const pr = H.prompt(k => k); H.interact(); return { pr }; });
  await step(4.2);
  const DN2 = await ev(() => { const cb = window.__cb, H = cb.Hotel, P = cb.Player; return { floor: H.floor, y: +P.y.toFixed(2), vis: cb.HotelArt.floor.visible }; });
  ok('the lift down: back in the lobby', /down to the lobby/.test(DN.pr || '') && DN2.floor === 1 && DN2.y < 1 && !DN2.vis, { DN, DN2 });
  // ----- the pool bar, a lounger -----
  const PB = await ev(() => window.__cb.HT.places.pbar);
  await tp(PB.x - 0.3, PB.z, PB.h); await step(0.4);
  const PD = await ev(() => {
    const cb = window.__cb, H = cb.Hotel, pr = H.prompt(k => k), c0 = cb.Save.d.cash;
    H.interact();
    const items = cb.HUD.shopOpen ? cb.HUD.shopItems || [] : [];
    const it = items.find(i => i.id === 'hb1'); if (it) cb.HUD.buy(it);
    if (cb.HUD.shopOpen) cb.HUD.closeShop();
    return { pr, paid: +(c0 - cb.Save.d.cash).toFixed(2), act: cb.Acts.cur && cb.Acts.cur.def.name };
  });
  await step(2.0);
  await shot('pool-bar');
  await press('KeyE'); await step(1.5);
  ok('the pool bar: a mojito, $14, on a stool', /pool bar/.test(PD.pr || '') && PD.paid === 14 && PD.act === 'Meal', PD);
  const LG = await ev(() => { const cb = window.__cb, s = cb.Hotel.seats().find(q => q.kind === 'lounger' && cb.Seats.free(q)); return s ? { x: s.x, z: s.z, n: cb.Hotel.seats().filter(q => q.kind === 'lounger').length } : null; });
  if (LG) { await tp(LG.x + 0.6, LG.z, 0); await step(0.3); await ev(() => window.__cb.Meals.interact()); await step(1.5); }
  const LG2 = await ev(() => { const cb = window.__cb; return { act: cb.Acts.cur && cb.Acts.cur.def.name, pose: cb.Meals.seat && cb.Meals.seat.pose }; });
  ok('a lounger by the pool to lie on', LG && LG.n >= 8 && LG2.act === 'Sitting' && LG2.pose === 'recline', { LG, LG2 });
  await shot('lounger');
  await press('KeyE'); await step(1.2);
  // ----- checkout -----
  await tp(D.x, D.z, D.h); await step(0.4);
  const CO = await ev(() => {
    const cb = window.__cb, H = cb.Hotel, c0 = cb.Save.d.cash, bill = H.billTotal();
    H.interact();
    const items = cb.HUD.shopOpen ? cb.HUD.shopItems || [] : [];
    const it = items.find(i => i.id === 'ht2'); if (it) cb.HUD.buy(it);
    if (cb.HUD.shopOpen) cb.HUD.closeShop();
    return { bill, paid: +(c0 - cb.Save.d.cash).toFixed(2), stay: !!H.stay, nights: H.stats().nights };
  });
  ok('checkout: the bill paid ($33: the beer and the sandwich), the card back', CO.bill === 33 && CO.paid === 33 && !CO.stay && CO.nights >= 1, CO);
  // ----- stay past noon: another night on the bill -----
  await ev(() => { const cb = window.__cb, H = cb.Hotel; H.interact(); const items = cb.HUD.shopOpen ? cb.HUD.shopItems || [] : []; const it = items.find(i => i.id === 'ht1'); if (it) cb.HUD.buy(it); if (cb.HUD.shopOpen) cb.HUD.closeShop(); });
  await ev(() => { window.__cb.Time.addHours(30); });
  await step(0.5);
  const OV = await ev(() => { const H = window.__cb.Hotel; return { bill: H.stay && H.stay.bill.map(b => b.name), until: H.stay && H.stay.until - H.absH() }; });
  ok('past checkout time: another night goes on the bill', OV.bill && OV.bill.includes('Another night') && OV.until > 0, OV);
  // ----- the night: the neon on -----
  await ev(() => { window.__cb.Time.hour = 22.5; });
  await tp(760, 958, Math.PI); await step(4);
  const NT = await ev(() => { const cb = window.__cb, U = cb.HotelArt.U; return { neon: +U.uNeon.value.toFixed(2), sign: +U.uSign.value.toFixed(2), guard: cb.Hotel.staff.some(s => s.role === 'guard') }; });
  ok('at night: CORAL CROWN in neon, the crown lit, the lifeguard gone home', NT.neon > 0.8 && NT.sign > 0.8 && !NT.guard, NT);
  await camAt(ev, [775, 2.5, 985], [760, 25, 935], 60); await shot('night');
  const fails = checks.filter(c => !c[1]).length;
  console.log(`HOTEL ${checks.length - fails}/${checks.length} passed`);
}

// ---------- the look: outside by day and night, the lobby, the pool deck, the corridor, your room, the view ----------
export async function hotellook({ ev, shot, step, tp }) {
  await setup(15.5)({ ev });
  await ev(() => { document.getElementById('hud').hidden = true; });
  await tp(760, 951, Math.PI); await step(3);
  await camAt(ev, [792, 2.2, 988], [760, 26, 938], 58); await shot('front-day');
  await camAt(ev, [770, 1.8, 956], [758, 3.4, 941], 64); await shot('canopy-day');
  await camAt(ev, [700, 80, 1010], [760, 20, 930], 48); await shot('aerial');
  // the lobby
  await tp(760, 937, Math.PI); await step(3);
  await camAt(ev, [777, 2.6, 939.5], [748, 1.4, 930], 64); await shot('lobby');
  await camAt(ev, [749, 1.65, 938.5], [743.4, 1.4, 931], 62); await shot('desk');
  await camAt(ev, [766, 1.7, 940], [778, 1.6, 930.5], 62); await shot('bar');
  await camAt(ev, [760, 1.6, 940.2], [760, 3.2, 930], 66); await shot('lifts-chandelier');
  // the pool deck
  await tp(760, 921, 0); await step(3);
  await camAt(ev, [733.5, 2.6, 893.5], [764, 1.0, 912], 62); await shot('pool');
  await camAt(ev, [775, 1.7, 913], [783, 1.6, 903], 62); await shot('pool-bar');
  // upstairs: the corridor, the room by day
  await ev(() => { const cb = window.__cb, H = cb.Hotel; H.stay = { room: 1206, until: 1e9, bill: [], in: 0 }; cb.Player.place(762, 933, Math.PI / 2, cb.htFloorY(12)); });
  await step(1.5);
  const y = await ev(() => window.__cb.htFloorY(12));
  await camAt(ev, [741, y + 1.75, 933], [781, y + 1.2, 933], 62); await shot('corridor');
  await ev(() => { const cb = window.__cb, H = cb.Hotel; H.doorWant = 1; H.door = 1; cb.Player.place(766.2, 936.3, 0, cb.htFloorY(12)); });
  await step(1.5);
  await camAt(ev, [765.45, y + 1.75, 935.3], [769.6, y + 0.7, 940.4], 72); await shot('room');
  await camAt(ev, [769.9, y + 1.8, 940.4], [765.3, y + 1.0, 937.0], 72); await shot('room-back');
  await camAt(ev, [767.2, y + 1.7, 941.6], [790, y - 22, 1010], 66); await shot('balcony-view');
  // the evening: the room lit, the view at dusk, the hotel in neon, the pool lit
  await ev(() => { window.__cb.Time.hour = 19.6; }); await step(3);
  await camAt(ev, [766.0, y + 1.6, 937.5], [770, y + 0.6, 1000], 64); await shot('dusk-window');
  await ev(() => { window.__cb.Time.hour = 22.0; });
  await tp(760, 951, Math.PI); await step(4);
  await camAt(ev, [792, 2.2, 988], [760, 26, 938], 58); await shot('front-night');
  await camAt(ev, [760, 70, 990], [760, 46, 930], 50); await shot('crown-night');
  await camAt(ev, [770, 1.8, 956], [758, 3.4, 941], 64); await shot('canopy-night');
  await tp(760, 921, 0); await step(3);
  await camAt(ev, [733.5, 2.6, 893.5], [764, 1.0, 912], 62); await shot('pool-night');
  await tp(760, 937, Math.PI); await step(2);
  await camAt(ev, [777, 2.6, 939.5], [748, 1.4, 930], 64); await shot('lobby-night');
}

export async function hotelwho({ ev }) {
  const R = await ev(() => {
    const cb = window.__cb, C = cb.City;
    const inB = o => o.x0 !== undefined ? o.x1 > 731 && o.x0 < 789 && o.z1 > 891 && o.z0 < 949 : o.x > 731 && o.x < 789 && o.z > 891 && o.z < 949;
    const out = {};
    for (const k of Object.keys(C)) if (Array.isArray(C[k])) { const n = C[k].filter(o => o && typeof o === 'object' && inB(o)); if (n.length) out[k] = n.length; }
    out.bldg = C.bldg.filter(inB).map(b => [b.x0, b.x1, b.z0, b.z1, b.h].map(v => +(+v).toFixed(1)));
    return out;
  });
  console.log('WHO', JSON.stringify(R));
}

// (what the hotel costs a frame: in the lobby, upstairs, out front)
export async function hotelprof({ ev, step, tp }) {
  await setup(20.5)({ ev });
  const mods = ['Peds', 'Vehicles', 'Traffic', 'HUD', 'Hotel', 'HotelArt', 'Beach', 'Bowling', 'Player', 'CityLife', 'Brain'];
  const prof = (label) => ev(([mods, label]) => {
    const cb = window.__cb, T = {}, saved = [];
    for (const m of mods) { const o = cb[m]; if (!o || typeof o.update !== 'function') continue; const f = o.update; saved.push([o, f]); T[m] = 0; o.update = function (...a) { const t0 = performance.now(); const r = f.apply(this, a); T[m] += performance.now() - t0; return r; }; }
    let tot = 0; const n = 150;
    for (let i = 0; i < n; i++) { const t0 = performance.now(); cb.Game.frame(1 / 30); tot += performance.now() - t0; }
    for (const [o, f] of saved) o.update = f;
    let d = 0; for (let i = 0; i < 3; i++) { const t0 = performance.now(); cb.draw(); d += performance.now() - t0; }
    return { label, frameMs: +(tot / n).toFixed(2), drawMs: +(d / 3).toFixed(0), calls: cb.renderer.info.render.calls, tris: cb.renderer.info.render.triangles, peds: cb.Peds.list.length, top: Object.entries(T).map(([k, v]) => [k, +(v / n).toFixed(2)]).sort((a, b) => b[1] - a[1]).slice(0, 6) };
  }, [mods, label]);
  await tp(760, 937, Math.PI); await step(5);
  console.log('PROF', JSON.stringify(await prof('lobby')));
  await ev(() => { const cb = window.__cb; cb.Hotel.stay = { room: 1206, until: 1e9, bill: [], in: 0 }; cb.Player.place(762, 933, Math.PI / 2, cb.htFloorY(12)); }); await step(3);
  console.log('PROF', JSON.stringify(await prof('upstairs')));
  await tp(760, 958, Math.PI); await step(4);
  console.log('PROF', JSON.stringify(await prof('front')));
  await tp(300, 300, 0); await step(4);
  console.log('PROF', JSON.stringify(await prof('away')));
}

export async function hotelcolor({ ev, shot, step, tp }) {
  await setup(15.5)({ ev });
  await ev(() => { document.getElementById('hud').hidden = true; });
  await tp(760, 951, Math.PI); await step(2.5);
  await camAt(ev, [792, 2.2, 988], [760, 26, 938], 58); await shot('front');
  await camAt(ev, [733.5, 2.6, 893.5], [764, 6, 920], 62); await shot('back');
  await camAt(ev, [700, 80, 1010], [760, 20, 930], 48); await shot('aerial');
}

// ---------- the fixes (V53.1): out of your room on your own feet, nothing through the floors, the numbers, umbrellas ----------
export async function hotelout({ ev, shot, step, press, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const prompt = () => ev(() => { const e = document.getElementById('prompt'); return e && !e.hidden ? e.textContent : ''; });
  await setup(14)({ ev });
  await ev(() => { const cb = window.__cb; cb.Save.d.bank = Math.max(cb.Save.d.bank || 0, 50000); cb.Hotel.stay = null; cb.Save.d.hotel = { stays: 0, nights: 0, stay: null }; });
  // ----- check in at the desk, up in the lift (E, as you'd do it) -----
  const D = await ev(() => window.__cb.HT.places.desk);
  await tp(D.x, D.z, D.h); await step(1);
  await press('KeyE'); await step(0.3); await press('Digit1'); await step(1);
  const C1 = await ev(() => { const cb = window.__cb; if (cb.HUD.shopOpen) cb.HUD.closeShop(); return { stay: !!cb.Hotel.stay }; });
  await tp(760, 932.6, Math.PI); await step(0.5);
  await press('KeyE'); await step(4.6);
  const U1 = await ev(() => { const cb = window.__cb, H = cb.Hotel, P = cb.Player; return { floor: H.floor, y: +P.y.toFixed(2), st: P.state }; });
  ok('checked in at the desk and up in the lift to the twelfth floor', C1.stay && U1.floor === 12 && U1.st === 'foot', { C1, U1 });
  // ----- to your door along the corridor, the card, in -----
  const DR = await ev(() => { const r = window.__cb.HT.roomDoor; return { x: (r.x0 + r.x1) / 2, z: r.z, x0: r.x0, x1: r.x1 }; });
  await ev(([x, z]) => { const cb = window.__cb; cb.Player.place(x, z - 1.0, 0, cb.htFloorY(12)); cb.CameraRig.yaw = Math.PI; }, [DR.x, DR.z]);
  await step(0.5);
  const pd = await prompt();
  await press('KeyE'); await step(1.4);
  await step(2.2, ['KeyW']); await step(0.4);
  const I1 = await ev(() => { const cb = window.__cb, H = cb.Hotel, P = cb.Player; return { inRoom: H.inRoom, z: +P.z.toFixed(2), door: +H.door.toFixed(2) }; });
  ok('your door: the card (E), the door opens, you walk in', /key card/.test(pd) && I1.inRoom && I1.z > DR.z + 0.5, { pd, I1 });
  // (on into the room; the door swings shut behind you)
  await ev(() => { window.__cb.CameraRig.yaw = Math.PI; });
  await step(1.6, ['KeyW']); await step(5);
  const I2 = await ev(() => { const cb = window.__cb, H = cb.Hotel, P = cb.Player; return { door: +H.door.toFixed(2), want: H.doorWant, dead: cb.HT.doorDyn.dead, z: +P.z.toFixed(2) }; });
  await ev(() => { document.getElementById('hud').hidden = true; });
  await ev(() => { const cb = window.__cb, P = cb.Player, c = cb.camera; c.position.set(P.x + 1.2, P.y + 1.7, P.z + 1.2); c.lookAt(P.x - 0.5, P.y + 1.1, P.z - 3); });
  await shot('room-door-shut');
  await ev(() => { document.getElementById('hud').hidden = false; });
  ok('the door shut behind you', I2.door < 0.05 && !I2.want && !I2.dead, I2);
  // ----- and out again on your own feet: walk to the door, it opens, out into the corridor -----
  await ev(([x]) => { const cb = window.__cb, P = cb.Player; cb.Player.place(x + 0.1, P.z, Math.PI, cb.htFloorY(12)); cb.CameraRig.yaw = 0; }, [DR.x]);
  await step(0.3);
  await step(7.0, ['KeyW']);
  const O1 = await ev(() => { const cb = window.__cb, H = cb.Hotel, P = cb.Player; return { z: +P.z.toFixed(2), floor: H.floor, inRoom: H.inRoom, door: +H.door.toFixed(2) }; });
  ok('out of your room: walk up to the door from inside and it opens; you\'re in the corridor', O1.z < DR.z - 0.3 && O1.floor === 12 && !O1.inRoom, O1);
  // (and down in the lift)
  await ev(() => { const cb = window.__cb; cb.Player.place(760, cb.HT.hall.z0 + 1.0, Math.PI, cb.htFloorY(12)); });
  await step(0.4); await press('KeyE'); await step(4.6);
  const O2 = await ev(() => { const cb = window.__cb, H = cb.Hotel, P = cb.Player; return { floor: H.floor, y: +P.y.toFixed(2) }; });
  ok('down in the lift to the lobby', O2.floor === 1 && O2.y < 1, O2);
  // ----- even with no key (checked out from the desk while upstairs, or a save from the room), the door still
  // lets you out from inside -----
  await ev(() => { const cb = window.__cb, H = cb.Hotel, Rm = cb.HT.rm; H.stay = null; cb.Player.place((Rm.x0 + Rm.x1) / 2, Rm.z0 + 2.4, Math.PI, cb.htFloorY(12)); H.doorWant = 0; H.door = 0; });
  await step(1.0);
  const R0 = await ev(() => { const cb = window.__cb, H = cb.Hotel; return { floor: H.floor, door: H.door }; });
  await ev(([x]) => { const cb = window.__cb, P = cb.Player; cb.Player.place(x + 0.1, P.z, Math.PI, cb.htFloorY(12)); cb.CameraRig.yaw = 0; }, [DR.x]);
  await step(4.5, ['KeyW']);
  const R1 = await ev(() => { const cb = window.__cb, P = cb.Player; return { z: +P.z.toFixed(2) }; });
  ok('with no key card at all you still get out of the room', R0.floor === 12 && R1.z < DR.z - 0.3, { R0, R1 });
  // ----- nothing through the floors: shots and eyes from the lobby and the street don't reach you upstairs -----
  const B1 = await ev(([dx, dz]) => {
    const cb = window.__cb, P = cb.Player, y12 = cb.htFloorY(12);
    cb.Player.place(dx, dz + 2.2, 0, y12); cb.Hotel.update(0.016);
    const px = P.x, py = y12 + 1.2, pz = P.z;
    const lobby = cb.Shots.clear(px + 0.4, 1.6, pz - 1.0, px, py, pz), street = cb.Shots.clear(760, 1.6, 948, px, py, pz);
    const eye = { x: 760, y: 1.6, z: 948, fx: 0, fz: -1, range: 200, cos: -1, near: 300 };
    const seen = cb.Police.canSee(eye, px, pz, false, py);
    // (but on the same floor, across the corridor, a shot does carry)
    const same = cb.Shots.clear(760, y12 + 1.4, cb.HT.hall.z0 + 0.8, 760, y12 + 1.4, cb.HT.hall.z1 - 0.4);
    return { lobby, street, seen, same };
  }, [DR.x, DR.z]);
  ok('nothing comes through the floors: no shot from the lobby or the street reaches your room, the police can\'t see you up there (but down the corridor they can)', !B1.lobby && !B1.street && !B1.seen && B1.same, B1);
  // ----- the room numbers: on the doors and the plates, and the sign by the lifts -----
  const N1 = await ev(() => { const cb = window.__cb, A = cb.HotelArt; A.setFloor(12); const c = A.numC; return { w: c.width, h: c.height, spots: A.doorSpots.length, mineNum: A.door.children.length }; });
  await ev(() => { document.getElementById('hud').hidden = true; });
  await ev(() => { const cb = window.__cb; cb.Player.place(752, cb.HT.hall.z0 + 1.2, 0, cb.htFloorY(12)); });
  await step(0.5);
  await ev(() => { const cb = window.__cb, y = cb.htFloorY(12), c = cb.camera; c.position.set(757.5, y + 1.7, 932.0); c.lookAt(758.5, y + 1.6, 934.6); });
  await shot('sign-by-the-lifts');
  await ev(() => { const cb = window.__cb, y = cb.htFloorY(12), c = cb.camera; c.position.set(745, y + 1.65, 932.4); c.lookAt(752, y + 1.5, 934.5); });
  await shot('doors-numbers');
  await ev(([x, z]) => { const cb = window.__cb, y = cb.htFloorY(12), c = cb.camera; c.position.set(x - 0.4, y + 1.65, z - 1.6); c.lookAt(x, y + 1.5, z); }, [DR.x, DR.z]);
  await shot('your-door-1206');
  await ev(() => { document.getElementById('hud').hidden = false; });
  ok('room numbers: a plate by every door and the number on the door, yours too; the way to the rooms by the lifts', N1.w === 2048 && N1.h === 192 && N1.spots === 14 && N1.mineNum === 1, N1);
  // ----- rain: umbrellas up out on the sidewalk, never inside the lobby -----
  await ev(() => { const cb = window.__cb; cb.Weather.force('rain'); });
  await tp(760, 938, Math.PI); await step(1);
  const U = await ev(() => {
    const cb = window.__cb, L = cb.Look ? null : null;
    const a = cb.Peds.spawnAt(752, 936, { h: 0, state: 'idle', tag: 'hotel', noMind: true }), b = cb.Peds.spawnAt(770, 948.5, { h: Math.PI / 2, state: 'walk' });
    for (const p of [a, b]) if (p) { p.umb = true; p.timer = 1e9; }
    window.__umb = [a, b]; return !!(a && b);
  });
  await step(3);
  const U2 = await ev(() => { const [a, b] = window.__umb; const r = { inside: a && +(a.anim.umbW || 0).toFixed(2), coveredIn: a && a.covered, outside: b && +(b.anim.umbW || 0).toFixed(2), coveredOut: b && b.covered }; for (const p of window.__umb) if (p && !p.removed) p.remove(); return r; });
  ok('rain: an umbrella up out on the sidewalk, none in the lobby (under the roof)', U && U2.inside < 0.2 && U2.coveredIn && U2.outside > 0.6 && !U2.coveredOut, U2);
  await ev(() => { window.__cb.Weather.force('clear'); });
  const errs = await ev(() => (window.__errs || []).length);
  console.log(`HOTEL ${checks.filter(c => c[1]).length}/${checks.length} passed`, errs ? `errors ${errs}` : '');
}

// ---------- V54: the stairs: from the lobby up to any floor on foot, the doors, the camera in the shaft ----------
export async function hotelstairs({ ev, shot, step, press, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await setup(14)({ ev });
  const ST = await ev(() => { const S = window.__cb.HT.stair; return { x0: S.x0, x1: S.x1, z0: S.z0, z1: S.z1, door: S.door, well: S.well, mid: S.mid, land: S.land }; });
  const dx = (ST.door[0] + ST.door[1]) / 2, zL = ST.z1 - ST.land, xe = (ST.well[1] + ST.x1) / 2, xw = (ST.x0 + ST.well[0]) / 2;
  const where = () => ev(() => { const cb = window.__cb, P = cb.Player, H = cb.Hotel, c = cb.camera.position; return { x: +P.x.toFixed(2), y: +P.y.toFixed(2), z: +P.z.toFixed(2), floor: H.floor, st: P.state, in: H.inStairs(P.x, P.z), cam: [+c.x.toFixed(2), +c.y.toFixed(2), +c.z.toFixed(2)], ceil: +H.stairCeil(c.x, c.z, P.y).toFixed(2), sd: Array.from(H.sd || []).map(v => +v.toFixed(2)), art: cb.HotelArt.floorN }; });
  // walking through points (the camera turned the way, W held), as you would
  let camBad = 0, camN = 0;
  const walk = async (pts, maxT = 20) => {
    let i = 0, t = 0;
    while (i < pts.length && t < maxT) {
      const [px, pz] = pts[i];
      const d = await ev(([px, pz]) => { const cb = window.__cb, P = cb.Player; const dx = px - P.x, dz = pz - P.z; cb.CameraRig.yaw = Math.atan2(-dx, -dz); return Math.hypot(dx, dz); }, [px, pz]);
      if (d < 0.4) { i++; continue; }
      // (short steps near a point, so as not to overshoot it)
      const dt = d < 1.2 ? 0.08 : 0.2;
      await step(dt, ['KeyW']); t += dt;
      const W = await where();
      if (W.in) { camN++; const S = ST; if (W.cam[0] < S.x0 || W.cam[0] > S.x1 || W.cam[2] < S.z0 || W.cam[2] > S.z1 + 0.05 || W.cam[1] > W.ceil + 0.05 || W.cam[1] < W.y + 0.6) camBad++; }
    }
    return i >= pts.length;
  };
  const upOne = n => { const zM = ST.z0 + ST.mid[n === 1 ? 0 : 1]; return [[xe, zL - 0.4], [xe, zM - 0.45], [xw, zM - 0.45], [xw, zL + 0.3], [dx, zL + 0.55]]; };
  const downOne = n => { const zM = ST.z0 + ST.mid[n - 1 === 1 ? 0 : 1]; return [[xw, zL + 0.3], [xw, zM - 0.45], [xe, zM - 0.45], [xe, zL + 0.3], [dx, zL + 0.55]]; };
  // ----- the door from the lobby: walk up to it, it opens, into the shaft -----
  await tp(dx, ST.z1 + 2.6, Math.PI); await step(1);
  const L0 = await where();
  const inOk = await walk([[dx, ST.z1 + 0.5], [dx, zL + 0.55]]);
  const L1 = await where();
  // ----- up: the lobby's two tall flights to the second floor, on up to the twelfth -----
  const ups = [];
  let L2 = null;
  for (let n = 1; n < 12; n++) { const r = await walk(upOne(n)); const W = await where(); if (n === 1) L2 = W; ups.push([n + 1, r ? 1 : 0, W.floor, W.y]); if (!r) break; }
  ok('the door to the stairs in the lobby: walk up to it and it opens; through it, you\'re at the foot of the stairs; it swings shut behind you', inOk && L1.in && L1.floor === 1 && L1.sd[1] > 0.5 && L2 && L2.sd[1] === 0, { L0: L0.sd[1], L1, L2: L2 && L2.sd[1] });
  const yOf = await ev(() => [0, ...Array.from({ length: 14 }, (_, k) => window.__cb.htFloorY(k + 1))]);
  ok('up the stairs on foot from the lobby to the twelfth floor, a landing at every floor', ups.length === 11 && ups.every(([n, r, f, y]) => r && f === n && Math.abs(y - yOf[n]) < 0.08), ups);
  ok('the camera stays inside the stairs and under the flight above you all the way', camN > 50 && camBad <= 2, { camN, camBad });
  await ev(() => { document.getElementById('hud').hidden = true; });
  await ev(([x, y, z]) => { const c = window.__cb.camera; c.position.set(x, y, z); c.fov = 70; c.updateProjectionMatrix(); c.lookAt(x + 0.4, y + 2.5, z - 4); }, [dx, yOf[12] + 1.6, ST.z1 - 0.3]);
  await shot('stairs-looking-up');
  await ev(([x, y, z]) => { const c = window.__cb.camera; c.position.set(x, y, z); c.fov = 70; c.updateProjectionMatrix(); c.lookAt(x - 0.6, y - 1.6, z - 4.5); }, [ST.x1 - 0.3, yOf[12] + 1.7, ST.z1 - 0.25]);
  await shot('stairs-looking-down');
  await ev(() => { document.getElementById('hud').hidden = false; });
  // ----- out on the twelfth floor: the door, the corridor, your room's along it -----
  const outOk = await walk([[dx, ST.z1 - 0.3], [dx, ST.z1 + 1.4]]);
  const O1 = await where();
  const num = await ev(() => { const cb = window.__cb, g = cb.HotelArt.numG; return !!g; });
  ok('out through the door on the twelfth: into the corridor (the twelfth floor built round you)', outOk && !O1.in && O1.floor === 12 && O1.art === 12 && O1.z > ST.z1 + 0.6 && Math.abs(O1.y - yOf[12]) < 0.08, O1);
  await ev(() => { document.getElementById('hud').hidden = true; });
  await ev(([x, y, z]) => { const c = window.__cb.camera; c.position.set(x + 3.2, y + 1.7, z + 1.4); c.fov = 60; c.updateProjectionMatrix(); c.lookAt(x - 0.3, y + 1.2, z - 1.0); }, [dx, yOf[12], ST.z1 + 0.8]);
  await shot('corridor-stairs-door');
  await ev(() => { document.getElementById('hud').hidden = false; });
  // ----- back in and down a floor, out on the eleventh -----
  const dnOk = await walk([[dx, ST.z1 + 0.4], [dx, zL + 0.55]]) && await walk(downOne(12));
  const D1 = await where();
  const out11 = await walk([[dx, ST.z1 - 0.3], [dx, ST.z1 + 1.4]]);
  const D2 = await where();
  ok('back in, down a flight and round, out on the eleventh (its own room numbers)', dnOk && out11 && D1.floor === 11 && D2.floor === 11 && D2.art === 11 && !D2.in, { D1, D2 });
  // ----- the well between the flights: no stepping across it -----
  await ev(([x, z, y]) => { const cb = window.__cb; cb.Player.place(x, z, Math.PI, y); }, [xe, zL - 1.2, yOf[5] + 0.7]);
  await step(0.4);
  await ev(() => { window.__cb.CameraRig.yaw = Math.PI / 2; });
  await step(1.5, ['KeyW']);
  const G1 = await where();
  ok('the guard down the well: you can\'t step across from one flight to the other', G1.x > ST.well[1] + 0.2 && G1.y > yOf[5] && G1.y < yOf[5] + 1.7, G1);
  // ----- the lobby's door from inside the stairs; the closet under the flights is shut -----
  await ev(([x, z, y]) => { const cb = window.__cb; cb.Player.place(x, z, 0, y); }, [xw, zL + 0.2, yOf[1]]);
  await step(0.4);
  await ev(() => { window.__cb.CameraRig.yaw = 0; });
  await step(1.5, ['KeyW']);
  const C1 = await where();
  ok('the closet under the lobby\'s flights is shut (no getting under the stairs)', C1.z > zL - 0.5 && C1.y < 0.4, C1);
  await ev(() => { document.getElementById('hud').hidden = true; });
  await ev(([x, z]) => { const c = window.__cb.camera; c.position.set(x + 2.5, 1.7, z + 6.5); c.fov = 60; c.updateProjectionMatrix(); c.lookAt(x - 0.5, 1.6, z); }, [dx, ST.z1]);
  await shot('lobby-stairs-door');
  await ev(() => { document.getElementById('hud').hidden = false; });
  const errs = await ev(() => (window.__errs || []).length);
  console.log(`STAIRS ${checks.filter(c => c[1]).length}/${checks.length} passed`, errs ? `errors ${errs}` : '');
}


// the stairs to look at: the lobby's door open, the foot of the stairs, the flights going up, the well from the top,
// the door on a floor
export async function stairslook({ ev, shot, step, tp }) {
  await setup(14)({ ev });
  const ST = await ev(() => { const S = window.__cb.HT.stair; return { x0: S.x0, x1: S.x1, z0: S.z0, z1: S.z1, door: S.door, well: S.well, land: S.land }; });
  const dx = (ST.door[0] + ST.door[1]) / 2, zL = ST.z1 - ST.land;
  const cam = (p, t, fov = 70) => ev(([p, t, fov]) => { const c = window.__cb.camera; c.position.set(p[0], p[1], p[2]); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(t[0], t[1], t[2]); }, [p, t, fov]);
  // (on a floor: the floor built first, so there's something to stand on)
  const put = (x, z, h, y) => ev(([x, z, h, y]) => { const cb = window.__cb; cb.Hotel.setFloor(cb.htFloorAt(y + 0.2)); cb.Player.place(x, z, h, y); }, [x, z, h, y]);
  const yOf = await ev(() => [0, ...Array.from({ length: 14 }, (_, k) => window.__cb.htFloorY(k + 1))]);
  // (the lobby: you by the door, it open)
  await put(dx + 0.3, ST.z1 + 0.9, Math.PI, yOf[1]); await step(1.5);
  await ev(() => { document.getElementById('hud').hidden = true; });
  await cam([dx + 3.4, 1.8, ST.z1 + 6.2], [dx - 0.4, 1.4, ST.z1]); await shot('lobby-door');
  // (the foot of the stairs, looking up the first flight)
  await put(ST.x1 - 0.6, zL + 0.6, 0, yOf[1]); await step(1);
  await cam([dx + 0.2, 1.75, ST.z1 - 0.15], [ST.x1 - 0.8, 3.2, ST.z0 + 1.0]); await shot('foot-of-the-stairs');
  // (on the sixth floor's landing, the next flight up and the floor on the wall)
  await put(ST.x0 + 0.5, zL + 0.5, Math.PI, yOf[6]); await step(1);
  await cam([ST.x0 + 0.5, yOf[6] + 1.7, ST.z1 - 0.2], [ST.x1 - 0.5, yOf[6] + 2.0, ST.z0 + 0.6]); await shot('sixth-floor-landing');
  await cam([ST.x0 + 0.4, yOf[6] + 1.6, zL + 0.2], [ST.x1 - 0.4, yOf[6] + 1.4, ST.z1]); await shot('sixth-floor-door');
  // (from the top landing, down the well)
  await put(ST.x0 + 0.5, zL + 0.5, Math.PI, yOf[14]); await step(1);
  await cam([ST.well[1] + 0.25, yOf[14] + 1.7, zL - 0.05], [ST.well[0] + 0.1, yOf[14] - 12, zL - 1.6], 75); await shot('down-the-well');
  // (on the twelfth floor's corridor: the door open, the stairs through it)
  await put(dx + 0.2, ST.z1 + 0.7, Math.PI, yOf[12]); await step(1.5);
  await cam([dx + 3.2, yOf[12] + 1.7, ST.z1 + 2.7], [dx - 0.2, yOf[12] + 1.1, ST.z1 - 1.2], 60); await shot('corridor-door');
  await put(dx + 6, ST.z1 + 1.6, Math.PI, yOf[12]); await step(3);
  await cam([dx + 3.2, yOf[12] + 1.7, ST.z1 + 2.7], [dx - 0.2, yOf[12] + 1.1, ST.z1 - 1.2], 60); await shot('corridor-door-shut');
  await ev(() => { document.getElementById('hud').hidden = false; });
}
