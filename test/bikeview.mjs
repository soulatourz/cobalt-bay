// ---------- V178: bicycles ----------
// node test/play.mjs bikeview
export async function bikeview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 12; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; cb.CameraRig._u = cb.CameraRig.update; if (cb.Bikers) cb.Bikers.t = 9999; cb.Save.d.cash = 5000; const s = cb.Shops.list.find(q => q.name === 'BIKES'); window.__bs = s; cb.Player.place(s.inn.x, s.inn.z, s.face); });
  await step(1.5);
  // the BIKES shop's counter: buy the road bike
  const a = await ev(() => {
    const cb = window.__cb, s = window.__bs, I = cb.Interiors, rec = I.built.get(s.id), sp = rec && rec.spots.find(q => /Bikes/.test(typeof q.text === 'function' ? q.text() : q.text));
    if (!sp) return { inside: !!I.inside, rec: !!rec, spots: rec ? rec.spots.map(q => typeof q.text === 'function' ? q.text() : q.text) : null };
    const c0 = cb.Save.d.cash; sp.fn(sp, s);
    const items = cb.HUD.shopOpen ? cb.HUD.shopItems || [] : [];
    const it = items.find(i => i.id === 'bike:roadbike'); if (it) cb.HUD.buy(it);
    if (cb.HUD.shopOpen) cb.HUD.closeShop();
    const v = cb.BikeShop.v;
    return { items: items.map(i => i.name + ' ' + i.price), paid: c0 - cb.Save.d.cash, v: v && v.t.key, d: v && +Math.hypot(v.x - s.out.x, v.z - s.out.z).toFixed(1), owned: cb.Save.d.bikes };
  });
  ok('at a BIKES shop\'s counter: the BMX and the road bike; buy the road bike ($950) and it\'s wheeled out by the door', a.paid === 950 && a.v === 'roadbike' && a.d < 5 && a.owned && a.owned.roadbike && (a.items || []).length === 2, a);
  await ev(() => { const cb = window.__cb, v = cb.BikeShop.v; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(v.x + 3.2, v.y + 1.6, v.z + 2.4); C.lookAt(v.x, v.y + 0.6, v.z); }; });
  await step(0.6); await shot('bought');
  // out on the runway: pedal (W), sprint (Shift), coast
  await ev(() => { const cb = window.__cb, v = cb.BikeShop.v; cb.CameraRig.update = cb.CameraRig._u; v.x = -370; v.z = 300; v.h = 0; v.y = cb.groundHeight(-370, 300); v.vx = v.vz = 0; v.parked = false; v.asleep = false; cb.Player.place(-371, 300, 0); cb.Game.enterVehicle(v); cb.CameraRig.yaw = Math.PI; cb.CameraRig.pitch = 0.2; window.__bk = v; cb.Player.stamina = 100; });
  await step(1);
  const st = () => ev(() => { const cb = window.__cb, v = window.__bk; return { sp: +v.fwd.toFixed(2), ph: +v.pedalPh.toFixed(2), crank: +v.crank.rotation.x.toFixed(2), gear: v.gear, stam: +(cb.Player.stamina || 0).toFixed(1), fuel: v.fuel, sprint: !!v.sprinting, lean: +(v.lean || 0).toFixed(2), z: +v.z.toFixed(1) }; });
  await step(8, ['KeyW']);
  const b = await st();
  await ev(() => { const cb = window.__cb, v = window.__bk; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(v.x + 3.4, v.y + 1.3, v.z + 0.6); C.lookAt(v.x, v.y + 0.9, v.z); }; });
  await step(0.25, ['KeyW']); await shot('pedalling'); await step(0.2, ['KeyW']); await shot('pedalling2');
  await ev(() => { const cb = window.__cb; cb.CameraRig.update = cb.CameraRig._u; cb.CameraRig.yaw = Math.PI; });
  ok('W pedals: up to a steady cruise on the flat, the cranks going round, through the gears, no fuel used', b.sp > 8 && b.sp < 14 && b.ph > 5 && b.gear >= 3 && (b.fuel === undefined || b.fuel === 1), b);
  await step(4, ['KeyW', 'ShiftLeft']);
  const c = await st();
  await ev(() => { const cb = window.__cb, v = window.__bk; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(v.x - 3.0, v.y + 1.4, v.z + 2.2); C.lookAt(v.x, v.y + 1.0, v.z); }; });
  await step(0.2, ['KeyW', 'ShiftLeft']); await shot('sprint');
  await ev(() => { const cb = window.__cb; cb.CameraRig.update = cb.CameraRig._u; });
  ok('Shift: out of the saddle and faster, your stamina going down', c.sprint && c.sp > b.sp + 1 && c.stam < 90, { b, c });
  await step(1.5);
  const d0 = await st(); await step(1); const d1 = await st();
  ok('coasting: the cranks stop, the bike rolls on and slows', d1.ph === d0.ph && d1.sp > 2 && d1.sp < d0.sp, { d0, d1 });
  await step(1.5, ['KeyW', 'KeyA']);
  const e = await st();
  ok('steer at speed and it leans into the turn', Math.abs(e.lean) > 0.08, e);
  // the BMX: quicker off the line, a lower top speed
  await ev(() => { const cb = window.__cb; cb.Game.exitVehicle(true); const v = cb.Vehicles.spawn('bmx', -360, 300, 0, {}); cb.Player.place(-361, 300, 0); cb.Game.enterVehicle(v); window.__bk = v; cb.Player.stamina = 100; cb.CameraRig.yaw = Math.PI; });
  await step(1.5, ['KeyW']);
  const f0 = await st();
  await step(8, ['KeyW']);
  const f = await st();
  await ev(() => { const cb = window.__cb, v = window.__bk; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(v.x + 3.0, v.y + 1.2, v.z + 1.0); C.lookAt(v.x, v.y + 0.8, v.z); }; });
  await step(0.25, ['KeyW']); await shot('bmx');
  await ev(() => { const cb = window.__cb; cb.CameraRig.update = cb.CameraRig._u; });
  ok('the BMX: quick off the line, tops out lower than the road bike', f0.sp > 2 && f.sp > 6 && f.sp < b.sp, { f0, f, road: b.sp });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
