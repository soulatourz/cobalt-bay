// ---------- V124: stealing cars - old locks, modern locks, high security; the scanner; the tools; trackers ----------
// node test/play.mjs theft
export async function theft({ ev, shot, step, press }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Peds.clear(); cb.Time.hour = 13; cb.Time.speed = 0; cb.Weather.force('clear'); cb.Save.d.items = cb.Save.d.items || {}; delete cb.Save.d.items.slimjim; delete cb.Save.d.items.cloner; });
  // three parked cars in a row on a quiet street: an old one, a modern one, an expensive one
  const base = [3 * 80 + 30, 4 * 80 + 9.2];
  await ev(([x, z]) => {
    const cb = window.__cb, V = cb.Vehicles;
    for (const v of V.list.slice()) if (Math.hypot(v.x - x, v.z - z) < 60 && !v.isPlayer) v.remove();
    const mk = (type, dx, extra) => { const v = V.spawn(type, x + dx, z, Math.PI / 2, { parked: true }); Object.assign(v, extra || {}); v.alarm = false; return v; };
    window.__tc = { old: mk('sedan', 0, { oldCar: true }), modern: mk('sedan', 9), prem: mk('super', 18) };
    const T = window.__tc; T.old.locked = undefined;
    // (decide their security now, the old one locked so it needs opening)
    cb.CarTheft.secure(T.old); T.old.locked = true; cb.CarTheft.secure(T.modern); cb.CarTheft.secure(T.prem);
  }, base);
  const info = () => ev(() => { const T = window.__tc; const f = v => ({ sec: v.sec, locked: v.locked, alarm: v.alarm, tracker: v.tracker }); return { old: f(T.old), modern: f(T.modern), prem: f(T.prem) }; });
  let I = await info();
  ok('three tiers: an old lock, a modern lock, high security with an alarm and a tracker', I.old.sec === 'old' && I.modern.sec === 'modern' && I.prem.sec === 'premium' && I.prem.alarm && I.prem.tracker && I.modern.locked, I);
  // walk up to a car: beside its door, facing it
  const at = (k) => ev((k) => { const cb = window.__cb, v = window.__tc[k], P = cb.Player; const x = v.x + Math.cos(v.h) * 2.3, z = v.z - Math.sin(v.h) * 2.3; P.place(x, z, Math.atan2(v.x - x, v.z - z)); }, k);
  const scanText = () => ev(() => { const el = document.getElementById('scan'); return el && !el.hidden ? el.textContent : null; });
  const state = () => ev(() => { const cb = window.__cb, P = cb.Player; return { st: P.state, car: P.vehicle ? P.vehicle.t.name : null, heat: cb.Police.heatLevel, work: cb.CarTheft.work ? cb.CarTheft.work.label : null }; });

  // the scanner on the expensive one
  await at('prem'); await step(0.4);
  let sc = await scanText();
  ok('the scanner reads it: worth, high security, the alarm, the GPS tracker, needs a key cloner', /SCAN/.test(sc || '') && /High security/.test(sc) && /GPS tracker/.test(sc) && /key cloner/i.test(sc), sc);
  await shot('scan-premium');
  // no tools: it won't open
  await press('KeyF'); await step(1.2);
  let s = await state();
  ok('no key cloner: the expensive one stays shut', s.st === 'foot' && !s.car && !s.work, s);

  // the old one, no slim jim: the window goes in, and you're in
  await at('old'); await step(0.3);
  sc = await scanText();
  ok('the scanner on the old one: old lock, smash the window (a slim jim would be quiet)', /Old lock/.test(sc || '') && /Smashing the window/.test(sc) && /slim jim/i.test(sc), sc);
  await press('KeyF'); await step(0.4);
  s = await state();
  await shot('smash-window');
  for (let i = 0; i < 6 && s.st !== 'car'; i++) { await step(0.6); s = await state(); }
  const wo = await ev(() => !!window.__tc.old.windowOut);
  ok('no slim jim: the window goes in and you get in', s.st === 'car' && wo, { s, wo });
  await ev(() => { const cb = window.__cb; cb.Game.exitVehicle(true); cb.Police.reset(); });
  await step(1);

  // buy a key cloner at the pawn shop (the items on offer), then the modern one opens quietly
  const items = await ev(() => window.__cb.CarTheft.shopItems('pawn').map(i => [i.id, i.price]));
  ok('the pawn shop has a slim jim and a key cloner under the counter', items.some(i => i[0] === 'slimjim') && items.some(i => i[0] === 'cloner' && i[1] === 1800), items);
  await ev(() => { const cb = window.__cb, it = cb.CarTheft.shopItems('pawn').find(i => i.id === 'cloner'); cb.Money && cb.Money.add ? 0 : 0; it.custom(); });
  await at('modern'); await step(0.3);
  sc = await scanText();
  ok('with a cloner the scanner says: cloning the key, quiet', /Cloning the key/.test(sc || '') && /quiet/.test(sc), sc);
  await press('KeyF'); await step(1.5);
  s = await state();
  ok('cloning: it takes a few seconds', s.st === 'foot' && /Cloning/.test(s.work || ''), s);
  await shot('cloning');
  for (let i = 0; i < 8 && s.st !== 'car'; i++) { await step(0.6); s = await state(); }
  I = await info();
  ok('cloned: in, and its alarm stayed quiet', s.st === 'car' && I.modern.alarm === false, { s, I });
  await ev(() => { const cb = window.__cb; cb.Game.exitVehicle(true); cb.Police.reset(); });
  await step(1);

  // the expensive one now opens; its tracker reports it while you idle
  await at('prem'); await step(0.3);
  await press('KeyF'); await step(0.3);
  s = await state();
  for (let i = 0; i < 14 && s.st !== 'car'; i++) { await step(0.6); s = await state(); }
  s = await state();
  const tr = await ev(() => { const v = window.__tc.prem, chip = document.getElementById('trackChip'); return { stolen: !!v.stolenAt, chip: chip && !chip.hidden }; });
  ok('the expensive one, cloned: in, its tracker on (the chip shows)', s.st === 'car' && tr.stolen && tr.chip, { s, tr });
  await ev(() => { window.__tc.prem.trackSlow = 34.8; });
  await step(0.6);
  const ping = await ev(() => { const Po = window.__cb.Police; return { heat: Po.heatLevel, car: Po.prof.carDesc }; });
  ok('idling with the tracker on: it pings the police, who now know the car', ping.heat >= 1 && /\S/.test(ping.car), ping);
  await shot('tracker');
  // the salvage yard pulls it
  const pull = await ev(() => { const cb = window.__cb, v = window.__tc.prem, it = cb.CarTheft.pullItem(v); if (!it) return null; it.custom(); return { price: it.price, after: v.tracker }; });
  ok('Bayside pulls the tracker ($750)', pull && pull.price === 750 && pull.after === false, pull);
  await ev(() => { const cb = window.__cb; cb.Police.reset(); if (cb.Player.vehicle) cb.Game.exitVehicle(true); });
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
