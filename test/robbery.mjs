// ---------- V125: robbing a shop (the till, the safe, the silent alarm), marked notes, cash lost, the criminal profile ----------
// node test/play.mjs robbery
export async function robbery({ ev, shot, step, press, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    cb.Police.reset(); cb.Time.hour = 13; cb.Time.speed = 0; cb.Weather.force('clear');
    cb.Arsenal.give('pistol', 120); cb.Arsenal.select('pistol');
    cb.Save.d.cash = 0; cb.Save.d.bank = 5000; cb.Save.d.marked = 0; cb.Save.d.crim = { care: 0, wild: 0, shattered: false };
    cb.Save.d.items = Object.assign(cb.Save.d.items || {}, { mask: true });
  });
  // a corner shop near the middle of town, open now
  const s = await ev(() => { const cb = window.__cb, P = cb.Player; const sh = cb.Shops.list.filter(s => s.kind === 'store' && s.D > 6 && (s.ru1 - s.ru0) > 4.6 && cb.Shops.open(s, 13) && !/PAWN|HARDWARE|LAUNDROMAT/.test(s.name || '')).sort((a, b) => Math.hypot(a.door.x - 600, a.door.z - 600) - Math.hypot(b.door.x - 600, b.door.z - 600))[0]; return { id: sh.id, name: sh.name, x: sh.out.x, z: sh.out.z, face: sh.face }; });
  await tp(s.x, s.z, s.face); await step(1.5); await step(1.3, ['KeyW']); await step(0.4);
  // just you and the clerk (no customers to call it in, no police about)
  const room = await ev((id) => {
    const cb = window.__cb, I = cb.Interiors, rec = I.built.get(id), P = cb.Player;
    if (!rec) return null;
    for (const p of rec.peds.slice()) if (!p.staff) p.remove();
    for (const p of cb.Peds.list.slice()) if (p.cop) p.remove();
    for (const v of cb.Vehicles.list.slice()) if (v.policeUnit && !v.isPlayer) v.remove();
    const c = rec.peds.find(p => p.staff && p.staff !== 'guard' && !p.dead);
    if (!c) return { inside: !!I.inside, staff: rec.peds.map(p => p.staff) };
    // stand in front of the counter, three metres off, and face them
    // (between them and the door, inside the shop)
    { const s = cb.Shops.list[id] || cb.Interiors.inside, ex = s.door.x - c.x, ez = s.door.z - c.z, el = Math.hypot(ex, ez) || 1, k = Math.min(2.6, el * 0.55); P.x = c.x + ex / el * k; P.z = c.z + ez / el * k; }
    window.__clerk = c;
    return { inside: I.inside && I.inside.id === id, staff: c.staff };
  }, s.id);
  console.log('shop', s.name, JSON.stringify(room));
  const aim = () => ev(() => {
    const cb = window.__cb, P = cb.Player, p = window.__clerk;
    let yaw = Math.atan2(-(p.x - P.x), -(p.z - P.z));
    for (let k = 0; k < 4; k++) { const ox = P.x + Math.cos(yaw) * 0.68, oz = P.z - Math.sin(yaw) * 0.68; yaw = Math.atan2(-(p.x - ox), -(p.z - oz)); }
    cb.CameraRig.yaw = yaw; cb.CameraRig.pitch = 0.08; P.h = yaw + Math.PI;
  });
  const st = () => ev(() => { const cb = window.__cb, J = cb.StoreRob.job, el = document.getElementById('scan'), mk = document.getElementById('marked');
    return { cash: cb.Save.d.cash, marked: cb.Save.d.marked || 0, heat: cb.Police.heatLevel, face: cb.Police.knowFace, job: J ? { safe: +J.safe.toFixed(1), done: J.safeDone, alarmed: J.alarmed, safeCash: J.safeCash } : null, scan: el && !el.hidden ? el.textContent : null, mkHud: mk && !mk.hidden ? mk.textContent : null, crim: cb.Crim.tier() }; });

  // 1. masked, gun on the clerk: the till
  await ev(() => window.__cb.Mask.set(true, true)); await step(0.3);
  await aim(); await step(0.2);
  await step(3, ['KeyK']);
  let r = await st();
  await ev(() => { const J = window.__cb.StoreRob.job; if (J) J.alarm = 40; });
  ok('the till: cash in the bag, a job open, nobody\'s called yet', r.cash + r.marked > 0 && r.job && r.heat === 0, r);
  // 2. keep the gun on them: the safe opens
  await aim(); await step(5, ['KeyK']);
  r = await st();
  ok('keep the gun on them: the safe\'s bar fills', r.job && r.job.safe > 2 && /Opening the safe/.test(r.scan || ''), r);
  await shot('safe');
  const before = r.cash + r.marked;
  await aim(); await step(7.5, ['KeyK']);
  r = await st();
  ok('the safe opens: three or four times the till more', r.job && r.job.done && r.cash + r.marked >= before + r.job.safeCash - 5, { before, r });
  // 3. the silent alarm: a masked suspect reported at the shop
  await ev(() => { window.__cb.StoreRob.job.alarm = 0.2; });
  await step(0.6);
  r = await st();
  ok('the silent alarm: the police come (two bars), not knowing your face', r.heat >= 2 && !r.face && r.job.alarmed, r);
  // a grenade at the counter: half the safe (straight to the hook: the blast itself would take you with it)
  const gren = await ev(() => { const cb = window.__cb, J = cb.StoreRob.job; J.safeDone = false; const c0 = cb.Save.d.cash + (cb.Save.d.marked || 0); cb.StoreRob.onBlast(J.x + 1, 0, J.z); return { got: cb.Save.d.cash + (cb.Save.d.marked || 0) - c0, half: Math.round(J.safeCash * 0.5 / 10) * 10, done: J.safeDone }; });
  ok('a grenade at the counter: the safe\'s open, half of it burnt', gren.done && Math.abs(gren.got - gren.half) <= 5, gren);
  await ev(() => { const cb = window.__cb; cb.Police.reset(); cb.Mask.set(false, true); });

  // 4. marked notes: apart on the HUD; washed at the laundromat (65%) or sold at the pawn shop (50%)
  await ev(() => { const cb = window.__cb; cb.Save.d.marked = 1000; cb.Save.d.cash = 0; });
  await step(0.3);
  r = await st();
  ok('marked money shows apart, under the bank line', /MARKED \$1,000/.test(r.mkHud || ''), r.mkHud);
  await shot('marked-hud');
  const wash = await ev(() => { const cb = window.__cb, a = cb.StoreRob.washItem('laundry'), b = cb.StoreRob.washItem('pawn'); const out = { laundry: a && a.btnText, pawn: b && b.btnText, pawnMenu: cb.Loot.pawnItems().some(i => i.id === 'wash'), pawnText: cb.Loot.pawnText() }; a.custom(); out.cash = cb.Save.d.cash; out.marked = cb.Save.d.marked; return out; });
  ok('washed: the laundromat pays 65%, the pawn shop 50% (and has it on the menu)', wash.laundry === '$650' && wash.pawn === '$500' && wash.pawnMenu && /marked/.test(wash.pawnText) && wash.cash === 650 && wash.marked === 0, wash);

  // 5. the criminal profile: reckless, then professional
  const prof = await ev(() => {
    const cb = window.__cb, C = cb.Crim, Po = cb.Police;
    cb.Save.d.crim = { care: 0, wild: 0, shattered: false };
    const out = { start: C.tier() };
    for (let i = 0; i < 6; i++) C.onCrime('killPed');
    out.reckless = C.tier(); out.callR = C.callK();
    cb.Arsenal.select('fists'); Po.addHeat(1.2, 1); out.lethalR = Po.lethal(); Po.reset();
    cb.Save.d.crim = { care: 40, wild: 5, shattered: false };
    out.pro = C.tier(); out.callP = C.callK(); out.fenceP = C.fenceK();
    Po.addHeat(1.2, 1); out.lethalP = Po.lethal(); Po.reset();
    cb.Save.d.marked = 1000; out.pawnPro = cb.StoreRob.washItem('pawn').btnText; cb.Save.d.marked = 0;
    cb.Arsenal.select('pistol');
    return out;
  });
  ok('the profile: reckless after killing (more calls, lethal from one bar); professional (fewer calls, fences pay more, not lethal at one bar)', prof.start === 'neutral' && prof.reckless === 'reckless' && prof.callR > 1 && prof.lethalR && prof.pro === 'pro' && prof.callP < 1 && prof.fenceP > 1 && !prof.lethalP && prof.pawnPro === '$550', prof);

  // 6. the laundromat's back door
  const L = await ev(() => { const cb = window.__cb, P = cb.Player; const sh = cb.Shops.list.filter(s => s.name === 'LAUNDROMAT' && s.D > 6).sort((a, b) => Math.hypot(a.door.x - P.x, a.door.z - P.z) - Math.hypot(b.door.x - P.x, b.door.z - P.z))[0]; return sh ? { id: sh.id, x: sh.out.x, z: sh.out.z, face: sh.face } : null; });
  if (L) {
    await ev(() => { window.__cb.Save.d.marked = 400; });
    await tp(L.x, L.z, L.face); await step(1.5); await step(1.3, ['KeyW']); await step(0.4);
    const sp = await ev((id) => { const rec = window.__cb.Interiors.built.get(id); return rec ? rec.spots.map(p => typeof p.text === 'function' ? p.text() : p.text) : null; }, L.id);
    ok('the laundromat has a back door that washes marked notes', sp && sp.some(t => /back door \(wash \$400|or the back room/.test(t)), sp);
    await ev(() => { window.__cb.Save.d.marked = 0; });
  } else ok('a laundromat to find', false, null);

  // 7. cuffed with cash on you: they keep it (and the marked notes); the bank's untouched
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Save.d.cash = 800; cb.Save.d.bank = 5000; cb.Save.d.marked = 300; cb.Game.busted(); });
  const bigTxt = await ev(() => { const b = document.getElementById('big'); return b ? b.textContent : ''; });
  // (the fade and what follows it run on the page's clock, not the stepped one)
  await ev(() => new Promise(r => setTimeout(r, 3200)));
  await step(0.5);
  const after = await ev(() => { const cb = window.__cb; return { cash: cb.Save.d.cash, bank: cb.Save.d.bank, marked: cb.Save.d.marked || 0 }; });
  ok('cuffed: the fine, then the cash on you and the marked notes are gone; the bank keeps the rest', after.cash === 0 && after.marked === 0 && after.bank === 5000 && /kept the \$\d/.test(bigTxt), { after, bigTxt });
  await step(1.5);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
